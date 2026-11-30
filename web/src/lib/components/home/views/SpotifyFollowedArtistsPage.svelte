<!--
  @component
  Home → Artists: followed artists and their new releases, from the saved
  account data. Pull to refresh re-fetches both.
-->
<script lang="ts">
	import FollowingShelf from '#lib/components/home/FollowingShelf.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { followedArtists, newReleases } from '#lib/library/account.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';

	const collections = [followedArtists, newReleases];
	loadOnMount(...collections);
</script>

<PullToRefresh onrefresh={() => followedArtists.refresh().then(() => newReleases.refresh())}>
	<main class="min-h-[70dvh] pt-1">
		<FollowingShelf artists={followedArtists.items} releases={newReleases.items} />
		{#if followedArtists.loaded && !followedArtists.items.length}
			<p class="px-4 py-10 text-center text-sm text-muted">
				Artists you follow on Spotify will show up here.
			</p>
		{/if}
		<CollectionStatus {collections} />
	</main>
</PullToRefresh>
