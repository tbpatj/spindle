<!--
  @component
  Home → All: playlists, recently played, and followed artists with their
  new releases, all from the saved account data. Pull to refresh re-fetches
  everything this view shows.
-->
<script lang="ts">
	import FollowingShelf from '#lib/components/home/FollowingShelf.svelte';
	import RecentShelf from '#lib/components/home/RecentShelf.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { followedArtists, newReleases, playlists, recentlyPlayed } from '#lib/library/account.ts';
	import { linkPins } from '#lib/library/link-pins.svelte.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';
	import PlaylistSections from './PlaylistSections.svelte';

	const collections = [playlists, recentlyPlayed, followedArtists, newReleases];
	loadOnMount(...collections);

	function refresh() {
		return Promise.all([
			playlists.refresh(),
			recentlyPlayed.refresh(),
			followedArtists.refresh().then(() => newReleases.refresh())
		]);
	}
</script>

<PullToRefresh onrefresh={refresh}>
	<main class="min-h-[70dvh] pt-1">
		<PlaylistSections playlists={playlists.items} pins={linkPins.items} />
		<RecentShelf tracks={recentlyPlayed.items} />
		<FollowingShelf artists={followedArtists.items} releases={newReleases.items} />
		<CollectionStatus {collections} />
	</main>
</PullToRefresh>
