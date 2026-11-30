<!--
  @component
  A list of TrackRows wired to the player: tap-to-play/queue rules, current
  track highlighting, the track action sheet, and infinite scroll.

  Only RENDER_STEP rows are rendered at first (each row's vinyl is costly to
  draw); scrolling near the end renders the next batch. Once every loaded
  track is on screen, `onmore` asks for more from Spotify.
-->
<script lang="ts">
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { trackMenu } from '#lib/components/media/track-menu.svelte.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { tapTrack } from '#lib/player/queue.ts';
	import type { PlaySource, Track } from '#lib/spotify/types.ts';
	import { inView } from '#lib/utils/attachments.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import TrackRow from './TrackRow.svelte';

	interface Props {
		tracks: Track[];
		source: PlaySource;
		showLiked?: boolean;
		loading?: boolean;
		onmore?: () => void;
	}

	let { tracks, source, showLiked = false, loading = false, onmore }: Props = $props();

	const RENDER_STEP = 50;
	let shown = $state(RENDER_STEP);
	/**
	 * Rows keyed by song (plus which repeat of it, for playlists that list a
	 * song twice), not by position: filtering then keeps the rows that stay
	 * instead of rebuilding every row and its vinyl.
	 */
	const rendered = $derived.by(() => {
		const seen = new Map<string, number>();
		return tracks.slice(0, shown).map((track) => {
			const n = seen.get(track.uri) ?? 0;
			seen.set(track.uri, n + 1);
			return { track, key: n ? `${track.uri}#${n}` : track.uri };
		});
	});
	const moreToRender = $derived(shown < tracks.length);

	function more() {
		if (moreToRender) shown += RENDER_STEP;
		else onmore?.();
	}

	const queuedUris = $derived(new Set(player.upNext.map((t) => t.uri)));

	async function play(track: Track) {
		try {
			const result = await tapTrack(track, source);
			if (result === 'queued') toasts.show(`Up next: ${track.name}`);
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

<ul class="flex flex-col">
	{#each rendered as { track, key } (key)}
		<TrackRow
			{track}
			{showLiked}
			current={player.track?.uri === track.uri}
			playing={player.isPlaying}
			queued={queuedUris.has(track.uri)}
			onplay={play}
			onmore={(t) => trackMenu.open(t)}
		/>
	{/each}
</ul>

{#if loading && !moreToRender}
	<Spinner />
{:else if moreToRender || onmore}
	<!-- Recreated after each batch so it fires again if it's still in view. -->
	{#key shown}
		<div {@attach inView(more)} class="h-px"></div>
	{/key}
{/if}
