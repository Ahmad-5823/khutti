/**
 * محرك الترحيل
 * ------------
 * الفكرة الأساسية: لا ننقل المهام فعلياً من يوم إلى يوم.
 * كل مهمة نشطة تحمل startDate (اليوم الذي دخلت فيه قسمها الحالي)،
 * ونحسب "عمرها" = اليوم النشط − startDate. ومن العمر نستنتج كل شيء:
 *
 *   عاجل     : العمر > 0          ← "متأخرة N أيام" (لا تنتهي مهلتها أبداً)
 *   هام      : العمر = 1          ← "آخر فرصة اليوم"
 *              العمر ≥ 2          ← انتهت المهلة: قرار إلزامي
 *   إن توفّر : "اليوم (العمر+1)/3"
 *              العمر ≥ 3          ← انتهت المهلة: اقتراح نقل للمؤجل أو حذف
 *
 * نقل المهمة إلى قسم آخر يعيد startDate إلى اليوم النشط (يبدأ عدّاد جديد).
 * هذا التصميم يجعل الترحيل صحيحاً حتى لو لم تفتح التطبيق عدة أيام.
 *
 * التأجيل لتاريخ محدد: المهمة تنتظر في صندوق «لاحقاً» (section = 'parked')
 * ومعها snoozeUntil (تاريخ العودة) و returnSection (القسم الذي تعود إليه).
 * عند بلوغ ذلك التاريخ تعود وحدها إلى قسمها، ويبدأ عمرها من تاريخ العودة.
 */
import { ACTIVE_SECTIONS, RULES, SECTIONS } from './constants.js';
import { dayLabel, diffDays } from './dates.js';
import { daysPhrase } from './format.js';
import { computeDayStats } from './stats.js';

export function taskAge(task, day) {
  return Math.max(0, diffDays(task.startDate, day));
}

export function isSnoozed(task) {
  return task.section === 'parked' && Boolean(task.snoozeUntil);
}

/**
 * يعيد المهام المؤجلة التي حلّ موعدها إلى أقسامها
 * يرجع { tasks, returnedIds }
 */
export function wakeDueTasks(tasks, day) {
  const returnedIds = [];
  const next = tasks.map((task) => {
    if (!isSnoozed(task) || task.snoozeUntil > day) return task;
    if (task.status === 'open') returnedIds.push(task.id);
    return {
      ...task,
      section: ACTIVE_SECTIONS.includes(task.returnSection) ? task.returnSection : 'important',
      startDate: task.snoozeUntil,
      snoozeUntil: null,
      returnSection: null,
    };
  });
  const changed = next.some((task, index) => task !== tasks[index]);
  return { tasks: changed ? next : tasks, returnedIds };
}

export function isActiveOpen(task) {
  return task.status === 'open' && ACTIVE_SECTIONS.includes(task.section);
}

export function isExpired(task, day) {
  if (task.status !== 'open') return false;
  const age = taskAge(task, day);
  if (task.section === 'important') return age >= RULES.importantMaxDays;
  if (task.section === 'optional') return age >= RULES.optionalMaxDays;
  return false;
}

export function getExpiredTasks(tasks, day) {
  return tasks.filter((task) => isExpired(task, day));
}

export function getTaskBadge(task, day) {
  if (task.status !== 'open') return null;
  const age = taskAge(task, day);
  switch (task.section) {
    case 'urgent':
      return age > 0 ? { label: `متأخرة ${daysPhrase(age)}`, tone: 'urgent' } : null;
    case 'important':
      return age === 1 ? { label: 'آخر فرصة اليوم', tone: 'important' } : null;
    case 'optional': {
      const dayIndex = Math.min(age + 1, RULES.optionalMaxDays);
      return {
        label: `اليوم ${dayIndex}/${RULES.optionalMaxDays}`,
        tone: dayIndex === RULES.optionalMaxDays ? 'optional-last' : 'optional',
      };
    }
    case 'parked':
      if (!task.snoozeUntil) return null;
      return {
        label: `يعود ${dayLabel(task.snoozeUntil)} · ${SECTIONS[task.returnSection]?.label || 'هام'}`,
        tone: 'snooze',
      };
    default:
      return null;
  }
}

/**
 * الانتقال إلى يوم جديد (تلقائياً عند فتح التطبيق، أو يدوياً بزر "إغلاق اليوم")
 * 1) أرشفة إحصاءات اليوم المنتهي في dayLogs
 * 2) إعادة المهام المؤجلة التي حلّ موعدها
 * 3) تحديد المهام المرحّلة والمهام التي انتهت مهلتها
 * 4) تجهيز نافذة المراجعة إن لزم
 */
export function startNewDay(state, toDay, { manual = false, now = new Date().toISOString() } = {}) {
  const from = state.lastActiveDate;
  if (toDay <= from) return state;

  const stats = computeDayStats(state.tasks, from);
  let dayLogs = state.dayLogs;
  if (stats.total > 0 || manual) {
    const log = {
      date: from,
      done: stats.done,
      total: stats.total,
      rate: stats.rate,
      bySection: stats.bySection,
      manual,
      closedAt: now,
    };
    dayLogs = [...state.dayLogs.filter((entry) => entry.date !== from), log].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  const { tasks, returnedIds } = wakeDueTasks(state.tasks, toDay);
  const returned = new Set(returnedIds);

  const carriedIds = tasks
    .filter(
      (task) => isActiveOpen(task) && task.startDate < toDay && !isExpired(task, toDay) && !returned.has(task.id)
    )
    .map((task) => task.id);
  const expiredIds = getExpiredTasks(tasks, toDay).map((task) => task.id);

  const review =
    carriedIds.length || expiredIds.length || returnedIds.length
      ? { from, to: toDay, gap: diffDays(from, toDay), manual, carriedIds, expiredIds, returnedIds }
      : null;

  return { ...state, tasks, lastActiveDate: toDay, dayLogs, review };
}
