import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Sheet from './Sheet.jsx';
import LinkSelect, { decodeLink, encodeLink } from './LinkSelect.jsx';
import DateChoice, { quickDates } from './DateChoice.jsx';
import { ESTIMATES, SECTIONS, SECTION_ORDER } from '../logic/constants.js';
import { dayLabel } from '../logic/dates.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

/**
 * إضافة / تعديل مهمة يومية
 * mode: { type: 'add', section } | { type: 'edit', task }
 */
export default function TaskFormSheet({ mode, onClose }) {
  const { state, actions } = useApp();
  const { toast } = useUI();
  const { day, calendarToday } = useActiveDay();
  const open = Boolean(mode);
  const editing = mode?.type === 'edit';
  const inputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [section, setSection] = useState('important');
  const [estimate, setEstimate] = useState(null);
  const [link, setLink] = useState('');
  const [date, setDate] = useState(day);
  const [more, setMore] = useState(false);

  const dateOptions = quickDates({
    activeDay: day,
    calendarToday,
    weekStartsOn: state.settings.weekStartsOn,
    includeActive: true,
  });

  useEffect(() => {
    if (!mode) return;
    if (mode.type === 'edit') {
      const snoozed = Boolean(mode.task.snoozeUntil);
      setTitle(mode.task.title);
      setSection(snoozed ? mode.task.returnSection : mode.task.section);
      setEstimate(mode.task.estimate);
      setLink(encodeLink(mode.task));
      setDate(snoozed ? mode.task.snoozeUntil : day);
      setMore(Boolean(snoozed || mode.task.estimate || mode.task.goalId || mode.task.milestoneId));
    } else {
      setTitle('');
      setSection(mode.section || 'important');
      setEstimate(null);
      setLink('');
      setDate(day);
      setMore(false);
      // تركيز سريع على حقل العنوان لإضافة المهمة خلال ثوانٍ
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [mode, day]);

  const submit = (event) => {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) {
      inputRef.current?.focus();
      return;
    }
    const linkData = decodeLink(link);
    const chosenDate = section === 'parked' ? undefined : date;
    if (editing) {
      actions.updateTask(mode.task.id, { title: clean, section, estimate, date: chosenDate, ...linkData });
      toast(scheduled ? `ستظهر في ${dayLabel(date)}` : 'حُفظت التعديلات');
    } else {
      actions.addTask({ title: clean, section, estimate, date: chosenDate, ...linkData });
      toast(
        scheduled
          ? `جُدولت ليوم ${dayLabel(date)} في «${SECTIONS[section].label}»`
          : `أُضيفت إلى «${SECTIONS[section].label}»`
      );
    }
    onClose();
  };

  const scheduled = section !== 'parked' && date > day;
  const originalSection = editing ? mode.task.snoozeUntil ? mode.task.returnSection : mode.task.section : null;
  const sectionChanged = editing && !scheduled && originalSection !== section;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? 'تعديل المهمة' : 'مهمة جديدة'}
      footer={
        <button type="submit" form="task-form" className="btn-primary" disabled={!title.trim()}>
          {editing ? 'حفظ التعديلات' : 'إضافة المهمة'}
        </button>
      }
    >
      <form id="task-form" onSubmit={submit} className="flex flex-col gap-5">
        <input
          ref={inputRef}
          className="field text-[17px]"
          placeholder="ما الذي تريد إنجازه؟"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          enterKeyHint="done"
          maxLength={200}
          aria-label="عنوان المهمة"
        />

        <div>
          <span className="label">القسم</span>
          <div className="grid grid-cols-4 gap-2">
            {SECTION_ORDER.map((key) => {
              const s = SECTIONS[key];
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 text-xs font-semibold transition active:scale-[0.97] ${
                    active ? `${s.soft} ${s.border} ${s.text}` : 'chip-off'
                  }`}
                  aria-pressed={active}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${s.dot} ${active ? '' : 'opacity-60'}`} />
                  {key === 'parked' ? 'مؤجل' : s.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {SECTIONS[section].hint}
            {sectionChanged && ' — سيبدأ عدّاد جديد من اليوم.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMore((v) => !v)}
          aria-expanded={more}
          className="-my-1 flex min-h-[44px] items-center justify-between text-sm font-semibold text-slate-600 dark:text-slate-300"
        >
          <span>
            {more ? 'خيارات أقل' : 'خيارات أكثر'}
            {!more && <span className="ms-2 text-xs font-normal text-slate-500 dark:text-slate-400">التاريخ، الوقت، الهدف</span>}
          </span>
          <ChevronDown size={18} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
        </button>

        {more && section !== 'parked' && (
          <div>
            <span className="label">اليوم</span>
            <DateChoice value={date} onChange={setDate} options={dateOptions} minDate={day} compact />
            {scheduled && (
              <p className="mt-2 text-xs leading-relaxed text-indigo-700 dark:text-indigo-300">
                ستنتظر في صندوق المؤجل، وتظهر وحدها في {dayLabel(date)} ضمن «{SECTIONS[section].label}».
              </p>
            )}
          </div>
        )}

        {more && (
        <div>
          <span className="label">الوقت التقديري (اختياري)</span>
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
            {ESTIMATES.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => setEstimate(option.value)}
                className={`chip shrink-0 ${estimate === option.value ? 'chip-on' : 'chip-off'}`}
                aria-pressed={estimate === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        )}

        {more && (
          <LinkSelect value={link} onChange={setLink} referenceDate={state.lastActiveDate} label="ربط بهدف (اختياري)" />
        )}
      </form>
    </Sheet>
  );
}
