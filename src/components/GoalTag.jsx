// وسم ملوّن يبيّن الهدف السنوي أو المحطة الشهرية المرتبطة
export default function GoalTag({ goal, milestone }) {
  if (!goal && !milestone) return null;
  const color = goal?.color || '#94a3b8';
  const label = milestone ? milestone.title : goal.title;
  return (
    <span
      className="inline-flex min-w-0 max-w-[11rem] items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
      style={{ backgroundColor: `${color}22` }}
      title={milestone && goal ? `${goal.title} ← ${milestone.title}` : label}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="truncate">{label}</span>
    </span>
  );
}
