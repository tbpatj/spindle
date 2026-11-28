<!--
  @component
  The big circular play/pause control. `primary` (theme color) is used on
  collection pages; `light` is the cream disc used in the full-screen player.
-->
<script lang="ts">
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		playing: boolean;
		size?: 'md' | 'lg' | 'xl';
		variant?: 'primary' | 'light';
	}

	let {
		playing,
		size = 'md',
		variant = 'primary',
		class: className = '',
		...rest
	}: Props = $props();

	const dims = { md: 'size-12', lg: 'size-14', xl: 'size-18' };
	const iconPx = { md: 22, lg: 26, xl: 32 };
</script>

<button
	type="button"
	aria-label={playing ? 'Pause' : 'Play'}
	class={[
		'grid shrink-0 pressable place-items-center rounded-full shadow-lg shadow-black/30',
		variant === 'primary' ? 'bg-primary text-on-primary' : 'bg-text text-bg',
		dims[size],
		className
	]}
	{...rest}
>
	{#if playing}
		<Pause size={iconPx[size]} fill="currentColor" strokeWidth={0} />
	{:else}
		<Play size={iconPx[size]} fill="currentColor" strokeWidth={0} class="translate-x-[2px]" />
	{/if}
</button>
