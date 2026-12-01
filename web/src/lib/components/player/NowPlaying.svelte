<!--
  @component
  Full-screen player. First screen: turntable (or an episode's video), title,
  seek bar, transport. Episodes get an Audio | Video switch above the heart.
  Scroll down for what's up next and where it's playing.
-->
<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import MonitorSpeaker from '@lucide/svelte/icons/monitor-speaker';
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import TrackRow from '#lib/components/media/TrackRow.svelte';
	import { trackMenu } from '#lib/components/media/track-menu.svelte.ts';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import LikeButton from '#lib/components/ui/LikeButton.svelte';
	import Scrubber from '#lib/components/ui/Scrubber.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { isEpisode, player } from '#lib/player/player.svelte.ts';
	import { videoStage } from '#lib/player/video.svelte.ts';
	import { clockTime } from '#lib/utils/format.ts';
	import { fitText } from '#lib/utils/attachments.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import MediaModeSwitch from './MediaModeSwitch.svelte';
	import { nowPlaying } from './now-playing';
	import Transport from './Transport.svelte';
	import Turntable from './Turntable.svelte';

	/** Position while spinning the record, or while dragging the seek bar. */
	let spinMs = $state<number | null>(null);
	let barMs = $state<number | null>(null);
	const scrubMs = $derived(barMs ?? spinMs);

	const track = $derived(player.track);
	/** Replaces the overlay's history entry, so Back returns to where you were. */
	function openArtist(id: string) {
		if (id) void goto(`/artist/${id}`, { replace: true });
	}

	const live = $derived(player.positionAt(clock.now));
	const position = $derived(scrubMs ?? live);
	const episode = $derived(isEpisode(track));
	const showVideo = $derived(player.mode === 'video');

	function seek(ms: number) {
		player.seek(ms).catch((e) => toasts.error(e));
	}
</script>

{#if nowPlaying.isOpen && track}
	<div
		class="ambience fixed inset-0 z-40 overflow-x-hidden overflow-y-auto overscroll-contain bg-[linear-gradient(to_bottom,var(--amb-deep)_0,var(--bg)_85dvh)] transition-[background] duration-700"
		style={ambienceVars(track.name)}
		transition:fly={{ y: 800, duration: 380, opacity: 1 }}
		role="dialog"
		aria-modal="true"
		aria-label="Now playing"
	>
		<section
			class="flex min-h-dvh flex-col px-6 pt-[calc(var(--safe-t)+0.5rem)] pb-[calc(var(--safe-b)+1.5rem)]"
		>
			<header class="flex items-center justify-between">
				<IconButton icon={ChevronDown} label="Close" onclick={() => nowPlaying.close()} />
				<div class="text-center">
					<p class="text-[11px] tracking-widest text-muted uppercase">Now playing</p>
					<p class="text-sm font-semibold">{track.album.name}</p>
				</div>
				<IconButton
					icon={Ellipsis}
					label="More options for {track.name}"
					onclick={() => trackMenu.open(track)}
				/>
			</header>

			<div class="flex flex-1 items-center py-6">
				{#if showVideo}
					<!-- VideoStage floats the playing embed over this box. -->
					<div
						class="mx-auto h-[min(352px,46dvh)] w-full max-w-xl rounded-card bg-black/30"
						{@attach videoStage.anchor}
					></div>
				{:else}
					<Turntable bind:scrubMs={spinMs} />
				{/if}
			</div>

			<div class="flex flex-col">
				<div class="flex items-center justify-between gap-3">
					<p class="min-w-0 truncate text-sm text-muted">
						{#each track.artists as a, i (a.id ?? i)}
							{#if i > 0},{' '}{/if}<button
								type="button"
								class="hover:text-text hover:underline"
								onclick={() => openArtist(a.id)}
							>
								{a.name}
							</button>
						{/each}
					</p>
					{#if episode}<MediaModeSwitch />{/if}
				</div>
				<div class="flex items-center gap-3">
					<h2
						class="min-w-0 flex-1 truncate text-[1.9rem] leading-tight font-bold tracking-tight"
						{@attach fitText({ max: 1.9, min: 1.15 })}
					>
						{track.name}
					</h2>
					<LikeButton uri={track.uri} {track} />
				</div>
			</div>

			<div class="mt-2">
				<Scrubber value={live} max={player.durationMs} onseek={seek} bind:scrubMs={barMs} />
			</div>

			<div class="mb-4 flex justify-between text-xs text-muted tabular-nums">
				<span class={[scrubMs !== null && 'font-semibold text-primary']}>
					{clockTime(position)}
				</span>
				<span class="text-subtle">
					{scrubMs !== null ? 'Scrubbing' : showVideo ? '' : 'Or spin the record'}
				</span>
				<span>-{clockTime(player.durationMs - position)}</span>
			</div>

			<Transport />

			<div class="mt-6 flex items-center gap-2 text-xs text-primary">
				<MonitorSpeaker size={16} />
				<span class="truncate">{player.deviceName || 'No active device'}</span>
			</div>
		</section>

		<section class="px-2 pb-[calc(var(--safe-b)+2rem)]">
			<h3 class="px-4 pb-2 text-lg font-bold">Up next</h3>
			{#if player.upNext.length}
				<ul>
					{#each player.upNext as queued, i (`${i}:${queued.uri}`)}
						<TrackRow track={queued} queued onmore={(t) => trackMenu.open(t)} />
					{/each}
				</ul>
			{:else}
				<p class="px-4 text-sm text-muted">
					Tap songs while music is playing and they'll line up here.
				</p>
			{/if}
		</section>
	</div>
{/if}
