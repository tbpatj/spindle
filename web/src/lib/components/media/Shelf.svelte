<!--
  @component
  Titled, horizontally scrolling row of cards.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="mt-7">
	<h2 class="mb-3 px-4 text-xl font-bold tracking-tight">{title}</h2>
	<div class="no-scrollbar flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4">
		{@render children()}
	</div>
</section>
