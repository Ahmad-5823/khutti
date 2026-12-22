import { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Trash2, Plus, Target, ChevronDown, RotateCcw } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import PeriodNav from '../components/PeriodNav.jsx';
import Sheet from '../components/Sheet.jsx';
import ActionSheet from '../components/ActionSheet.jsx';
import CarryCard from '../components/CarryCard.jsx';
import { staleMilestones } from '../logic/carryover.js';
import { ProgressBar, ProgressRing } from '../components/Progress.jsx';
import { addMonths, monthLabel, monthName, monthOf, MONTH_NAMES } from '../logic/dates.js';
import { milestoneProgress } from '../logic/progress.js';
import { countPhrase, percent } from '../logic/format.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';
import { useShell } from '../shell.js';

export default function MonthPage({ addSignal }) {
  const { state, actions } = useApp();
  const { toast, confirm } = useUI();
  const { goTo } = useShell();
  const { day } = useActiveDay();
  const currentMonth = monthOf(day);

  const [month, setMonth] = useState(currentMonth);
  const [form, setForm] = useState(null);
  const [menu, setMenu] = useState(null);

  useEffect(() => setMonth(currentMonth), [currentMonth]);
  useEffect(() => {
    if (addSignal) setForm({ type: 'add' });
  }, [addSignal]);

  const stale = useMemo(() => staleMilestones(state), [state]);
  const year = Number(month.slice(0, 4));
  const goals = useMemo(() => state.goals.filter((g) => g.year === year), [state.goals, year]);
  const milestones = useMemo(() => state.milestones.filter((m) => m.month === month), [state.milestones, month]);
  const progressMap = useMemo(
    () => Object.fromEntries(milestones.map((m) => [m.id, milestoneProgress(m, state)])),
    [milestones, state]
  );

  const groups = goals.map((goal) => ({ goal, items: milestones.filter((m) => m.goalId === goal.id) }));
  const orphans = milestones.filter((m) => !goals.some((g) => g.id === m.goalId));
  const ratios = milestones.map((m) => progressMap[m.id].ratio);
  const average = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 0;
  const completed = ratios.filter((r) => r >= 1).length;

  const removeMilestone = async (milestone) => {
    const ok = await confirm({
      title: 'حذف المحطة؟',
      message: 'سيُفك ربط الأولويات والمهام المرتبطة بها، دون حذفها.',
      confirmLabel: 'حذف',
      danger: true,
    });
    if (ok) {
      actions.deleteMilestone(milestone.id);
      toast('حُذفت المحطة');
    }
  };

  return (
    <>
      <PageHeader eyebrow="المحطات الشهرية" title="الشهر" />

      <div className="flex flex-col gap-3">
        <PeriodNav
          label={monthLabel(month)}
          onPrev={() => setMonth(addMonths(month, -1))}
          onNext={() => setMonth(addMonths(month, 1))}
          isCurrent={month === currentMonth}
          onToday={() => setMonth(currentMonth)}
          todayLabel="هذا الشهر"
        />

        {month === currentMonth && (
          <CarryCard
            title="لم تكتمل من أشهر سابقة"
            hint="قرّر: هل ما زالت محطة تستحق وقتك؟"
            items={stale.map((m) => ({
              id: m.id,
              title: m.title,
              meta: `${monthLabel(m.month)} · وصلت ${percent(milestoneProgress(m, state).ratio)}`,
            }))}
            moveLabel="لهذا الشهر"
            onMove={(id) => actions.carryMilestone(id, currentMonth)}
            onDone={(id) => actions.toggleMilestone(id)}
            onLeave={(id) => actions.updateMilestone(id, { closed: true })}
            onMoveAll={() => stale.forEach((m) => actions.carryMilestone(m.id, currentMonth))}
          />
        )}

        {goals.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
              <Target size={24} />
            </span>
            <p className="text-[15px] font-semibold text-slate-900 dark:text-white">ابدأ بأهدافك السنوية</p>
            <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              كل محطة شهرية ترتبط بهدف من أهداف {year}. أضف من 3 إلى 5 أهداف كبرى أولاً.
            </p>
            <button type="button" className="btn-primary mt-1 max-w-[14rem]" onClick={() => goTo('year')}>
              الذهاب إلى السنة
            </button>
          </div>
        ) : (
          <>
            <div className="card flex items-center gap-4 p-4">
              <ProgressRing value={average} size={60}>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {milestones.length ? percent(average) : '—'}
                </span>
              </ProgressRing>
              <div>
                <p className="text-[15px] font-semibold text-slate-900 dark:text-white">محطات {monthName(month)}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {milestones.length
                    ? `اكتمل ${completed} من ${milestones.length} · متوسط التقدم ${percent(average)}`
                    : 'لا محطات بعد لهذا الشهر'}
                </p>
              </div>
            </div>

            {groups.map(({ goal, items }) => (
              <section key={goal.id} className="card overflow-hidden">
                <header className="flex items-center gap-2 px-4 pb-1 pt-3.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: goal.color }} />
                  <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-slate-900 dark:text-white">
                    {goal.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setForm({ type: 'add', goalId: goal.id })}
                    className="-me-2 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 active:bg-black/5 dark:text-slate-500 dark:active:bg-white/10"
                    aria-label={`إضافة محطة لهدف ${goal.title}`}
                  >
                    <Plus size={19} />
                  </button>
                </header>
                {items.length === 0 ? (
                  <p className="px-4 pb-4 pt-1 text-sm text-slate-500 dark:text-slate-400">
                    لا محطات لهذا الهدف في {monthName(month)}.
                  </p>
                ) : (
                  <ul className="px-1 pb-2">
                    {items.map((m) => (
                      <MilestoneRow
                        key={m.id}
                        milestone={m}
                        color={goal.color}
                        progress={progressMap[m.id]}
                        onToggle={() => actions.toggleMilestone(m.id)}
                        onOpen={() => setMenu(m)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {orphans.length > 0 && (
              <section className="card overflow-hidden">
                <header className="px-4 pb-1 pt-3.5">
                  <h2 className="text-[15px] font-semibold text-slate-500 dark:text-slate-400">بدون هدف</h2>
                </header>
                <ul className="px-1 pb-2">
                  {orphans.map((m) => (
                    <MilestoneRow
                      key={m.id}
                      milestone={m}
                      color="#94a3b8"
                      progress={progressMap[m.id]}
                      onToggle={() => actions.toggleMilestone(m.id)}
                      onOpen={() => setMenu(m)}
                    />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      <MilestoneFormSheet
        mode={form}
        month={month}
        goals={goals}
        onClose={() => setForm(null)}
        onSave={(data) => {
          if (form?.type === 'edit') {
            actions.updateMilestone(form.milestone.id, data);
            toast('حُفظت التعديلات');
          } else {
            actions.addMilestone(data);
            toast('أُضيفت المحطة');
          }
          setForm(null);
        }}
      />

      <ActionSheet
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        title={menu?.title}
        actions={
          menu
            ? [
                {
                  icon: menu.done ? <RotateCcw size={18} /> : <Check size={18} />,
                  label: menu.done ? 'إلغاء الاكتمال' : 'تعليم كمكتملة',
                  onClick: () => actions.toggleMilestone(menu.id),
                },
                { icon: <Pencil size={18} />, label: 'تعديل', onClick: () => setForm({ type: 'edit', milestone: menu }) },
                { icon: <Trash2 size={18} />, label: 'حذف', danger: true, onClick: () => removeMilestone(menu) },
              ]
            : []
        }
      />
    </>
  );
}

function MilestoneRow({ milestone, color, progress, onToggle, onOpen }) {
  const parts = [];
  if (progress.weeklyCount) parts.push(countPhrase(progress.weeklyCount, 'أولوية', 'أولويتان', 'أولويات', 'أولوية'));
  if (progress.taskCount) parts.push(countPhrase(progress.taskCount, 'مهمة', 'مهمتان', 'مهام', 'مهمة'));

  return (
    <li className="flex items-start gap-3 rounded-2xl px-3 py-3 active:bg-slate-50 dark:active:bg-white/[0.03]">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={milestone.done}
        aria-label={milestone.done ? `إلغاء اكتمال: ${milestone.title}` : `اكتمال: ${milestone.title}`}
        className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-2 transition active:scale-90"
        style={milestone.done ? { backgroundColor: color, borderColor: color } : { borderColor: `${color}88` }}
      >
        {milestone.done && <Check size={13} strokeWidth={3.2} className="text-white" />}
      </button>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-start">
        <div className="flex items-baseline justify-between gap-2">
          <p
            className={`text-[15px] leading-snug ${
              milestone.done ? 'text-slate-400 line-through dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            {milestone.title}
          </p>
          <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">{percent(progress.ratio)}</span>
        </div>
        <ProgressBar value={progress.ratio} color={color} className="mt-2 h-1.5" />
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {parts.length ? `مرتبط بها: ${parts.join(' · ')}` : 'اربط بها أولويات أسبوعية أو مهام يومية ليتحرك التقدم'}
        </p>
      </button>
    </li>
  );
}

function MilestoneFormSheet({ mode, month, goals, onClose, onSave }) {
  const editing = mode?.type === 'edit';
  const [title, setTitle] = useState('');
  const [goalId, setGoalId] = useState('');
  const [targetMonth, setTargetMonth] = useState(month);

  useEffect(() => {
    if (!mode) return;
    if (editing) {
      setTitle(mode.milestone.title);
      setGoalId(mode.milestone.goalId || goals[0]?.id || '');
      setTargetMonth(mode.milestone.month);
    } else {
      setTitle('');
      setGoalId(mode.goalId || goals[0]?.id || '');
      setTargetMonth(month);
    }
  }, [mode, editing, goals, month]);

  const year = targetMonth.slice(0, 4);
  const valid = title.trim() && goalId;

  const submit = (event) => {
    event.preventDefault();
    if (!valid) return;
    onSave({ title, goalId, month: targetMonth });
  };

  return (
    <Sheet
      open={Boolean(mode)}
      onClose={onClose}
      title={editing ? 'تعديل المحطة' : 'محطة شهرية جديدة'}
      footer={
        <button type="submit" form="milestone-form" className="btn-primary" disabled={!valid}>
          {editing ? 'حفظ' : 'إضافة'}
        </button>
      }
    >
      <form id="milestone-form" onSubmit={submit} className="flex flex-col gap-5">
        <input
          className="field text-[17px]"
          placeholder="ما المحطة التي تريد الوصول إليها هذا الشهر؟"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus={!editing}
          enterKeyHint="done"
          maxLength={200}
          aria-label="عنوان المحطة"
        />

        <div>
          <span className="label">الهدف السنوي</span>
          <div className="flex flex-col gap-2">
            {goals.map((goal) => (
              <button
                key={goal.id}
                type="button"
                onClick={() => setGoalId(goal.id)}
                aria-pressed={goalId === goal.id}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-start text-sm font-medium transition active:scale-[0.99] ${
                  goalId === goal.id
                    ? 'border-transparent text-slate-900 dark:text-white'
                    : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'
                }`}
                style={goalId === goal.id ? { backgroundColor: `${goal.color}26`, boxShadow: `inset 0 0 0 2px ${goal.color}` } : undefined}
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: goal.color }} />
                {goal.title}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">الشهر</span>
          <div className="relative">
            <select
              className="field appearance-none pe-10"
              value={targetMonth}
              onChange={(event) => setTargetMonth(event.target.value)}
            >
              {MONTH_NAMES.map((name, index) => {
                const value = `${year}-${String(index + 1).padStart(2, '0')}`;
                return (
                  <option key={value} value={value}>
                    {`${name} ${year}`}
                  </option>
                );
              })}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </form>
    </Sheet>
  );
}
