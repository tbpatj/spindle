<!--
  Liked Songs. Everything here is liked, so rows skip the heart, and there is
  no Spotify context URI for this list — playback uses an explicit track list.

  Served from the device when saved (see liked-songs.svelte.ts). The first
  time, pages load from Spotify as you scroll while the rest are fetched in
  the background and saved for next time.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import CollectionView from '#lib/components/collection/CollectionView.svelte';
	import { liked } from '#lib/library/liked.svelte.ts';
	import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { getLikedTracks } from '#lib/spotify/library.ts';
	import type { PlaySource, Track } from '#lib/spotify/types.ts';

	let { data } = $props();

	const tracks = $derived.by(() => {
		if (likedSongs.loaded) {
			const items = likedSongs.items.filter((t) => liked.peek(t.uri) !== false);
			const all = { items, total: items.length, offset: 0, fetched: items.length, next: null };
			return new Paginator<Track>(async () => all, all);
		}
		return new Paginator((offset) => getLikedTracks(offset), data.first ?? undefined);
	});
	const source = $derived<PlaySource>({ kind: 'tracks', tracks: tracks.items });

	// First visit on this device: fetch the rest and save the whole library.
	$effect(() => {
		if (likedSongs.loaded) return;
		const t = tracks;
		untrack(async () => {
			await t.loadAll();
			if (!t.error) likedSongs.adopt($state.snapshot(t.items), t.total);
		});
	});

	$effect(() =>
		liked.seed(
			tracks.items.map((t) => t.uri),
			true
		)
	);
</script>

<svelte:head><title>Liked Songs · Spindle</title></svelte:head>

<CollectionView
	title="Liked Songs"
	seed="Liked Songs"
	owner={data.me.name}
	{tracks}
	{source}
	searchable
	onrefresh={() => (likedSongs.loaded ? likedSongs.refresh() : Promise.resolve())}
/>
