<!--
  @component
  Liked Songs + top playlists grid, then the rest of the playlists as a shelf.
-->
<script lang="ts">
	import QuickGrid from '#lib/components/home/QuickGrid.svelte';
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';
	import { plural } from '#lib/utils/format.ts';

	let { playlists }: { playlists: PlaylistSummary[] } = $props();
</script>

<QuickGrid {playlists} />
{#if playlists.length > 7}
	<Shelf title="Your playlists">
		{#each playlists.slice(7) as p (p.id)}
			<MediaCard
				title={p.name}
				subtitle={plural(p.total, 'song')}
				cover="sleeve"
				href="/playlist/{p.id}"
			/>
		{/each}
	</Shelf>
{/if}
