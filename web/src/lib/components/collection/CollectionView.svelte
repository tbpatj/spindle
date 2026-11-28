<!--
  @component
  Shared layout for Liked Songs and playlists: ambience backdrop, top bar,
  header, actions and the track list. Pages only supply data.
-->
<script lang="ts">
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import TrackList from '#lib/components/media/TrackList.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import type { Paginator } from '#lib/library/paginator.svelte.ts';
	import { isPlayingFrom } from '#lib/player/queue.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import type { PlaySource, Track } from '#lib/spotify/types.ts';
	import { longDuration, plural } from '#lib/utils/format.ts';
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
	}

	let {
		title,
		seed,
		tracks,
		source,
		kind = 'Playlist',
		description,
		owner,
		showLiked
	}: Props = $props();

	let scrollY = $state(0);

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
	<CollectionHeader
		{kind}
		{title}
		{seed}
		{description}
		{owner}
		spinning={isPlayingFrom(source) && player.isPlaying}
	/>
	<CollectionActions {source} {meta} />
	<div class="mt-2">
		<TrackList
			tracks={tracks.items}
			{source}
			{showLiked}
			loading={tracks.loading}
			onmore={tracks.done ? undefined : () => tracks.more()}
		/>
		{#if tracks.error}
			<p class="px-4 py-6 text-center text-sm text-danger">{tracks.error}</p>
		{/if}
	</div>
</div>
