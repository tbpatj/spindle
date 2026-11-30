<!--
  @component
  Explore from accounts you follow: latest releases from followed artists,
  plus the artists themselves (tap one to open their page).
-->
<script lang="ts">
	import MediaCard from '#lib/components/media/MediaCard.svelte';
	import Shelf from '#lib/components/media/Shelf.svelte';
	import { startFrom } from '#lib/player/queue.ts';
	import type { Release } from '#lib/spotify/discover.ts';
	import type { Artist } from '#lib/spotify/types.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	let { artists, releases }: { artists: Artist[]; releases: Release[] } = $props();

	function play(uri: string) {
		startFrom({ kind: 'context', uri, tracks: [] }, { shuffle: false }).catch((e) =>
			toasts.error(e)
		);
	}
</script>

{#if releases.length}
	<Shelf title="New from artists you follow">
		{#each releases as r (r.id)}
			<MediaCard
				title={r.name}
				subtitle={r.artistName}
				cover="sleeve"
				onclick={() => play(r.uri)}
			/>
		{/each}
	</Shelf>
{/if}

{#if artists.length}
	<Shelf title="Artists you follow">
		{#each artists as a (a.id)}
			<MediaCard title={a.name} subtitle="Artist" cover="avatar" href="/artist/{a.id}" />
		{/each}
	</Shelf>
{/if}
