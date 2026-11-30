<!--
  @component
  A slim strip at the top of the tab bar while a request was refused because
  of Spotify's rate limit; it counts down until requests go out again. The
  tab bar grows to hold it (--notice-h), so the mini player, toasts and page
  padding move up with it and nothing on the page is covered.
-->
<script lang="ts">
	import Clock from '@lucide/svelte/icons/clock';
	import { clock } from '#lib/player/clock.svelte.ts';
	import { rateLimit, waitText } from '#lib/spotify/rate-limit.svelte.ts';

	const NOTICE_H = '2rem';

	const left = $derived(rateLimit.until - clock.now);
	const shown = $derived(left > 0);

	$effect(() => {
		const root = document.documentElement.style;
		root.setProperty('--notice-h', shown ? NOTICE_H : '0px');
		return () => root.setProperty('--notice-h', '0px');
	});
</script>

{#if shown}
	<p
		class="flex h-[var(--notice-h)] items-center justify-center gap-1.5 border-b border-border px-4 text-xs text-muted"
		role="status"
	>
		<Clock size={13} class="shrink-0 text-primary" />
		Spotify rate limit reached · paused for {waitText(left)}
	</p>
{/if}
