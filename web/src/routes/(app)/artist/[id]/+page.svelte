<!--
  An artist, laid out like Spotify's: cover, follow + shuffle/play, liked
  songs by them, popular songs, and their releases newest first.
-->
<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ArtistAvatar from '#lib/components/artist/ArtistAvatar.svelte';
	import ArtistHero from '#lib/components/artist/ArtistHero.svelte';
	import AlbumRow from '#lib/components/artist/AlbumRow.svelte';
	import CollectionActions from '#lib/components/collection/CollectionActions.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import TrackList from '#lib/components/media/TrackList.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
	import { save, unsave } from '#lib/spotify/library.ts';
	import type { PlaySource } from '#lib/spotify/types.ts';
	import { plural } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { data } = $props();

	const POPULAR_SHOWN = 5;
	const ALBUMS_SHOWN = 5;

	let scrollY = $state(0);
	let expanded = $state(false);
	let following = $derived(data.following);
	let followBusy = $state(false);

	const artist = $derived(data.artist);
	const popular = $derived(expanded ? data.popular : data.popular.slice(0, POPULAR_SHOWN));
	const likedByArtist = $derived(likedSongs.byArtist(artist.id));
	// Monthly listeners and follower counts aren't in Spotify's public API.
	const meta = $derived(data.artist.genres.slice(0, 3).join(' • '));

	const playSource = $derived<PlaySource>({
		kind: 'context',
		uri: artist.uri,
		tracks: data.popular
	});
	const listSource = $derived<PlaySource>({ kind: 'tracks', tracks: data.popular });

	onMount(() => {
		// Background: from the device when saved, else a one-time full scan.
		likedSongs.ensure(page.data.me.id).catch(() => {});
	});

	async function toggleFollow() {
		const next = !following;
		following = next;
		followBusy = true;
		try {
			await (next ? save([artist.uri]) : unsave([artist.uri]));
		} catch (e) {
			following = !next;
			toasts.error(e);
		} finally {
			followBusy = false;
		}
	}
</script>

<svelte:head><title>{artist.name} · Spindle</title></svelte:head>
<svelte:window bind:scrollY />

<div class="ambience min-h-dvh" style={ambienceVars(artist.name)}>
	<TopBar title={artist.name} solid={scrollY > 220} />
	<ArtistHero name={artist.name} />

	<CollectionActions source={playSource} {meta}>
		{#snippet leading()}
			<button
				type="button"
				class={[
					'pressable rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
					following ? 'border-primary text-primary' : 'border-text/50 text-text'
				]}
				aria-pressed={following}
				disabled={followBusy}
				onclick={toggleFollow}
			>
				{following ? 'Following' : 'Follow'}
			</button>
		{/snippet}
	</CollectionActions>

	{#if likedByArtist.length}
		<a
			href="/artist/{artist.id}/liked"
			class="mt-5 flex items-center gap-3 px-4 py-1.5 active:bg-surface/60"
		>
			<ArtistAvatar name={artist.name} size="3.5rem" liked />
			<span class="min-w-0 flex-1">
				<span class="block text-[15px] font-medium">Liked songs</span>
				<span class="mt-0.5 block truncate text-[13px] text-muted">
					{plural(likedByArtist.length, 'song')} • {artist.name}
				</span>
			</span>
			<ChevronRight size={20} class="text-muted" />
		</a>
	{/if}

	{#if data.popular.length}
		<section class="mt-6">
			<h2 class="px-4 pb-2 text-xl font-bold tracking-tight">Popular</h2>
			<TrackList tracks={popular} source={listSource} showLiked />
			{#if data.popular.length > POPULAR_SHOWN}
				<button
					type="button"
					class="mt-1 px-4 py-2 text-sm font-semibold text-muted active:text-text"
					onclick={() => (expanded = !expanded)}
				>
					{expanded ? 'Show less' : 'Show more'}
				</button>
			{/if}
		</section>
	{/if}

	{#if data.albums.length}
		<section class="mt-6">
			<h2 class="px-4 pb-2 text-xl font-bold tracking-tight">Albums</h2>
			<ul>
				{#each data.albums.slice(0, ALBUMS_SHOWN) as album, i (album.id)}
					<AlbumRow {album} latest={i === 0} />
				{/each}
			</ul>
			{#if data.albums.length > ALBUMS_SHOWN}
				<div class="mt-4 flex justify-center">
					<a
						href="/artist/{artist.id}/albums"
						class="pressable rounded-full border border-text/50 px-5 py-2 text-sm font-semibold"
					>
						See all albums
					</a>
				</div>
			{/if}
		</section>
	{/if}

	{#if data.albumsError}
		<p class="mt-6 px-4 text-center text-sm text-danger">
			Couldn't load albums. {data.albumsError}
		</p>
	{:else if !data.popular.length && !data.albums.length}
		<p class="px-4 py-10 text-center text-sm text-muted">Nothing to show for this artist yet.</p>
	{/if}
</div>
