<!--
  Song search. Songs only for now (no podcasts). Results look and behave like a
  playlist: tap to play (or queue while something plays), ⋯ for more actions.
  The query lives in ?q= so going back restores the results.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import TrackList from '#lib/components/media/TrackList.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { searchTracks } from '#lib/spotify/search.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';

	const DEBOUNCE_MS = 300;

	const initial = page.url.searchParams.get('q') ?? '';
	let query = $state(initial);
	let active = $state(initial.trim());

	// Search once typing pauses, and mirror the query into the URL.
	$effect(() => {
		const next = query.trim();
		const timer = setTimeout(() => {
			if (next === untrack(() => active)) return;
			active = next;
			const url = next ? `?q=${encodeURIComponent(next)}` : page.url.pathname;
			void goto(url, { replace: true, shallow: true });
		}, DEBOUNCE_MS);
		return () => clearTimeout(timer);
	});

	const results = $derived(active ? new Paginator((offset) => searchTracks(active, offset)) : null);
	const source = $derived<PlaySource>({ kind: 'tracks', tracks: results?.items ?? [] });

	$effect(() => {
		const r = results;
		if (r) untrack(() => void r.more());
	});
</script>

<svelte:head><title>Search · Spindle</title></svelte:head>

<header class="sticky top-0 z-20 bg-bg/95 px-4 pt-[calc(var(--safe-t)+1rem)] pb-3 backdrop-blur">
	<h1 class="mb-3 text-2xl font-bold tracking-tight">Search</h1>
	<SearchField
		bind:value={query}
		label="Search songs"
		placeholder="What do you want to listen to?"
	/>
</header>

{#if results}
	<TrackList
		tracks={results.items}
		{source}
		showLiked
		loading={results.loading}
		onmore={results.done || results.error ? undefined : () => results.more()}
	/>
	{#if results.error}
		<p class="px-4 py-6 text-center text-sm text-danger">{results.error}</p>
	{:else if results.done && !results.items.length}
		<p class="px-4 py-10 text-center text-sm text-muted">No songs found for “{active}”.</p>
	{/if}
{:else}
	<div class="flex flex-col items-center gap-4 px-8 pt-16 text-center">
		<Vinyl seed="Search" size="7rem" label="Search" />
		<p class="text-sm text-muted">Find songs on Spotify.</p>
	</div>
{/if}
