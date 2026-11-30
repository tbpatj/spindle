<!--
  Home. The chips switch between views of the account's saved data; each view
  has its own pull to refresh, which only re-fetches what that view shows.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import HomeHeader, { type HomeFilter } from '#lib/components/home/HomeHeader.svelte';
	import PodcastsPage from '#lib/components/home/views/PodcastsPage.svelte';
	import SpotifyAccountAllPage from '#lib/components/home/views/SpotifyAccountAllPage.svelte';
	import SpotifyFollowedArtistsPage from '#lib/components/home/views/SpotifyFollowedArtistsPage.svelte';
	import SpotifyPlaylistsPage from '#lib/components/home/views/SpotifyPlaylistsPage.svelte';

	let { data } = $props();

	const VIEWS: HomeFilter[] = ['all', 'playlists', 'artists', 'podcasts'];
	// The view chosen when Home opened; chips change it from here on.
	const initial = untrack(() => data.view);
	let view = $state<HomeFilter>(
		VIEWS.includes(initial as HomeFilter) ? (initial as HomeFilter) : 'all'
	);

	// Mirror the chip into the URL (no reload) so Back returns to the same view.
	function select(next: HomeFilter) {
		view = next;
		void goto(next === 'all' ? '/' : `/?view=${next}`, { replace: true, shallow: true });
	}
</script>

<svelte:head><title>Spindle</title></svelte:head>

<HomeHeader me={data.me} bind:filter={() => view, select} />

{#if view === 'playlists'}
	<SpotifyPlaylistsPage />
{:else if view === 'artists'}
	<SpotifyFollowedArtistsPage />
{:else if view === 'podcasts'}
	<PodcastsPage />
{:else}
	<SpotifyAccountAllPage />
{/if}
