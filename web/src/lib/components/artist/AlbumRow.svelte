<!--
  @component
  A release in an artist's discography: vinyl, name, "Album • 2021".
  There is no album page yet, so tapping plays it.
-->
<script lang="ts">
	import MediaRow from '#lib/components/media/MediaRow.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { startFrom } from '#lib/player/queue.ts';
	import type { Album } from '#lib/spotify/artists.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { album, latest = false }: { album: Album; latest?: boolean } = $props();

	const kind = $derived(
		album.type === 'single' ? 'Single' : album.type === 'compilation' ? 'Compilation' : 'Album'
	);
	const year = $derived(album.releaseDate.slice(0, 4));
	const current = $derived(player.contextUri === album.uri);

	function play() {
		startFrom({ kind: 'context', uri: album.uri, tracks: [] }, { shuffle: false }).catch((e) =>
			toasts.error(e)
		);
	}
</script>

<MediaRow
	title={album.name}
	seed={album.name}
	vinylSize="4rem"
	highlight={current}
	spinning={current && player.isPlaying}
	onclick={play}
>
	{#snippet subtitle()}
		{#if latest}<span class="text-primary">Latest release ·</span>{/if}
		<span class="truncate">{[kind, year].filter(Boolean).join(' • ')}</span>
	{/snippet}
</MediaRow>
