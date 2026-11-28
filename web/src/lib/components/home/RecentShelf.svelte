<!--
  @component
  "Jump back in": recently played songs as cards (tap = play/queue rules).
-->
<script lang="ts">
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { tapTrack } from '#lib/player/queue.ts';
	import type { Track } from '#lib/spotify/types.ts';
	import { artistNames } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { tracks }: { tracks: Track[] } = $props();

	async function play(track: Track) {
		try {
			const result = await tapTrack(track, { kind: 'tracks', tracks });
			if (result === 'queued') toasts.show(`Up next: ${track.name}`);
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

{#if tracks.length}
	<Shelf title="Jump back in">
		{#each tracks as t (t.id)}
			<MediaCard
				title={t.name}
				subtitle={artistNames(t.artists)}
				spinning={player.isPlaying && player.track?.uri === t.uri}
				onclick={() => play(t)}
			/>
		{/each}
	</Shelf>
{/if}
