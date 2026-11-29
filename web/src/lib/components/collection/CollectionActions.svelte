<!--
  @component
  Meta line, then an optional leading slot (search, follow…), shuffle toggle and play/pause.
-->
<script lang="ts">
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import type { Snippet } from 'svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import PlayButton from '#lib/components/ui/PlayButton.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { isPlayingFrom, startFrom } from '#lib/player/queue.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { source, meta, leading }: { source: PlaySource; meta?: string; leading?: Snippet } =
		$props();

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
	{#if meta}<p class="mb-2 text-sm font-medium text-text/90">{meta}</p>{/if}
	<div class="flex items-center gap-2">
		<div class="min-w-0 flex-1">{@render leading?.()}</div>
		<IconButton
			icon={Shuffle}
			label={shuffle ? 'Shuffle on' : 'Shuffle off'}
			active={shuffle}
			onclick={() => (shuffle = !shuffle)}
		/>
		<PlayButton {playing} size="lg" onclick={play} disabled={!source.tracks.length} />
	</div>
</div>
