<script lang="ts">
	import '../app.css';
	import Toaster from '#lib/components/ui/Toaster.svelte';
	import '#lib/theme/theme.svelte.ts';

	let { children } = $props();
</script>

{@render children()}
<Toaster />
