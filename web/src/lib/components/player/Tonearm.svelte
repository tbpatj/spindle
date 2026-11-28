<!--
  @component
  Decorative tonearm. Rests off the record when paused and tracks inward as
  the song progresses — the only progress indicator in the full player.
-->
<script lang="ts">
	let { progress, playing }: { progress: number; playing: boolean } = $props();

	const REST = -14;
	const START = 0;
	const END = 13;
	const angle = $derived(playing || progress > 0 ? START + (END - START) * progress : REST);
</script>

<svg
	class="pointer-events-none absolute -top-[4%] -right-[6%] h-[78%] w-auto overflow-visible drop-shadow-[0_6px_10px_rgb(0_0_0/0.5)]"
	viewBox="0 0 60 200"
	aria-hidden="true"
>
	<g class="arm" style:transform="rotate({angle}deg)">
		<path
			d="M40 22 L40 150 L22 182"
			fill="none"
			stroke="var(--text-muted)"
			stroke-width="4"
			stroke-linecap="round"
		/>
		<rect
			x="12"
			y="176"
			width="18"
			height="12"
			rx="2"
			fill="var(--text)"
			transform="rotate(30 21 182)"
		/>
	</g>
	<circle
		cx="40"
		cy="22"
		r="14"
		fill="var(--surface-press)"
		stroke="var(--text-subtle)"
		stroke-width="2"
	/>
	<circle cx="40" cy="22" r="5" fill="var(--text-muted)" />
</svg>

<style>
	.arm {
		transform-origin: 40px 22px;
		transition: transform 600ms var(--ease-spring);
	}
</style>
