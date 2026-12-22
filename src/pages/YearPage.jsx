import { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, Check, Target, Info } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import PeriodNav from '../components/PeriodNav.jsx';
import Sheet from '../components/Sheet.jsx';
import ActionSheet from '../components/ActionSheet.jsx';
import CarryCard from '../components/CarryCard.jsx';
import { staleGoals } from '../logic/carryover.js';
import { ProgressBar, ProgressRing } from '../components/Progress.jsx';
import { GOAL_COLORS, RULES } from '../logic/constants.js';
import { yearOf } from '../logic/dates.js';
import { goalProgress, milestoneProgress } from '../logic/progress.js';
import { countPhrase, percent } from '../logic/format.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

export default function YearPage({ addSignal }) {
  const { state, actions } = useApp();
  const { toast, confirm } = useUI();
  const { day } = useActiveDay();
  const currentYear = yearOf(day);

  const [year, setYear] = useState(currentYear);
  const [form, setForm] = useState(null);
  const [menu, setMenu] = useState(null);

  const goals = useMemo(
    () => state.goals.filter((g) => g.year === year).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [state.goals, year]
  );
  const progressMap = useMemo(
    () => Object.fromEntries(goals.map((g) => [g.id, goalProgress(g, state)])),
    [goals, state]
  );
  const full = goals.length >= RULES.maxYearGoals;
  const average = goals.length ? goals.reduce((sum, g) => sum + progressMap[g.id].ratio, 0) / goals.length : 0;

  const stale = useMemo(() => (year >= currentYear ? staleGoals(state, year) : []), [state, year, currentYear]);
  const carry = (list) => {
    const room = RULES.maxYearGoals - goals.length;
    list.slice(0, Math.max(0, room)).forEach((g) => actions.carryGoal(g.id, year));
    if (list.length > room) toast(`الحد الأقصى ${RULES.maxYearGoals} أهداف — ركّز على الأهم`);
  };

  const openAdd = () => {
    if (full) {
      toast(`الحد الأقصى ${RULES.maxYearGoals} أهداف — ركّز على الأهم`);
      return;
    }
    setForm({ type: 'add' });
  };

  useEffect(() => setYear(currentYear), [currentYear]);
  useEffect(() => {
    if (addSignal) openAdd();
  }, [addSignal]);

  const removeGoal = async (goal) => {
    const count = state.milestones.filter((m) => m.goalId === goal.id).length;
    const ok = await confirm({
      title: 'حذف الهدف؟',
      message: count
        ? `سيُحذف الهدف و${countPhrase(count, 'محطته الشهرية', 'محطتاه الشهريتان', 'محطات شهرية', 'محطة شهرية')}، ويُفك ربط المهام والأولويات المرتبطة.`
        : 'سيُفك ربط المهام المرتبطة به.',
      confirmLabel: 'حذف',
      danger: true,
    });
    if (ok) {
      actions.deleteGoal(goal.id);
      toast('حُذف الهدف');
    }
  };

  const usedColors = goals.map((g) => g.color);

  return (
    <>
      <PageHeader eyebrow="الأهداف الكبرى" title="السنة" />

      <div className="flex flex-col gap-3">
        <PeriodNav
          label={String(year)}
          onPrev={() => setYear(year - 1)}
          onNext={() => setYear(year + 1)}
          isCurrent={year === currentYear}
          onToday={() => setYear(currentYear)}
          todayLabel="هذه السنة"
        />

        <div className="card flex items-center gap-4 p-4">
          <ProgressRing value={average} size={60}>
            <span className="text-sm font-bold text-slate-900 dark:text-white">{goals.length ? percent(average) : '—'}</span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
              أهداف {year}: {goals.length}/{RULES.maxYearGoals}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              يُحسب التقدم تلقائياً من المحطات الشهرية والمهام المرتبطة.
            </p>
          </div>
        </div>

        <CarryCard
          title={`أهداف ${year - 1} غير المكتملة`}
          hint={`انقل ما يستحق إلى ${year}. يبقى الأصل محفوظاً في صفحة ${year - 1}.`}
          items={stale.map((g) => ({ id: g.id, title: g.title, meta: `وصلت ${percent(goalProgress(g, state).ratio)}` }))}
          moveLabel={`نقل إلى ${year}`}
          onMove={(id) => carry(stale.filter((g) => g.id === id))}
          onLeave={(id) => actions.updateGoal(id, { closed: true })}
          onMoveAll={() => carry(stale)}
        />

        {goals.length > 0 && goals.length < RULES.minYearGoals && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
            <Info size={15} className="mt-px shrink-0" />
            يُنصح بـ {RULES.minYearGoals} إلى {RULES.maxYearGoals} أهداف كبرى للسنة: عدد يكفي لتغطية جوانب حياتك دون تشتيت.
          </div>
        )}

        {goals.length === 0 ? (
          <button
            type="button"
            onClick={openAdd}
            className="card flex flex-col items-center gap-3 px-6 py-8 text-center active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-400/10 dark:text-brand-300">
              <Target size={24} />
            </span>
            <span className="text-[15px] font-semibold text-slate-900 dark:text-white">أضف أول هدف لسنة {year}</span>
            <span className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              من 3 إلى 5 أهداف كبرى، لكل هدف لون يرافقه في كل المستويات.
            </span>
          </button>
        ) : (
          goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} progress={progressMap[goal.id]} state={state} onOpen={() => setMenu(goal)} />
          ))
        )}
      </div>

      <GoalFormSheet
        mode={form}
        usedColors={usedColors}
        onClose={() => setForm(null)}
        onSave={(data) => {
          if (form?.type === 'edit') {
            actions.updateGoal(form.goal.id, data);
            toast('حُفظت التعديلات');
          } else {
            actions.addGoal({ ...data, year });
            toast('أُضيف الهدف');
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
                { icon: <Pencil size={18} />, label: 'تعديل', onClick: () => setForm({ type: 'edit', goal: menu }) },
                { icon: <Trash2 size={18} />, label: 'حذف', danger: true, onClick: () => removeGoal(menu) },
              ]
            : []
        }
      />
    </>
  );
}

