import Sheet from './Sheet.jsx';

/**
 * قائمة إجراءات سريعة: [{ icon, label, onClick, danger, disabled, hint }]
 */
export default function ActionSheet({ open, onClose, title, subtitle, actions = [], children }) {
  return (
    <Sheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      {children}
      <div className="flex flex-col gap-1.5">
        {actions.filter(Boolean).map((action) => (
          <button
            key={action.label}
            type="button"
            disabled={action.disabled}
            onClick={() => {
              onClose();
              action.onClick();
            }}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-start text-[15px] font-medium transition active:scale-[0.99] disabled:opacity-40 ${
              action.danger
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300'
                : 'bg-slate-50 text-slate-700 dark:bg-white/5 dark:text-slate-200'
            }`}
          >
            {action.icon && <span className="shrink-0 opacity-80">{action.icon}</span>}
            <span className="flex-1">{action.label}</span>
            {action.hint && <span className="text-xs text-slate-400 dark:text-slate-500">{action.hint}</span>}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
