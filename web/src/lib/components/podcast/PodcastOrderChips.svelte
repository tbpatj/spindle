<!--
  @component
  Recent · Recently played · A–Z for the followed-podcasts grid. Remembers
  the choice on this device. Sorting reads saved data only, so switching
  never makes a request.
-->
<script lang="ts">
	import Chip from '#lib/components/ui/Chip.svelte';
	import {
		PODCAST_ORDERS,
		savePodcastOrder,
		type PodcastOrder
	} from '#lib/library/podcast-order.ts';

	let { order = $bindable() }: { order: PodcastOrder } = $props();

	function pick(next: PodcastOrder) {
		order = next;
		savePodcastOrder(next);
	}
</script>

<div
	class="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4"
	role="group"
	aria-label="Sort podcasts"
>
	{#each PODCAST_ORDERS as o (o.id)}
		<Chip selected={order === o.id} onclick={() => pick(o.id)}>{o.label}</Chip>
	{/each}
</div>
