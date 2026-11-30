<!--
  @component
  Pull to refresh. At the top of the page, pulling down (touch, or scrolling
  a trackpad/wheel past the top) moves the content down and reveals a refresh
  icon that turns with the pull. Past the threshold it turns primary; let go
  there and it holds and spins until `onrefresh` settles, then spins back and
  snaps up. Let go short of it and it simply snaps back.
-->
<script lang="ts">
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import type { Snippet } from 'svelte';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	interface Props {
		onrefresh: () => Promise<unknown>;
		disabled?: boolean;
		children: Snippet;
	}

	let { onrefresh, disabled = false, children }: Props = $props();

	/** Pull distance (px, after resistance) that triggers a refresh. */
	const THRESHOLD = 72;
	/** Where the content rests while refreshing. */
	const HOLD = 56;
	const MAX = 130;

	let pull = $state(0);
	let dragging = $state(false);
	let refreshing = $state(false);

	const progress = $derived(Math.min(pull / THRESHOLD, 1));
	const armed = $derived(pull >= THRESHOLD);

	/** Rubber-band resistance: the further you pull, the less it moves. */
	function resist(raw: number): number {
		return Math.min(MAX, raw * 0.5 - (raw * raw) / 4000);
	}

	function atTop() {
		return window.scrollY <= 0;
	}

	async function release() {
		dragging = false;
		if (refreshing) return;
		if (pull < THRESHOLD || disabled) {
			pull = 0;
			return;
		}
		refreshing = true;
		pull = HOLD;
		try {
			await onrefresh();
		} catch (e) {
			toasts.error(e);
		} finally {
			refreshing = false;
			pull = 0;
		}
	}

	/** Touch: track a vertical drag that starts at the top of the page. */
	function touch(node: HTMLElement) {
		let startY = 0;
		let startX = 0;
		let tracking = false;
		let decided = false;

		const start = (e: TouchEvent) => {
			if (disabled || refreshing || !atTop() || e.touches.length !== 1) return;
			startY = e.touches[0].clientY;
			startX = e.touches[0].clientX;
			tracking = true;
			decided = false;
		};
		const move = (e: TouchEvent) => {
			if (!tracking) return;
			const dy = e.touches[0].clientY - startY;
			const dx = e.touches[0].clientX - startX;
			if (!decided) {
				if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
				// Only a downward, mostly vertical drag at the very top pulls.
				decided = true;
				if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || !atTop()) {
					tracking = false;
					return;
				}
			}
			if (dy <= 0) {
				pull = 0;
				return;
			}
			e.preventDefault(); // keep the browser's own overscroll/reload out of it
			dragging = true;
			pull = resist(dy);
		};
		const end = () => {
			if (!tracking) return;
			tracking = false;
			void release();
		};

		node.addEventListener('touchstart', start, { passive: true });
		node.addEventListener('touchmove', move, { passive: false });
		node.addEventListener('touchend', end);
		node.addEventListener('touchcancel', end);
		return () => {
			node.removeEventListener('touchstart', start);
			node.removeEventListener('touchmove', move);
			node.removeEventListener('touchend', end);
			node.removeEventListener('touchcancel', end);
		};
	}

	/** Trackpad/wheel: scrolling up past the top pulls; a pause lets go. */
	function wheel(node: HTMLElement) {
		let raw = 0;
		let timer: ReturnType<typeof setTimeout> | null = null;

		const onWheel = (e: WheelEvent) => {
			if (disabled || refreshing || !atTop()) return;
			if (e.deltaY >= 0 && raw === 0) return;
			raw = Math.max(0, raw - e.deltaY);
			dragging = raw > 0;
			pull = resist(raw);
			if (timer) clearTimeout(timer);
			timer = setTimeout(() => {
				raw = 0;
				void release();
			}, 180);
		};

		node.addEventListener('wheel', onWheel, { passive: true });
		return () => {
			node.removeEventListener('wheel', onWheel);
			if (timer) clearTimeout(timer);
		};
	}
</script>

<div class="relative" {@attach touch} {@attach wheel}>
	<div
		class="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center"
		style:transform="translateY(calc(var(--safe-t) + {pull - 44}px))"
		style:opacity={refreshing ? 1 : progress}
		class:snap={!dragging}
		aria-hidden={!refreshing}
	>
		<span
			class={[
				'grid size-10 place-items-center rounded-full bg-bg-raised shadow-lg ring-1 shadow-black/40 ring-border',
				armed || refreshing ? 'text-primary' : 'text-muted'
			]}
			style:transform="scale({0.6 + 0.4 * progress})"
		>
			<span
				class={['grid place-items-center', refreshing && 'spin']}
				class:snap={!dragging && !refreshing}
				style:transform={refreshing ? undefined : `rotate(${pull * 3}deg)`}
			>
				<RefreshCw size={20} strokeWidth={2.4} />
			</span>
		</span>
		{#if refreshing}<span class="sr-only" role="status">Refreshing</span>{/if}
	</div>

	<div style:transform={pull ? `translateY(${pull}px)` : undefined} class:snap={!dragging}>
		{@render children()}
	</div>
</div>

<style>
	/* Snapping back (and the spin unwinding) uses the app's spring ease. */
	.snap {
		transition:
			transform 380ms var(--ease-spring),
			opacity 240ms ease;
	}

	.spin {
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.snap {
			transition-duration: 1ms;
		}
		.spin {
			animation-duration: 1.6s;
		}
	}
</style>
