<!--
  A playlist. Rows show a heart for songs that are also in Liked Songs.
-->
<script lang="ts">
	import CollectionView from '#lib/components/collection/CollectionView.svelte';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { getPlaylistTracks } from '#lib/spotify/playlists.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';

	let { data } = $props();

	const tracks = $derived(
		new Paginator((offset) => getPlaylistTracks(data.playlist.id, offset), data.first)
	);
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
