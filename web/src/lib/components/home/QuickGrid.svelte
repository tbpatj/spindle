<!--
  @component
  Two-column quick-access grid: Liked Songs first, then top playlists.
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import MediaTile from '#lib/components/media/MediaTile.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';

	let { playlists }: { playlists: PlaylistSummary[] } = $props();
</script>

<div class="grid grid-cols-2 gap-2 px-4">
	<MediaTile title="Liked Songs" href="/collection/tracks">
		{#snippet art()}
			<span
				class="grid size-full place-items-center bg-gradient-to-br from-primary-strong to-secondary text-white"
			>
				<Heart size={20} fill="currentColor" />
			</span>
		{/snippet}
	</MediaTile>
	{#each playlists.slice(0, 7) as p (p.id)}
		<MediaTile
			cover="sleeve"
			title={p.name}
			href="/playlist/{p.id}"
			active={player.isPlaying && player.contextUri === p.uri}
		/>
	{/each}
</div>
