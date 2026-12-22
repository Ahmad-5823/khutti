/**
 * حساب التقدم الهرمي (سنوي ← شهري ← أسبوعي ← يومي)
 *
 * المحطة الشهرية: وحداتها = الأولويات الأسبوعية المرتبطة بها + المهام اليومية المرتبطة بها مباشرة
 *   (المهمة المُرسلة من أولوية أسبوعية تُحسب عبر أولويتها فقط لتجنب العدّ المزدوج)
 *   إذا علّمت المحطة كمنجزة يدوياً ← 100%
 *
 * الهدف السنوي: وحداته = محطاته الشهرية (كل محطة بنسبتها) + المهام المرتبطة بالهدف مباشرة
 */

export function milestoneProgress(milestone, state) {
  const weekly = state.weekly.filter((item) => item.milestoneId === milestone.id);
  const tasks = state.tasks.filter((task) => task.milestoneId === milestone.id && !task.weeklyId);
  const total = weekly.length + tasks.length;
  const done =
    weekly.filter((item) => item.done).length + tasks.filter((task) => task.status === 'done').length;
  const ratio = milestone.done ? 1 : total ? done / total : 0;
  return { ratio, done, total, weeklyCount: weekly.length, taskCount: tasks.length };
}

export function goalProgress(goal, state) {
  // هدف انتهت سنته ونُقل إلى سنة جديدة: نسبته النهائية ثابتة (finalRatio)
  const milestones = state.milestones.filter((m) => m.goalId === goal.id);
  const direct = state.tasks.filter(
    (task) => task.goalId === goal.id && !task.milestoneId && !task.weeklyId
  );
  const milestoneRatios = milestones.map((m) => milestoneProgress(m, state).ratio);
  const units = milestones.length + direct.length;
  const sum =
    milestoneRatios.reduce((acc, r) => acc + r, 0) +
    direct.filter((task) => task.status === 'done').length;

  return {
    ratio: goal.finalRatio != null ? goal.finalRatio : units ? sum / units : 0,
    milestones: milestones.length,
    milestonesDone: milestoneRatios.filter((r) => r >= 1).length,
    directTasks: direct.length,
    directDone: direct.filter((task) => task.status === 'done').length,
  };
}

// يعيد { goal, milestone } لأي عنصر مرتبط — يُستخدم لعرض الوسم الملون
export function resolveLink(item, state) {
  const milestone = item.milestoneId ? state.milestones.find((m) => m.id === item.milestoneId) : null;
  const goalId = milestone ? milestone.goalId : item.goalId;
  const goal = goalId ? state.goals.find((g) => g.id === goalId) : null;
  return { goal: goal || null, milestone: milestone || null };
}
