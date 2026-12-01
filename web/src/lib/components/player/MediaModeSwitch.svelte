<!--
  @component
  Audio | Video segmented switch for podcast episodes in the full player.
-->
<script lang="ts">
	import Headphones from '@lucide/svelte/icons/headphones';
	import Video from '@lucide/svelte/icons/video';
	import { player, type MediaMode } from '#lib/player/player.svelte.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	const options = [
		{ id: 'audio', label: 'Audio', icon: Headphones },
		{ id: 'video', label: 'Video', icon: Video }
	] satisfies { id: MediaMode; label: string; icon: typeof Video }[];

	function pick(mode: MediaMode) {
		player.setMode(mode).catch((e) => toasts.error(e));
	}
</script>

<div class="flex shrink-0 rounded-full bg-text/10 p-0.5" role="group" aria-label="Play as">
	{#each options as o (o.id)}
		{@const on = player.mode === o.id}
		<button
			type="button"
			aria-pressed={on}
			class={[
				'flex h-7 pressable items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors',
				on ? 'bg-text text-bg' : 'text-muted hover:text-text'
			]}
			onclick={() => pick(o.id)}
		>
			<o.icon size={14} strokeWidth={2.25} />
			{o.label}
		</button>
	{/each}
</div>
