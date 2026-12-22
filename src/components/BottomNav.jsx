import { Sun, CalendarRange, CalendarDays, Target, Plus } from 'lucide-react';

export const TABS = [
  { id: 'today', label: 'اليوم', icon: Sun },
  { id: 'week', label: 'الأسبوع', icon: CalendarRange },
  { id: 'month', label: 'الشهر', icon: CalendarDays },
  { id: 'year', label: 'السنة', icon: Target },
];

const ADD_LABELS = {
  today: 'مهمة جديدة',
  week: 'أولوية أسبوعية جديدة',
  month: 'محطة شهرية جديدة',
  year: 'هدف سنوي جديد',
};

function TabButton({ tab, active, onSelect, pending }) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={() => onSelect(tab.id)}
      className={`flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
        active ? 'text-brand-700 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400'
      }`}
      aria-current={active ? 'page' : undefined}
    >
      <span
        className={`relative flex h-8 w-14 items-center justify-center rounded-full transition ${
          active ? 'bg-brand-50 dark:bg-brand-400/10' : ''
        }`}
      >
        <Icon size={21} strokeWidth={active ? 2.3 : 1.9} />
        {pending?.[tab.id] && <span className="absolute end-3 top-1 h-2 w-2 rounded-full bg-amber-500" />}
      </span>
      {tab.label}
    </button>
  );
}

// شريط سفلي ثابت + زر الإضافة في المنتصف (يصل إليه الإبهام بسهولة بأي يد)
export default function BottomNav({ tab, onSelect, onAdd, pending }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg dark:border-white/5 dark:bg-ink-850/90">
      <div className="mx-auto grid h-[68px] max-w-md grid-cols-5 items-center">
        <TabButton tab={TABS[0]} active={tab === TABS[0].id} onSelect={onSelect} pending={pending} />
        <TabButton tab={TABS[1]} active={tab === TABS[1].id} onSelect={onSelect} pending={pending} />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label={ADD_LABELS[tab]}
            className="-mt-7 flex h-[58px] w-[58px] items-center justify-center rounded-[20px] bg-brand-600 text-white shadow-lift ring-4 ring-paper transition active:scale-95 dark:bg-brand-500 dark:ring-ink-900"
          >
            <Plus size={28} strokeWidth={2.4} />
          </button>
        </div>
        <TabButton tab={TABS[2]} active={tab === TABS[2].id} onSelect={onSelect} pending={pending} />
        <TabButton tab={TABS[3]} active={tab === TABS[3].id} onSelect={onSelect} pending={pending} />
      </div>
    </nav>
  );
}
