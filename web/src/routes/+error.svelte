<script lang="ts">
	import { page } from '$app/state';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
</script>

<main class="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
	<Vinyl seed="error" size="8rem" label={String(page.status)} />
	<h1 class="text-xl font-bold">Something skipped</h1>
	<p class="text-sm text-muted">{page.error?.message}</p>
	<a href="/" class="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary">
		Back home
	</a>
</main>
