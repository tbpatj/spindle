<!--
  @component
  Thin, non-interactive progress indicator (mini player).
-->
<script lang="ts">
	let { value, max }: { value: number; max: number } = $props();
	const pct = $derived(max > 0 ? Math.min(100, (value / max) * 100) : 0);
</script>

<div
	class="h-0.5 w-full overflow-hidden rounded-full bg-text/15"
	role="progressbar"
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={value}
>
	<div class="h-full rounded-full bg-primary" style:width="{pct}%"></div>
</div>
