<script lang="ts">
	import { fly } from 'svelte/transition';
	import { toasts } from '#lib/utils/toast.svelte.ts';
</script>

<div
	class="pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4"
	style:bottom="calc(var(--nav-h) + var(--notice-h) + var(--mini-h) + var(--safe-b) + 1rem)"
	aria-live="polite"
>
	{#each toasts.items as t (t.id)}
		<div
			transition:fly={{ y: 12, duration: 180 }}
			class={[
				'rounded-lg px-4 py-2.5 text-sm font-medium shadow-xl',
				t.tone === 'error' ? 'bg-danger text-bg' : 'bg-text text-bg'
			]}
		>
			{t.text}
		</div>
	{/each}
</div>
