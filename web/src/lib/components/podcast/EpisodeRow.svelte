<!--
  @component
  One episode: small cover, title, "Nov 3 • 45 min". Tapping plays it within
  its show (so the next episode follows), or pauses/resumes if it's current.
-->
<script lang="ts">
	import MediaRow from '#lib/components/media/MediaRow.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { startFrom } from '#lib/player/queue.ts';
	import type { Episode, Show } from '#lib/spotify/types.ts';
	import { longDuration, shortDate } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import PodcastCover from './PodcastCover.svelte';

	let { episode, show }: { episode: Episode; show: Show } = $props();

	const current = $derived(player.track?.uri === episode.uri);
	const meta = $derived(
		[shortDate(episode.releaseDate), episode.durationMs && longDuration(episode.durationMs)]
			.filter(Boolean)
			.join(' • ')
	);

	async function play() {
		try {
			if (current) await player.toggle();
			else
				await startFrom(
					{ kind: 'context', uri: show.uri, tracks: [episode] },
					{ first: episode, shuffle: false }
				);
		} catch (e) {
			toasts.error(e);
		}
	}
</script>

<MediaRow title={episode.name} subtitle={meta} highlight={current} onclick={play}>
	{#snippet art()}
		<PodcastCover name={show.name} size="3.25rem" active={current && player.isPlaying} />
	{/snippet}
</MediaRow>
