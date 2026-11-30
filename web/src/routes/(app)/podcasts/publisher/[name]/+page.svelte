<!--
  A podcast publisher: their monogram avatar and the podcasts of theirs the
  user follows (only followed ones; Spindle never searches for podcasts).
-->
<script lang="ts">
	import ArtistAvatar from '#lib/components/artist/ArtistAvatar.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import PodcastGrid from '#lib/components/podcast/PodcastGrid.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { plural } from '#lib/utils/format.ts';

	let { data } = $props();

	let scrollY = $state(0);
</script>

<svelte:head><title>{data.name} · Spindle</title></svelte:head>
<svelte:window bind:scrollY />

<div
	class="ambience min-h-dvh bg-[linear-gradient(to_bottom,var(--amb-deep)_0,var(--bg)_16rem)]"
	style={ambienceVars(data.name)}
>
	<TopBar title={data.name} solid={scrollY > 120} />
	<div class="flex flex-col items-center px-6 pt-2 pb-6 text-center">
		<ArtistAvatar name={data.name} size="min(9rem, 40vw)" />
		<p class="mt-4 text-sm text-muted">Publisher</p>
		<h1 class="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight text-balance">
			{data.name}
		</h1>
		<p class="mt-1 text-sm text-muted">
			{plural(data.shows.length, 'podcast')} you follow
		</p>
	</div>
	<PodcastGrid shows={data.shows} empty="You don't follow any podcasts from {data.name}." />
</div>
