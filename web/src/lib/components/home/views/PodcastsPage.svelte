<!--
  @component
  Home → Podcasts: the podcasts the user follows, from the saved account
  data. Only loaded when this view is first opened; pull to refresh re-fetches.
-->
<script lang="ts">
	import PodcastGrid from '#lib/components/podcast/PodcastGrid.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { followedPodcasts } from '#lib/library/account.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';

	loadOnMount(followedPodcasts);

	const shows = $derived([...followedPodcasts.items].sort((a, b) => a.name.localeCompare(b.name)));
</script>

<PullToRefresh onrefresh={() => followedPodcasts.refresh()}>
	<main class="min-h-[70dvh] pt-3">
		{#if followedPodcasts.loaded}
			<PodcastGrid {shows} empty="Podcasts you follow on Spotify will show up here." />
		{/if}
		<CollectionStatus collections={[followedPodcasts]} />
	</main>
</PullToRefresh>
