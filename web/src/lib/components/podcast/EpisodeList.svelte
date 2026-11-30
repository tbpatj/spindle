<!--
  @component
  A podcast's episodes, newest first, loading more as you scroll.
-->
<script lang="ts">
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import type { Paginator } from '#lib/library/paginator.svelte.ts';
	import type { Episode, Show } from '#lib/spotify/types.ts';
	import { inView } from '#lib/utils/attachments.ts';
	import EpisodeRow from './EpisodeRow.svelte';

	let { show, episodes }: { show: Show; episodes: Paginator<Episode> } = $props();
</script>

<ul>
	{#each episodes.items as episode (episode.id)}
		<EpisodeRow {episode} {show} />
	{/each}
</ul>

{#if episodes.loading}
	<Spinner />
{:else if episodes.error}
	<p class="px-4 py-6 text-center text-sm text-danger">
		Couldn't load episodes. {episodes.error}
	</p>
{:else if !episodes.done}
	<div {@attach inView(() => episodes.more())} class="h-px"></div>
{:else if !episodes.items.length}
	<p class="px-4 py-10 text-center text-sm text-muted">No episodes yet.</p>
{/if}
