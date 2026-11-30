<!--
  @component
  Home → Playlists: the saved playlist list. Pull to refresh re-fetches it.
-->
<script lang="ts">
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import { playlists } from '#lib/library/account.ts';
	import CollectionStatus from './CollectionStatus.svelte';
	import { loadOnMount } from './load';
	import PlaylistSections from './PlaylistSections.svelte';

	loadOnMount(playlists);
</script>

<PullToRefresh onrefresh={() => playlists.refresh()}>
	<main class="min-h-[70dvh] pt-1">
		<PlaylistSections playlists={playlists.items} />
		<CollectionStatus collections={[playlists]} />
	</main>
</PullToRefresh>
