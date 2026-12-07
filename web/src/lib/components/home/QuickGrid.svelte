<!--
  @component
  Two-column quick-access grid: Liked Songs first (unless `liked` is false),
  then the given playlist tiles. Tiles without a page play when tapped.
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import MediaTile from '#lib/components/media/MediaTile.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import type { PlaylistTile } from './playlist-tiles';

	interface Props {
		tiles: PlaylistTile[];
		liked?: boolean;
		onplay: (uri: string) => void;
	}

	let { tiles, liked = true, onplay }: Props = $props();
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
	{#each tiles as t (t.id)}
		<MediaTile
			cover="sleeve"
			title={t.title}
			tone={t.tone}
			href={t.href}
			onclick={t.href ? undefined : () => onplay(t.uri)}
			active={player.isPlaying && player.contextUri === t.uri}
		/>
	{/each}
</div>
