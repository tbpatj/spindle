<!--
  @component
  Muted paragraph clamped to a few lines, with "more" to expand when it overflows.
-->
<script lang="ts">
	let { text, lines = 3 }: { text: string; lines?: number } = $props();

	let expanded = $state(false);
	let el = $state<HTMLElement>();
	let overflows = $state(false);

	$effect(() => {
		void text;
		if (el && !expanded) overflows = el.scrollHeight > el.clientHeight + 1;
	});
</script>

<div class="px-4">
	<p
		bind:this={el}
		class="text-sm leading-relaxed whitespace-pre-line text-muted"
		style={expanded
			? ''
			: `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines};overflow:hidden`}
	>
		{text}
	</p>
	{#if overflows}
		<button
			type="button"
			class="mt-1 text-sm font-semibold text-text active:text-muted"
			onclick={() => (expanded = !expanded)}
		>
			{expanded ? 'Less' : 'More'}
		</button>
	{/if}
</div>
