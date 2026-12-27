'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastKind = 'success' | 'error';
export type ToastItem = { id: number; kind: ToastKind; message: string };

const AUTO_DISMISS_MS = 5000;

export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((kind: ToastKind, message: string) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, kind, message }]);
  }, []);

  return { toasts, dismiss, success: (m: string) => show('success', m), error: (m: string) => show('error', m) };
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    // Errors stay until dismissed so they can't be missed.
    if (toast.kind === 'error') return;
    const timer = setTimeout(() => onDismiss(toast.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const isError = toast.kind === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-sm border px-4 py-3 text-sm shadow-lg ${
        isError
          ? 'bg-cream border-brand-orange text-brand-orange-dark'
          : 'bg-sand border-line text-cocoa'
      }`}
    >
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
        className="min-h-[44px] min-w-[44px] -my-3 -mr-3 flex items-center justify-center text-lg leading-none"
      >
        ×
      </button>
    </div>
  );
}

export default function Toasts({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed z-[60] bottom-4 left-4 right-4 sm:left-auto sm:w-96 flex flex-col gap-2">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
