const clamp = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

export function ProgressBar({ value, color, barClass = 'bg-brand-500', className = 'h-2' }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10 ${className}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-500 ease-out ${color ? '' : barClass}`}
        style={{ width: `${clamp(value) * 100}%`, ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}

export function ProgressRing({ value, size = 56, stroke = 6, className = 'text-brand-500', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className={`-rotate-90 ${className}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-100 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamp(value))}
          style={{ transition: 'stroke-dashoffset 600ms ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
