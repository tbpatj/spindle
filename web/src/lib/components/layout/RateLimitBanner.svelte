<!--
  @component
  Shown while Spotify's rate limit is cooling down: nothing is sent to
  Spotify until it ends, so the app waits instead of retrying.
-->
<script lang="ts">
	import Clock from '@lucide/svelte/icons/clock';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { rateLimit, waitText } from '#lib/spotify/rate-limit.svelte.ts';

	const left = $derived(rateLimit.until - clock.now);
</script>

{#if left > 0}
	<div
		class="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[calc(var(--safe-t)+0.5rem)]"
		role="status"
	>
		<p
			class="flex items-center gap-2 rounded-full bg-bg-raised/95 px-4 py-2 text-[13px] shadow-lg ring-1 shadow-black/40 ring-border backdrop-blur"
		>
			<Clock size={15} class="shrink-0 text-primary" />
			Spotify rate limit reached · paused for {waitText(left)}
		</p>
	</div>
{/if}
