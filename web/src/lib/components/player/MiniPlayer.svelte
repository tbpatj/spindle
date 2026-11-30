<!--
  @component
  Floating "now playing" bar above the tab bar. Tap to open the full player.
-->
<script lang="ts">
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import LikeButton from '#lib/components/ui/LikeButton.svelte';
	import ProgressLine from '#lib/components/ui/ProgressLine.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { artistNames } from '#lib/utils/format.ts';
	import { keyboard } from '#lib/utils/keyboard.svelte.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import { nowPlaying } from './now-playing';

	const track = $derived(player.track);
	const remoteDevice = $derived(player.deviceName === 'This device' ? '' : player.deviceName);

	function toggle(e: MouseEvent) {
		e.stopPropagation();
		player.toggle().catch((err) => toasts.error(err));
	}
</script>

{#if track && !keyboard.open}
	<div
		class="ambience fixed inset-x-2 z-30 mx-auto max-w-xl"
		style="bottom:calc(var(--nav-h) + var(--notice-h) + var(--safe-b) + 0.25rem);{ambienceVars(
			track.name
		)}"
	>
		<div
			role="button"
			tabindex="0"
			aria-label="Open now playing"
			class="relative flex h-[var(--mini-h)] pressable cursor-pointer flex-col justify-center overflow-hidden rounded-card bg-[color-mix(in_oklch,var(--amb-deep)_75%,var(--surface))] shadow-xl shadow-black/40"
			onclick={() => nowPlaying.open()}
			onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && nowPlaying.open()}
		>
			<div class="flex items-center gap-3 px-2">
				<Vinyl seed={track.name} size="2.5rem" spinning={player.isPlaying} />
				<div class="min-w-0 flex-1">
					<p class="truncate text-[13px] font-semibold">{track.name}</p>
					<p class="truncate text-xs text-muted">
						{artistNames(track.artists)}
						{#if remoteDevice}<span class="text-primary">· {remoteDevice}</span>{/if}
					</p>
				</div>
				<LikeButton uri={track.uri} {track} size="sm" />
				<IconButton
					icon={player.isPlaying ? Pause : Play}
					label={player.isPlaying ? 'Pause' : 'Play'}
					filled
					onclick={toggle}
				/>
			</div>
			<div class="absolute inset-x-2 bottom-0">
				<ProgressLine value={player.positionAt(clock.now)} max={player.durationMs} />
			</div>
		</div>
	</div>
{/if}
