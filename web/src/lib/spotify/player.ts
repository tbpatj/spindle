/** Spotify Connect playback endpoints. All target the user's active device unless deviceId is set. */
import { api } from './client';
import * as n from './normalize';
import type { Track } from './types';

export interface RemoteState {
	deviceId: string | null;
	deviceName: string;
	isPlaying: boolean;
	progressMs: number;
	shuffle: boolean;
	repeat: 'off' | 'context' | 'track';
	contextUri: string | null;
	track: Track | null;
}

export interface Device {
	id: string;
	name: string;
	type: string;
	isActive: boolean;
}

export interface PlayRequest {
	deviceId?: string;
	contextUri?: string;
	uris?: string[];
	offsetUri?: string;
	positionMs?: number;
}

export async function getState(): Promise<RemoteState | null> {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const raw = await api<any>('/me/player', { query: { additional_types: 'track,episode' } });
	if (!raw) return null;
	return {
		deviceId: raw.device?.id ?? null,
		deviceName: raw.device?.name ?? '',
		isPlaying: !!raw.is_playing,
		progressMs: raw.progress_ms ?? 0,
		shuffle: !!raw.shuffle_state,
		repeat: raw.repeat_state ?? 'off',
		contextUri: raw.context?.uri ?? null,
		track: n.playable(raw.item)
	};
}

export async function getDevices(): Promise<Device[]> {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const raw = await api<{ devices: any[] }>('/me/player/devices');
	return (raw?.devices ?? []).map((d) => ({
		id: d.id,
		name: d.name,
		type: d.type,
		isActive: d.is_active
	}));
}

export function play(req: PlayRequest): Promise<void> {
	return api('/me/player/play', {
		method: 'PUT',
		query: { device_id: req.deviceId },
		body: {
			context_uri: req.contextUri,
			uris: req.uris,
			offset: req.offsetUri ? { uri: req.offsetUri } : undefined,
			position_ms: req.positionMs
		}
	});
}

export const resume = (deviceId?: string) =>
	api<void>('/me/player/play', { method: 'PUT', query: { device_id: deviceId } });
export const pause = () => api<void>('/me/player/pause', { method: 'PUT' });
export const next = () => api<void>('/me/player/next', { method: 'POST' });
export const previous = () => api<void>('/me/player/previous', { method: 'POST' });
export const seek = (ms: number) =>
	api<void>('/me/player/seek', { method: 'PUT', query: { position_ms: Math.round(ms) } });
export const setShuffle = (on: boolean, deviceId?: string) =>
	api<void>('/me/player/shuffle', { method: 'PUT', query: { state: on, device_id: deviceId } });
export const setRepeat = (state: RemoteState['repeat']) =>
	api<void>('/me/player/repeat', { method: 'PUT', query: { state } });
export const addToQueue = (uri: string, deviceId?: string) =>
	api<void>('/me/player/queue', { method: 'POST', query: { uri, device_id: deviceId } });
export const transfer = (deviceId: string, playNow = false) =>
	api<void>('/me/player', { method: 'PUT', body: { device_ids: [deviceId], play: playNow } });
