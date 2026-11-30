<!--
  A followed podcast: ambience banner with the title and a play button,
  the description, who publishes it, then episodes newest first.
-->
<script lang="ts">
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import AmbienceHero from '#lib/components/media/AmbienceHero.svelte';
	import EpisodeList from '#lib/components/podcast/EpisodeList.svelte';
	import PodcastPlayButton from '#lib/components/podcast/PodcastPlayButton.svelte';
	import PublisherRow from '#lib/components/podcast/PublisherRow.svelte';
	import ExpandableText from '#lib/components/ui/ExpandableText.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { getShowEpisodes } from '#lib/spotify/podcasts.ts';
	import { plural } from '#lib/utils/format.ts';

	let { data } = $props();

	let scrollY = $state(0);

	const show = $derived(data.show);
	const episodes = $derived(
		new Paginator((offset) => getShowEpisodes(data.show, offset), data.firstEpisodes)
	);
</script>

<svelte:head><title>{show.name} · Spindle</title></svelte:head>
<svelte:window bind:scrollY />

<div class="ambience min-h-dvh" style={ambienceVars(show.name)}>
	<TopBar title={show.name} solid={scrollY > 220} />
	<AmbienceHero name={show.name} eyebrow="Podcast">
		{#snippet action()}
			<PodcastPlayButton {show} episodes={episodes.items} />
		{/snippet}
	</AmbienceHero>

	{#if show.description}
		<div class="pt-4"><ExpandableText text={show.description} /></div>
	{/if}

	{#if show.publisher}
		<div class="mt-4"><PublisherRow name={show.publisher} /></div>
	{/if}

	<section class="mt-6">
		<h2 class="px-4 pb-2 text-xl font-bold tracking-tight">
			Episodes
			{#if show.totalEpisodes}
				<span class="ml-1 text-sm font-medium text-muted">
					{plural(show.totalEpisodes, 'episode')}
				</span>
			{/if}
		</h2>
		<EpisodeList {show} {episodes} />
	</section>
</div>
