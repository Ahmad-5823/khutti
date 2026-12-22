import { useEffect, useMemo, useRef, useState } from 'react';
import { MoonStar, CalendarClock, ChevronLeft, History } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DaySummary from '../components/DaySummary.jsx';
import SectionCard from '../components/SectionCard.jsx';
import ParkedBox from '../components/ParkedBox.jsx';
import TaskFormSheet from '../components/TaskFormSheet.jsx';
import TaskActionsSheet from '../components/TaskActionsSheet.jsx';
import CloseDaySheet from '../components/CloseDaySheet.jsx';
import SnoozeSheet from '../components/SnoozeSheet.jsx';
import InstallBanner from '../components/InstallBanner.jsx';
import { ACTIVE_SECTIONS } from '../logic/constants.js';
import { isExpired } from '../logic/rollover.js';
import { computeDayStats, computeTimeLoad } from '../logic/stats.js';
import { staleGoals, staleMilestones, staleWeekly } from '../logic/carryover.js';
import { useShell } from '../shell.js';
import { dayLabel } from '../logic/dates.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

const byAge = (a, b) => a.startDate.localeCompare(b.startDate) || a.createdAt.localeCompare(b.createdAt);

const EVENING_HOUR = 20;
const isEvening = (dayStartHour) => {
  const hour = new Date().getHours();
  return hour >= EVENING_HOUR || hour < dayStartHour;
};

function useEvening(dayStartHour) {
  const [evening, setEvening] = useState(() => isEvening(dayStartHour));
  useEffect(() => {
    const update = () => setEvening(isEvening(dayStartHour));
    update();
    const timer = window.setInterval(update, 60 * 1000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [dayStartHour]);
  return evening;
}

export default function TodayPage({ addSignal }) {
  const { state, actions } = useApp();
  const { toast } = useUI();
  const { day, isAhead } = useActiveDay();

  const [form, setForm] = useState(null);
  const [actionTask, setActionTask] = useState(null);
  const [closing, setClosing] = useState(false);
  const [snoozeTask, setSnoozeTask] = useState(null);
  const lastSection = useRef('important');

  // زر (+) في الشريط السفلي
  useEffect(() => {
    if (addSignal) setForm({ type: 'add', section: lastSection.current === 'parked' ? 'important' : lastSection.current });
  }, [addSignal]);

  const groups = useMemo(() => {
    const result = { urgent: [], important: [], optional: [], parked: [] };
    for (const task of state.tasks) {
      const doneToday = task.status === 'done' && task.doneDate === day;
      if (task.section === 'parked') {
        if (task.status === 'open' || doneToday) result.parked.push(task);
      } else if ((task.status === 'open' && !isExpired(task, day)) || doneToday) {
        result[task.section].push(task);
      }
    }
    Object.values(result).forEach((list) => list.sort(byAge));
    return result;
  }, [state.tasks, day]);

  const stats = useMemo(() => computeDayStats(state.tasks, day), [state.tasks, day]);
  const time = useMemo(() => computeTimeLoad(state.tasks, day), [state.tasks, day]);

  // ما ينتظر قراراً من فترات سابقة
  const { goTo } = useShell();
  const pending = useMemo(
    () =>
      [
        { tab: 'week', label: 'أولويات أسبوعية', count: staleWeekly(state).length },
        { tab: 'month', label: 'محطات شهرية', count: staleMilestones(state).length },
        { tab: 'year', label: 'أهداف سنوية', count: staleGoals(state).length },
      ].filter((p) => p.count > 0),
    [state]
  );

  const openAdd = (section) => {
    lastSection.current = section;
    setForm({ type: 'add', section });
  };

  const toggle = (task) => actions.toggleTask(task.id);

  const remove = (task) => {
    const removed = actions.deleteTask(task.id);
    if (removed) {
      toast('حُذفت المهمة', { action: { label: 'تراجع', onClick: () => actions.restoreTask(removed) } });
    }
  };

  // "إغلاق اليوم": أعلى الصفحة مساءً (من 8 حتى بداية اليوم الجديد)، وأسفلها نهاراً
  const evening = useEvening(state.settings.dayStartHour);
  const closeButton = (
    <button
      type="button"
      onClick={() => setClosing(true)}
      className={`flex min-h-[52px] items-center justify-center gap-2 rounded-3xl text-sm font-semibold transition active:scale-[0.99] ${
        evening
          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
          : 'card text-slate-700 dark:text-slate-200'
      }`}
    >
      <MoonStar size={18} className={evening ? '' : 'text-indigo-500 dark:text-indigo-300'} />
      إغلاق اليوم
    </button>
  );

  return (
    <>
      <PageHeader eyebrow={dayLabel(day)} title={isAhead ? 'خطة الغد' : 'اليوم'} />

      <div className="flex flex-col gap-3">
        <InstallBanner />

        {isAhead && (
          <div className="flex items-start gap-3 rounded-3xl bg-indigo-50 p-4 text-sm leading-relaxed text-indigo-900 dark:bg-indigo-400/10 dark:text-indigo-200">
            <CalendarClock size={18} className="mt-0.5 shrink-0" />
            <p>أغلقت يومك. هذه قائمة الغد: أضف ما تريد الآن، وستكون جاهزة عند استيقاظك.</p>
          </div>
        )}

        {!isAhead && evening && closeButton}

        <DaySummary stats={stats} time={time} />

        {ACTIVE_SECTIONS.map((key) => (
          <SectionCard
            key={key}
            sectionKey={key}
            tasks={groups[key]}
            onAdd={openAdd}
            onToggle={toggle}
            onOpen={setActionTask}
          />
        ))}

        {pending.length > 0 && (
          <div className="card px-4 py-1.5">
            {pending.map((p) => (
              <button
                key={p.tab}
                type="button"
                onClick={() => goTo(p.tab)}
                className="flex min-h-[44px] w-full items-center gap-2.5 text-start text-sm text-slate-700 dark:text-slate-200"
              >
                <History size={16} className="shrink-0 text-amber-600 dark:text-amber-300" />
                <span className="flex-1">
                  {p.label} لم تكتمل، بانتظار قرارك ({p.count})
                </span>
                <ChevronLeft size={18} className="shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        )}

        <ParkedBox tasks={groups.parked} onToggle={toggle} onOpen={setActionTask} onAdd={openAdd} />

        {!isAhead && !evening && closeButton}
      </div>

      <TaskFormSheet mode={form} onClose={() => setForm(null)} />
      <TaskActionsSheet
        task={actionTask}
        onClose={() => setActionTask(null)}
        onToggle={toggle}
        onEdit={(task) => setForm({ type: 'edit', task })}
        onDelete={remove}
        onSnooze={setSnoozeTask}
      />
      <SnoozeSheet task={snoozeTask} onClose={() => setSnoozeTask(null)} />
      <CloseDaySheet open={closing} onClose={() => setClosing(false)} />
    </>
  );
}
