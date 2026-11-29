<!--
  @component
  Action sheet for a track (opened from any TrackRow's "more" button).
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import ListMusic from '@lucide/svelte/icons/list-music';
	import ListPlus from '@lucide/svelte/icons/list-plus';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import SheetAction from '#lib/components/ui/SheetAction.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { liked } from '#lib/library/liked.svelte.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { addToQueue } from '#lib/spotify/player.ts';
	import { artistNames } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import PlaylistPicker from './PlaylistPicker.svelte';
	import { trackMenu } from './track-menu.svelte';

	const track = $derived(trackMenu.track);
	const isLiked = $derived(track ? liked.get(track.uri) : false);

	async function run(action: () => Promise<unknown>, message: string) {
		trackMenu.close();
		try {
			await action();
			toasts.show(message);
		} catch (e) {
			toasts.error(e);
		}
	}

	const queue = (t: NonNullable<typeof track>) =>
		run(async () => {
			await addToQueue(t.uri);
			player.upNext = [...player.upNext, t];
		}, 'Added to queue');
</script>

<Sheet open={!!track} onclose={() => trackMenu.close()}>
	{#if track}
		<div class="flex items-center gap-3 border-b border-border px-5 pb-3">
			<Vinyl seed={track.name} size="3rem" />
			<div class="min-w-0">
				<p class="truncate font-medium">{track.name}</p>
				<p class="truncate text-sm text-muted">{artistNames(track.artists)}</p>
			</div>
		</div>
		<SheetAction
			icon={ListPlus}
			label="Add to playlist"
			onclick={() => trackMenu.pickPlaylist(track)}
		/>
		<SheetAction icon={ListMusic} label="Add to queue" onclick={() => queue(track)} />
		<SheetAction
			icon={Heart}
			label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
			onclick={() =>
				run(() => liked.toggle(track.uri), isLiked ? 'Removed from Liked Songs' : 'Saved')}
		/>
	{/if}
</Sheet>

<PlaylistPicker />
