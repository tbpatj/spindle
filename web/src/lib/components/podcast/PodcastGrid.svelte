<!--
  @component
  Followed podcasts as a two-column grid of cards (three on wider screens).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { latestEpisodes } from '#lib/library/latest-episodes.svelte.ts';
	import type { Show } from '#lib/spotify/types.ts';
	import PodcastCard from './PodcastCard.svelte';

	let { shows, empty = 'No podcasts here.' }: { shows: Show[]; empty?: string } = $props();

	// Saved new/in-progress marks for the cards; never fetches.
	onMount(() => void latestEpisodes.loadSaved());
</script>

{#if shows.length}
	<div class="grid grid-cols-2 gap-x-3.5 gap-y-5 px-4 sm:grid-cols-3">
		{#each shows as show (show.id)}
			<PodcastCard {show} fill />
		{/each}
	</div>
{:else}
	<p class="px-4 py-10 text-center text-sm text-muted">{empty}</p>
{/if}
