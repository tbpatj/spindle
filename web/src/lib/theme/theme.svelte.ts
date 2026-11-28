import { browser } from '$app/env';

export const THEMES = ['violet', 'ember', 'mint'] as const;
export type ThemeName = (typeof THEMES)[number];

const KEY = 'spindle:theme';

/** Active theme. Tokens live in themes.css; this only flips data-theme on <html>. */
class Theme {
	name = $state<ThemeName>(read());

	set(name: ThemeName) {
		this.name = name;
		apply(name);
		try {
			localStorage.setItem(KEY, name);
		} catch {
			/* private mode: theme just won't persist */
		}
	}
}

function read(): ThemeName {
	if (!browser) return 'violet';
	try {
		const saved = localStorage.getItem(KEY) as ThemeName | null;
		if (saved && THEMES.includes(saved)) {
			apply(saved);
			return saved;
		}
	} catch {
		/* ignore */
	}
	return 'violet';
}

function apply(name: ThemeName) {
	if (browser) document.documentElement.dataset.theme = name;
}

export const theme = new Theme();
