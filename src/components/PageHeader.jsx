import { Settings } from 'lucide-react';
import { useShell } from '../shell.js';

export default function PageHeader({ eyebrow, title, extra }) {
  const { openSettings } = useShell();
  return (
    <header className="sticky top-0 z-30 -mx-4 bg-paper/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.9rem)] backdrop-blur-md dark:bg-ink-900/85">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{eyebrow}</p>}
          <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        </div>
        {extra}
        <button type="button" className="icon-btn -me-2" onClick={openSettings} aria-label="الإعدادات">
          <Settings size={21} />
        </button>
      </div>
    </header>
  );
}
