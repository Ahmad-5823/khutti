import { Check, CornerUpLeft, History } from 'lucide-react';

/**
 * بطاقة "لم تكتمل": عناصر فترة سابقة تنتظر قراراً
 * items: [{ id, title, meta }]
 */
export default function CarryCard({ title, hint, items, moveLabel, onMove, onDone, onLeave, onMoveAll }) {
  if (!items.length) return null;
  const btn =
    'flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition active:scale-[0.97]';
  return (
    <section className="card p-4" aria-label={title}>
      <header className="flex items-start gap-2.5">
        <History size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
      </header>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-white/5">
        {items.map((item) => (
          <li key={item.id} className="py-3">
            <p className="text-[15px] leading-snug text-slate-800 dark:text-slate-100">{item.title}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.meta}</p>
            <div className="mt-2 flex gap-1.5">
              <button
                type="button"
                className={`${btn} bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300`}
                onClick={() => onMove(item.id)}
              >
                <CornerUpLeft size={14} />
                {moveLabel}
              </button>
              {onDone && (
                <button
                  type="button"
                  className={`${btn} bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200`}
                  onClick={() => onDone(item.id)}
                >
                  <Check size={14} />
                  أنجزتها
                </button>
              )}
              <button
                type="button"
                className={`${btn} bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200`}
                onClick={() => onLeave(item.id)}
              >
                {onDone ? 'اتركها' : 'اتركه'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <button type="button" className="btn-soft w-full" onClick={onMoveAll}>
          نقل الكل
        </button>
      )}
    </section>
  );
}
