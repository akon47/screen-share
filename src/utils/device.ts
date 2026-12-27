// Phones and tablets cannot capture their screen in a browser. Android browsers
// expose the function but always refuse, so its presence alone proves nothing.
export function canCaptureScreen(): boolean {
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function' && !/Android/i.test(navigator.userAgent);
}

export function isTouchDevice(): boolean {
  return window.matchMedia?.('(pointer: coarse)').matches ?? false;
}
