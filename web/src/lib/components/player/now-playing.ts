import { pushState } from '$app/navigation';
import { page } from '$app/state';

/**
 * The full-screen player is a shallow-routing state, so the hardware/gesture
 * back button closes it like a real screen.
 */
export const nowPlaying = {
	get isOpen() {
		return !!page.state.nowPlaying;
	},
	open() {
		if (!page.state.nowPlaying) pushState('', { nowPlaying: true });
	},
	close() {
		if (page.state.nowPlaying) history.back();
	}
};
