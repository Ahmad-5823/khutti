import { MoonStar, ArrowLeftRight, AlertCircle, CalendarClock } from 'lucide-react';
import Sheet from './Sheet.jsx';
import { ProgressBar, ProgressRing } from './Progress.jsx';
import { SECTIONS, ACTIVE_SECTIONS } from '../logic/constants.js';
import { computeDayStats } from '../logic/stats.js';
import { getExpiredTasks, isActiveOpen } from '../logic/rollover.js';
import { addDays } from '../logic/dates.js';
import { percent, tasksPhrase } from '../logic/format.js';
import { useApp } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

function encouragement(rate, total) {
  if (!total) return 'يوم بلا مهام مسجّلة. خطّط للغد بهدوء.';
  if (rate >= 0.8) return 'يوم مثمر، بارك الله في وقتك.';
  if (rate >= 0.5) return 'خطوة جيدة، والغد فرصة لإكمال الباقي.';
  return 'لا بأس. ابدأ غداً بالعاجل أولاً وخفّف القائمة.';
}

/**
 * إغلاق اليوم يدوياً: حساب نسبة الإنجاز، أرشفة المنجز، وتجهيز قائمة الغد فوراً
 */
export default function CloseDaySheet({ open, onClose }) {
  const { state, actions } = useApp();
  const { toast } = useUI();
  if (!open) return null;

  const day = state.lastActiveDate;
  const tomorrow = addDays(day, 1);
  const stats = computeDayStats(state.tasks, day);
  const carryCount = state.tasks.filter((t) => isActiveOpen(t)).length;
  const willExpire = getExpiredTasks(state.tasks, tomorrow).length;
  const returning = state.tasks.filter(
    (t) => t.status === 'open' && t.section === 'parked' && t.snoozeUntil && t.snoozeUntil <= tomorrow
  ).length;

  const confirm = () => {
    actions.closeDay();
    onClose();
    toast('أُغلق اليوم — هذه قائمة الغد');
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="إغلاق اليوم"
      subtitle="مراجعة سريعة قبل النوم"
      icon={<MoonStar size={20} />}
      footer={
        <div className="flex flex-col gap-2">
          <button type="button" className="btn-primary" onClick={confirm}>
            إغلاق اليوم وتجهيز الغد
          </button>
          <button type="button" className="btn-soft w-full" onClick={onClose}>
            ليس الآن
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-4 rounded-3xl bg-slate-50 p-4 dark:bg-white/5">
        <ProgressRing value={stats.rate} size={78} stroke={8}>
          <span className="text-lg font-bold text-slate-900 dark:text-white">{percent(stats.rate)}</span>
        </ProgressRing>
        <div>
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            أنجزت {stats.done} من {stats.total}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {encouragement(stats.rate, stats.total)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {ACTIVE_SECTIONS.map((key) => {
          const { done, total } = stats.bySection[key];
          const section = SECTIONS[key];
          return (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                  <span className={`h-2 w-2 rounded-full ${section.dot}`} />
                  {section.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {done}/{total}
                </span>
              </div>
              <ProgressBar value={total ? done / total : 0} barClass={section.bar} className="h-1.5" />
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-2 text-sm">
        <p className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <ArrowLeftRight size={16} className="shrink-0 text-slate-400" />
          {carryCount ? `ستُرحَّل ${tasksPhrase(carryCount)} إلى الغد حسب قواعد كل قسم.` : 'لا مهام مفتوحة للترحيل.'}
        </p>
        {returning > 0 && (
          <p className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
            <CalendarClock size={16} className="shrink-0" />
            {tasksPhrase(returning)} مجدولة ستعود غداً.
          </p>
        )}
        {willExpire > 0 && (
          <p className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
            <AlertCircle size={16} className="shrink-0" />
            {tasksPhrase(willExpire)} ستنتهي مهلتها وتحتاج قرارك.
          </p>
        )}
      </div>
    </Sheet>
  );
}
