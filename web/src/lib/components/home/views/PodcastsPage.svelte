<!--
  @component
  Home → Podcasts: the podcasts the user follows, from the saved account
  data. Only loaded when this view is first opened; pull to refresh re-fetches
  the list, then re-checks the latest episodes that may have changed (see
  latestEpisodes). The very first visit checks every show once.
-->
<script lang="ts">
	import PodcastGrid from '#lib/components/podcast/PodcastGrid.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { onMount } from 'svelte';
	import { followedPodcasts } from '#lib/library/account.ts';
	import { latestEpisodes } from '#lib/library/latest-episodes.svelte.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';

	loadOnMount(followedPodcasts);
	onMount(() => {
		followedPodcasts
			.load()
			.then((shows) => latestEpisodes.ensure(shows))
			.catch(() => {});
	});

	async function refresh() {
		await followedPodcasts.refresh();
		await latestEpisodes.check(followedPodcasts.items);
	}

	const shows = $derived([...followedPodcasts.items].sort((a, b) => a.name.localeCompare(b.name)));
</script>

<PullToRefresh onrefresh={refresh}>
	<main class="min-h-[70dvh] pt-3">
		{#if followedPodcasts.loaded}
			<PodcastGrid {shows} empty="Podcasts you follow on Spotify will show up here." />
		{/if}
		<CollectionStatus collections={[followedPodcasts]} />
	</main>
</PullToRefresh>
