<!--
  @component
  Home → Playlists: the saved playlist list, split into the user's own
  playlists and the ones they saved (plus playlists added by link). Pull to
  refresh re-fetches the list.
-->
<script lang="ts">
	import { page } from '$app/state';
	import AddPlaylistSheet from '#lib/components/home/AddPlaylistSheet.svelte';
	import PlaylistFilterChips from '#lib/components/home/PlaylistFilterChips.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { playlists } from '#lib/library/account.ts';
	import { linkPins } from '#lib/library/link-pins.svelte.ts';
	import {
		filterPlaylists,
		savePlaylistFilter,
		savedPlaylistFilter
	} from '#lib/library/playlist-filter.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';
	import PlaylistSections from './PlaylistSections.svelte';

	loadOnMount(playlists);

	let filter = $state(savedPlaylistFilter());
	let adding = $state(false);
	const shown = $derived(filterPlaylists(playlists.items, filter, page.data.me?.id ?? ''));

	function added(kind: 'link' | 'new') {
		filter = kind === 'link' ? 'saved' : 'yours';
		savePlaylistFilter(filter);
	}
</script>

<PullToRefresh onrefresh={() => playlists.refresh()}>
	<main class="min-h-[70dvh] pt-1">
		<PlaylistFilterChips bind:filter onadd={() => (adding = true)} />
		{#if filter === 'yours'}
			<PlaylistSections playlists={shown} />
		{:else if shown.length || linkPins.items.length}
			<PlaylistSections
				playlists={shown}
				pins={linkPins.items}
				liked={false}
				title="Saved playlists"
			/>
		{:else if playlists.loaded}
			<p class="px-4 py-8 text-center text-sm text-muted">
				Playlists you save in Spotify show up here. For Spotify's own mixes, tap Add playlist and
				paste the mix's link.
			</p>
		{/if}
		<CollectionStatus collections={[playlists]} />
	</main>
</PullToRefresh>

<AddPlaylistSheet open={adding} onclose={() => (adding = false)} onadded={added} />
