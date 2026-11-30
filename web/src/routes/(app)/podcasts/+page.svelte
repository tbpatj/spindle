<!-- Every podcast the user follows. Only followed shows; there is no podcast search. -->
<script lang="ts">
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import PodcastGrid from '#lib/components/podcast/PodcastGrid.svelte';
	import { plural } from '#lib/utils/format.ts';

	let { data } = $props();

	let scrollY = $state(0);
</script>

<svelte:head><title>Podcasts · Spindle</title></svelte:head>
<svelte:window bind:scrollY />

<div class="min-h-dvh">
	<TopBar title="Podcasts" solid={scrollY > 40} />
	<div class="px-4 pt-2 pb-5">
		<p class="text-sm text-muted">{plural(data.shows.length, 'podcast')} you follow</p>
		<h1 class="text-[1.75rem] leading-tight font-bold tracking-tight">Podcasts</h1>
	</div>
	<PodcastGrid shows={data.shows} empty="Podcasts you follow on Spotify will show up here." />
</div>
