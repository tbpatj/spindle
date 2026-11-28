<!--
  @component
  Top of a playlist-like page: big vinyl, kind, title, description.
-->
<script lang="ts">
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';

	interface Props {
		kind: string;
		title: string;
		seed: string;
		description?: string;
		owner?: string;
		spinning?: boolean;
	}

	let { kind, title, seed, description, owner, spinning = false }: Props = $props();
</script>

<div class="flex flex-col items-center px-6 pt-2 text-center">
	<Vinyl {seed} size="min(14rem, 58vw)" {spinning} label={title} sublabel={owner} />
	<p class="mt-5 text-sm text-muted">{kind}</p>
	<h1 class="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight text-balance">{title}</h1>
	{#if description}
		<p class="mt-2 line-clamp-2 text-sm text-muted">{description}</p>
	{/if}
</div>
