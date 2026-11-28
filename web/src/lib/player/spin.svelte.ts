/**
 * Drives the turntable record: auto-rotation while playing, and
 * "spin to scrub" pointer handling. UI-agnostic; Turntable.svelte renders it.
 */
import { angleDelta, clamp, DEG_PER_MS, degToMs, pointerAngle, TAP_DEG } from './scrub';

export interface SpinOptions {
	isPlaying: () => boolean;
	position: () => number;
	duration: () => number;
	onSeek: (ms: number) => void;
	onTap: () => void;
}

export class SpinController {
	angle = $state(0);
	/** Position being scrubbed to, or null when not scrubbing. */
	scrubMs = $state<number | null>(null);

	#opts: SpinOptions;
	#drag: { last: number; turned: number; from: number; tick: number } | null = null;
	#frame = 0;
	#lastTime = 0;

	constructor(opts: SpinOptions) {
		this.#opts = opts;
	}

	/** Start the animation loop; returns a cleanup function (use in $effect). */
	start(): () => void {
		const loop = (time: number) => {
			const dt = this.#lastTime ? time - this.#lastTime : 0;
			this.#lastTime = time;
			if (!this.#drag && this.#opts.isPlaying()) this.angle = (this.angle + dt * DEG_PER_MS) % 360;
			this.#frame = requestAnimationFrame(loop);
		};
		this.#frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(this.#frame);
	}

	down = (e: PointerEvent) => {
		const el = e.currentTarget as HTMLElement;
		el.setPointerCapture(e.pointerId);
		const from = this.#opts.position();
		this.#drag = { last: pointerAngle(e, el), turned: 0, from, tick: Math.floor(from / 1000) };
	};

	move = (e: PointerEvent) => {
		if (!this.#drag) return;
		const a = pointerAngle(e, e.currentTarget as HTMLElement);
		const d = angleDelta(this.#drag.last, a);
		this.#drag.last = a;
		this.#drag.turned += d;
		this.angle += d;
		if (Math.abs(this.#drag.turned) < TAP_DEG) return;

		const ms = clamp(this.#drag.from + degToMs(this.#drag.turned), 0, this.#opts.duration());
		this.scrubMs = ms;
		const tick = Math.floor(ms / 1000);
		if (tick !== this.#drag.tick) {
			this.#drag.tick = tick;
			navigator.vibrate?.(4); // a light "click" per second on Android
		}
	};

	up = () => {
		const drag = this.#drag;
		this.#drag = null;
		if (!drag) return;
		if (this.scrubMs === null) return this.#opts.onTap();
		this.#opts.onSeek(this.scrubMs);
		// Hold the scrubbed time briefly so the readout doesn't jump back before resync.
		setTimeout(() => (this.scrubMs = null), 700);
	};

	/** Keyboard support for the slider role. */
	key = (e: KeyboardEvent) => {
		const step = { ArrowRight: 10_000, ArrowUp: 10_000, ArrowLeft: -10_000, ArrowDown: -10_000 }[
			e.key
		];
		if (step === undefined) return;
		e.preventDefault();
		this.angle += (step / 12_000) * 360;
		this.#opts.onSeek(clamp(this.#opts.position() + step, 0, this.#opts.duration()));
	};

	resetAngle() {
		this.angle = 0;
	}
}
