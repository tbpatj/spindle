import type { Track } from '#lib/spotify/types.ts';

/** Which track the action sheet is showing (one sheet for the whole app). */
class TrackMenu {
	track = $state<Track | null>(null);
	open(track: Track) {
		this.track = track;
	}
	close() {
		this.track = null;
	}
}

export const trackMenu = new TrackMenu();
