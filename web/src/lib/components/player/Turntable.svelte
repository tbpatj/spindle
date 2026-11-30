<!--
  @component
  The full-player record. It spins while playing; drag it around its center
  to scrub (clockwise = forward). Tap to play/pause. When the track changes,
  the old record rolls out while the new one rolls in.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { player } from '#lib/player/player.svelte.ts';
	import { SpinController } from '#lib/player/spin.svelte.ts';
	import type { Track } from '#lib/spotify/types.ts';
	import { artistNames, clockTime } from '#lib/utils/format.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import { roll } from './roll';
	import Tonearm from './Tonearm.svelte';

	let { scrubMs = $bindable(null) }: { scrubMs?: number | null } = $props();

	const spin = new SpinController({
		isPlaying: () => player.isPlaying,
		position: () => player.positionAt(Date.now()),
		duration: () => player.durationMs,
		onSeek: (ms) => player.seek(ms).catch(toasts.error.bind(toasts)),
		onTap: () => player.toggle().catch(toasts.error.bind(toasts))
	});

	$effect(() => spin.start());
	$effect(() => {
		scrubMs = spin.scrubMs;
	});

	// One record per track. Each keeps its own data so the outgoing record
	// still shows the previous song (frozen at its last angle) while rolling away.
	type Record = { track: Track; frozen: number };
	let records = $state<Record[]>([]);
	$effect(() => {
		const track = player.track;
		untrack(() => {
			if (track?.uri === records[0]?.track.uri) return;
			if (records[0]) records[0].frozen = spin.angle;
			records = track ? [{ track, frozen: 0 }] : [];
			spin.resetAngle();
		});
	});

	const position = $derived(scrubMs ?? player.positionAt(clock.now));
	const progress = $derived(player.durationMs ? position / player.durationMs : 0);
</script>

<div class="relative mx-auto aspect-square w-[min(84vw,26rem,44dvh)]">
	<div class="absolute inset-[-3%] rounded-full bg-black/25 shadow-inner"></div>

	{#each records as record (record.track.uri)}
		{@const live = record.track.uri === player.track?.uri}
		<div
			class="absolute inset-0"
			in:roll={{ dir: player.direction }}
			out:roll={{ dir: -player.direction }}
		>
			<div
				role="slider"
				tabindex="0"
				aria-label="Spin the record to scrub"
				aria-valuemin={0}
				aria-valuemax={player.durationMs}
				aria-valuenow={Math.round(position)}
				aria-valuetext={clockTime(position)}
				class="size-full touch-none rounded-full select-none"
				onpointerdown={live ? spin.down : undefined}
				onpointermove={live ? spin.move : undefined}
				onpointerup={live ? spin.up : undefined}
				onpointercancel={live ? spin.up : undefined}
				onkeydown={live ? spin.key : undefined}
			>
				<Vinyl
					seed={record.track.name}
					size="100%"
					angle={live ? spin.angle : record.frozen}
					label={record.track.name}
					sublabel={artistNames(record.track.artists)}
					fitLabel
				/>
			</div>
		</div>
	{:else}
		<Vinyl seed="Spindle" size="100%" label="Spindle" class="opacity-60" />
	{/each}

	<Tonearm {progress} playing={player.isPlaying} />
</div>
