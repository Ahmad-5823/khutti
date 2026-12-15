import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBackClose } from '../hooks/useBackClose.js';

let scrollLocks = 0;

function useScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    scrollLocks += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = '';
    };
  }, [active]);
}

// يرفع النافذة فوق لوحة المفاتيح في iOS
function useKeyboardInset(active) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return undefined;
    const update = () => {
      const value = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setInset(value > 60 ? value : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [active]);
  return inset;
}

/**
 * نافذة سفلية (Bottom Sheet) — مناسبة للاستخدام بيد واحدة
 */
export default function Sheet({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  dismissible = true,
  tall = false,
  headerAction,
}) {
  useBackClose(open && dismissible, onClose);
  useScrollLock(open);
  const keyboardInset = useKeyboardInset(open);

  useEffect(() => {
    if (!open || !dismissible) return undefined;
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ paddingBottom: keyboardInset }}>
      <div
        className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px]"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={`relative flex w-full max-w-md animate-sheet-in flex-col rounded-t-[28px] bg-white shadow-lift dark:bg-ink-800 ${
          tall ? 'h-[92dvh]' : 'max-h-[92dvh]'
        }`}
        style={{ maxHeight: keyboardInset ? `calc(100dvh - ${keyboardInset}px - 1rem)` : undefined }}
      >
        <div className="flex justify-center pb-1 pt-2.5">
          <span className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-white/15" />
        </div>

        {(title || dismissible) && (
          <header className="flex items-start gap-3 px-5 pb-3 pt-1">
            {icon && (
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {title && <h2 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
            {headerAction}
            {dismissible && (
              <button type="button" onClick={onClose} aria-label="إغلاق" className="icon-btn -me-2 -mt-1">
                <X size={20} />
              </button>
            )}
          </header>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>

        {footer && (
          <div className="border-t border-slate-100 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 dark:border-white/10">
            {footer}
          </div>
        )}
        {!footer && <div className="pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </div>,
    document.body
  );
}
