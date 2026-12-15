import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { INSTALLABLE_EVENT, canPromptInstall, promptInstall, isStandalone } from '../registerSW.js';

const DISMISS_KEY = 'khutti:install-dismissed';

// بطاقة صغيرة تقترح تثبيت التطبيق (أندرويد/كروم) — تختفي نهائياً عند إغلاقها
export default function InstallBanner() {
  const [available, setAvailable] = useState(() => canPromptInstall());
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch (error) {
      return false;
    }
  });

  useEffect(() => {
    const update = () => setAvailable(canPromptInstall());
    window.addEventListener(INSTALLABLE_EVENT, update);
    return () => window.removeEventListener(INSTALLABLE_EVENT, update);
  }, []);

  if (!available || dismissed || isStandalone()) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch (error) {
      // التخزين غير متاح — يكفي الإخفاء لهذه الجلسة
    }
  };

  return (
    <div className="flex animate-fade-in items-center gap-3 rounded-3xl bg-brand-600 p-3.5 text-white dark:bg-brand-700">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
        <Smartphone size={20} />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-snug">ثبّت «خطّتي» على شاشتك الرئيسية ليعمل كتطبيق، حتى بدون إنترنت.</p>
      <button
        type="button"
        onClick={() => promptInstall()}
        className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-brand-700 active:scale-95"
      >
        تثبيت
      </button>
      <button type="button" onClick={dismiss} aria-label="إخفاء" className="-me-1 shrink-0 p-1 text-white/70">
        <X size={18} />
      </button>
    </div>
  );
}
