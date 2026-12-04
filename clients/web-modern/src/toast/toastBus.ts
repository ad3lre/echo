import type { ToastInput, ToastSeverity } from './types';

export const ECHO_TOAST_EVENT = 'echo-modern:toast';

export function dispatchToast(detail: ToastInput): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<ToastInput>(ECHO_TOAST_EVENT, { detail }),
  );
}

export function toast(
  message: string,
  severity: ToastSeverity = 'info',
  extra?: Omit<ToastInput, 'message' | 'severity'>,
): void {
  dispatchToast({ message, severity, ...extra });
}

export function subscribeToasts(
  handler: (detail: ToastInput) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const onEvent = (event: Event) => {
    const detail = (event as CustomEvent<ToastInput>).detail;
    if (!detail?.message?.trim()) return;
    handler(detail);
  };
  window.addEventListener(ECHO_TOAST_EVENT, onEvent);
  return () => window.removeEventListener(ECHO_TOAST_EVENT, onEvent);
}
