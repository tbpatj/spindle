/**
 * Geometry for scrubbing by spinning the record.
 *
 * Visual spin and scrub speed are deliberately decoupled: the disc turns at a
 * real 33⅓ rpm while playing, but one full turn by hand scrubs MS_PER_TURN,
 * which keeps scrubbing a 4-minute song practical (~20 turns end to end).
 */

/** 33⅓ rpm = 200°/s. */
export const DEG_PER_MS = 0.2;

/** Milliseconds of audio per full 360° turn by hand. */
export const MS_PER_TURN = 12_000;

/** Below this much rotation a press counts as a tap (toggles play). */
export const TAP_DEG = 4;

/** Angle in degrees (0 = 12 o'clock, clockwise) of a pointer around an element's center. */
export function pointerAngle(e: PointerEvent, el: Element): number {
	const r = el.getBoundingClientRect();
	const dx = e.clientX - (r.left + r.width / 2);
	const dy = e.clientY - (r.top + r.height / 2);
	return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

/** Shortest signed difference between two angles, in (-180, 180]. */
export function angleDelta(from: number, to: number): number {
	let d = (to - from) % 360;
	if (d > 180) d -= 360;
	if (d <= -180) d += 360;
	return d;
}

export function degToMs(deg: number): number {
	return (deg / 360) * MS_PER_TURN;
}

export function clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, n));
}
