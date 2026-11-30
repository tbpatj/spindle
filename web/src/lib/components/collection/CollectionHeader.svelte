<!--
  @component
  Top of a playlist-like page: the record sleeve (its record slides out and
  spins while it plays), kind, title, description.
-->
<script lang="ts">
	import RecordSleeve from '#lib/components/vinyl/RecordSleeve.svelte';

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
	<RecordSleeve {seed} size="min(14rem, 58vw)" {title} sub={owner} withRecord playing={spinning} />
	<p class="mt-5 text-sm text-muted">{kind}</p>
	<h1 class="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight text-balance">{title}</h1>
	{#if description}
		<p class="mt-2 line-clamp-2 text-sm text-muted">{description}</p>
	{/if}
</div>
