/**
 * The single source of truth for playback. State arrives from two places:
 *  - the Web Playback SDK (instant events) when this tab is the active device;
 *  - polling GET /me/player when another device (phone, desktop app) plays.
 * Commands are optimistic: UI updates first, then the API call, then a resync.
 */
import { ApiError } from '#lib/spotify/client.ts';
import * as remote from '#lib/spotify/player.ts';
import type { Track } from '#lib/spotify/types.ts';
import { rateLimit } from '#lib/spotify/rate-limit.svelte.ts';
import { createPlayer, sdkTrack, type SdkStatus } from './sdk';

const POLL_MS = 4000;
/** After a 429 on the player state, poll it again only after this long. */
const POLL_BACKOFF_MS = 60_000;

export class NoDeviceError extends Error {
	constructor(sdkStatus: SdkStatus) {
		super(
			// The in-browser player hasn't become ready. If it never does, a content
			// blocker is usually blocking Spotify's embedded player (sdk.scdn.co).
			sdkStatus === 'loading'
				? "Spotify's browser player isn't ready. If this keeps happening, turn off content blockers for this site."
				: 'Open Spotify on one of your devices, then try again.'
		);
	}
}

class PlayerStore {
	track = $state<Track | null>(null);
	isPlaying = $state(false);
	shuffle = $state(false);
	repeat = $state<remote.RemoteState['repeat']>('off');
	contextUri = $state<string | null>(null);
	deviceName = $state('');
	sdkStatus = $state<SdkStatus>('loading');
	sdkMessage = $state('');
	/** 1 = forward, -1 = back. Drives which way records roll on track change. */
	direction = $state<1 | -1>(1);
	/** Tracks this session added to Spotify's queue, in play order. */
	upNext = $state<Track[]>([]);

	#positionMs = $state(0);
	#syncedAt = $state(Date.now());
	#localDeviceId: string | null = null;
	#activeDeviceId: string | null = null;
	#sdk: Spotify.Player | null = null;
	#poll: ReturnType<typeof setInterval> | null = null;
	#pollPausedUntil = 0;

	durationMs = $derived(this.track?.durationMs ?? 0);

	/** Interpolated position. Pass `clock.now` to make it reactive. */
	positionAt(now: number): number {
		if (!this.isPlaying) return this.#positionMs;
		return Math.min(this.durationMs, this.#positionMs + (now - this.#syncedAt));
	}

	async init() {
		if (this.#poll) return;
		this.#poll = setInterval(() => this.#pollIfRemote(), POLL_MS);
		void this.sync();
		this.#sdk = await createPlayer({
			onReady: (id) => (this.#localDeviceId = id),
			onStatus: (s, msg) => {
				this.sdkStatus = s;
				this.sdkMessage = msg ?? '';
			},
			onState: (s) => s && this.#applySdk(s)
		});
	}

	async sync() {
		const s = await remote.getState().catch((e) => {
			if (e instanceof ApiError && e.status === 429) {
				this.#pollPausedUntil = Date.now() + POLL_BACKOFF_MS;
			}
			return null;
		});
		if (!s) return;
		this.#activeDeviceId = s.deviceId;
		this.deviceName = s.deviceName;
		this.isPlaying = s.isPlaying;
		this.shuffle = s.shuffle;
		this.repeat = s.repeat;
		this.contextUri = s.contextUri;
		this.#setPosition(s.progressMs);
		this.#setTrack(s.track);
	}

	/** Device to send a play command to; undefined means "the active one". */
	async targetDevice(): Promise<string | undefined> {
		// Prefer streaming in this browser; Spotify transfers playback here.
		if (this.#localDeviceId) return this.#localDeviceId;
		if (this.#activeDeviceId) return undefined;
		const devices = await remote.getDevices();
		const pick = devices.find((d) => d.isActive) ?? devices[0];
		if (!pick) throw new NoDeviceError(this.sdkStatus);
		return pick.id;
	}

	/** Must run inside a user gesture once, so mobile browsers allow audio. */
	unlockAudio() {
		void this.#sdk?.activateElement();
	}

	async toggle() {
		this.unlockAudio();
		const playing = this.isPlaying;
		this.#setPosition(this.positionAt(Date.now()));
		this.isPlaying = !playing;
		await this.#run(() => (playing ? remote.pause() : this.#resume()));
	}

	async next() {
		this.direction = 1;
		await this.#run(remote.next);
	}

	async previous() {
		// Like Spotify: restart the song unless we are in its first 3 seconds.
		if (this.positionAt(Date.now()) > 3000) return this.seek(0);
		this.direction = -1;
		setTimeout(() => (this.direction = 1), 1500);
		await this.#run(remote.previous);
	}

	async seek(ms: number) {
		this.#setPosition(Math.max(0, Math.min(ms, this.durationMs)));
		await this.#run(() => remote.seek(ms));
	}

	async setShuffle(on: boolean) {
		this.shuffle = on;
		await this.#run(() => remote.setShuffle(on));
	}

	async cycleRepeat() {
		const order = ['off', 'context', 'track'] as const;
		this.repeat = order[(order.indexOf(this.repeat) + 1) % order.length];
		await this.#run(() => remote.setRepeat(this.repeat));
	}

	/** Called after we start playback ourselves, so polling picks up the new device. */
	markStarted(track: Track) {
		this.#setTrack(track);
		this.isPlaying = true;
		this.#setPosition(0);
		setTimeout(() => this.sync(), 800);
	}

	async #resume() {
		await remote.resume(await this.targetDevice());
	}

	async #run(cmd: () => Promise<unknown>) {
		try {
			await cmd();
		} finally {
			setTimeout(() => this.sync(), 600);
		}
	}

	#pollIfRemote() {
		const localActive = this.#localDeviceId && this.#activeDeviceId === this.#localDeviceId;
		const visible = document.visibilityState === 'visible';
		const paused = rateLimit.active || Date.now() < this.#pollPausedUntil;
		if (visible && !localActive && !paused) void this.sync();
	}

	#applySdk(s: Spotify.PlaybackState) {
		this.#activeDeviceId = this.#localDeviceId;
		this.deviceName = 'This device';
		this.isPlaying = !s.paused;
		this.shuffle = s.shuffle;
		this.repeat = (['off', 'context', 'track'] as const)[s.repeat_mode] ?? 'off';
		this.contextUri = s.context?.uri ?? null;
		this.#positionMs = s.position;
		this.#syncedAt = s.timestamp || Date.now();
		this.#setTrack(sdkTrack(s.track_window.current_track));
	}

	#setPosition(ms: number) {
		this.#positionMs = ms;
		this.#syncedAt = Date.now();
	}

	#setTrack(track: Track | null) {
		if (track?.uri === this.track?.uri) return;
		this.track = track;
		// Drop queued items once Spotify reaches them.
		const at = this.upNext.findIndex((t) => t.uri === track?.uri);
		if (at >= 0) this.upNext = this.upNext.slice(at + 1);
	}
}

export const player = new PlayerStore();
