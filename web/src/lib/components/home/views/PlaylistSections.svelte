<!--
  @component
  Liked Songs + top playlists grid, then the rest of the playlists as a shelf.
  Playlists made by Spotify play when tapped (their songs can't be listed).
-->
<script lang="ts">
	import QuickGrid from '#lib/components/home/QuickGrid.svelte';
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import { isSpotifyOwned } from '#lib/library/owner.ts';
	import { startFrom } from '#lib/player/queue.ts';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';
	import { plural } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	interface Props {
		playlists: PlaylistSummary[];
		/** Lead the grid with Liked Songs. */
		liked?: boolean;
		title?: string;
	}

	let { playlists, liked = true, title = 'Your playlists' }: Props = $props();

	const gridSize = $derived(liked ? 7 : 8);

	function play(uri: string) {
		startFrom({ kind: 'context', uri, tracks: [] }, { shuffle: false }).catch((e) =>
			toasts.error(e)
		);
	}
</script>

<QuickGrid playlists={playlists.slice(0, gridSize)} {liked} />
{#if playlists.length > gridSize}
	<Shelf {title}>
		{#each playlists.slice(gridSize) as p (p.id)}
			{#if isSpotifyOwned(p)}
				<MediaCard
					title={p.name}
					subtitle="By Spotify · tap to play"
					cover="sleeve"
					onclick={() => play(p.uri)}
				/>
			{:else}
				<MediaCard
					title={p.name}
					subtitle={plural(p.total, 'song')}
					cover="sleeve"
					href="/playlist/{p.id}"
				/>
			{/if}
		{/each}
	</Shelf>
{/if}
