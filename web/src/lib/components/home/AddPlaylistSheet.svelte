<!--
  @component
  Home → Playlists → Add playlist. Three ways in:

  - From link: paste a Spotify playlist link. Only its ID is kept, with a
    name (looked up by Spindle's server from Spotify's public embed info,
    or typed) and a sleeve color. It plays on tap, live from Spotify.
  - New playlist: creates an empty private playlist on the account.
  - Edit links: rename, recolor or remove playlists added by link.
-->
<script lang="ts">
	import Link from '@lucide/svelte/icons/link';
	import ListPlus from '@lucide/svelte/icons/list-plus';
	import Pencil from '@lucide/svelte/icons/pencil';
	import { goto } from '$app/navigation';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import SheetAction from '#lib/components/ui/SheetAction.svelte';
	import RecordSleeve from '#lib/components/vinyl/RecordSleeve.svelte';
	import MediaRow from '#lib/components/media/MediaRow.svelte';
	import { ambienceVars, SLEEVE_TONES } from '#lib/color/ambience.ts';
	import { playlists } from '#lib/library/account.ts';
	import {
		linkPins,
		lookupPlaylistName,
		parsePlaylistLink,
		type LinkPin
	} from '#lib/library/link-pins.svelte.ts';
	import { createPlaylist } from '#lib/spotify/playlists.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';

	interface Props {
		open: boolean;
		onclose: () => void;
		/** After a link is saved (to show Saved) or a playlist created (Yours). */
		onadded?: (kind: 'link' | 'new') => void;
	}

	let { open, onclose, onadded }: Props = $props();

	type Step = 'menu' | 'link' | 'new' | 'manage';
	let step = $state<Step>('menu');

	// From link / editing a link.
	let link = $state('');
	let name = $state('');
	let tone = $state<number | null>(null);
	/** The link being edited (its ID can't change). */
	let editing = $state<LinkPin | null>(null);
	let lookup = $state<'idle' | 'busy' | 'failed'>('idle');
	/** Set once the user types a name, so a finished lookup doesn't overwrite it. */
	let nameTyped = false;

	// New playlist.
	let newName = $state('');
	let creating = $state(false);

	const id = $derived(editing?.id ?? parsePlaylistLink(link));
	const badLink = $derived(!editing && link.trim() !== '' && !id);
	/** Already in the playlist list (saved in Spotify): a link would be hidden behind it. */
	const listed = $derived(!editing && !!id && playlists.items.some((p) => p.id === id));
	const canSave = $derived(!!id && !listed && name.trim() !== '');

	$effect(() => {
		if (open) reset('menu');
	});

	// Look the name up once per pasted playlist.
	$effect(() => {
		if (editing || !id) return;
		const forId = id;
		lookup = 'busy';
		lookupPlaylistName(forId).then((title) => {
			if (forId !== id) return;
			lookup = title ? 'idle' : 'failed';
			if (title && !nameTyped) name = title;
		});
	});

	function reset(next: Step) {
		step = next;
		link = '';
		name = '';
		tone = null;
		editing = null;
		lookup = 'idle';
		nameTyped = false;
		newName = '';
	}

	function edit(pin: LinkPin) {
		reset('link');
		editing = pin;
		name = pin.name;
		tone = pin.tone;
		nameTyped = true;
	}

	function saveLink(e: SubmitEvent) {
		e.preventDefault();
		if (!id || !canSave) return;
		linkPins.save({ id, name: name.trim(), tone });
		toasts.show(editing ? 'Saved' : `Added ${name.trim()}`);
		if (!editing) onadded?.('link');
		onclose();
	}

	function removeLink() {
		if (!editing) return;
		linkPins.remove(editing.id);
		toasts.show(`Removed ${editing.name}`);
		reset(linkPins.items.length ? 'manage' : 'menu');
	}

	async function create(e: SubmitEvent) {
		e.preventDefault();
		const title = newName.trim();
		if (!title || creating) return;
		creating = true;
		try {
			const made = await createPlaylist(title);
			playlists.set([made, ...playlists.items], playlists.total + 1);
			onadded?.('new');
			onclose();
			await goto(`/playlist/${made.id}`);
		} catch (err) {
			toasts.error(err);
		} finally {
			creating = false;
		}
	}

	const field =
		'h-11 w-full rounded-card bg-surface px-4 text-base text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-primary/60';
</script>

