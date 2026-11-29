/**
 * Whether the on-screen keyboard is probably open: a text field has focus on a
 * touch device. The tab bar and mini player hide meanwhile, so they stay put
 * behind the keyboard instead of riding up on top of it (iOS Safari can lift
 * fixed bars; Android is handled by `interactive-widget=resizes-visual`).
 */
const NON_TEXT = new Set([
	'button',
	'checkbox',
	'radio',
	'range',
	'color',
	'file',
	'submit',
	'reset'
]);

function isTextField(el: EventTarget | null): boolean {
	if (!(el instanceof HTMLElement)) return false;
	if (el instanceof HTMLTextAreaElement || el.isContentEditable) return true;
	return el instanceof HTMLInputElement && !NON_TEXT.has(el.type);
}

class Keyboard {
	open = $state(false);

	constructor() {
		if (typeof document === 'undefined') return;
		const touch = matchMedia('(pointer: coarse)');
		document.addEventListener('focusin', (e) => {
			this.open = touch.matches && isTextField(e.target);
		});
		document.addEventListener('focusout', (e) => {
			// Focus moving to another field keeps it open (focusin fires next).
			if (!isTextField(e.relatedTarget)) this.open = false;
		});
	}
}

export const keyboard = new Keyboard();
