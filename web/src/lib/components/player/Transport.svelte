<!--
  @component
  Shuffle · previous · play/pause · next · repeat.
-->
<script lang="ts">
	import Repeat from '@lucide/svelte/icons/repeat';
	import Repeat1 from '@lucide/svelte/icons/repeat-1';
	import Shuffle from '@lucide/svelte/icons/shuffle';
	import SkipBack from '@lucide/svelte/icons/skip-back';
	import SkipForward from '@lucide/svelte/icons/skip-forward';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import PlayButton from '#lib/components/ui/PlayButton.svelte';
	import { player } from '#lib/player/player.svelte.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	const safely = (fn: () => Promise<unknown>) => () => fn().catch((e) => toasts.error(e));
</script>

<div class="flex items-center justify-between">
	<IconButton
		icon={Shuffle}
		label="Shuffle"
		active={player.shuffle}
		onclick={safely(() => player.setShuffle(!player.shuffle))}
	/>
	<IconButton
		icon={SkipBack}
		label="Previous"
		size="lg"
		onclick={safely(() => player.previous())}
	/>
	<PlayButton
		playing={player.isPlaying}
		size="xl"
		variant="light"
		onclick={safely(() => player.toggle())}
	/>
	<IconButton icon={SkipForward} label="Next" size="lg" onclick={safely(() => player.next())} />
	<IconButton
		icon={player.repeat === 'track' ? Repeat1 : Repeat}
		label="Repeat: {player.repeat}"
		active={player.repeat !== 'off'}
		onclick={safely(() => player.cycleRepeat())}
	/>
</div>
