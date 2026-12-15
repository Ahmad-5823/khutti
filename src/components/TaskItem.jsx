import { Check, Clock, MoreHorizontal, ArrowUpCircle } from 'lucide-react';
import { SECTIONS } from '../logic/constants.js';
import { getTaskBadge } from '../logic/rollover.js';
import { resolveLink } from '../logic/progress.js';
import { formatMinutes } from '../logic/format.js';
import { useApp } from '../store/AppContext.jsx';
import GoalTag from './GoalTag.jsx';

const BADGE_TONES = {
  urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
  important: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
  optional: 'bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
  'optional-last': 'bg-sky-500 text-white dark:bg-sky-400 dark:text-ink-900',
  snooze: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300',
};

export function TaskBadge({ badge }) {
  if (!badge) return null;
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${BADGE_TONES[badge.tone]}`}>
      {badge.label}
    </span>
  );
}

export default function TaskItem({ task, onToggle, onOpen }) {
  const { state } = useApp();
  const section = SECTIONS[task.section];
  const done = task.status === 'done';
  const badge = getTaskBadge(task, state.lastActiveDate);
  const { goal, milestone } = resolveLink(task, state);
  const fromWeekly = Boolean(task.weeklyId);
  const hasMeta = badge || task.estimate || goal || milestone || fromWeekly;

  return (
    <li className="flex items-start gap-3 rounded-2xl px-3 py-2.5 transition active:bg-slate-50 dark:active:bg-white/[0.03]">
      <button
        type="button"
        onClick={() => onToggle(task)}
        aria-label={done ? `إلغاء إنجاز: ${task.title}` : `إنجاز: ${task.title}`}
        aria-pressed={done}
        className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
          done ? section.check : `${section.ring} bg-transparent`
        }`}
      >
        {done && <Check size={13} strokeWidth={3.2} className="text-white dark:text-ink-900" />}
      </button>

      <button type="button" onClick={() => onOpen(task)} className="min-w-0 flex-1 text-start">
        <p
          className={`text-[15px] leading-snug ${
            done ? 'text-slate-400 line-through decoration-slate-300 dark:text-slate-500 dark:decoration-slate-600' : 'text-slate-800 dark:text-slate-100'
          }`}
        >
          {task.title}
        </p>
        {hasMeta && !done && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <TaskBadge badge={badge} />
            {task.estimate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/5 dark:text-slate-400">
                <Clock size={11} />
                {formatMinutes(task.estimate)}
              </span>
            )}
            <GoalTag goal={goal} milestone={milestone} />
            {fromWeekly && (
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
                من الأسبوع
              </span>
            )}
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => onOpen(task)}
        aria-label={`خيارات: ${task.title}`}
        className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 active:bg-black/5 dark:text-slate-500 dark:active:bg-white/10"
      >
        {task.section === 'parked' ? <ArrowUpCircle size={19} /> : <MoreHorizontal size={19} />}
      </button>
    </li>
  );
}
