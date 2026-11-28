<!--
  @component
  Larger card for horizontal shelves: big vinyl, title, subtitle.
  Renders as a link with `href`, otherwise as a button with `onclick`.
-->
<script lang="ts">
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		seed?: string;
		href?: string;
		onclick?: () => void;
		spinning?: boolean;
	}

	let { title, subtitle, seed = title, href, onclick, spinning = false }: Props = $props();
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	{href}
	type={href ? undefined : 'button'}
	role={href ? undefined : 'button'}
	class="flex w-36 shrink-0 pressable snap-start flex-col gap-2 text-left"
	{onclick}
>
	<span class="grid aspect-square w-full place-items-center rounded-card bg-surface/60 p-2.5">
		<Vinyl {seed} size="100%" {spinning} label={title} />
	</span>
	<span class="truncate text-[13px] font-semibold">{title}</span>
	{#if subtitle}
		<span class="-mt-1.5 line-clamp-2 text-xs text-muted">{subtitle}</span>
	{/if}
</svelte:element>
