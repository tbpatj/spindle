<!--
  @component
  Shared layout for Liked Songs and playlists: ambience backdrop, top bar,
  header, actions and the track list. Pages only supply data.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import TrackList from '#lib/components/media/TrackList.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import type { Paginator } from '#lib/library/paginator.svelte.ts';
	import { isPlayingFrom } from '#lib/player/queue.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import type { PlaySource, Track } from '#lib/spotify/types.ts';
	import { longDuration, plural } from '#lib/utils/format.ts';
	import { filterByWords, queryWords, trackText } from '#lib/utils/text-match.ts';
	import CollectionActions from './CollectionActions.svelte';
	import CollectionHeader from './CollectionHeader.svelte';

	interface Props {
		title: string;
		seed: string;
		tracks: Paginator<Track>;
		source: PlaySource;
		kind?: string;
		description?: string;
		owner?: string;
		showLiked?: boolean;
		/** Show a search field that filters the list (loads every page on first use). */
		searchable?: boolean;
		/** Pull to refresh (fetch this list again). */
		onrefresh?: () => Promise<unknown>;
	}

	let {
		title,
		seed,
		tracks,
		source,
		kind = 'Playlist',
		description,
		owner,
		showLiked,
		searchable = false,
		onrefresh
	}: Props = $props();

	let scrollY = $state(0);
	/** Debounced by SearchField: updates once typing pauses. */
	let query = $state('');

	const terms = $derived(queryWords(query));
	const visible = $derived(filterByWords(tracks.items, terms, trackText));

	// Spotify has no "search my library" endpoint, so fetch the rest to search it all.
	$effect(() => {
		if (terms.length) untrack(() => void tracks.loadAll());
	});

	const meta = $derived.by(() => {
		const loaded = tracks.items;
		if (!loaded.length) return plural(tracks.total, 'song');
		const ms = loaded.reduce((sum, t) => sum + t.durationMs, 0);
		const estimate = tracks.done ? ms : (ms / loaded.length) * tracks.total;
		return `${plural(tracks.total, 'song')} • ${tracks.done ? '' : '≈ '}${longDuration(estimate)}`;
	});
</script>

<svelte:window bind:scrollY />

<div
	class="ambience min-h-dvh bg-[linear-gradient(to_bottom,var(--amb-deep)_0,var(--bg)_28rem)]"
	style={ambienceVars(seed)}
>
	<TopBar {title} solid={scrollY > 260} />
	<PullToRefresh onrefresh={onrefresh ?? (async () => {})} disabled={!onrefresh}>
		<CollectionHeader
			{kind}
			{title}
			{seed}
			{description}
			{owner}
			spinning={isPlayingFrom(source) && player.isPlaying}
		/>
		<CollectionActions {source} {meta}>
			{#snippet leading()}
				{#if searchable}
					<SearchField bind:query label="Search {title}" />
				{/if}
			{/snippet}
		</CollectionActions>
		<div class="mt-2">
			<TrackList
				tracks={visible}
				{source}
				{showLiked}
				loading={tracks.loading}
				onmore={tracks.done || terms.length ? undefined : () => tracks.more()}
			/>
			{#if terms.length && !visible.length && !tracks.loading}
				<p class="px-4 py-8 text-center text-sm text-muted">No songs match “{query.trim()}”.</p>
			{/if}
			{#if tracks.error}
				<p class="px-4 py-6 text-center text-sm text-danger">{tracks.error}</p>
			{/if}
		</div>
	</PullToRefresh>
</div>
