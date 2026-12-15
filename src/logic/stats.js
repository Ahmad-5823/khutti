import { ACTIVE_SECTIONS, RULES } from './constants.js';
import { diffDays, weekDays } from './dates.js';

const emptyBySection = () => ({
  urgent: { done: 0, total: 0 },
  important: { done: 0, total: 0 },
  optional: { done: 0, total: 0 },
});

// نسخة محلية من شرط انتهاء المهلة لتجنب الاستيراد الدائري مع rollover.js
function expiredOn(task, day) {
  if (task.status !== 'open') return false;
  const age = Math.max(0, diffDays(task.startDate, day));
  if (task.section === 'important') return age >= RULES.importantMaxDays;
  if (task.section === 'optional') return age >= RULES.optionalMaxDays;
  return false;
}

/**
 * إحصاءات يوم واحد (الأقسام الثلاثة النشطة فقط — المؤجل لا يدخل في النسبة)
 * المخطط = ما أُنجز في هذا اليوم + ما زال مفتوحاً فيه
 */
export function computeDayStats(tasks, day) {
  const bySection = emptyBySection();
  for (const task of tasks) {
    if (!ACTIVE_SECTIONS.includes(task.section)) continue;
    if (task.status === 'done') {
      if (task.doneDate === day) {
        bySection[task.section].done += 1;
        bySection[task.section].total += 1;
      }
    } else if (task.startDate <= day && !expiredOn(task, day)) {
      bySection[task.section].total += 1;
    }
  }
  const done = ACTIVE_SECTIONS.reduce((sum, key) => sum + bySection[key].done, 0);
  const total = ACTIVE_SECTIONS.reduce((sum, key) => sum + bySection[key].total, 0);
  return { done, total, rate: total ? done / total : 0, bySection };
}

/**
 * وقت (عاجل + هام) لليوم: المجموع، والمنجز، والمتبقي، وعدد المهام بلا تقدير
 */
export function computeTimeLoad(tasks, day) {
  let total = 0;
  let done = 0;
  let unestimated = 0;
  for (const task of tasks) {
    if (task.section !== 'urgent' && task.section !== 'important') continue;
    const visibleToday =
      (task.status === 'open' && !expiredOn(task, day)) ||
      (task.status === 'done' && task.doneDate === day);
    if (!visibleToday) continue;
    if (!task.estimate) {
      if (task.status === 'open') unestimated += 1;
      continue;
    }
    total += task.estimate;
    if (task.status === 'done') done += task.estimate;
  }
  return { total, done, remaining: total - done, unestimated };
}

/**
 * ملخص الأسبوع: يجمع سجلات الأيام المغلقة + اليوم النشط (حيّاً)
 */
export function computeWeekStats(state, weekStart) {
  const days = weekDays(weekStart).map((day) => {
    if (day === state.lastActiveDate) {
      return { day, live: true, ...computeDayStats(state.tasks, day) };
    }
    const log = state.dayLogs.find((entry) => entry.date === day);
    if (log) return { day, live: false, ...log };
    return { day, live: false, empty: true, done: 0, total: 0, rate: 0, bySection: emptyBySection() };
  });

  const bySection = emptyBySection();
  for (const entry of days) {
    for (const key of ACTIVE_SECTIONS) {
      bySection[key].done += entry.bySection?.[key]?.done || 0;
      bySection[key].total += entry.bySection?.[key]?.total || 0;
    }
  }
  const done = ACTIVE_SECTIONS.reduce((sum, key) => sum + bySection[key].done, 0);
  const total = ACTIVE_SECTIONS.reduce((sum, key) => sum + bySection[key].total, 0);

  const weekEnd = days[6].day;
  const weeklyItems = state.weekly.filter((item) => item.weekStart >= weekStart && item.weekStart <= weekEnd);
  return {
    days,
    bySection,
    done,
    total,
    rate: total ? done / total : 0,
    priorities: { done: weeklyItems.filter((item) => item.done).length, total: weeklyItems.length },
  };
}
