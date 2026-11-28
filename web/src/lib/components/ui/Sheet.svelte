<!--
  @component
  Bottom sheet with a scrim. Generic container for action menus.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';

	let { open, onclose, children }: { open: boolean; onclose: () => void; children: Snippet } =
		$props();
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
	<button
		type="button"
		aria-label="Close"
		class="fixed inset-0 z-40 bg-overlay"
		transition:fade={{ duration: 150 }}
		onclick={onclose}
	></button>
	<div
		role="dialog"
		aria-modal="true"
		class="fixed inset-x-0 bottom-0 z-50 rounded-t-sheet bg-bg-raised pt-2 pb-[calc(var(--safe-b)+1rem)]"
		transition:fly={{ y: 300, duration: 260 }}
	>
		<div class="mx-auto mb-2 h-1 w-10 rounded-full bg-text/20"></div>
		{@render children()}
	</div>
{/if}
