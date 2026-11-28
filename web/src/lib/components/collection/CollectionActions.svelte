<!--
  @component
  Meta line + shuffle toggle + play/pause for a collection.
-->
<script lang="ts">
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import PlayButton from '#lib/components/ui/PlayButton.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { isPlayingFrom, startFrom } from '#lib/player/queue.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { source, meta }: { source: PlaySource; meta: string } = $props();

	let shuffle = $state(true);
	const active = $derived(isPlayingFrom(source));
	const playing = $derived(active && player.isPlaying);

	async function play() {
		try {
			if (active) await player.toggle();
			else await startFrom(source, { shuffle });
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

<div class="px-4 pt-5">
	<p class="text-sm font-medium text-text/90">{meta}</p>
	<div class="mt-2 flex items-center gap-1">
		<IconButton
			icon={Shuffle}
			label={shuffle ? 'Shuffle on' : 'Shuffle off'}
			active={shuffle}
			class="-ml-2"
			onclick={() => (shuffle = !shuffle)}
		/>
		<span class="flex-1"></span>
		<PlayButton {playing} size="lg" onclick={play} disabled={!source.tracks.length} />
	</div>
</div>
