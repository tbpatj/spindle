<!--
  @component
  Home → Playlists: the saved playlist list, split into the user's own
  playlists and the ones they saved. Pull to refresh re-fetches it.
-->
<script lang="ts">
	import { page } from '$app/state';
	import PlaylistFilterChips from '#lib/components/home/PlaylistFilterChips.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { playlists } from '#lib/library/account.ts';
	import { filterPlaylists, savedPlaylistFilter } from '#lib/library/playlist-filter.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';
	import PlaylistSections from './PlaylistSections.svelte';

	loadOnMount(playlists);

	let filter = $state(savedPlaylistFilter());
	const shown = $derived(filterPlaylists(playlists.items, filter, page.data.me?.id ?? ''));
</script>

<PullToRefresh onrefresh={() => playlists.refresh()}>
	<main class="min-h-[70dvh] pt-1">
		<PlaylistFilterChips bind:filter />
		{#if filter === 'yours'}
			<PlaylistSections playlists={shown} />
		{:else if shown.length}
			<PlaylistSections playlists={shown} liked={false} title="Saved playlists" />
		{:else if playlists.items.length}
			<p class="px-4 py-8 text-center text-sm text-muted">
				Playlists you save in Spotify show up here.
			</p>
		{/if}
		<CollectionStatus collections={[playlists]} />
	</main>
</PullToRefresh>
