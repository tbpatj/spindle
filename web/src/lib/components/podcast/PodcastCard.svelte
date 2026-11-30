<!--
  @component
  A followed podcast as a card: cover rectangle, name, publisher. Links to
  the podcast page. `fill` for grids, default width for shelves.
-->
<script lang="ts">
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import type { Show } from '#lib/spotify/types.ts';
	import PodcastCover from './PodcastCover.svelte';

	let { show, fill = false }: { show: Show; fill?: boolean } = $props();
</script>

<MediaCard title={show.name} subtitle={show.publisher} href="/podcast/{show.id}" {fill}>
	{#snippet art()}
		<PodcastCover name={show.name} titled active={player.contextUri === show.uri} />
	{/snippet}
</MediaCard>
