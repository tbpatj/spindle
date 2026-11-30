<!--
  @component
  "Add to playlist" sheet: the user's editable playlists with a filter.
  Opened from the track action sheet via trackMenu.pickPlaylist().
-->
<script lang="ts">
	import { page } from '$app/state';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { myPlaylists } from '#lib/library/my-playlists.svelte.ts';
	import { addToPlaylist } from '#lib/spotify/playlists.ts';
	import type { PlaylistSummary } from '#lib/spotify/types.ts';
	import { plural } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import MediaRow from './MediaRow.svelte';
	import { trackMenu } from './track-menu.svelte';

	const track = $derived(trackMenu.pickerTrack);
	let typed = $state('');
	/** Debounced by SearchField. */
	let filter = $state('');

	const shown = $derived.by(() => {
		const q = filter.trim().toLowerCase();
		return q
			? myPlaylists.items.filter((p) => p.name.toLowerCase().includes(q))
			: myPlaylists.items;
	});

	$effect(() => {
		if (track) {
			typed = '';
			filter = '';
			void myPlaylists.load(page.data.me?.id ?? '');
		}
	});

	async function add(p: PlaylistSummary) {
		if (!track) return;
		const uri = track.uri;
		trackMenu.closePicker();
		try {
			await addToPlaylist(p.id, [uri]);
			myPlaylists.added(p.id);
			toasts.show(`Added to ${p.name}`);
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

<Sheet open={!!track} onclose={() => trackMenu.closePicker()}>
	{#if track}
		<div class="px-5 pb-3">
			<h2 class="text-center font-semibold">Add to playlist</h2>
			<p class="mt-0.5 truncate text-center text-sm text-muted">{track.name}</p>
			<div class="mt-3">
				<SearchField
					bind:value={typed}
					bind:query={filter}
					label="Find a playlist"
					placeholder="Find playlist"
				/>
			</div>
		</div>
		<div class="max-h-[55dvh] overflow-y-auto overscroll-contain">
			{#if myPlaylists.loading && !myPlaylists.items.length}
				<Spinner />
			{:else if myPlaylists.error}
				<p class="px-5 py-6 text-center text-sm text-danger">{myPlaylists.error}</p>
			{:else if !shown.length}
				<p class="px-5 py-6 text-center text-sm text-muted">
					{filter ? 'No playlists match.' : "You don't have any playlists you can add to."}
				</p>
			{:else}
				<ul>
					{#each shown as p (p.id)}
						<MediaRow
							cover="sleeve"
							title={p.name}
							seed={p.name}
							subtitle={plural(p.total, 'song')}
							onclick={() => add(p)}
						/>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</Sheet>
