/**
 * Video for podcast episodes, through Spotify's embed iFrame API. The Web API
 * and the Web Playback SDK only stream audio; the embed is the one public way
 * to play an episode's video (`preferVideo`). Episodes without a video play
 * their audio in the embed instead.
 *
 * The embed uses the browser's own open.spotify.com sign-in. Signed out (or
 * with third-party cookies blocked, as Safari does by default) it plays only
 * previews and says the video is unavailable; the Audio switch is the way out.
 *
 * The embed's iframe lives in VideoStage (mounted once in the app shell) and
 * is never moved in the DOM, since moving an iframe reloads it. The full
 * player marks where the video should appear with `videoStage.anchor`, and
 * the stage floats the iframe over that spot.
 *
 * Docs: https://developer.spotify.com/documentation/embeds/references/iframe-api
 */

import { untrack } from 'svelte';

const SRC = 'https://open.spotify.com/embed/iframe-api/v1';
/** If the embed hasn't started this long after `play()`, ask again. */
const PLAY_RETRY_MS = 1500;

interface PlaybackUpdate {
	playingURI: string;
	isPaused: boolean;
	isBuffering: boolean;
	/** Milliseconds. */
	duration: number;
	/** Milliseconds. */
	position: number;
}

interface EmbedController {
	loadUri(uri: string, preferVideo?: boolean, startAt?: number): void;
	loadEntity?(uri: string, preferVideo?: boolean, startAt?: number): void;
	play(): void;
	pause(): void;
	resume(): void;
	togglePlay(): void;
	/** Seconds. */
	seek(seconds: number): void;
	destroy(): void;
	addListener(event: 'playback_update', cb: (e: { data: PlaybackUpdate }) => void): void;
}

interface IFrameAPI {
	createController(
		el: HTMLElement,
		options: { uri: string; width?: string | number; height?: string | number },
		cb: (controller: EmbedController) => void
	): void;
}

declare global {
	interface Window {
		onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
	}
}

let loader: Promise<IFrameAPI> | null = null;

/** Load the iFrame API script once. Safe to call early to warm it up. */
export function loadIframeApi(): Promise<IFrameAPI> {
	loader ??= new Promise((resolve, reject) => {
		window.onSpotifyIframeApiReady = resolve;
		const script = document.createElement('script');
		script.src = SRC;
		script.async = true;
		script.onerror = () => {
			loader = null;
			reject(new Error("Couldn't load Spotify's video player"));
		};
		document.head.appendChild(script);
	});
	return loader;
}

export interface VideoHandlers {
	onUpdate(state: { isPaused: boolean; positionMs: number; durationMs: number }): void;
}

class VideoEngine {
	/** True while an episode plays (or is paused) in the embed instead of Spotify Connect. */
	active = $state(false);
	uri = $state<string | null>(null);

	#host: HTMLElement | null = null;
	#controller: EmbedController | null = null;
	#creating: Promise<EmbedController> | null = null;
	#handlers: VideoHandlers | null = null;
	#started = false;
	#retry: ReturnType<typeof setTimeout> | null = null;

	/** Called by VideoStage with the element the iframe replaces. */
	mount(host: HTMLElement) {
		this.#host = host;
	}

	listen(handlers: VideoHandlers) {
		this.#handlers = handlers;
	}

	/** Play `uri` in the embed from `startMs`, preferring its video. */
	async start(uri: string, startMs = 0) {
		this.active = true;
		this.uri = uri;
		this.#started = false;
		const startAt = Math.max(0, Math.floor(startMs / 1000));
		const c = await this.#ensure(uri);
		// A brand-new controller already has `uri` loaded, but not the start time
		// or the video preference, so load it again either way. The controller
		// queues commands until its iframe is ready.
		(c.loadEntity ?? c.loadUri).call(c, uri, true, startAt);
		this.#play(c);
	}

	toggle() {
		this.#controller?.togglePlay();
	}

	pause() {
		this.#controller?.pause();
	}

	seek(ms: number) {
		this.#controller?.seek(Math.max(0, Math.round(ms / 1000)));
	}

	/** Stop video playback; Spotify Connect takes over again. */
	stop() {
		this.#controller?.pause();
		this.active = false;
		this.uri = null;
		this.#clearRetry();
	}

	#play(c: EmbedController) {
		c.play();
		this.#clearRetry();
		// play() can be ignored while the episode is still loading.
		this.#retry = setTimeout(() => {
			if (this.active && !this.#started) c.play();
		}, PLAY_RETRY_MS);
	}

	#clearRetry() {
		if (this.#retry) clearTimeout(this.#retry);
		this.#retry = null;
	}

	#ensure(uri: string): Promise<EmbedController> {
		if (this.#controller) return Promise.resolve(this.#controller);
		this.#creating ??= loadIframeApi()
			.then(
				(api) =>
					new Promise<EmbedController>((resolve, reject) => {
						if (!this.#host) return reject(new Error('Video player is not mounted'));
						// Resolve right away: `ready` only fires once something loads, and
						// commands sent before then are queued by the controller.
						api.createController(this.#host, { uri, width: '100%', height: '100%' }, (c) => {
							c.addListener('playback_update', (e) => this.#onUpdate(e.data));
							resolve(c);
						});
					})
			)
			.then((c) => (this.#controller = c))
			.finally(() => (this.#creating = null));
		return this.#creating;
	}

	#onUpdate(d: PlaybackUpdate) {
		if (!this.active) return;
		// While loading, the embed reports "playing" at 0 of 0 ms; ignore that.
		if (!d.duration) return;
		if (!d.isPaused) this.#started = true;
		this.#handlers?.onUpdate({
			isPaused: d.isPaused,
			positionMs: d.position,
			durationMs: d.duration
		});
	}
}

export const video = new VideoEngine();

/**
 * Where the video shows on screen. The full player's placeholder reports its
 * box here every frame while mounted; the stage follows it, and parks the
 * iframe off screen (still playing) when there's no placeholder.
 */
class VideoStage {
	rect = $state<{ left: number; top: number; width: number; height: number } | null>(null);

	/**
	 * Attachment for the placeholder element the video should cover.
	 * The attachment runs in an effect, so it must not read `rect`: reading
	 * and writing it there re-runs the effect forever. The first measure is
	 * untracked; later ones run in animation frames, outside any effect.
	 */
	anchor = (el: HTMLElement) => {
		let frame = 0;
		const follow = () => {
			const r = el.getBoundingClientRect();
			const prev = this.rect;
			if (
				!prev ||
				prev.left !== r.left ||
				prev.top !== r.top ||
				prev.width !== r.width ||
				prev.height !== r.height
			) {
				this.rect = { left: r.left, top: r.top, width: r.width, height: r.height };
			}
			frame = requestAnimationFrame(follow);
		};
		untrack(follow);
		return () => {
			cancelAnimationFrame(frame);
			this.rect = null;
		};
	};
}

export const videoStage = new VideoStage();
