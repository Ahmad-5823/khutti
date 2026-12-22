import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import Sheet from './Sheet.jsx';
import DateChoice, { quickDates } from './DateChoice.jsx';
import { ACTIVE_SECTIONS, SECTIONS } from '../logic/constants.js';
import { addDays, dayLabel } from '../logic/dates.js';
import { useApp, useActiveDay } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';

/**
 * تأجيل مهمة إلى تاريخ محدد: تنتظر في صندوق «لاحقاً»، ثم تعود وحدها إلى القسم المختار في موعدها
 */
export default function SnoozeSheet({ task, onClose }) {
  const { state, actions } = useApp();
  const { toast } = useUI();
  const { day, calendarToday } = useActiveDay();
  const options = quickDates({ activeDay: day, calendarToday, weekStartsOn: state.settings.weekStartsOn });

  const [date, setDate] = useState(null);
  const [section, setSection] = useState('important');

  useEffect(() => {
    if (!task) return;
    setDate(task.snoozeUntil || options[0].date);
    setSection(
      task.snoozeUntil
        ? task.returnSection
        : ACTIVE_SECTIONS.includes(task.section)
          ? task.section
          : 'important'
    );
  }, [task]);

  const confirm = () => {
    if (!date || date <= day) return;
    actions.snoozeTask(task.id, date, section);
    toast(`ستعود في ${dayLabel(date)} إلى «${SECTIONS[section].label}»`);
    onClose();
  };

  return (
    <Sheet
      open={Boolean(task)}
      onClose={onClose}
      title="تأجيل إلى تاريخ"
      subtitle={task?.title}
      icon={<CalendarClock size={20} />}
      footer={
        <button type="button" className="btn-primary" onClick={confirm} disabled={!date || date <= day}>
          {date && date > day ? `تأجيل حتى ${dayLabel(date)}` : 'اختر تاريخاً قادماً'}
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        <div>
          <span className="label">متى تعود؟</span>
          <DateChoice value={date} onChange={setDate} options={options} minDate={addDays(day, 1)} />
        </div>

        <div>
          <span className="label">تعود إلى قسم</span>
          <div className="grid grid-cols-3 gap-2">
            {ACTIVE_SECTIONS.map((key) => {
              const s = SECTIONS[key];
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  aria-pressed={active}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-sm font-semibold transition active:scale-[0.97] ${
                    active ? `${s.soft} ${s.border} ${s.text}` : 'chip-off'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            تنتظر المهمة في صندوق «لاحقاً»، وتظهر وحدها في صفحة اليوم عند حلول موعدها، ويبدأ عدّاد القسم من ذلك اليوم.
          </p>
        </div>
      </div>
    </Sheet>
  );
}
