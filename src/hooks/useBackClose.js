import { useEffect, useRef } from 'react';

/**
 * زر الرجوع في أندرويد يغلق النافذة المفتوحة بدل الخروج من التطبيق.
 *
 * الطريقة: خطوة "حارسة" واحدة فقط في سجل التصفح ما دامت هناك نافذة مفتوحة.
 * - فتح أول نافذة ← نضيف الخطوة الحارسة.
 * - زر الرجوع ← يغلق آخر نافذة، وإن بقيت نوافذ أخرى نعيد الخطوة الحارسة.
 * - إغلاق آخر نافذة من الواجهة ← نحذف الخطوة الحارسة.
 * المزامنة مؤجلة قليلاً، فالانتقال من نافذة إلى أخرى (إغلاق ثم فتح) لا يلمس السجل أصلاً.
 */
const stack = [];
let hasGuard = false;
let ignoreNextPop = false;
let syncTimer = null;
let listening = false;

function syncHistory() {
  syncTimer = null;
  if (stack.length > 0 && !hasGuard) {
    window.history.pushState({ khuttiOverlay: true }, '');
    hasGuard = true;
  } else if (stack.length === 0 && hasGuard) {
    hasGuard = false;
    ignoreNextPop = true;
    window.history.back();
  }
}

function scheduleSync() {
  if (syncTimer === null) syncTimer = window.setTimeout(syncHistory, 0);
}

function ensureListener() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('popstate', () => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      return;
    }
    hasGuard = false;
    const top = stack[stack.length - 1];
    if (top) top.close();
    scheduleSync();
  });
}

export function useBackClose(open, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    ensureListener();
    const entry = { close: () => closeRef.current() };
    stack.push(entry);
    scheduleSync();
    return () => {
      const index = stack.indexOf(entry);
      if (index !== -1) stack.splice(index, 1);
      scheduleSync();
    };
  }, [open]);
}
