<!--
  App shell for signed-in pages: content, mini player, tab bar, full-screen
  player and the shared track action sheet.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import BottomNav from '#lib/components/layout/BottomNav.svelte';
	import TrackMenu from '#lib/components/media/TrackMenu.svelte';
	import MiniPlayer from '#lib/components/player/MiniPlayer.svelte';
	import NowPlaying from '#lib/components/player/NowPlaying.svelte';
	import VideoStage from '#lib/components/player/VideoStage.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	// Loaded up front so likes made anywhere update the saved Liked Songs list.
	import '#lib/library/liked-songs.svelte.ts';

	let { children } = $props();

	onMount(() => {
		void player.init();
	});
</script>

<div class="pb-[calc(var(--nav-h)+var(--notice-h)+var(--mini-h)+var(--safe-b)+1.5rem)]">
	{@render children()}
</div>

<MiniPlayer />
<BottomNav />
<NowPlaying />
<!-- After NowPlaying so the video sits above it; before TrackMenu so sheets cover it. -->
<VideoStage />
<TrackMenu />
