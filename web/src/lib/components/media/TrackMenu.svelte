<!--
  @component
  Action sheet for a track (opened from any TrackRow's "more" button and the
  full-screen player's ⋯). It sits above the full-screen player.
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import ListMusic from '@lucide/svelte/icons/list-music';
	import ListPlus from '@lucide/svelte/icons/list-plus';
	import Share from '@lucide/svelte/icons/share';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { goto } from '$app/navigation';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import SheetAction from '#lib/components/ui/SheetAction.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { liked } from '#lib/library/liked.svelte.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { nowPlaying } from '#lib/components/player/now-playing.ts';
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

	function goToArtist(id: string) {
		trackMenu.close();
		// From the full-screen player, replace its history entry so Back
		// returns to where the user was rather than reopening the player.
		void goto(`/artist/${id}`, { replace: nowPlaying.isOpen });
	}

	/** The song's Spotify link: the share sheet, or the clipboard where there is none. */
	async function share(t: NonNullable<typeof track>) {
		trackMenu.close();
		const [, type, id] = t.uri.split(':');
		const url = `https://open.spotify.com/${type}/${id}`;
		const title = `${t.name} · ${artistNames(t.artists)}`;
		try {
			if (navigator.share) {
				await navigator.share({ title, url });
			} else {
				await navigator.clipboard.writeText(url);
				toasts.show('Link copied');
			}
		} catch (e) {
			// Closing the share sheet isn't an error.
			if ((e as Error).name !== 'AbortError') toasts.error(e);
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
		<SheetAction icon={Share} label="Share" onclick={() => share(track)} />
		<SheetAction
			icon={ListPlus}
			label="Add to playlist"
			onclick={() => trackMenu.pickPlaylist(track)}
		/>
		<SheetAction icon={ListMusic} label="Add to queue" onclick={() => queue(track)} />
		{#each track.artists.filter((a) => a.id).slice(0, 3) as a (a.id)}
			<SheetAction
				icon={UserRound}
				label={track.artists.length > 1 ? `Go to ${a.name}` : 'Go to artist'}
				onclick={() => goToArtist(a.id)}
			/>
		{/each}
		<SheetAction
			icon={Heart}
			label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
			onclick={() => {
				// run() closes the menu, which clears `track`: capture it first.
				const t = track;
				run(() => liked.toggle(t.uri, t), isLiked ? 'Removed from Liked Songs' : 'Saved');
			}}
		/>
	{/if}
</Sheet>

<PlaylistPicker />
