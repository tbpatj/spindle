<!--
  @component
  Log out, asking whether to delete what's saved on this device (playlists,
  liked songs, podcasts, profile). Kept data is reused on the next sign-in
  without refetching. Navigates to /login when done.
-->
<script lang="ts">
	import LogOut from '@lucide/svelte/icons/log-out';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import Sheet from '#lib/components/ui/Sheet.svelte';
	import SheetAction from '#lib/components/ui/SheetAction.svelte';
	import { logout } from '#lib/spotify/token.ts';

	let { open, onclose }: { open: boolean; onclose: () => void } = $props();

	let busy = $state(false);

	async function signOut(deleteData: boolean) {
		busy = true;
		await logout({ deleteData }).catch(() => {});
		location.assign('/login');
	}
</script>

<Sheet {open} onclose={() => !busy && onclose()}>
	<div class="px-5 pt-1 pb-3">
		<h2 class="text-lg font-bold">Log out of Spindle?</h2>
		<p class="mt-1 text-sm text-muted">
			Your playlists, liked songs and podcasts are saved on this device. Keep them to skip
			downloading them again next time you log in.
		</p>
	</div>
	<SheetAction
		icon={LogOut}
		label="Log out and keep saved data"
		hint="Next login opens instantly from this device"
		disabled={busy}
		onclick={() => signOut(false)}
	/>
	<SheetAction
		icon={Trash2}
		label="Log out and delete saved data"
		hint="Removes everything Spindle saved on this device"
		tone="danger"
		disabled={busy}
		onclick={() => signOut(true)}
	/>
	<SheetAction icon={X} label="Cancel" disabled={busy} onclick={onclose} />
</Sheet>