function GoalCard({ goal, progress, state, onOpen }) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const key = `${goal.year}-${String(i + 1).padStart(2, '0')}`;
    const list = state.milestones.filter((m) => m.goalId === goal.id && m.month === key);
    const allDone = list.length > 0 && list.every((m) => milestoneProgress(m, state).ratio >= 1);
    return { key, index: i + 1, count: list.length, allDone };
  });

  return (
    <button type="button" onClick={onOpen} className="card relative overflow-hidden p-4 text-start active:scale-[0.99]">
      <span className="absolute inset-y-0 start-0 w-1.5" style={{ backgroundColor: goal.color }} />
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-snug text-slate-900 dark:text-white">{goal.title}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {progress.milestones
              ? `${countPhrase(progress.milestones, 'محطة واحدة', 'محطتان', 'محطات', 'محطة')} (${progress.milestonesDone} مكتملة)`
              : 'لا محطات بعد'}
            {progress.directTasks > 0 && ` · ${progress.directDone}/${progress.directTasks} مهام مباشرة`}
          </p>
        </div>
        <span className="text-2xl font-bold" style={{ color: goal.color }}>
          {percent(progress.ratio)}
        </span>
      </div>

      <ProgressBar value={progress.ratio} color={goal.color} className="mt-3 h-2" />

      <div className="mt-3 grid grid-cols-12 gap-1" aria-label="المحطات على مدار الأشهر">
        {months.map((m) => (
          <span
            key={m.key}
            title={`الشهر ${m.index}`}
            className="flex h-5 items-center justify-center rounded-md text-[11px] font-semibold"
            style={
              m.count === 0
                ? undefined
                : m.allDone
                  ? { backgroundColor: goal.color, color: '#fff' }
                  : { boxShadow: `inset 0 0 0 1.5px ${goal.color}`, color: goal.color }
            }
          >
            <span className={m.count === 0 ? 'text-slate-400 dark:text-slate-500' : ''}>{m.index}</span>
          </span>
        ))}
      </div>
    </button>
  );
}

function GoalFormSheet({ mode, usedColors, onClose, onSave }) {
  const editing = mode?.type === 'edit';
  const [title, setTitle] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);

  useEffect(() => {
    if (!mode) return;
    if (editing) {
      setTitle(mode.goal.title);
      setColor(mode.goal.color);
    } else {
      setTitle('');
      setColor(GOAL_COLORS.find((c) => !usedColors.includes(c)) || GOAL_COLORS[0]);
    }
  }, [mode]);

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSave({ title, color });
  };

  return (
    <Sheet
      open={Boolean(mode)}
      onClose={onClose}
      title={editing ? 'تعديل الهدف' : 'هدف سنوي جديد'}
      footer={
        <button type="submit" form="goal-form" className="btn-primary" disabled={!title.trim()}>
          {editing ? 'حفظ' : 'إضافة الهدف'}
        </button>
      }
    >
      <form id="goal-form" onSubmit={submit} className="flex flex-col gap-5">
        <input
          className="field text-[17px]"
          placeholder="مثال: إتمام حفظ 5 أجزاء"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus={!editing}
          enterKeyHint="done"
          maxLength={120}
          aria-label="عنوان الهدف"
        />
        <div>
          <span className="label">اللون</span>
          <div className="grid grid-cols-8 gap-2">
            {GOAL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`اختيار اللون ${c}`}
                aria-pressed={color === c}
                className="flex aspect-square items-center justify-center rounded-full transition active:scale-90"
                style={{
                  backgroundColor: c,
                  boxShadow: color === c ? `0 0 0 3px var(--ring-bg, #fff), 0 0 0 5px ${c}` : undefined,
                }}
              >
                {color === c && <Check size={16} strokeWidth={3} className="text-white" />}
              </button>
            ))}
          </div>
        </div>
      </form>
    </Sheet>
  );
}
