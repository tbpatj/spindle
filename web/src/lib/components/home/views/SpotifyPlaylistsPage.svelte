<!--
  @component
  Home → Playlists: Yours and Saved split the saved playlist list; Linked
  shows the playlists added by link. Pull to refresh re-fetches the list.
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
		filter = kind === 'link' ? 'linked' : 'yours';
		savePlaylistFilter(filter);
	}
</script>

<PullToRefresh onrefresh={() => playlists.refresh()}>
	<main class="min-h-[70dvh] pt-1">
		<PlaylistFilterChips bind:filter onadd={() => (adding = true)} />
		{#if filter === 'yours'}
			<PlaylistSections playlists={shown} />
		{:else if filter === 'saved'}
			{#if shown.length}
				<PlaylistSections playlists={shown} liked={false} title="Saved playlists" />
			{:else if playlists.loaded}
				<p class="px-4 py-8 text-center text-sm text-muted">
					Playlists you save in Spotify show up here. Spotify's own mixes don't; add those under
					Linked.
				</p>
			{/if}
		{:else if linkPins.items.length}
			<PlaylistSections
				playlists={[]}
				pins={linkPins.items}
				liked={false}
				title="Linked playlists"
			/>
		{:else}
			<div class="flex flex-col items-center gap-3 px-6 py-8 text-center">
				<p class="text-sm text-muted">
					Paste a Spotify playlist link, like one of your mixes, and it plays from here.
				</p>
				<button
					type="button"
					class="h-10 pressable rounded-full bg-primary px-5 text-sm font-semibold text-on-primary"
					onclick={() => (adding = true)}
				>
					Add a link
				</button>
			</div>
		{/if}
		<CollectionStatus collections={[playlists]} />
	</main>
</PullToRefresh>

<AddPlaylistSheet open={adding} onclose={() => (adding = false)} onadded={added} />
