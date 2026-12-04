let element: HTMLElement | null = null;

export function setLockElement(el: HTMLElement | null) {
  element = el;
}

export function isLocked() {
  return !!element && document.pointerLockElement === element;
}

/** Browsers may refuse (no user gesture, or too soon after Esc); the HUD then asks for a click. */
export function requestLock() {
  if (!element || isLocked()) return;
  try {
    const result = element.requestPointerLock() as unknown as Promise<void> | undefined;
    result?.catch?.(() => {});
  } catch {
    /* ignored: the HUD hint covers it */
  }
}

export function releaseLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
