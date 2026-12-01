<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { IDB_NAME } from '#lib/utils/idb.ts';
	import { navHistory } from '#lib/utils/nav-history.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import { page } from '$app/state';
	import LogoutSheet from '#lib/components/layout/LogoutSheet.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import { logout } from '#lib/spotify/token.ts';

	let busy = $state(false);

	/**
	 * Spotify rate limited the page being opened: that's temporary, not a
	 * broken app. Say so in a toast and go back to where the user was (or
	 * Home, which works from saved data), instead of this full screen.
	 */
	const rateLimited = $derived(!!page.error?.rateLimited);
	onMount(() => {
		if (!page.error?.rateLimited) return;
		toasts.show(page.error.message, 'error', 4000);
		if (navHistory.inApp) history.back();
		else void goto('/', { replace: true });
	});

	/** Full reload: refetches the token and reruns every load from scratch. */
	function retry() {
		location.reload();
	}

	let loggingOut = $state(false);

	/** Last resort: drop the service worker, its caches and the session, then start over. */
	async function reset() {
		busy = true;
		try {
			const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
			await Promise.all(regs.map((r) => r.unregister()));
			const keys = (await caches?.keys()) ?? [];
			await Promise.all(keys.map((k) => caches.delete(k)));
			indexedDB?.deleteDatabase(IDB_NAME);
			await logout({ deleteData: true });
		} catch {
			// Keep going: a hard reload still helps.
		}
		location.href = '/login';
	}
</script>

{#if !rateLimited}
	<main class="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
		<Vinyl seed="error" size="8rem" label={String(page.status)} />
		<h1 class="text-xl font-bold">Something skipped</h1>
		<p class="max-w-sm text-sm break-words text-muted">{page.error?.message}</p>

		<div class="mt-2 flex flex-col items-stretch gap-2.5">
			<button
				type="button"
				onclick={retry}
				disabled={busy}
				class="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary"
			>
				Try again
			</button>
			<a
				href="/"
				data-sveltekit-reload
				class="rounded-full bg-surface px-6 py-2.5 text-sm font-semibold"
			>
				Back home
			</a>
			<button
				type="button"
				onclick={() => (loggingOut = true)}
				disabled={busy}
				class="rounded-full bg-surface px-6 py-2.5 text-sm font-semibold"
			>
				Log out &amp; sign in again
			</button>
			<button
				type="button"
				onclick={reset}
				disabled={busy}
				class="mt-1 text-xs text-subtle underline"
			>
				Reset app (clear cache &amp; session)
			</button>
		</div>

		<p class="mt-2 text-xs text-subtle">{page.url.pathname}</p>
	</main>
	<LogoutSheet open={loggingOut} onclose={() => (loggingOut = false)} />
{/if}
