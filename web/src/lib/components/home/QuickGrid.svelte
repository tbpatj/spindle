<!--
  @component
  Two-column quick-access grid: Liked Songs first (unless `liked` is false),
  then the given playlists. Playlists made by Spotify play when tapped.
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import MediaTile from '#lib/components/media/MediaTile.svelte';
	import { isSpotifyOwned } from '#lib/library/owner.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { startFrom } from '#lib/player/queue.ts';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { playlists, liked = true }: { playlists: PlaylistSummary[]; liked?: boolean } = $props();

	function play(uri: string) {
		startFrom({ kind: 'context', uri, tracks: [] }, { shuffle: false }).catch((e) =>
			toasts.error(e)
		);
	}
</script>

<div class="grid grid-cols-2 gap-2 px-4">
	{#if liked}
		<MediaTile title="Liked Songs" href="/collection/tracks">
			{#snippet art()}
				<span
					class="grid size-full place-items-center bg-gradient-to-br from-primary-strong to-secondary text-white"
				>
					<Heart size={20} fill="currentColor" />
				</span>
			{/snippet}
		</MediaTile>
	{/if}
	{#each playlists as p (p.id)}
		{@const spotify = isSpotifyOwned(p)}
		<MediaTile
			cover="sleeve"
			title={p.name}
			href={spotify ? undefined : `/playlist/${p.id}`}
			onclick={spotify ? () => play(p.uri) : undefined}
			active={player.isPlaying && player.contextUri === p.uri}
		/>
	{/each}
</div>
