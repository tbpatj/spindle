<!--
  @component
  Liked Songs + top playlists grid, then the rest of the playlists as a shelf.
  Playlists made by Spotify and ones added by link play when tapped (their
  songs can't be listed).
-->
<script lang="ts">
	import QuickGrid from '#lib/components/home/QuickGrid.svelte';
	import { playlistTiles } from '#lib/components/home/playlist-tiles.ts';
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import type { LinkPin } from '#lib/library/link-pins.svelte.ts';
	import { startFrom } from '#lib/player/queue.ts';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	interface Props {
		playlists: PlaylistSummary[];
		/** Playlists added by link, shown first. */
		pins?: LinkPin[];
		/** Lead the grid with Liked Songs. */
		liked?: boolean;
		title?: string;
	}

	let { playlists, pins = [], liked = true, title = 'Your playlists' }: Props = $props();

	const tiles = $derived(playlistTiles(playlists, pins));
	const gridSize = $derived(liked ? 7 : 8);

	function play(uri: string) {
		startFrom({ kind: 'context', uri, tracks: [] }, { shuffle: false }).catch((e) =>
			toasts.error(e)
		);
	}
</script>

<QuickGrid tiles={tiles.slice(0, gridSize)} {liked} onplay={play} />
{#if tiles.length > gridSize}
	<Shelf {title}>
		{#each tiles.slice(gridSize) as t (t.id)}
			<MediaCard
				title={t.title}
				subtitle={t.subtitle}
				cover="sleeve"
				tone={t.tone}
				href={t.href}
				onclick={t.href ? undefined : () => play(t.uri)}
			/>
		{/each}
	</Shelf>
{/if}
