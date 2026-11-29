<!--
  A playlist. Rows show a heart for songs that are also in Liked Songs.
  The user's own playlists come from the device when unchanged; otherwise
  every page is fetched in the background and saved for next time.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import CollectionView from '#lib/components/collection/CollectionView.svelte';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { saveTracks } from '#lib/library/playlist-cache.ts';
	import { getPlaylistTracks } from '#lib/spotify/playlists.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';

	let { data } = $props();

	const tracks = $derived(
		new Paginator((offset) => getPlaylistTracks(data.playlist.id, offset), data.first)
	);

	$effect(() => {
		if (!data.mine || data.fromDevice) return;
		const [t, playlist] = [tracks, data.playlist];
		untrack(async () => {
			await t.loadAll();
			if (!t.error) await saveTracks(playlist, $state.snapshot(t.items), t.total);
		});
	});

	const source = $derived<PlaySource>({
		kind: 'context',
		uri: data.playlist.uri,
		tracks: tracks.items
	});
</script>

<svelte:head><title>{data.playlist.name} · Spindle</title></svelte:head>

<CollectionView
	title={data.playlist.name}
	seed={data.playlist.name}
	description={data.playlist.description}
	owner={data.playlist.ownerName}
	{tracks}
	{source}
	showLiked
/>
