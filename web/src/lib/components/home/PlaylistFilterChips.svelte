<!--
  @component
  Yours · Saved for Home → Playlists. Remembers the choice on this device.
  Filtering reads saved data only, so switching never makes a request.
-->
<script lang="ts">
	import Chip from '#lib/components/ui/Chip.svelte';
	import {
		PLAYLIST_FILTERS,
		savePlaylistFilter,
		type PlaylistFilter
	} from '#lib/library/playlist-filter.ts';

	let { filter = $bindable() }: { filter: PlaylistFilter } = $props();

	function pick(next: PlaylistFilter) {
		filter = next;
		savePlaylistFilter(next);
	}
</script>

<div
	class="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4"
	role="group"
	aria-label="Show playlists"
>
	{#each PLAYLIST_FILTERS as f (f.id)}
		<Chip selected={filter === f.id} onclick={() => pick(f.id)}>{f.label}</Chip>
	{/each}
</div>
