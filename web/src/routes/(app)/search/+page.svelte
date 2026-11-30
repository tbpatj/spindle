<!--
  Catalog search for songs and artists (no podcasts). "All" shows the top
  artists above the songs; the chips narrow to one kind with infinite scroll.
  Song results behave like a playlist: tap to play (or queue while something
  plays), ⋯ for more actions. The query lives in ?q= so going back restores it.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ArtistRow from '#lib/components/artist/ArtistRow.svelte';
	import TrackList from '#lib/components/media/TrackList.svelte';
	import Chip from '#lib/components/ui/Chip.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { searchArtists, searchTracks } from '#lib/spotify/search.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';
	import { inView } from '#lib/utils/attachments.ts';

	type Filter = 'all' | 'songs' | 'artists';

	const DEBOUNCE_MS = 300;
	const ARTISTS_IN_ALL = 3;
	const filters: { id: Filter; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'songs', label: 'Songs' },
		{ id: 'artists', label: 'Artists' }
	];

	const initial = page.url.searchParams.get('q') ?? '';
	let query = $state(initial);
	/** Debounced by SearchField: searches run once typing pauses. */
	let active = $state(initial.trim());
	let filter = $state<Filter>('all');

	// Mirror the search into the URL (no reload) so Back restores it.
	$effect(() => {
		const next = active;
		if (next === untrack(() => page.url.searchParams.get('q') ?? '')) return;
		void goto(next ? `?q=${encodeURIComponent(next)}` : page.url.pathname, {
			replace: true,
			shallow: true
		});
	});

	const songs = $derived(active ? new Paginator((offset) => searchTracks(active, offset)) : null);
	const artists = $derived(
		active ? new Paginator((offset) => searchArtists(active, offset)) : null
	);
	const source = $derived<PlaySource>({ kind: 'tracks', tracks: songs?.items ?? [] });

	const showSongs = $derived(filter !== 'artists');
	const showArtists = $derived(filter !== 'songs');
	const shownArtists = $derived(
		filter === 'all' ? (artists?.items.slice(0, ARTISTS_IN_ALL) ?? []) : (artists?.items ?? [])
	);

	// First page of each kind in view (later pages load on scroll).
	$effect(() => {
		const [s, a] = [songs, artists];
		untrack(() => {
			if (s && showSongs && !s.items.length) void s.more();
			if (a && showArtists && !a.items.length) void a.more();
		});
	});

	const loading = $derived((showSongs && songs?.loading) || (showArtists && artists?.loading));
	const empty = $derived(
		!loading &&
			(!showSongs || (songs?.done && !songs.items.length)) &&
			(!showArtists || (artists?.done && !artists.items.length))
	);
	const error = $derived((showSongs && songs?.error) || (showArtists && artists?.error) || null);
	const noun = $derived(
		filter === 'songs' ? 'songs' : filter === 'artists' ? 'artists' : 'results'
	);
</script>

<svelte:head><title>Search · Spindle</title></svelte:head>

<header class="sticky top-0 z-20 bg-bg/95 px-4 pt-[calc(var(--safe-t)+1rem)] pb-3 backdrop-blur">
	<h1 class="mb-3 text-2xl font-bold tracking-tight">Search</h1>
	<SearchField
		bind:value={query}
		bind:query={active}
		delay={DEBOUNCE_MS}
		label="Search songs and artists"
		placeholder="What do you want to listen to?"
	/>
	{#if active}
		<div class="mt-3 no-scrollbar flex gap-2 overflow-x-auto">
			{#each filters as f (f.id)}
				<Chip selected={filter === f.id} onclick={() => (filter = f.id)}>{f.label}</Chip>
			{/each}
		</div>
	{/if}
</header>

{#if songs && artists}
	{#if showArtists && shownArtists.length}
		<section>
			{#if filter === 'all'}
				<h2 class="px-4 pt-1 pb-1 text-sm font-semibold text-muted">Artists</h2>
			{/if}
			<ul>
				{#each shownArtists as a (a.id)}
					<ArtistRow artist={a} />
				{/each}
			</ul>
			{#if filter === 'all' && (artists.items.length > ARTISTS_IN_ALL || !artists.done)}
				<button
					type="button"
					class="px-4 py-2 text-sm font-semibold text-muted active:text-text"
					onclick={() => (filter = 'artists')}
				>
					See all artists
				</button>
			{/if}
			{#if filter === 'artists'}
				{#if artists.loading}
					<Spinner />
				{:else if !artists.done && !artists.error}
					<div {@attach inView(() => artists.more())} class="h-px"></div>
				{/if}
			{/if}
		</section>
	{/if}

	{#if showSongs}
		<section class={[filter === 'all' && shownArtists.length && 'mt-3']}>
			{#if filter === 'all' && songs.items.length}
				<h2 class="px-4 pt-1 pb-1 text-sm font-semibold text-muted">Songs</h2>
			{/if}
			<TrackList
				tracks={songs.items}
				{source}
				showLiked
				loading={songs.loading}
				onmore={songs.done || songs.error ? undefined : () => songs.more()}
			/>
		</section>
	{/if}

	{#if error}
		<p class="px-4 py-6 text-center text-sm text-danger">{error}</p>
	{:else if empty}
		<p class="px-4 py-10 text-center text-sm text-muted">No {noun} found for “{active}”.</p>
	{/if}
{:else}
	<div class="flex flex-col items-center gap-4 px-8 pt-16 text-center">
		<Vinyl seed="Search" size="7rem" label="Search" />
		<p class="text-sm text-muted">Find songs and artists on Spotify.</p>
	</div>
{/if}
