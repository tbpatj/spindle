<!--
  @component
  Larger card for horizontal shelves and grids: big vinyl (or custom `art`),
  title, subtitle. Renders as a link with `href`, otherwise as a button with
  `onclick`. `fill` stretches it to its grid cell instead of a shelf's width.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		seed?: string;
		href?: string;
		onclick?: () => void;
		spinning?: boolean;
		fill?: boolean;
		/** Replaces the vinyl (e.g. a podcast cover). */
		art?: Snippet;
	}

	let {
		title,
		subtitle,
		seed = title,
		href,
		onclick,
		spinning = false,
		fill = false,
		art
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
	{:else}
		<span class="grid aspect-square w-full place-items-center rounded-card bg-surface/60 p-2.5">
			<Vinyl {seed} size="100%" {spinning} label={title} />
		</span>
	{/if}
	<span class="truncate text-[13px] font-semibold">{title}</span>
	{#if subtitle}
		<span class="-mt-1.5 line-clamp-2 text-xs text-muted">{subtitle}</span>
	{/if}
</svelte:element>
