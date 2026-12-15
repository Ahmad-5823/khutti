import { CalendarDays } from 'lucide-react';
import { addDays, dayLabel, diffDays, weekStartOf, weekdayInitial } from '../logic/dates.js';
import { daysPhrase } from '../logic/format.js';

/**
 * اسم نسبي للتاريخ بالنسبة لليوم الحقيقي (التقويمي)
 * offsetFromCalendar: 0 = اليوم، 1 = غداً، 2 = بعد غد…
 */
export function relativeName(offsetFromCalendar) {
  if (offsetFromCalendar <= 0) return 'اليوم';
  if (offsetFromCalendar === 1) return 'غداً';
  if (offsetFromCalendar === 2) return 'بعد غد';
  return `بعد ${daysPhrase(offsetFromCalendar)}`;
}

/**
 * اقتراحات سريعة لتواريخ قادمة (بلا تكرار)
 */
export function quickDates({ activeDay, calendarToday, weekStartsOn, includeActive = false }) {
  const options = [];
  const push = (date, title) => {
    if (options.some((o) => o.date === date)) return;
    options.push({ date, title, subtitle: dayLabel(date) });
  };
  if (includeActive) push(activeDay, relativeName(diffDays(calendarToday, activeDay)));
  const plus1 = addDays(activeDay, 1);
  const plus2 = addDays(activeDay, 2);
  push(plus1, relativeName(diffDays(calendarToday, plus1)));
  push(plus2, relativeName(diffDays(calendarToday, plus2)));
  push(addDays(weekStartOf(activeDay, weekStartsOn), 7), 'الأسبوع القادم');
  push(addDays(activeDay, 7), 'بعد أسبوع');
  return options;
}

/**
 * اختيار تاريخ: أزرار سريعة + تاريخ مخصّص من تقويم الهاتف
 * compact: صف واحد قابل للتمرير (لنموذج إضافة المهمة السريع)
 */
export default function DateChoice({ value, onChange, options, minDate, compact = false }) {
  const isCustom = Boolean(value) && !options.some((o) => o.date === value);

  const picker = (
    <input
      type="date"
      min={minDate}
      value={value || ''}
      onChange={(event) => event.target.value && event.target.value >= minDate && onChange(event.target.value)}
      className={
        compact
          ? 'absolute inset-0 h-full w-full cursor-pointer opacity-0'
          : 'min-w-0 flex-1 bg-transparent text-end text-sm outline-none [color-scheme:light] dark:[color-scheme:dark]'
      }
      aria-label="اختيار تاريخ من التقويم"
    />
  );

  if (compact) {
    return (
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none">
        {options.map((option) => {
          const active = value === option.date;
          return (
            <button
              key={option.date}
              type="button"
              onClick={() => onChange(option.date)}
              aria-pressed={active}
              className={`chip shrink-0 ${active ? 'chip-on' : 'chip-off'}`}
            >
              {option.title}
              <span className={`ms-1.5 text-[11px] font-normal ${active ? 'opacity-75' : 'text-slate-400 dark:text-slate-500'}`}>
                {weekdayInitial(option.date)}
              </span>
            </button>
          );
        })}
        <label className={`chip relative flex shrink-0 items-center gap-1.5 ${isCustom ? 'chip-on' : 'chip-off'}`}>
          <CalendarDays size={15} />
          {isCustom ? dayLabel(value) : 'تاريخ آخر'}
          {picker}
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const active = value === option.date;
          return (
            <button
              key={option.date}
              type="button"
              onClick={() => onChange(option.date)}
              aria-pressed={active}
              className={`rounded-2xl border px-3 py-2.5 text-start transition active:scale-[0.98] ${
                active ? 'chip-on' : 'chip-off'
              }`}
            >
              <span className="block text-sm font-semibold">{option.title}</span>
              <span className={`block text-[11px] ${active ? 'opacity-80' : 'text-slate-400 dark:text-slate-500'}`}>
                {option.subtitle}
              </span>
            </button>
          );
        })}
      </div>
      <label
        className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${
          isCustom ? 'border-transparent bg-ink-800 text-white dark:bg-white dark:text-ink-900' : 'chip-off'
        }`}
      >
        <CalendarDays size={18} className="shrink-0 opacity-70" />
        <span className="shrink-0 text-sm font-semibold">تاريخ آخر</span>
        {picker}
      </label>
    </div>
  );
}
