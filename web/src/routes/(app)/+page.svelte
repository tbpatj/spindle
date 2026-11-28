<script lang="ts">
	import FollowingShelf from '#lib/components/home/FollowingShelf.svelte';
	import HomeHeader, { type HomeFilter } from '#lib/components/home/HomeHeader.svelte';
	import QuickGrid from '#lib/components/home/QuickGrid.svelte';
	import RecentShelf from '#lib/components/home/RecentShelf.svelte';
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import { plural } from '#lib/utils/format.ts';

	let { data } = $props();
	let filter = $state<HomeFilter>('all');

	const show = (section: HomeFilter) => filter === 'all' || filter === section;
</script>

<svelte:head><title>Spindle</title></svelte:head>

<HomeHeader me={data.me} bind:filter />

<main class="pt-1">
	{#if show('playlists')}
		<QuickGrid playlists={data.playlists} />
	{/if}

	{#if filter === 'all'}
		{#await data.recent then recent}
			<RecentShelf tracks={recent} />
		{/await}
	{/if}

	{#if show('artists')}
		{#await data.following then following}
			<FollowingShelf {...following} />
		{/await}
	{/if}

	{#if show('playlists') && data.playlists.length > 7}
		<Shelf title="Your playlists">
			{#each data.playlists.slice(7) as p (p.id)}
				<MediaCard title={p.name} subtitle={plural(p.total, 'song')} href="/playlist/{p.id}" />
			{/each}
		</Shelf>
	{/if}
</main>
