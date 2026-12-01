<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import { onMount } from 'svelte';
	import LogOut from '@lucide/svelte/icons/log-out';
	import LogoutSheet from '#lib/components/layout/LogoutSheet.svelte';
	import MediaRow from '#lib/components/media/MediaRow.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import PullToRefresh from '#lib/components/ui/PullToRefresh.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { playlists } from '#lib/library/account.ts';
	import { THEMES, theme } from '#lib/theme/theme.svelte.ts';
	import { plural } from '#lib/utils/format.ts';

	// The saved playlist list (shared with Home): fetched only if never saved.
	onMount(() => {
		playlists.load().catch(() => {});
	});

	let loggingOut = $state(false);
</script>

<svelte:head><title>Your Library · Spindle</title></svelte:head>

<header class="flex items-center justify-between px-4 pt-[calc(var(--safe-t)+1rem)] pb-3">
	<h1 class="text-2xl font-bold tracking-tight">Your Library</h1>
	<IconButton
		icon={LogOut}
		label="Log out"
		onclick={() => (loggingOut = true)}
		class="text-muted!"
	/>
</header>

<LogoutSheet open={loggingOut} onclose={() => (loggingOut = false)} />

<div class="flex items-center gap-2 px-4 pb-4 text-xs text-muted">
	Theme
	{#each THEMES as name (name)}
		<button
			type="button"
			class={[
				'rounded-full px-3 py-1 capitalize',
				theme.name === name ? 'bg-primary text-on-primary' : 'bg-surface'
			]}
			onclick={() => theme.set(name)}
		>
			{name}
		</button>
	{/each}
</div>

<PullToRefresh onrefresh={() => playlists.refresh()}>
	<ul>
		<MediaRow title="Liked Songs" href="/collection/tracks" subtitle="Playlist" cover="sleeve">
			{#snippet lead()}<Heart size={15} class="text-primary" fill="currentColor" />{/snippet}
		</MediaRow>
		{#each playlists.items as p (p.id)}
			<MediaRow
				cover="sleeve"
				title={p.name}
				href="/playlist/{p.id}"
				subtitle="Playlist · {p.ownerName} · {plural(p.total, 'song')}"
			/>
		{/each}
	</ul>
	{#if playlists.loading && !playlists.loaded}
		<Spinner />
	{:else if playlists.error && !playlists.loaded}
		<p class="px-4 py-6 text-center text-sm text-danger">{playlists.error}</p>
	{/if}
</PullToRefresh>
