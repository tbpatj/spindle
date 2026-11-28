<!--
  @component
  A song row: MediaRow + now-playing glyph, explicit/queued badges,
  liked heart (in non-Liked playlists) and the "more" action.
-->
<script lang="ts">
	import AudioLines from '@lucide/svelte/icons/audio-lines';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Heart from '@lucide/svelte/icons/heart';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { liked } from '#lib/library/liked.svelte.ts';
	import type { Track } from '#lib/spotify/types.ts';
	import { artistNames } from '#lib/utils/format.ts';
	import MediaRow from './MediaRow.svelte';

	interface Props {
		track: Track;
		current?: boolean;
		playing?: boolean;
		queued?: boolean;
		showLiked?: boolean;
		onplay?: (track: Track) => void;
		onmore?: (track: Track) => void;
	}

	let {
		track,
		current = false,
		playing = false,
		queued = false,
		showLiked = false,
		onplay,
		onmore
	}: Props = $props();

	const isLiked = $derived(showLiked && liked.get(track.uri));
</script>

<MediaRow
	title={track.name}
	highlight={current}
	spinning={current && playing}
	onclick={() => onplay?.(track)}
>
	{#snippet lead()}
		{#if current}<AudioLines size={15} class="shrink-0" />{/if}
	{/snippet}
	{#snippet subtitle()}
		{#if track.explicit}
			<span class="rounded-sm bg-muted/30 px-1 text-[10px] leading-4 text-text/80">E</span>
		{/if}
		{#if queued}<span class="text-primary">Queued ·</span>{/if}
		<span class="truncate">{artistNames(track.artists)}</span>
	{/snippet}
	{#snippet trailing()}
		{#if isLiked}
			<Heart size={16} class="shrink-0 text-primary" fill="currentColor" aria-label="Liked" />
		{/if}
		<IconButton
			icon={Ellipsis}
			label="More options for {track.name}"
			size="sm"
			class="text-muted!"
			onclick={() => onmore?.(track)}
		/>
	{/snippet}
</MediaRow>
