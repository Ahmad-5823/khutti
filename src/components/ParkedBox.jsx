import { useState } from 'react';
import { ChevronDown, Archive } from 'lucide-react';
import { SECTIONS } from '../logic/constants.js';
import { countPhrase } from '../logic/format.js';
import TaskItem from './TaskItem.jsx';

// القسم الرابع: قائمة مطوية افتراضياً حتى لا تشتّت النظر
// فيها مجموعتان: مهام مجدولة لتاريخ (تعود وحدها) + مؤجلة/مستبعدة بلا موعد
export default function ParkedBox({ tasks, onToggle, onOpen, onAdd }) {
  const [expanded, setExpanded] = useState(false);
  const section = SECTIONS.parked;

  const scheduled = tasks
    .filter((t) => t.snoozeUntil && t.status === 'open')
    .sort((a, b) => a.snoozeUntil.localeCompare(b.snoozeUntil));
  const others = tasks.filter((t) => !scheduled.includes(t));

  return (
    <section className="rounded-3xl bg-slate-100/70 dark:bg-white/[0.03]">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-start"
        aria-expanded={expanded}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-500 dark:bg-white/5 dark:text-slate-400">
          <Archive size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">{section.label}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {section.short}
            {scheduled.length > 0 && (
              <span className="text-indigo-600 dark:text-indigo-300">
                {' · '}
                {countPhrase(scheduled.length, 'مهمة مجدولة', 'مهمتان مجدولتان', 'مهام مجدولة', 'مهمة مجدولة')}
              </span>
            )}
          </span>
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
          {tasks.length}
        </span>
        <ChevronDown
          size={18}
          className={`text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div className="animate-fade-in px-1 pb-2">
          {tasks.length === 0 && (
            <p className="px-4 pb-3 text-sm text-slate-400 dark:text-slate-500">
              الصندوق فارغ. المهام المؤجلة أو المستبعدة تظهر هنا.
            </p>
          )}

          {scheduled.length > 0 && (
            <>
              <p className="px-4 pb-0.5 pt-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                مجدولة لتاريخ — تعود وحدها
              </p>
              <ul>
                {scheduled.map((task) => (
                  <TaskItem key={task.id} task={task} onToggle={onToggle} onOpen={onOpen} />
                ))}
              </ul>
            </>
          )}

          {others.length > 0 && (
            <>
              {scheduled.length > 0 && (
                <p className="px-4 pb-0.5 pt-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  مؤجلة / مستبعدة بلا موعد
                </p>
              )}
              <ul>
                {others.map((task) => (
                  <TaskItem key={task.id} task={task} onToggle={onToggle} onOpen={onOpen} />
                ))}
              </ul>
            </>
          )}

          <button
            type="button"
            onClick={() => onAdd('parked')}
            className="mx-3 mb-1 mt-1 text-xs font-semibold text-slate-500 underline-offset-4 active:underline dark:text-slate-400"
          >
            + إضافة مهمة مؤجلة
          </button>
        </div>
      )}
    </section>
  );
}
