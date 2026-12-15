import { Plus, AlertCircle } from 'lucide-react';
import { SECTIONS, RULES } from '../logic/constants.js';
import { tasksPhrase } from '../logic/format.js';
import TaskItem from './TaskItem.jsx';

export default function SectionCard({ sectionKey, tasks, onAdd, onToggle, onOpen }) {
  const section = SECTIONS[sectionKey];
  const open = tasks.filter((t) => t.status === 'open');
  const done = tasks.filter((t) => t.status === 'done');
  const overloaded = sectionKey === 'urgent' && open.length > RULES.urgentSoftLimit;

  return (
    <section className="card overflow-hidden" aria-labelledby={`section-${sectionKey}`}>
      <header className="flex items-center gap-2 px-4 pb-1 pt-3.5">
        <span className={`h-2.5 w-2.5 rounded-full ${section.dot}`} />
        <h2 id={`section-${sectionKey}`} className="text-[15px] font-semibold text-slate-900 dark:text-white">
          {section.label}
        </h2>
        {tasks.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
            {done.length}/{tasks.length}
          </span>
        )}
        <button
          type="button"
          onClick={() => onAdd(sectionKey)}
          className="-me-2 ms-auto flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition active:bg-black/5 dark:text-slate-500 dark:active:bg-white/10"
          aria-label={`إضافة مهمة إلى ${section.label}`}
        >
          <Plus size={19} />
        </button>
      </header>

      {overloaded && (
        <div className="mx-4 mb-1 mt-1.5 flex items-start gap-2 rounded-2xl bg-rose-50/80 px-3 py-2.5 text-xs leading-relaxed text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
          <AlertCircle size={15} className="mt-px shrink-0" />
          <span>
            لديك {tasksPhrase(open.length)} عاجلة. حاول ألا تتجاوز {RULES.urgentSoftLimit} حتى لا تتراكم — هل يمكن نقل بعضها إلى «هام»؟
          </span>
        </div>
      )}

      {tasks.length === 0 ? (
        <button
          type="button"
          onClick={() => onAdd(sectionKey)}
          className="mx-4 mb-4 mt-2 flex w-[calc(100%-2rem)] items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-200 py-3 text-sm text-slate-400 transition active:bg-slate-50 dark:border-white/10 dark:text-slate-500 dark:active:bg-white/5"
        >
          <Plus size={16} />
          {section.hint}
        </button>
      ) : (
        <ul className="px-1 pb-2 pt-0.5">
          {[...open, ...done].map((task) => (
            <TaskItem key={task.id} task={task} onToggle={onToggle} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </section>
  );
}
