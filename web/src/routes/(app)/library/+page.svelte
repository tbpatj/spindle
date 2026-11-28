<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import LogOut from '@lucide/svelte/icons/log-out';
	import MediaRow from '#lib/components/media/MediaRow.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { Paginator } from '#lib/library/paginator.svelte.ts';
	import { getMyPlaylists } from '#lib/spotify/library.ts';
	import { logout } from '#lib/spotify/token.ts';
	import { THEMES, theme } from '#lib/theme/theme.svelte.ts';
	import { inView } from '#lib/utils/attachments.ts';
	import { plural } from '#lib/utils/format.ts';

	let { data } = $props();

	const playlists = $derived(new Paginator((offset) => getMyPlaylists(offset), data.first));

	async function signOut() {
		await logout();
		location.assign('/login');
	}
</script>

<svelte:head><title>Your Library · Spindle</title></svelte:head>

<header class="flex items-center justify-between px-4 pt-[calc(var(--safe-t)+1rem)] pb-3">
	<h1 class="text-2xl font-bold tracking-tight">Your Library</h1>
	<IconButton icon={LogOut} label="Log out" onclick={signOut} class="text-muted!" />
</header>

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

<ul>
	<MediaRow title="Liked Songs" href="/collection/tracks" subtitle="Playlist">
		{#snippet lead()}<Heart size={15} class="text-primary" fill="currentColor" />{/snippet}
	</MediaRow>
	{#each playlists.items as p (p.id)}
		<MediaRow
			title={p.name}
			href="/playlist/{p.id}"
			subtitle="Playlist · {p.ownerName} · {plural(p.total, 'song')}"
		/>
	{/each}
</ul>

{#if playlists.loading}
	<Spinner />
{:else if !playlists.done}
	<div {@attach inView(() => playlists.more())} class="h-px"></div>
{/if}
