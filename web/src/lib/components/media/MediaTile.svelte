<!--
  @component
  Compact two-column tile for the home grid (Liked Songs, playlists).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';

	interface Props {
		title: string;
		href: string;
		seed?: string;
		active?: boolean;
		art?: Snippet;
	}

	let { title, href, seed = title, active = false, art }: Props = $props();
</script>

<a
	{href}
	class="flex h-14 pressable items-center gap-2.5 overflow-hidden rounded-card bg-surface pr-2 transition-colors hover:bg-surface-hover"
>
	<span class="grid h-full w-14 shrink-0 place-items-center bg-black/20">
		{#if art}
			{@render art()}
		{:else}
			<Vinyl {seed} size="2.75rem" spinning={active} />
		{/if}
	</span>
	<span class={['line-clamp-2 text-[13px] leading-tight font-semibold', active && 'text-primary']}>
		{title}
	</span>
</a>
