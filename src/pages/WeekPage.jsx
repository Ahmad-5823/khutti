import { useEffect, useMemo, useState } from 'react';
import { Check, Send, Pencil, Trash2, CalendarPlus, CalendarClock, History, Plus, Sun } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import PeriodNav from '../components/PeriodNav.jsx';
import Sheet from '../components/Sheet.jsx';
import ActionSheet from '../components/ActionSheet.jsx';
import CarryCard from '../components/CarryCard.jsx';
import HistorySheet from '../components/HistorySheet.jsx';
import GoalTag from '../components/GoalTag.jsx';
import LinkSelect, { decodeLink, encodeLink } from '../components/LinkSelect.jsx';
import { ProgressBar, ProgressRing } from '../components/Progress.jsx';
import { ACTIVE_SECTIONS, SECTIONS, SECTION_ORDER } from '../logic/constants.js';
import { addDays, dayLabel, weekRangeLabel, weekStartOf, weekdayInitial } from '../logic/dates.js';
import { computeWeekStats } from '../logic/stats.js';
import { staleWeekly } from '../logic/carryover.js';
import { resolveLink } from '../logic/progress.js';
import { percent } from '../logic/format.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

export default function WeekPage({ addSignal }) {
  const { state, actions } = useApp();
  const { toast, confirm } = useUI();
  const { day } = useActiveDay();
  const weekStartsOn = state.settings.weekStartsOn;
  const currentWeek = weekStartOf(day, weekStartsOn);

  const [weekStart, setWeekStart] = useState(currentWeek);
  const [form, setForm] = useState(null);
  const [menuItem, setMenuItem] = useState(null);
  const [sendItem, setSendItem] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const stale = useMemo(() => staleWeekly(state), [state]);
  const moveHere = (id) => actions.updateWeekly(id, { weekStart: currentWeek, closed: false });

  useEffect(() => setWeekStart(currentWeek), [currentWeek]);
  useEffect(() => {
    if (addSignal) setForm({ type: 'add' });
  }, [addSignal]);

  const weekEnd = addDays(weekStart, 6);
  const items = useMemo(
    () =>
      state.weekly
        .filter((w) => w.weekStart >= weekStart && w.weekStart <= weekEnd)
        .sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt)),
    [state.weekly, weekStart, weekEnd]
  );
  const stats = useMemo(() => computeWeekStats(state, weekStart), [state, weekStart]);
  const scheduled = useMemo(
    () =>
      state.tasks
        .filter(
          (t) =>
            t.status === 'open' &&
            t.section === 'parked' &&
            t.snoozeUntil &&
            t.snoozeUntil >= weekStart &&
            t.snoozeUntil <= weekEnd
        )
        .sort((a, b) => a.snoozeUntil.localeCompare(b.snoozeUntil)),
    [state.tasks, weekStart, weekEnd]
  );

  const removeItem = async (item) => {
    const ok = await confirm({
      title: 'حذف الأولوية؟',
      message: item.sentTaskId ? 'المهمة المرسلة لصفحة اليوم ستبقى كما هي.' : undefined,
      confirmLabel: 'حذف',
      danger: true,
    });
    if (ok) {
      actions.deleteWeekly(item.id);
      toast('حُذفت الأولوية');
    }
  };

  const canSend = (item) => {
    if (item.done) return false;
    const sent = item.sentTaskId && state.tasks.find((t) => t.id === item.sentTaskId);
    return !(sent && sent.status === 'open');
  };

  return (
    <>
      <PageHeader eyebrow="الخطة الأسبوعية" title="الأسبوع" />

      <div className="flex flex-col gap-3">
        <PeriodNav
          label={weekRangeLabel(weekStart)}
          onPrev={() => setWeekStart(addDays(weekStart, -7))}
          onNext={() => setWeekStart(addDays(weekStart, 7))}
          isCurrent={weekStart === currentWeek}
          onToday={() => setWeekStart(currentWeek)}
          todayLabel="هذا الأسبوع"
        />

        {weekStart === currentWeek && (
          <CarryCard
            title="لم تكتمل من أسابيع سابقة"
            hint="قرّر: هل ما زالت أولوية؟"
            items={stale.map((w) => ({ id: w.id, title: w.title, meta: weekRangeLabel(w.weekStart) }))}
            moveLabel="لهذا الأسبوع"
            onMove={moveHere}
            onDone={(id) => actions.toggleWeekly(id)}
            onLeave={(id) => actions.updateWeekly(id, { closed: true })}
            onMoveAll={() => stale.forEach((w) => moveHere(w.id))}
          />
        )}

        <section className="card overflow-hidden">
          <header className="flex items-center gap-2 px-4 pb-1 pt-3.5">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">أولويات الأسبوع</h2>
            {items.length > 0 && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
                {stats.priorities.done}/{stats.priorities.total}
              </span>
            )}
            <button
              type="button"
              onClick={() => setForm({ type: 'add' })}
              className="-me-2 ms-auto flex h-9 w-9 items-center justify-center rounded-full text-slate-400 active:bg-black/5 dark:text-slate-500 dark:active:bg-white/10"
              aria-label="إضافة أولوية"
            >
              <Plus size={19} />
            </button>
          </header>

          {items.length === 0 ? (
            <button
              type="button"
              onClick={() => setForm({ type: 'add' })}
              className="mx-4 mb-4 mt-2 w-[calc(100%-2rem)] rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-sm leading-relaxed text-slate-400 active:bg-slate-50 dark:border-white/10 dark:text-slate-500 dark:active:bg-white/5"
            >
              حدّد من 3 إلى 5 أولويات لهذا الأسبوع واربطها بمحطاتك الشهرية
            </button>
          ) : (
            <ul className="px-1 pb-2">
              {items.map((item) => (
                <WeeklyRow
                  key={item.id}
                  item={item}
                  state={state}
                  canSend={canSend(item)}
                  onToggle={() => actions.toggleWeekly(item.id)}
                  onSend={() => setSendItem(item)}
                  onOpen={() => setMenuItem(item)}
                />
              ))}
            </ul>
          )}
        </section>

        {scheduled.length > 0 && (
          <section className="card overflow-hidden">
            <header className="flex items-center gap-2 px-4 pb-1 pt-3.5">
              <CalendarClock size={16} className="text-indigo-500 dark:text-indigo-300" />
              <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">مجدولة في هذا الأسبوع</h2>
            </header>
            <ul className="flex flex-col gap-1 px-4 pb-3.5 pt-1">
              {scheduled.map((task) => {
                const section = SECTIONS[task.returnSection] || SECTIONS.important;
                return (
                  <li key={task.id} className="flex items-center gap-2.5 py-1">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${section.dot}`} />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{task.title}</span>
                    <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {dayLabel(task.snoozeUntil)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <WeekSummary stats={stats} activeDay={day} onHistory={() => setHistoryOpen(true)} />
      </div>

      <HistorySheet open={historyOpen} onClose={() => setHistoryOpen(false)} />

      <WeeklyFormSheet
        mode={form}
        weekStart={weekStart}
        onClose={() => setForm(null)}
        onSave={(data) => {
          if (form?.type === 'edit') {
            actions.updateWeekly(form.item.id, data);
            toast('حُفظت التعديلات');
          } else {
            actions.addWeekly({ ...data, weekStart });
            toast('أُضيفت الأولوية');
          }
          setForm(null);
        }}
      />

      <ActionSheet
        open={Boolean(menuItem)}
        onClose={() => setMenuItem(null)}
        title={menuItem?.title}
        actions={
          menuItem
            ? [
                canSend(menuItem) && { icon: <Send size={18} />, label: 'إرسال لليوم', onClick: () => setSendItem(menuItem) },
                { icon: <Pencil size={18} />, label: 'تعديل', onClick: () => setForm({ type: 'edit', item: menuItem }) },
                !menuItem.done && {
                  icon: <CalendarPlus size={18} />,
                  label: 'نقل للأسبوع القادم',
                  onClick: () => {
                    actions.updateWeekly(menuItem.id, { weekStart: addDays(weekStart, 7), closed: false });
                    toast('نُقلت للأسبوع القادم');
                  },
                },
                { icon: <Trash2 size={18} />, label: 'حذف', danger: true, onClick: () => removeItem(menuItem) },
              ]
            : []
        }
      />

      <Sheet
        open={Boolean(sendItem)}
        onClose={() => setSendItem(null)}
        title="إرسال لليوم"
        subtitle={sendItem?.title}
        icon={<Sun size={20} />}
      >
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">اختر القسم في صفحة اليوم:</p>
        <div className="flex flex-col gap-2">
          {SECTION_ORDER.map((key) => {
            const section = SECTIONS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  actions.sendWeeklyToDay(sendItem.id, key);
                  toast(`أُرسلت إلى «${section.label}» في صفحة اليوم`);
                  setSendItem(null);
                }}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-start transition active:scale-[0.99] ${section.soft} ${section.border}`}
              >
                <span className={`h-3 w-3 shrink-0 rounded-full ${section.dot}`} />
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-semibold ${section.text}`}>{section.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{section.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}

function WeeklyRow({ item, state, canSend, onToggle, onSend, onOpen }) {
  const { goal, milestone } = resolveLink(item, state);
  const sent = item.sentTaskId ? state.tasks.find((t) => t.id === item.sentTaskId) : null;
  const inToday = sent && sent.status === 'open';

  return (
    <li className="flex items-start gap-3 rounded-2xl px-3 py-2.5 active:bg-slate-50 dark:active:bg-white/[0.03]">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={item.done}
        aria-label={item.done ? `إلغاء إنجاز: ${item.title}` : `إنجاز: ${item.title}`}
        className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-2 transition active:scale-90 ${
          item.done ? 'border-brand-500 bg-brand-500' : 'border-slate-300 dark:border-slate-600'
        }`}
      >
        {item.done && <Check size={13} strokeWidth={3.2} className="text-white" />}
      </button>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-start">
        <p
          className={`text-[15px] leading-snug ${
            item.done ? 'text-slate-400 line-through dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'
          }`}
        >
          {item.title}
        </p>
        {(goal || milestone || inToday) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <GoalTag goal={goal} milestone={milestone} />
            {inToday && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${SECTIONS[sent.section].soft} ${SECTIONS[sent.section].text}`}
              >
                <Sun size={11} />
                في اليوم · {SECTIONS[sent.section].label}
              </span>
            )}
          </div>
        )}
      </button>
      {canSend && (
        <button
          type="button"
          onClick={onSend}
          className="flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 active:scale-95 dark:bg-brand-400/10 dark:text-brand-300"
        >
          <Send size={12} />
          لليوم
        </button>
      )}
    </li>
  );
}

function WeekSummary({ stats, activeDay, onHistory }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-4">
        <ProgressRing value={stats.rate} size={60}>
          <span className="text-sm font-bold text-slate-900 dark:text-white">{stats.total ? percent(stats.rate) : '—'}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-slate-900 dark:text-white">ملخص الأسبوع</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            أنجزت {stats.done} من {stats.total} مهمة مخططة · الأولويات {stats.priorities.done}/{stats.priorities.total}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {ACTIVE_SECTIONS.map((key) => {
          const { done, total } = stats.bySection[key];
          const section = SECTIONS[key];
          return (
            <div key={key} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-xs font-medium text-slate-600 dark:text-slate-300">{section.label}</span>
              <ProgressBar value={total ? done / total : 0} barClass={section.bar} className="h-2 flex-1" />
              <span className="w-10 shrink-0 text-end text-xs text-slate-500 dark:text-slate-400">
                {total ? percent(done / total) : '—'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {stats.days.map((entry) => {
          const active = entry.day === activeDay;
          const hasData = entry.total > 0;
          return (
            <div key={entry.day} className="flex flex-col items-center gap-1.5">
              <div
                className={`relative flex h-14 w-full items-end overflow-hidden rounded-xl ${
                  active ? 'bg-brand-50 ring-1 ring-brand-300 dark:bg-brand-400/10 dark:ring-brand-400/40' : 'bg-slate-100 dark:bg-white/5'
                }`}
                title={hasData ? percent(entry.rate) : ''}
              >
                {hasData && (
                  <div
                    className="w-full rounded-xl bg-brand-500/80 transition-[height] duration-500 dark:bg-brand-400/70"
                    style={{ height: `${Math.max(8, entry.rate * 100)}%` }}
                  />
                )}
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  active ? 'text-brand-700 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {weekdayInitial(entry.day)}
              </span>
            </div>
          );
        })}
      </div>
      <button type="button" className="btn-soft mt-4 w-full" onClick={onHistory}>
        <History size={16} />
        سجل الأيام
      </button>
    </div>
  );
}

function WeeklyFormSheet({ mode, weekStart, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const editing = mode?.type === 'edit';

  useEffect(() => {
    if (!mode) return;
    setTitle(editing ? mode.item.title : '');
    setLink(editing ? encodeLink(mode.item) : '');
  }, [mode, editing]);

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSave({ title, milestoneId: decodeLink(link).milestoneId });
  };

  return (
    <Sheet
      open={Boolean(mode)}
      onClose={onClose}
      title={editing ? 'تعديل الأولوية' : 'أولوية أسبوعية جديدة'}
      subtitle={weekRangeLabel(weekStart)}
      footer={
        <button type="submit" form="weekly-form" className="btn-primary" disabled={!title.trim()}>
          {editing ? 'حفظ' : 'إضافة'}
        </button>
      }
    >
      <form id="weekly-form" onSubmit={submit} className="flex flex-col gap-5">
        <input
          className="field text-[17px]"
          placeholder="ما أولويتك لهذا الأسبوع؟"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus={!editing}
          enterKeyHint="done"
          maxLength={200}
          aria-label="عنوان الأولوية"
        />
        <LinkSelect
          value={link}
          onChange={setLink}
          referenceDate={addDays(weekStart, 3)}
          milestonesOnly
          label="ربط بمحطة شهرية"
        />
      </form>
    </Sheet>
  );
}
