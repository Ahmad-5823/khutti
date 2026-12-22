/**
 * ما لم يكتمل من الفترات الماضية (أسابيع / أشهر / سنة)
 * لا يُنقل بصمت: يُعرض عليك لتقرر نقله أو إنجازه أو تركه في فترته (closed).
 */
import { monthOf, weekStartOf, yearOf } from './dates.js';
import { goalProgress, milestoneProgress } from './progress.js';

export function staleWeekly(state) {
  const currentWeek = weekStartOf(state.lastActiveDate, state.settings.weekStartsOn);
  return state.weekly
    .filter((w) => !w.done && !w.closed && w.weekStart < currentWeek)
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export function staleMilestones(state) {
  const currentMonth = monthOf(state.lastActiveDate);
  return state.milestones
    .filter((m) => !m.closed && m.month < currentMonth && milestoneProgress(m, state).ratio < 1)
    .sort((a, b) => b.month.localeCompare(a.month));
}

// أهداف السنة السابقة لـ year التي لم تكتمل ولم تُنقل بعد
export function staleGoals(state, year = yearOf(state.lastActiveDate)) {
  const carried = new Set(state.goals.map((g) => g.carriedFrom).filter(Boolean));
  return state.goals.filter(
    (g) => g.year === year - 1 && !g.closed && !carried.has(g.id) && goalProgress(g, state).ratio < 1
  );
}

/**
 * نقل هدف إلى سنة جديدة: ننشئ نسخة منه في السنة الجديدة ويبقى الأصل في سجل سنته.
 * إذا كانت سنته قد انتهت نثبّت نسبته النهائية (finalRatio) حتى لا تتغير بنقل محطاته.
 */
export function carryGoal(state, goalId, toYear, newId, now) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal || goal.year >= toYear) return { state, goalId };

  const yearEnded = yearOf(state.lastActiveDate) > goal.year;
  const existing = state.goals.find((g) => g.carriedFrom === goalId && g.year === toYear);
  const targetId = existing ? existing.id : newId;

  let goals = state.goals;
  if (yearEnded && goal.finalRatio == null) {
    const finalRatio = goalProgress(goal, state).ratio;
    goals = goals.map((g) => (g.id === goalId ? { ...g, finalRatio } : g));
  }
  if (!existing) {
    goals = [
      ...goals,
      { id: newId, title: goal.title, year: toYear, color: goal.color, createdAt: now, carriedFrom: goalId, closed: false, finalRatio: null },
    ];
  }

  // المهام المفتوحة المرتبطة بالهدف مباشرة تتبع نسخته الجديدة بعد انتهاء سنته
  const tasks = yearEnded
    ? state.tasks.map((t) =>
        t.goalId === goalId && !t.milestoneId && t.status === 'open' ? { ...t, goalId: targetId } : t
      )
    : state.tasks;
  return { state: { ...state, goals, tasks }, goalId: targetId };
}

export function carryMilestone(state, id, toMonth, newGoalId, now) {
  const milestone = state.milestones.find((m) => m.id === id);
  if (!milestone) return state;
  let next = state;
  let goalId = milestone.goalId;
  if (goalId && Number(toMonth.slice(0, 4)) !== Number(milestone.month.slice(0, 4))) {
    const result = carryGoal(state, goalId, Number(toMonth.slice(0, 4)), newGoalId, now);
    next = result.state;
    goalId = result.goalId;
  }
  return {
    ...next,
    milestones: next.milestones.map((m) => (m.id === id ? { ...m, month: toMonth, goalId, closed: false } : m)),
    tasks: next.tasks.map((t) => (t.milestoneId === id ? { ...t, goalId } : t)),
  };
}
