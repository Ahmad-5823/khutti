import { Check, RotateCcw, Pencil, Trash2, CalendarRange, CalendarClock, Clock } from 'lucide-react';
import Sheet from './Sheet.jsx';
import GoalTag from './GoalTag.jsx';
import { TaskBadge } from './TaskItem.jsx';
import { SECTIONS, SECTION_ORDER } from '../logic/constants.js';
import { getTaskBadge } from '../logic/rollover.js';
import { resolveLink } from '../logic/progress.js';
import { formatMinutes } from '../logic/format.js';
import { useApp } from '../store/AppContext.jsx';

/**
 * الإجراءات السريعة على المهمة: إنجاز، تعديل، نقل بين الأقسام، للخطة الأسبوعية، حذف
 */
export default function TaskActionsSheet({ task, onClose, onToggle, onEdit, onDelete, onSnooze }) {
  const { state, actions } = useApp();
  const open = Boolean(task);
  const current = task ? state.tasks.find((t) => t.id === task.id) || task : null;

  const run = (fn) => {
    onClose();
    fn();
  };

  return (
    <Sheet open={open} onClose={onClose} title={current?.title}>
      {current && <TaskMeta task={current} state={state} />}

      {current && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition active:scale-[0.98] ${
                current.status === 'done'
                  ? 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200'
                  : 'bg-brand-600 text-white dark:bg-brand-500'
              }`}
              onClick={() => run(() => onToggle(current))}
            >
              {current.status === 'done' ? <RotateCcw size={18} /> : <Check size={18} />}
              {current.status === 'done' ? 'إلغاء الإنجاز' : 'إنجاز'}
            </button>
            <button type="button" className="btn-soft py-3.5" onClick={() => run(() => onEdit(current))}>
              <Pencil size={17} />
              تعديل
            </button>
          </div>

          {current.status === 'open' && (
            <button
              type="button"
              onClick={() => run(() => onSnooze(current))}
              className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-200/70 bg-indigo-50 py-3.5 text-sm font-semibold text-indigo-700 transition active:scale-[0.98] dark:border-indigo-400/15 dark:bg-indigo-400/10 dark:text-indigo-300"
            >
              <CalendarClock size={17} />
              {current.snoozeUntil ? 'تغيير موعد العودة' : 'تأجيل إلى تاريخ محدد'}
            </button>
          )}

          {current.status === 'open' && (
            <div>
              <p className="label">{current.snoozeUntil ? 'إعادتها الآن إلى' : 'نقل إلى'}</p>
              <div className="grid grid-cols-2 gap-2">
                {SECTION_ORDER.filter((key) => key !== current.section || current.snoozeUntil).map((key) => {
                  const section = SECTIONS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => run(() => actions.moveTask(current.id, key))}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-3 text-start text-sm font-medium transition active:scale-[0.98] ${section.soft} ${section.border} ${section.text}`}
                    >
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${section.dot}`} />
                      {key === 'parked' ? section.short : section.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => run(() => actions.taskToWeekly(current.id))}
                  className="flex items-center gap-2 rounded-2xl border border-brand-200/70 bg-brand-50 px-3 py-3 text-start text-sm font-medium text-brand-700 transition active:scale-[0.98] dark:border-brand-400/15 dark:bg-brand-400/10 dark:text-brand-300"
                >
                  <CalendarRange size={16} className="shrink-0" />
                  الخطة الأسبوعية
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => run(() => onDelete(current))}
            className="flex items-center justify-center gap-2 rounded-2xl bg-rose-50 py-3.5 text-sm font-semibold text-rose-700 transition active:scale-[0.98] dark:bg-rose-400/10 dark:text-rose-300"
          >
            <Trash2 size={17} />
            {current.section === 'parked' ? 'حذف نهائياً' : 'حذف'}
          </button>
        </div>
      )}
    </Sheet>
  );
}

function TaskMeta({ task, state }) {
  const section = SECTIONS[task.section];
  const badge = getTaskBadge(task, state.lastActiveDate);
  const { goal, milestone } = resolveLink(task, state);
  return (
    <div className="-mt-1 mb-4 flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${section.soft} ${section.text}`}>
        <span className={`h-2 w-2 rounded-full ${section.dot}`} />
        {section.label}
      </span>
      <TaskBadge badge={badge} />
      {task.estimate && (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/5 dark:text-slate-400">
          <Clock size={11} />
          {formatMinutes(task.estimate)}
        </span>
      )}
      <GoalTag goal={goal} milestone={milestone} />
    </div>
  );
}
