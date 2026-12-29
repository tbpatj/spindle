/// <reference types="spotify-web-playback-sdk" />
/**
 * Loads Spotify's Web Playback SDK, turning this browser tab into a Spotify
 * Connect device. Requires Premium, and Spotify does not support it in mobile
 * browsers — on phones the app falls back to controlling another device.
 */
import { getToken } from '#lib/spotify/token.ts';

export type SdkStatus = 'loading' | 'ready' | 'unsupported' | 'premium-required' | 'error';

export interface SdkHandlers {
	onReady(deviceId: string): void;
	/** Spotify dropped this tab as a device (e.g. a phone suspended the tab). */
	onNotReady(): void;
	onStatus(status: SdkStatus, message?: string): void;
	onState(state: Spotify.PlaybackState | null): void;
}

const SRC = 'https://sdk.scdn.co/spotify-player.js';

let loader: Promise<void> | null = null;

function loadScript(): Promise<void> {
	loader ??= new Promise((resolve, reject) => {
		if (window.Spotify) return resolve();
		window.onSpotifyWebPlaybackSDKReady = () => resolve();
		const script = document.createElement('script');
		script.src = SRC;
		script.async = true;
		script.onerror = () => reject(new Error('Could not load the Spotify player'));
		document.head.appendChild(script);
	});
	return loader;
}

export async function createPlayer(h: SdkHandlers): Promise<Spotify.Player | null> {
	try {
		await loadScript();
	} catch (e) {
		h.onStatus('error', (e as Error).message);
		return null;
	}

	const player = new window.Spotify.Player({
		name: 'Spindle',
		volume: 0.8,
		// Lock screen and Bluetooth: track info, and next/previous instead of the
		// browser's default 15-second skips. The audio plays in the SDK's own
		// iframe, so only the SDK can set this up, not our page.
		enableMediaSession: true,
		getOAuthToken: (cb) => void getToken().then(cb)
	});

	player.addListener('ready', ({ device_id }) => {
		h.onReady(device_id);
		h.onStatus('ready');
	});
	player.addListener('not_ready', () => {
		h.onNotReady();
		h.onStatus('loading');
	});
	player.addListener('player_state_changed', (s) => h.onState(s));
	player.addListener('initialization_error', ({ message }) => h.onStatus('unsupported', message));
	player.addListener('authentication_error', ({ message }) => h.onStatus('error', message));
	player.addListener('account_error', ({ message }) => h.onStatus('premium-required', message));
	player.addListener('playback_error', ({ message }) => h.onStatus('error', message));

	const ok = await player.connect();
	if (!ok) h.onStatus('unsupported', 'This browser cannot play Spotify directly');
	return player;
}

/** Map an SDK state's current track into the app's Track shape. */
export function sdkTrack(t: Spotify.Track) {
	const id = t.id ?? t.uri.split(':').pop() ?? t.uri;
	return {
		id,
		uri: t.uri,
		name: t.name,
		artists: t.artists.map((a) => ({ id: a.uri.split(':').pop() ?? '', name: a.name, uri: a.uri })),
		album: {
			id: t.album.uri.split(':').pop() ?? '',
			name: t.album.name,
			uri: t.album.uri,
			images: t.album.images.map((i) => ({
				url: i.url,
				width: i.width ?? null,
				height: i.height ?? null
			}))
		},
		durationMs: t.duration_ms,
		explicit: false
	};
}
