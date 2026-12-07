<!--
  @component
  Larger card for horizontal shelves and grids: big cover (vinyl, sleeve or
  avatar; or custom `art`), title, subtitle. Renders as a link with `href`, otherwise as a button with
  `onclick`. `fill` stretches it to its grid cell instead of a shelf's width.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArtistAvatar from '#lib/components/artist/ArtistAvatar.svelte';
	import RecordSleeve from '#lib/components/vinyl/RecordSleeve.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import type { Cover } from './cover';

	interface Props {
		title: string;
		subtitle?: string;
		seed?: string;
		href?: string;
		onclick?: () => void;
		spinning?: boolean;
		fill?: boolean;
		/** Songs are vinyl (default); playlists and albums a sleeve; artists an avatar. */
		cover?: Cover;
		/** Sleeve color picked by the user (see SLEEVE_TONES). */
		tone?: number | null;
		/** Replaces the cover (e.g. a podcast cover). */
		art?: Snippet;
		/** Show the title under the cover. Off when the art already shows it. */
		caption?: boolean;
	}

	let {
		title,
		subtitle,
		seed = title,
		href,
		onclick,
		spinning = false,
		fill = false,
		cover = 'vinyl',
		tone = null,
		art,
		caption = true
	}: Props = $props();
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	{href}
	type={href ? undefined : 'button'}
	role={href ? undefined : 'button'}
	class={[
		'flex min-w-0 shrink-0 pressable snap-start flex-col gap-2 text-left',
		fill ? 'w-full' : 'w-36'
	]}
	{onclick}
>
	{#if art}
		{@render art()}
	{:else if cover === 'sleeve'}
		<RecordSleeve {seed} {tone} size="100%" {title} />
	{:else if cover === 'avatar'}
		<span class="grid aspect-square w-full place-items-center p-1.5">
			<ArtistAvatar name={seed} size="100%" />
		</span>
	{:else}
		<span class="grid aspect-square w-full place-items-center rounded-card bg-surface/60 p-2.5">
			<Vinyl {seed} size="100%" {spinning} label={title} />
		</span>
	{/if}
	{#if caption}
		<span class={['truncate text-[13px] font-semibold', cover === 'avatar' && 'text-center']}>
			{title}
		</span>
	{:else}
		<span class="sr-only">{title}</span>
	{/if}
	{#if subtitle}
		<span class={['-mt-1.5 line-clamp-2 text-xs text-muted', cover === 'avatar' && 'text-center']}>
			{subtitle}
		</span>
	{/if}
</svelte:element>
