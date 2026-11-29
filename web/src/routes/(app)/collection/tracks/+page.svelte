<!--
  Liked Songs. Everything here is liked, so rows skip the heart, and there is
  no Spotify context URI for this list — playback uses an explicit track list.
-->
<script lang="ts">
	import CollectionView from '#lib/components/collection/CollectionView.svelte';
	import { liked } from '#lib/library/liked.svelte.ts';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { getLikedTracks } from '#lib/spotify/library.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';

	let { data } = $props();

	const tracks = $derived(new Paginator((offset) => getLikedTracks(offset), data.first));
	const source = $derived<PlaySource>({ kind: 'tracks', tracks: tracks.items });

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
/>
