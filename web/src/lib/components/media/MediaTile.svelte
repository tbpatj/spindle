<!--
  @component
  Compact two-column tile for the home grid (Liked Songs, playlists).
  A link with `href`; with `onclick` instead it's a button that plays, marked
  with a play icon.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Play from '@lucide/svelte/icons/play';
	import RecordSleeve from '#lib/components/vinyl/RecordSleeve.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import type { Cover } from './cover';

	interface Props {
		title: string;
		href?: string;
		onclick?: () => void;
		seed?: string;
		active?: boolean;
		/** Playlists are sleeves; songs vinyl (default). */
		cover?: Cover;
		/** Sleeve color picked by the user (see SLEEVE_TONES). */
		tone?: number | null;
		art?: Snippet;
	}

	let {
		title,
		href,
		onclick,
		seed = title,
		active = false,
		cover = 'vinyl',
		tone = null,
		art
	}: Props = $props();
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	{href}
	type={href ? undefined : 'button'}
	role={href ? undefined : 'button'}
	class="flex h-14 pressable items-center gap-2.5 overflow-hidden rounded-card bg-surface pr-2 text-left transition-colors hover:bg-surface-hover"
	{onclick}
>
	<span class="grid h-full w-14 shrink-0 place-items-center bg-black/20">
		{#if art}
			{@render art()}
		{:else if cover === 'sleeve'}
			<RecordSleeve {seed} {tone} size="2.9rem" />
		{:else}
			<Vinyl {seed} size="2.75rem" spinning={active} />
		{/if}
	</span>
	<span
		class={[
			'line-clamp-2 min-w-0 flex-1 text-[13px] leading-tight font-semibold',
			active && 'text-primary'
		]}
	>
		{title}
	</span>
	{#if !href}
		<Play size={14} fill="currentColor" class="shrink-0 text-muted" aria-label="Plays now" />
	{/if}
</svelte:element>
