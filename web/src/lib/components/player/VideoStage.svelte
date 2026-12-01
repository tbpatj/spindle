<!--
  @component
  Holds the Spotify embed that plays episode video. Mounted once in the app
  shell so the iframe never moves (moving it would reload it): it floats over
  the full player's video placeholder, and parks off screen, still playing,
  when the full player is closed.
-->
<script lang="ts">
	import { video, videoStage } from '#lib/player/video.svelte.ts';

	let host = $state<HTMLElement>();

	$effect(() => {
		if (host) video.mount(host);
	});

	const r = $derived(videoStage.rect);
	const shown = $derived(video.active && !!r);
</script>

<div
	class={[
		'fixed z-40 overflow-hidden rounded-card bg-black shadow-2xl shadow-black/40',
		!shown && 'pointer-events-none opacity-0'
	]}
	style={shown && r
		? `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
		: 'left:-10000px;top:0;width:360px;height:352px'}
	aria-hidden={!shown}
>
	<div bind:this={host} class="size-full"></div>
</div>
