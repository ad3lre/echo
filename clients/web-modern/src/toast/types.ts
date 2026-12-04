export type ToastSeverity = 'success' | 'info' | 'warning' | 'error';

export type ToastVariant = 'default' | 'message';

export type ToastAction = {
  id: string;
  label: string;
  kind?: 'primary' | 'secondary';
  keepOpen?: boolean;
  onClick: () => void;
};

/** Optional inline quick-reply on notification-style (message) toasts. */
export type ToastQuickReply = {
  placeholder?: string;
  /** Right-side label when the field is empty (default: Open). */
  openLabel?: string;
  /** Right-side label once the field has text (default: Send). */
  submitLabel?: string;
  /** Empty field + button click / Enter — open the thread. */
  onOpen?: () => void;
  /** Non-empty field + button click / Enter; host dismisses + success toast. */
  onSubmit?: (text: string) => void;
};

export type ToastInput = {
  message: string;
  title?: string;
  subtitle?: string;
  severity?: ToastSeverity;
  variant?: ToastVariant;
  /** Auto-dismiss delay. Defaults by severity / message / quick-reply. */
  durationMs?: number;
  /** Soft avatar for message toasts. */
  imageUrl?: string;
  badge?: string;
  actions?: ToastAction[];
  /** Soft quick-reply row: wide input + Open/Send. Best on `variant: "message"`. */
  quickReply?: ToastQuickReply;
  /** Countdown strip; defaults on whenever `durationMs > 0`. */
  showProgress?: boolean;
};

export type ToastItem = ToastInput & {
  id: string;
  severity: ToastSeverity;
  variant: ToastVariant;
  durationMs: number;
  createdAt: number;
};
