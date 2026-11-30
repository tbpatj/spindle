<!--
  @component
  First-download spinner and error line for views built on saved collections.
-->
<script lang="ts">
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import type { CollectionState } from '#lib/library/saved-collection.svelte.ts';

	let { collections }: { collections: CollectionState[] } = $props();

	const loading = $derived(collections.some((c) => c.loading && !c.loaded));
	const error = $derived(collections.find((c) => c.error && !c.loaded)?.error);
</script>

{#if loading}
	<Spinner />
{:else if error}
	<p class="px-4 py-6 text-center text-sm text-danger">{error}</p>
{/if}
