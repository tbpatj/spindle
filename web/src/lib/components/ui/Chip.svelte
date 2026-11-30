<!--
  @component
  Pill-shaped filter chip (home page "All / Playlists / Artists"). With
  `href` it's a link that looks the same (home's "Podcasts").
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		selected?: boolean;
		href?: string;
		onclick?: () => void;
		children: Snippet;
	}

	let { selected = false, href, onclick, children }: Props = $props();
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	{href}
	type={href ? undefined : 'button'}
	role={href ? undefined : 'button'}
	aria-pressed={href ? undefined : selected}
	class={[
		'inline-flex h-8 shrink-0 pressable items-center rounded-full px-4 text-sm font-medium transition-colors',
		selected ? 'bg-primary text-on-primary' : 'bg-surface text-text hover:bg-surface-hover'
	]}
	{onclick}
>
	{@render children()}
</svelte:element>
