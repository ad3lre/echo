import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ToastHost } from './ToastHost';
import { subscribeToasts } from './toastBus';
import type { ToastInput, ToastItem } from './types';
import './toast.css';

const MAX_TOASTS = 3;
const DEFAULT_DURATION: Record<ToastItem['severity'], number> = {
  info: 4200,
  success: 3600,
  warning: 5200,
  error: 6400,
};

type ToastContextValue = {
  push: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function makeId() {
  return `toast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function resolveDurationMs(input: ToastInput): number {
  if (typeof input.durationMs === 'number') {
    return Math.max(0, input.durationMs);
  }
  if (input.quickReply) return 12_000;
  if ((input.variant ?? 'default') === 'message') return 8000;
  return DEFAULT_DURATION[input.severity ?? 'info'];
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const clearTimer = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (!timer) return;
    clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((list) => list.filter((row) => row.id !== id));
    },
    [clearTimer],
  );

  const clear = useCallback(() => {
    for (const id of timers.current.keys()) clearTimer(id);
    setToasts([]);
  }, [clearTimer]);

  const push = useCallback(
    (input: ToastInput) => {
      const severity = input.severity ?? 'info';
      const variant = input.variant ?? 'default';
      const durationMs = resolveDurationMs(input);
      const item: ToastItem = {
        ...input,
        id: makeId(),
        message: input.message.trim(),
        title: input.title?.trim() || undefined,
        subtitle: input.subtitle?.trim() || undefined,
        severity,
        variant,
        durationMs,
        createdAt: Date.now(),
        // Timed toasts always show the countdown strip unless explicitly off.
        showProgress: input.showProgress ?? durationMs > 0,
      };

      setToasts((list) => {
        const next = [...list, item];
        if (next.length <= MAX_TOASTS) return next;
        const dropped = next.slice(0, next.length - MAX_TOASTS);
        for (const row of dropped) clearTimer(row.id);
        return next.slice(-MAX_TOASTS);
      });

      return item.id;
    },
    [clearTimer],
  );

  useEffect(() => subscribeToasts((detail) => push(detail)), [push]);

  useEffect(
    () => () => {
      for (const id of timers.current.keys()) clearTimer(id);
    },
    [clearTimer],
  );

  const value = useMemo(
    () => ({ push, dismiss, clear }),
    [push, dismiss, clear],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <ToastHost toasts={toasts} onDismiss={dismiss} />,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
