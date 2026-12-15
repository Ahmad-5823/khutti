import { ChevronLeft, ChevronRight } from 'lucide-react';

// تنقّل بين الفترات (أسبوع / شهر / سنة). في الواجهة العربية: السهم الأيمن = السابق
export default function PeriodNav({ label, onPrev, onNext, isCurrent, onToday, todayLabel }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="icon-btn bg-white shadow-soft dark:bg-ink-850" onClick={onPrev} aria-label="السابق">
        <ChevronRight size={20} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col items-center">
        <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{label}</p>
        {isCurrent ? (
          <span className="text-[11px] font-medium text-brand-600 dark:text-brand-300">{todayLabel}</span>
        ) : (
          <button
            type="button"
            onClick={onToday}
            className="text-[11px] font-semibold text-slate-500 underline underline-offset-4 dark:text-slate-400"
          >
            العودة إلى {todayLabel}
          </button>
        )}
      </div>
      <button type="button" className="icon-btn bg-white shadow-soft dark:bg-ink-850" onClick={onNext} aria-label="التالي">
        <ChevronLeft size={20} />
      </button>
    </div>
  );
}
