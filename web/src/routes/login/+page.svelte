<script lang="ts">
	import { page } from '$app/state';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';

	const messages: Record<string, string> = {
		access_denied: 'Spotify access was declined.',
		state_mismatch: 'Login expired, please try again.',
		exchange_failed: 'Spotify did not accept the login. Check the app credentials.'
	};
	const error = $derived(page.url.searchParams.get('error'));
</script>

<svelte:head><title>Log in · Spindle</title></svelte:head>

<main
	class="ambience flex min-h-dvh flex-col items-center justify-center gap-8 bg-[radial-gradient(circle_at_50%_30%,var(--amb-deep),var(--bg)_70%)] px-8 text-center"
	style="--amb-t:0;--amb-lift:0"
>
	<Vinyl seed="Spindle" size="min(16rem, 64vw)" spinning label="Spindle" sublabel="33⅓ rpm" />
	<div>
		<h1 class="text-3xl font-bold tracking-tight">Spindle</h1>
		<p class="mt-2 text-muted">Your Spotify library, pressed on vinyl.</p>
	</div>
	<!-- Full page navigation: the Go server redirects to Spotify. -->
	<a
		href="/api/auth/login"
		data-sveltekit-reload
		class="pressable rounded-full bg-primary px-8 py-3.5 font-bold text-on-primary shadow-lg shadow-black/30"
	>
		Log in with Spotify
	</a>
	{#if error}
		<p class="text-sm text-danger">{messages[error] ?? `Login failed (${error}).`}</p>
	{/if}
	<p class="max-w-xs text-xs text-subtle">
		Playback in the browser needs Spotify Premium. On phones, Spindle controls the Spotify app.
	</p>
</main>
