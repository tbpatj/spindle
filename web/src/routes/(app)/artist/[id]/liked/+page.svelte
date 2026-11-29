<!-- Your Liked Songs by one artist, shown like a playlist. -->
<script lang="ts">
	import CollectionView from '#lib/components/collection/CollectionView.svelte';
	import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import type { PlaySource, Track } from '#lib/spotify/types.ts';

	let { data } = $props();

	const tracks = $derived.by(() => {
		const items = likedSongs.byArtist(data.artist.id);
		const all = { items, total: items.length, offset: 0, fetched: items.length, next: null };
		return new Paginator<Track>(async () => all, all);
	});
	const source = $derived<PlaySource>({ kind: 'tracks', tracks: tracks.items });
</script>

<svelte:head><title>Liked songs by {data.artist.name} · Spindle</title></svelte:head>

<CollectionView
	title="Liked Songs"
	kind={data.artist.name}
	seed={data.artist.name}
	owner={data.artist.name}
	{tracks}
	{source}
	searchable
/>
