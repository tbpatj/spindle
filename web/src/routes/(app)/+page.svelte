<!--
  Home. The chips switch between views of the account's saved data; each view
  has its own pull to refresh, which only re-fetches what that view shows.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import HomeHeader, { type HomeFilter } from '#lib/components/home/HomeHeader.svelte';
	import PodcastsPage from '#lib/components/home/views/PodcastsPage.svelte';
	import SpotifyAccountAllPage from '#lib/components/home/views/SpotifyAccountAllPage.svelte';
	import SpotifyFollowedArtistsPage from '#lib/components/home/views/SpotifyFollowedArtistsPage.svelte';
	import SpotifyPlaylistsPage from '#lib/components/home/views/SpotifyPlaylistsPage.svelte';

	let { data } = $props();

	const VIEWS: HomeFilter[] = ['all', 'playlists', 'artists', 'podcasts'];
	// Follows the URL; a tapped chip shows right away, before the URL catches up.
	let view = $derived<HomeFilter>(
		VIEWS.includes(data.view as HomeFilter) ? (data.view as HomeFilter) : 'all'
	);

	// Mirror the chip into the URL so Back returns to the same view. Not a shallow
	// goto: SvelteKit restores shallow entries as the page underneath ("All").
	function select(next: HomeFilter) {
		view = next;
		void goto(next === 'all' ? '/' : `/?view=${next}`, { replace: true });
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
