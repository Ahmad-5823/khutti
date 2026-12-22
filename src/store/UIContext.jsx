import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useBackClose } from '../hooks/useBackClose.js';

const UIContext = createContext(null);

/**
 * خدمات واجهة مشتركة: الإشعارات المؤقتة (Toast) مع زر تراجع، ونافذة التأكيد.
 */
export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const timers = useRef(new Map());

  const dismissToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    (message, options = {}) => {
      const id = `${Date.now()}-${Math.random()}`;
      const duration = options.duration ?? (options.action ? 5000 : 2600);
      setToasts((list) => [
        // إشعار واحد في كل مرة، مع إبقاء الإشعار الدائم (تحديث التطبيق)
        ...list.filter((t) => t.sticky),
        { id, message, action: options.action || null, sticky: duration === Infinity },
      ]);
      if (duration !== Infinity) {
        timers.current.set(
          id,
          window.setTimeout(() => dismissToast(id), duration)
        );
      }
      return id;
    },
    [dismissToast]
  );

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setConfirmState({ ...options, resolve });
      }),
    []
  );

  const closeConfirm = (result) => {
    if (!confirmState) return;
    confirmState.resolve(result);
    setConfirmState(null);
  };

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  return (
    <UIContext.Provider value={{ toast, confirm, dismissToast }}>
      {children}

      <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[70] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-center gap-3 rounded-2xl bg-ink-800 px-4 py-3 text-sm text-white shadow-lift dark:bg-white dark:text-ink-900"
            role="status"
          >
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="shrink-0 rounded-lg px-2 py-1 font-semibold text-brand-300 active:bg-white/10 dark:text-brand-700 dark:active:bg-black/5"
                onClick={() => {
                  t.action.onClick();
                  dismissToast(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>

      <ConfirmDialog state={confirmState} onClose={closeConfirm} />
    </UIContext.Provider>
  );
}

function ConfirmDialog({ state, onClose }) {
  const open = Boolean(state);
  useBackClose(open, () => onClose(false));
  if (!state) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-6">
      <button
        type="button"
        aria-label="إغلاق"
        className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px]"
        onClick={() => onClose(false)}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        className="relative w-full max-w-sm animate-pop-in rounded-3xl bg-white p-5 shadow-lift dark:bg-ink-800"
      >
        <div className="flex items-start gap-3">
          {state.danger && (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300">
              <AlertTriangle size={18} />
            </span>
          )}
          <div className="flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{state.title}</h3>
            {state.message && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{state.message}</p>
            )}
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            className={`flex-1 rounded-2xl py-3 text-sm font-semibold text-white active:scale-[0.98] ${
              state.danger ? 'bg-rose-600 dark:bg-rose-500' : 'bg-brand-600'
            }`}
            onClick={() => onClose(true)}
          >
            {state.confirmLabel || 'تأكيد'}
          </button>
          <button
            type="button"
            className="flex-1 rounded-2xl bg-slate-100 py-3 text-sm font-semibold text-slate-700 active:scale-[0.98] dark:bg-white/10 dark:text-slate-200"
            onClick={() => onClose(false)}
          >
            {state.cancelLabel || 'إلغاء'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}
