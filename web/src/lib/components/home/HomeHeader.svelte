<!--
  @component
  Avatar + filter chips at the top of Home. Each chip switches Home to one
  view (see components/home/views).
-->
<script lang="ts">
	import Chip from '#lib/components/ui/Chip.svelte';
	import type { User } from '#lib/spotify/types.ts';

	export type HomeFilter = 'all' | 'playlists' | 'artists' | 'podcasts';

	let { me, filter = $bindable('all') }: { me: User; filter?: HomeFilter } = $props();

	const filters: { id: HomeFilter; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'playlists', label: 'Playlists' },
		{ id: 'artists', label: 'Artists' },
		{ id: 'podcasts', label: 'Podcasts' }
	];
</script>

<header
	class="sticky top-0 z-20 flex items-center gap-2 bg-bg/90 px-4 pt-[calc(var(--safe-t)+0.75rem)] pb-3 backdrop-blur-md"
>
	<a
		href="/library"
		class="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-sm font-bold text-on-primary"
		aria-label="Your library"
	>
		{#if me.images[0]}
			<img src={me.images[0].url} alt="" class="size-full object-cover" />
		{:else}
			{me.name.slice(0, 1).toUpperCase() || '♪'}
		{/if}
	</a>
	<div class="no-scrollbar flex gap-2 overflow-x-auto">
		{#each filters as f (f.id)}
			<Chip selected={filter === f.id} onclick={() => (filter = f.id)}>{f.label}</Chip>
		{/each}
	</div>
</header>
