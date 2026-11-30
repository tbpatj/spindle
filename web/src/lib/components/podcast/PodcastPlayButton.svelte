<!--
  @component
  Play/pause for a whole podcast: starts the show from its newest episode,
  in order (never shuffled), or toggles it if it's already playing.
-->
<script lang="ts">
	import PlayButton from '#lib/components/ui/PlayButton.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { isPlayingFrom, startFrom } from '#lib/player/queue.ts';
	import type { Episode, PlaySource, Show } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { show, episodes }: { show: Show; episodes: Episode[] } = $props();

	const source = $derived<PlaySource>({ kind: 'context', uri: show.uri, tracks: episodes });
	const active = $derived(isPlayingFrom(source));

	async function play() {
		try {
			if (active) await player.toggle();
			else await startFrom(source, { shuffle: false });
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

<PlayButton
	playing={active && player.isPlaying}
	size="lg"
	onclick={play}
	disabled={!episodes.length}
/>
