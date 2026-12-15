import { Sunrise, MoonStar, ArrowUp, CalendarRange, CalendarClock, Archive, Trash2, CheckCircle2 } from 'lucide-react';
import Sheet from './Sheet.jsx';
import { TaskBadge } from './TaskItem.jsx';
import GoalTag from './GoalTag.jsx';
import { SECTIONS, ACTIVE_SECTIONS } from '../logic/constants.js';
import { getExpiredTasks, getTaskBadge, taskAge } from '../logic/rollover.js';
import { resolveLink } from '../logic/progress.js';
import { dayLabel, shortDayLabel } from '../logic/dates.js';
import { daysPhrase, percent, tasksPhrase } from '../logic/format.js';
import { useApp } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

/**
 * نافذة "مراجعة الأمس" — تظهر تلقائياً عند بداية يوم جديد، أو بعد "إغلاق اليوم"
 * - تعرض ما رُحّل تلقائياً
 * - توقف التطبيق عند المهام المنتهية مهلتها حتى تتخذ قراراً
 */
export default function ReviewModal() {
  const { state, actions } = useApp();
  const { toast } = useUI();
  const day = state.lastActiveDate;
  const expired = getExpiredTasks(state.tasks, day);
  const review = state.review;
  const open = Boolean(review) || expired.length > 0;
  if (!open) return null;

  const carried = review
    ? review.carriedIds
        .map((id) => state.tasks.find((t) => t.id === id))
        .filter((t) => t && t.status === 'open' && ACTIVE_SECTIONS.includes(t.section) && t.startDate < day)
    : [];
  const expiredSet = new Set(expired.map((t) => t.id));
  const returned = review
    ? (review.returnedIds || [])
        .map((id) => state.tasks.find((t) => t.id === id))
        .filter((t) => t && t.status === 'open' && ACTIVE_SECTIONS.includes(t.section) && !expiredSet.has(t.id))
    : [];
  const yesterdayLog = review ? state.dayLogs.find((log) => log.date === review.from) : null;
  const blocked = expired.length > 0;

  const title = !review
    ? 'مهام تحتاج قرارك'
    : review.manual
      ? 'تجهيز قائمة الغد'
      : review.gap > 1
        ? `مراجعة ما فاتك (${daysPhrase(review.gap)})`
        : 'مراجعة الأمس';

  const deleteWithUndo = (task) => {
    const removed = actions.deleteTask(task.id);
    if (removed) {
      toast('حُذفت المهمة', { action: { label: 'تراجع', onClick: () => actions.restoreTask(removed) } });
    }
  };

  return (
    <Sheet
      open={open}
      onClose={actions.dismissReview}
      dismissible={!blocked}
      title={title}
      subtitle={dayLabel(day)}
      icon={review?.manual ? <MoonStar size={20} /> : <Sunrise size={20} />}
      footer={
        <button type="button" className="btn-primary" disabled={blocked} onClick={actions.dismissReview}>
          {blocked
            ? `قرّر أولاً بشأن ${tasksPhrase(expired.length)}`
            : review?.manual
              ? 'جاهز — لنخطط للغد'
              : 'ابدأ يومي'}
        </button>
      }
    >
      {yesterdayLog && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-white/5">
          <CheckCircle2 size={18} className="shrink-0 text-brand-600 dark:text-brand-300" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {review.manual ? 'اليوم' : shortDayLabel(review.from)}: أنجزت{' '}
            <b className="text-slate-900 dark:text-white">
              {yesterdayLog.done} من {yesterdayLog.total}
            </b>{' '}
            ({percent(yesterdayLog.rate)})
          </p>
        </div>
      )}

      {expired.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">تحتاج قرارك الآن</h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">انتهت مهلة هذه المهام، ولن تُرحَّل بصمت.</p>
          <div className="flex flex-col gap-2.5">
            {expired.map((task) => (
              <ExpiredCard key={task.id} task={task} day={day} state={state} actions={actions} onDelete={deleteWithUndo} />
            ))}
          </div>
        </section>
      )}

      {returned.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            <CalendarClock size={15} className="text-indigo-500 dark:text-indigo-300" />
            عادت في موعدها
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">مهام كنت أجّلتها إلى هذا اليوم.</p>
          <ul className="flex flex-col gap-1.5 rounded-2xl border border-indigo-200/70 bg-indigo-50 px-3 py-2.5 dark:border-indigo-400/15 dark:bg-indigo-400/10">
            {returned.map((task) => {
              const section = SECTIONS[task.section];
              return (
                <li key={task.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{task.title}</span>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${section.text}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${section.dot}`} />
                    {section.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {carried.length > 0 && (
        <section>
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">رُحّلت تلقائياً</h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            {tasksPhrase(carried.length)} انتقلت إلى {review?.manual ? 'الغد' : 'اليوم'} حسب قواعد كل قسم.
          </p>
          <div className="flex flex-col gap-3">
            {ACTIVE_SECTIONS.map((key) => {
              const list = carried.filter((t) => t.section === key);
              if (!list.length) return null;
              const section = SECTIONS[key];
              return (
                <div key={key} className={`rounded-2xl border ${section.border} ${section.soft} px-3 py-2.5`}>
                  <p className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold ${section.text}`}>
                    <span className={`h-2 w-2 rounded-full ${section.dot}`} />
                    {section.label}
                  </p>
                  <ul className="flex flex-col gap-1.5">
                    {list.map((task) => (
                      <li key={task.id} className="flex items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{task.title}</span>
                        <TaskBadge badge={getTaskBadge(task, day)} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!blocked && carried.length === 0 && returned.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">تمت المراجعة. صفحة جديدة نظيفة 🌱</p>
      )}
    </Sheet>
  );
}

function ExpiredCard({ task, day, state, actions, onDelete }) {
  const section = SECTIONS[task.section];
  const age = taskAge(task, day);
  const { goal, milestone } = resolveLink(task, state);
  const isImportant = task.section === 'important';
  const reason = isImportant
    ? `هامة مضى عليها ${daysPhrase(age)} دون إنجاز`
    : `غير هامة أنهت مهلة الأيام الثلاثة`;

  const btn =
    'flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-semibold transition active:scale-[0.97]';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-start gap-2">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${section.dot}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{task.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{reason}</span>
            <GoalTag goal={goal} milestone={milestone} />
          </div>
        </div>
      </div>

      <div className="mt-3 flex gap-1.5">
        {isImportant ? (
          <>
            <button
              type="button"
              className={`${btn} bg-rose-500 text-white dark:bg-rose-400 dark:text-ink-900`}
              onClick={() => actions.moveTask(task.id, 'urgent')}
            >
              <ArrowUp size={14} />
              ترقية إلى عاجل
            </button>
            <button
              type="button"
              className={`${btn} bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300`}
              onClick={() => actions.taskToWeekly(task.id)}
            >
              <CalendarRange size={14} />
              للخطة الأسبوعية
            </button>
            <button
              type="button"
              className={`${btn} bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300`}
              onClick={() => actions.moveTask(task.id, 'parked')}
            >
              <Archive size={14} />
              استبعاد
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`${btn} bg-ink-800 text-white dark:bg-white dark:text-ink-900`}
              onClick={() => actions.moveTask(task.id, 'parked')}
            >
              <Archive size={14} />
              نقل للمؤجل (مقترح)
            </button>
            <button
              type="button"
              className={`${btn} bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300`}
              onClick={() => onDelete(task)}
            >
              <Trash2 size={14} />
              حذف
            </button>
          </>
        )}
      </div>
    </div>
  );
}
