/**
 * Spindle's tap-to-play rules:
 *
 *  - Something is playing  -> the tapped song goes into Spotify's queue. Each tap
 *    lands after the previous one (Spotify keeps manually queued items in FIFO
 *    order ahead of the playlist), so taps build an "up next" list.
 *  - Paused / nothing playing -> start a fresh session from the tapped song, with
 *    the rest of the source shuffled behind it.
 *
 * Limits of the public API: there is no endpoint to remove or reorder queue
 * items, or to clear the queue. Queued songs survive starting a new playlist,
 * exactly as in the Spotify app.
 */
import { ApiError } from '#lib/spotify/client.ts';
import * as remote from '#lib/spotify/player.ts';
import type { PlaySource, Track } from '#lib/spotify/types.ts';
import { shuffled } from '#lib/utils/shuffle.ts';
import { nowPlaying } from '#lib/components/player/now-playing.ts';
import { isEpisode, player } from './player.svelte';
import { video } from './video.svelte';

/** Spotify caps the `uris` body of a play request; keep well under it. */
const MAX_URIS = 100;

export type TapResult = 'queued' | 'started';

export async function tapTrack(track: Track, source: PlaySource): Promise<TapResult> {
	// Songs can't queue behind an episode playing in the video embed.
	if (player.isPlaying && player.track && !video.active) {
		try {
			await remote.addToQueue(track.uri);
			player.upNext = [...player.upNext, track];
			return 'queued';
		} catch (e) {
			// 404: the device that was playing is gone (see player.withDevice).
			if (!(e instanceof ApiError && e.status === 404)) throw e;
		}
	}
	await startFrom(source, { first: track, shuffle: true });
	return 'started';
}

interface StartOptions {
	first?: Track;
	shuffle: boolean;
}

/** Start playback of a whole source. Used by tap, play and shuffle buttons. */
export async function startFrom(source: PlaySource, { first, shuffle }: StartOptions) {
	player.unlockAudio();
	const lead = first ?? (shuffle ? pickRandom(source.tracks) : source.tracks[0]);

	// Episodes play their video by default, in Spotify's embed.
	if (isEpisode(lead) && player.preferredMode === 'video') {
		nowPlaying.open();
		const ctx = source.kind === 'context' ? source.uri : null;
		return player.playVideo(lead!, ctx);
	}

	if (video.active) video.stop();

	if (source.kind === 'context') {
		// Artist contexts can't start at a given song; Spotify picks the first.
		const offsetUri = source.uri.startsWith('spotify:artist:') ? undefined : lead?.uri;
		const deviceId = await player.withDevice(async (deviceId) => {
			await remote.play({ deviceId, contextUri: source.uri, offsetUri });
			return deviceId;
		});
		// Applied after play so the device is active; current song stays first.
		await remote.setShuffle(shuffle, deviceId).catch(() => {});
		if (!offsetUri) return void setTimeout(() => player.sync(), 800);
	} else {
		const rest = source.tracks.filter((t) => t.uri !== lead?.uri);
		const ordered = shuffle ? shuffled(rest) : rest;
		const uris = [lead, ...ordered].filter(Boolean).map((t) => t!.uri);
		const deviceId = await player.withDevice(async (deviceId) => {
			await remote.play({ deviceId, uris: uris.slice(0, MAX_URIS) });
			return deviceId;
		});
		await remote.setShuffle(false, deviceId).catch(() => {});
	}
	if (lead) player.markStarted(lead);
}

/** Is `source` what the player is currently playing from? */
export function isPlayingFrom(source: PlaySource): boolean {
	if (source.kind === 'context') return player.contextUri === source.uri;
	return !player.contextUri && source.tracks.some((t) => t.uri === player.track?.uri);
}

function pickRandom<T>(items: T[]): T | undefined {
	return items[Math.floor(Math.random() * items.length)];
}
