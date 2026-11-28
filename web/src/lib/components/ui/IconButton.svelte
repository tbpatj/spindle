<!--
  @component
  Round, borderless icon button — the base for every icon action
  (back, more, shuffle, skip, like...).
-->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import type { IconComponent } from './icon';

	interface Props extends HTMLButtonAttributes {
		icon: IconComponent;
		label: string;
		size?: 'sm' | 'md' | 'lg';
		active?: boolean;
		filled?: boolean;
	}

	let {
		icon: Icon,
		label,
		size = 'md',
		active = false,
		filled = false,
		class: className = '',
		...rest
	}: Props = $props();

	const dims = { sm: 'size-8', md: 'size-10', lg: 'size-12' };
	const iconPx = { sm: 18, md: 22, lg: 28 };
</script>

<button
	type="button"
	aria-label={label}
	title={label}
	class={[
		'relative grid shrink-0 pressable place-items-center rounded-full transition-colors',
		'disabled:opacity-40 disabled:active:scale-100',
		active ? 'text-primary' : 'text-text hover:text-text/80',
		dims[size],
		className
	]}
	{...rest}
>
	<Icon size={iconPx[size]} strokeWidth={2} fill={filled ? 'currentColor' : 'none'} />
	{#if active}
		<span class="absolute bottom-0.5 size-1 rounded-full bg-primary"></span>
	{/if}
</button>