<Sheet {open} {onclose}>
	{#if step === 'menu'}
		<h2 class="px-5 pb-2 text-center font-semibold">Add playlist</h2>
		<SheetAction
			icon={Link}
			label="From link"
			hint="Paste a Spotify playlist link, like one of your mixes"
			onclick={() => reset('link')}
		/>
		<SheetAction
			icon={ListPlus}
			label="New playlist"
			hint="Create an empty playlist on your Spotify account"
			onclick={() => reset('new')}
		/>
		{#if linkPins.items.length}
			<SheetAction
				icon={Pencil}
				label="Edit links"
				hint="Rename, recolor or remove playlists added by link"
				onclick={() => reset('manage')}
			/>
		{/if}
	{:else if step === 'link'}
		<form class="flex flex-col gap-4 px-5 pb-1" onsubmit={saveLink}>
			<h2 class="text-center font-semibold">{editing ? 'Edit link' : 'Add from link'}</h2>

			{#if !editing}
				<label class="flex flex-col gap-1.5">
					<span class="text-sm text-muted">Spotify link</span>
					<input
						class={field}
						bind:value={link}
						type="url"
						inputmode="url"
						autocomplete="off"
						placeholder="https://open.spotify.com/playlist/…"
					/>
					{#if badLink}
						<span class="text-[13px] text-danger">That isn't a Spotify playlist link.</span>
					{:else if listed}
						<span class="text-[13px] text-muted">That playlist is already in your list.</span>
					{/if}
				</label>
			{/if}

			<div class="flex items-center gap-4">
				<RecordSleeve seed={name || 'Playlist'} {tone} size="4.5rem" />
				<label class="flex min-w-0 flex-1 flex-col gap-1.5">
					<span class="text-sm text-muted">Name</span>
					<input
						class={field}
						bind:value={name}
						oninput={() => (nameTyped = true)}
						autocomplete="off"
						placeholder={lookup === 'busy' ? 'Looking up…' : 'Name this playlist'}
					/>
					{#if lookup === 'failed' && !name}
						<span class="text-[13px] text-muted">Couldn't find its name. Type one.</span>
					{/if}
				</label>
			</div>

			<div class="flex flex-col gap-2">
				<span class="text-sm text-muted">Color</span>
				<div class="flex items-center gap-2.5" role="radiogroup" aria-label="Sleeve color">
					<button
						type="button"
						role="radio"
						aria-checked={tone === null}
						aria-label="From the name"
						class={[
							'ambience size-9 rounded-full bg-ambience text-[11px] font-semibold text-white ring-offset-2 ring-offset-bg-raised',
							tone === null && 'ring-2 ring-text'
						]}
						style={ambienceVars(name || 'Playlist')}
						onclick={() => (tone = null)}
					>
						Auto
					</button>
					{#each SLEEVE_TONES as t (t)}
						<button
							type="button"
							role="radio"
							aria-checked={tone === t}
							aria-label="Color {SLEEVE_TONES.indexOf(t) + 1}"
							class={[
								'ambience size-9 rounded-full bg-ambience ring-offset-2 ring-offset-bg-raised',
								tone === t && 'ring-2 ring-text'
							]}
							style={ambienceVars(null, t)}
							onclick={() => (tone = t)}
						></button>
					{/each}
				</div>
			</div>

			<div class="flex gap-2 pt-1">
				{#if editing}
					<button
						type="button"
						class="h-11 flex-1 pressable rounded-full bg-surface font-semibold text-danger"
						onclick={removeLink}
					>
						Remove
					</button>
				{/if}
				<button
					type="submit"
					disabled={!canSave}
					class="h-11 flex-1 pressable rounded-full bg-primary font-semibold text-on-primary disabled:opacity-50"
				>
					{editing ? 'Save' : 'Add'}
				</button>
			</div>
		</form>
	{:else if step === 'new'}
		<form class="flex flex-col gap-4 px-5 pb-1" onsubmit={create}>
			<h2 class="text-center font-semibold">New playlist</h2>
			<label class="flex flex-col gap-1.5">
				<span class="text-sm text-muted">Name</span>
				<input class={field} bind:value={newName} autocomplete="off" placeholder="My playlist" />
			</label>
			<button
				type="submit"
				disabled={!newName.trim() || creating}
				class="h-11 pressable rounded-full bg-primary font-semibold text-on-primary disabled:opacity-50"
			>
				{creating ? 'Creating…' : 'Create'}
			</button>
		</form>
	{:else}
		<h2 class="px-5 pb-2 text-center font-semibold">Edit links</h2>
		<ul class="max-h-[55dvh] overflow-y-auto overscroll-contain">
			{#each linkPins.items as pin (pin.id)}
				<MediaRow
					cover="sleeve"
					title={pin.name}
					tone={pin.tone}
					subtitle="Added by link"
					onclick={() => edit(pin)}
				/>
			{/each}
		</ul>
	{/if}
</Sheet>
