<!--
  @component
  Linear seek bar for songs, episodes and video: drag or tap anywhere on it,
  or use the arrow keys (±5 s). `scrubMs` is the position while dragging
  (null otherwise) so the parent can show it live; `onseek` fires on release.
-->
<script lang="ts">
	import { clockTime } from '#lib/utils/format.ts';

	interface Props {
		value: number;
		max: number;
		onseek: (ms: number) => void;
		scrubMs?: number | null;
	}

	let { value, max, onseek, scrubMs = $bindable(null) }: Props = $props();

	const STEP_MS = 5000;
	const shown = $derived(scrubMs ?? value);
	const pct = $derived(max > 0 ? Math.min(100, Math.max(0, (shown / max) * 100)) : 0);

	function at(e: PointerEvent, el: HTMLElement) {
		const r = el.getBoundingClientRect();
		return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * max;
	}

	function down(e: PointerEvent) {
		if (!max) return;
		const el = e.currentTarget as HTMLElement;
		el.setPointerCapture(e.pointerId);
		scrubMs = at(e, el);
	}

	function move(e: PointerEvent) {
		if (scrubMs === null) return;
		scrubMs = at(e, e.currentTarget as HTMLElement);
	}

	function up() {
		if (scrubMs === null) return;
		onseek(scrubMs);
		scrubMs = null;
	}

	function key(e: KeyboardEvent) {
		const delta = e.key === 'ArrowRight' ? STEP_MS : e.key === 'ArrowLeft' ? -STEP_MS : 0;
		if (!delta || !max) return;
		e.preventDefault();
		onseek(Math.min(max, Math.max(0, value + delta)));
	}
</script>

<div
	role="slider"
	tabindex="0"
	aria-label="Seek"
	aria-valuemin={0}
	aria-valuemax={Math.round(max)}
	aria-valuenow={Math.round(shown)}
	aria-valuetext={clockTime(shown)}
	class="group relative flex h-6 cursor-pointer touch-none items-center select-none"
	onpointerdown={down}
	onpointermove={move}
	onpointerup={up}
	onpointercancel={up}
	onkeydown={key}
>
	<div class="h-1 w-full overflow-hidden rounded-full bg-text/20">
		<div
			class={['h-full rounded-full', scrubMs !== null ? 'bg-primary' : 'bg-text']}
			style:width="{pct}%"
		></div>
	</div>
	<div
		class={[
			'absolute size-3 -translate-x-1/2 rounded-full bg-text shadow transition-transform',
			scrubMs !== null ? 'scale-125 bg-primary' : 'scale-100'
		]}
		style:left="{pct}%"
	></div>
</div>
