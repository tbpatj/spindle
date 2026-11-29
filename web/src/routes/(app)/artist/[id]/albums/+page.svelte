<!-- Every album and single by an artist, newest first. -->
<script lang="ts">
	import AlbumRow from '#lib/components/artist/AlbumRow.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';

	let { data } = $props();

	let scrollY = $state(0);
</script>

<svelte:head><title>{data.artist.name} albums · Spindle</title></svelte:head>
<svelte:window bind:scrollY />

<div
	class="ambience min-h-dvh bg-[linear-gradient(to_bottom,var(--amb-deep)_0,var(--bg)_16rem)]"
	style={ambienceVars(data.artist.name)}
>
	<TopBar title="Albums" solid={scrollY > 40} />
	<div class="px-4 pt-2 pb-4">
		<p class="text-sm text-muted">{data.artist.name}</p>
		<h1 class="text-[1.75rem] leading-tight font-bold tracking-tight">Albums</h1>
	</div>
	<ul>
		{#each data.albums as album, i (album.id)}
			<AlbumRow {album} latest={i === 0} />
		{/each}
	</ul>
	{#if !data.albums.length}
		<p class="px-4 py-10 text-center text-sm text-muted">No albums found.</p>
	{/if}
</div>
