import type { Track } from '#lib/spotify/types.ts';

/** Which track the action sheet (and the playlist picker) is showing. One of each app-wide. */
class TrackMenu {
	track = $state<Track | null>(null);
	/** Track being added to a playlist; opens the playlist picker. */
	pickerTrack = $state<Track | null>(null);

	open(track: Track) {
		this.track = track;
	}
	close() {
		this.track = null;
	}
	pickPlaylist(track: Track) {
		this.track = null;
		this.pickerTrack = track;
	}
	closePicker() {
		this.pickerTrack = null;
	}
}

export const trackMenu = new TrackMenu();
