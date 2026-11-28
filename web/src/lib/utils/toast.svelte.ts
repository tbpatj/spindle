export interface ToastMessage {
	id: number;
	text: string;
	tone: 'info' | 'error';
}

let nextId = 1;

/** Minimal toast queue; rendered by components/ui/Toaster.svelte. */
class Toasts {
	items = $state<ToastMessage[]>([]);

	show(text: string, tone: ToastMessage['tone'] = 'info', ms = 2400) {
		const id = nextId++;
		this.items = [...this.items, { id, text, tone }];
		setTimeout(() => this.dismiss(id), ms);
	}

	error(e: unknown) {
		this.show(e instanceof Error ? e.message : String(e), 'error', 4000);
	}

	dismiss(id: number) {
		this.items = this.items.filter((t) => t.id !== id);
	}
}

export const toasts = new Toasts();
