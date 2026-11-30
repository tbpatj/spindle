<script lang="ts">
	import '../app.css';
	import { afterNavigate } from '$app/navigation';
	import Toaster from '#lib/components/ui/Toaster.svelte';
	import { navHistory } from '#lib/utils/nav-history.ts';
	import '#lib/theme/theme.svelte.ts';

	let { children } = $props();

	afterNavigate(({ from }) => {
		if (from) navHistory.inApp = true;
	});
</script>

{@render children()}
<Toaster />
