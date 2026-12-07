<!--
  @component
  A followed podcast as a card: just the cover rectangle, which already shows
  the name (no caption or publisher line underneath). Links to the podcast page. The cover marks a new or half-heard latest episode,
  from what latestEpisodes has saved (reading it never fetches). `fill` for grids, default width for shelves.
-->
<script lang="ts">
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { latestEpisodes } from '#lib/library/latest-episodes.svelte.ts';
	import type { Show } from '#lib/spotify/types.ts';
	import PodcastCover from './PodcastCover.svelte';

	let { show, fill = false }: { show: Show; fill?: boolean } = $props();

	const progress = $derived(latestEpisodes.progress(show.id));
	const note = $derived(
		progress?.state === 'new'
			? 'New episode'
			: progress?.state === 'started'
				? 'Latest episode in progress'
				: ''
	);
</script>

<MediaCard title={show.name} caption={false} href="/podcast/{show.id}" {fill}>
	{#snippet art()}
		<PodcastCover name={show.name} titled active={player.contextUri === show.uri} {progress} />
		{#if note}<span class="sr-only">{note}</span>{/if}
	{/snippet}
</MediaCard>
