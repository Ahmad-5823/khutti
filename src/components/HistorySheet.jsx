import { useEffect, useState } from 'react';
import { Check, History } from 'lucide-react';
import Sheet from './Sheet.jsx';
import PeriodNav from './PeriodNav.jsx';
import { ProgressBar } from './Progress.jsx';
import { ACTIVE_SECTIONS, SECTIONS } from '../logic/constants.js';
import { addDays, addMonths, dayLabel, monthLabel, monthOf, weekDays, weekStartOf, weekdayInitial } from '../logic/dates.js';
import { computeDayStats } from '../logic/stats.js';
import { countPhrase, percent } from '../logic/format.js';
import { useApp } from '../store/AppContext.jsx';

function shade(rate) {
  if (rate >= 0.8) return 'bg-brand-700 text-white dark:bg-brand-300 dark:text-ink-900';
  if (rate >= 0.5) return 'bg-brand-200 text-brand-900 dark:bg-brand-600 dark:text-white';
  return 'bg-brand-50 text-brand-900 dark:bg-brand-900 dark:text-brand-100';
}

/** سجل الأيام: تقويم شهري بنسبة إنجاز كل يوم، وتفاصيل اليوم عند الضغط عليه */
export default function HistorySheet({ open, onClose }) {
  const { state } = useApp();
  const today = state.lastActiveDate;
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState(today);

  useEffect(() => {
    if (!open) return;
    setMonth(currentMonth);
    setSelected(today);
  }, [open, currentMonth, today]);

  if (!open) return null;

  const statsOf = (day) => {
    if (day === today) return computeDayStats(state.tasks, day);
    return state.dayLogs.find((log) => log.date === day) || null;
  };

  const first = weekStartOf(`${month}-01`, state.settings.weekStartsOn);
  const cells = [];
  for (let day = first; day < `${addMonths(month, 1)}-01`; day = addDays(day, 1)) cells.push(day);

  const recorded = cells
    .filter((day) => monthOf(day) === month)
    .map(statsOf)
    .filter((s) => s && s.total > 0);
  const average = recorded.length ? recorded.reduce((sum, s) => sum + s.rate, 0) / recorded.length : 0;
  const doneCount = recorded.reduce((sum, s) => sum + s.done, 0);

  const detail = selected ? statsOf(selected) : null;
  const doneTasks = selected ? state.tasks.filter((t) => t.status === 'done' && t.doneDate === selected) : [];

  const changeMonth = (next) => {
    setMonth(next);
    setSelected(next === currentMonth ? today : null);
  };

  return (
    <Sheet open={open} onClose={onClose} title="سجل الأيام" icon={<History size={20} />} tall>
      <PeriodNav
        label={monthLabel(month)}
        onPrev={() => changeMonth(addMonths(month, -1))}
        onNext={() => changeMonth(addMonths(month, 1))}
        isCurrent={month === currentMonth}
        onToday={() => changeMonth(currentMonth)}
        todayLabel="هذا الشهر"
      />

      <p className="my-4 text-center text-sm text-slate-600 dark:text-slate-300">
        {recorded.length
          ? `متوسط الإنجاز ${percent(average)} · ${countPhrase(recorded.length, 'يوم واحد مسجل', 'يومان مسجلان', 'أيام مسجلة', 'يوماً مسجلاً')} · ${countPhrase(doneCount, 'مهمة منجزة', 'مهمتان منجزتان', 'مهام منجزة', 'مهمة منجزة')}`
          : 'لا أيام مسجلة في هذا الشهر'}
      </p>

      <div className="grid grid-cols-7 gap-1.5">
        {weekDays(first).map((day) => (
          <span key={day} className="pb-0.5 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {weekdayInitial(day)}
          </span>
        ))}
        {cells.map((day) => {
          if (monthOf(day) !== month) return <span key={day} />;
          const stats = statsOf(day);
          const has = stats && stats.total > 0;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelected(day)}
              aria-pressed={selected === day}
              aria-label={`${dayLabel(day)}${has ? `، ${Math.round(stats.rate * 100)} بالمئة` : '، غير مسجل'}`}
              className={`flex h-12 flex-col items-center justify-center rounded-xl transition active:scale-95 ${
                has ? shade(stats.rate) : 'bg-slate-50 text-slate-500 dark:bg-white/[0.03] dark:text-slate-400'
              } ${selected === day ? 'ring-2 ring-slate-800 dark:ring-white' : ''}`}
            >
              <span className="text-sm font-semibold leading-tight">{Number(day.slice(8))}</span>
              {has && <span className="text-[11px] leading-tight">{percent(stats.rate)}</span>}
            </button>
          );
        })}
      </div>

      {selected && (
        <section className="mt-5 border-t border-slate-100 pt-4 dark:border-white/10">
          <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white">{dayLabel(selected)}</h3>
          {detail && detail.total > 0 ? (
            <>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                أنجزت {detail.done} من {detail.total}
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {ACTIVE_SECTIONS.map((key) => {
                  const { done = 0, total = 0 } = detail.bySection?.[key] || {};
                  if (!total) return null;
                  return (
                    <div key={key} className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="w-20 shrink-0">{SECTIONS[key].label}</span>
                      <ProgressBar value={done / total} barClass={SECTIONS[key].bar} className="h-1.5 flex-1" />
                      <span className="w-8 shrink-0 text-end">
                        {done}/{total}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">لا يوجد سجل لهذا اليوم.</p>
          )}
          {doneTasks.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2">
              {doneTasks.map((task) => (
                <li key={task.id} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <Check size={16} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-300" />
                  {task.title}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Sheet>
  );
}
