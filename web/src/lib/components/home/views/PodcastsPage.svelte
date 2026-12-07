<!--
  @component
  Home → Podcasts: the podcasts the user follows, from the saved account
  data. Only loaded when this view is first opened; pull to refresh re-fetches
  the list, then re-checks the latest episodes that may have changed (see
  latestEpisodes). The very first visit checks every show once. Sorting
  (Recent by default) uses only saved data.
-->
<script lang="ts">
	import PodcastGrid from '#lib/components/podcast/PodcastGrid.svelte';
	import PodcastOrderChips from '#lib/components/podcast/PodcastOrderChips.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { onDestroy, onMount } from 'svelte';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { waitText } from '#lib/spotify/rate-limit.svelte.ts';
	import { followedPodcasts } from '#lib/library/account.ts';
	import { latestEpisodes } from '#lib/library/latest-episodes.svelte.ts';
	import { savedPodcastOrder, sortShows } from '#lib/library/podcast-order.ts';
	import { podcastPlays } from '#lib/library/podcast-plays.svelte.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';

	loadOnMount(followedPodcasts);
	onMount(() => {
		void podcastPlays.loadSaved();
		followedPodcasts
			.load()
			.then((shows) => latestEpisodes.ensure(shows))
			.catch(() => {});
	});

	// A backfill waiting out a rate limit only resumes while this view is open.
	onDestroy(() => latestEpisodes.stopBackfill());

	async function refresh() {
		await followedPodcasts.refresh();
		await latestEpisodes.check(followedPodcasts.items);
		// New follows (or shows the backfill hasn't reached) get their dates too.
		void latestEpisodes.ensure(followedPodcasts.items);
	}

	const backfill = $derived(latestEpisodes.backfill);
	const waiting = $derived(backfill && backfill.resumeAt ? backfill.resumeAt - clock.now : 0);

	let order = $state(savedPodcastOrder());
	// Re-sorts when saved dates or plays arrive (both are reactive state).
	const shows = $derived(sortShows(followedPodcasts.items, order));
</script>

<PullToRefresh onrefresh={refresh}>
	<main class="min-h-[70dvh] pt-3">
		{#if followedPodcasts.loaded}
			<PodcastOrderChips bind:order />
			{#if backfill && order === 'recent'}
				<p class="-mt-2 px-4 pb-3 text-xs text-muted" role="status">
					{#if waiting > 0}
						Spotify asked Spindle to slow down. Getting dates for {backfill.left} more
						{backfill.left === 1 ? 'podcast' : 'podcasts'} in {waitText(waiting)}; they're at the
						end until then.
					{:else}
						Getting latest episode dates for {backfill.left}
						{backfill.left === 1 ? 'podcast' : 'podcasts'}…
					{/if}
				</p>
			{/if}
			<PodcastGrid {shows} empty="Podcasts you follow on Spotify will show up here." />
		{/if}
		<CollectionStatus collections={[followedPodcasts]} />
	</main>
</PullToRefresh>
