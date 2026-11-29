<!--
  @component
  List row linking to an artist page: monogram avatar · name · "Artist".
-->
<script lang="ts">
	import type { Artist } from '#lib/spotify/types.ts';
	import ArtistAvatar from './ArtistAvatar.svelte';

	let { artist }: { artist: Artist } = $props();
</script>

<li>
	<a
		href="/artist/{artist.id}"
		class="flex items-center gap-3 rounded-card px-4 py-1.5 active:bg-surface/60"
	>
		<ArtistAvatar name={artist.name} />
		<span class="min-w-0 flex-1">
			<span class="block truncate text-[15px] leading-tight font-medium">{artist.name}</span>
			<span class="mt-1 block text-[13px] text-muted">Artist</span>
		</span>
	</a>
</li>
