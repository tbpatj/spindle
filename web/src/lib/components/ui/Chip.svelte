<!--
  @component
  Pill-shaped filter chip (home page "All / Playlists / Artists").
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		selected = false,
		onclick,
		children
	}: { selected?: boolean; onclick?: () => void; children: Snippet } = $props();
</script>

<button
	type="button"
	aria-pressed={selected}
	class={[
		'h-8 shrink-0 pressable rounded-full px-4 text-sm font-medium transition-colors',
		selected ? 'bg-primary text-on-primary' : 'bg-surface text-text hover:bg-surface-hover'
	]}
	{onclick}
>
	{@render children()}
</button>
