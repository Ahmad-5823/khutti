import { ChevronDown } from 'lucide-react';
import { useApp } from '../store/AppContext.jsx';
import { monthName, monthOf, yearOf } from '../logic/dates.js';

/**
 * قائمة اختيار الربط بالأهداف:
 *   "g:<id>" = ربط بهدف سنوي مباشرة
 *   "m:<id>" = ربط بمحطة شهرية (ويُستنتج الهدف منها)
 * milestonesOnly: للأولويات الأسبوعية (تُربط بالمحطات الشهرية فقط)
 */
export function encodeLink({ goalId, milestoneId }) {
  if (milestoneId) return `m:${milestoneId}`;
  if (goalId) return `g:${goalId}`;
  return '';
}

export function decodeLink(value) {
  if (value.startsWith('m:')) return { milestoneId: value.slice(2), goalId: null };
  if (value.startsWith('g:')) return { goalId: value.slice(2), milestoneId: null };
  return { goalId: null, milestoneId: null };
}

export default function LinkSelect({ value, onChange, referenceDate, milestonesOnly = false, label = 'ربط بهدف' }) {
  const { state } = useApp();
  const year = yearOf(referenceDate);
  const currentMonth = monthOf(referenceDate);

  const goals = state.goals.filter((g) => g.year === year || value === `g:${g.id}`);
  const groups = goals.map((goal) => {
    const milestones = state.milestones
      .filter(
        (m) =>
          m.goalId === goal.id &&
          ((m.month.startsWith(String(year)) && (!m.done || m.month === currentMonth)) || value === `m:${m.id}`)
      )
      .sort((a, b) => {
        // محطات الشهر الحالي أولاً
        if (a.month === currentMonth && b.month !== currentMonth) return -1;
        if (b.month === currentMonth && a.month !== currentMonth) return 1;
        return a.month.localeCompare(b.month);
      });
    return { goal, milestones };
  });

  const hasOptions = milestonesOnly ? groups.some((g) => g.milestones.length) : goals.length > 0;

  return (
    <div>
      <span className="label">{label}</span>
      <div className="relative">
        <select
          className="field appearance-none pe-10 disabled:opacity-60"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={!hasOptions}
        >
          <option value="">
            {hasOptions
              ? 'بدون ربط'
              : milestonesOnly
                ? 'لا توجد محطات شهرية بعد — أضفها من تبويب الشهر'
                : 'لا توجد أهداف بعد — أضفها من تبويب السنة'}
          </option>
          {groups.map(({ goal, milestones }) =>
            milestonesOnly && milestones.length === 0 ? null : (
              <optgroup key={goal.id} label={`🎯 ${goal.title}`}>
                {!milestonesOnly && <option value={`g:${goal.id}`}>{`الهدف: ${goal.title}`}</option>}
                {milestones.map((m) => (
                  <option key={m.id} value={`m:${m.id}`}>
                    {`${m.title} · ${monthName(m.month)}${m.done ? ' ✓' : ''}`}
                  </option>
                ))}
              </optgroup>
            )
          )}
        </select>
        <ChevronDown
          size={18}
          className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
    </div>
  );
}
