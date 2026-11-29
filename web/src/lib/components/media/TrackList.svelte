<!--
  @component
  A list of TrackRows wired to the player: tap-to-play/queue rules, current
  track highlighting, the track action sheet, and infinite scroll.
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
	{#each tracks as track, i (`${i}:${track.uri}`)}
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

{#if loading}
	<Spinner />
{:else if onmore}
	<div {@attach inView(onmore)} class="h-px"></div>
{/if}
