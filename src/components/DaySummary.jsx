import { Clock } from 'lucide-react';
import { ProgressBar, ProgressRing } from './Progress.jsx';
import { formatMinutes, percent } from '../logic/format.js';

// بطاقة أعلى صفحة اليوم: نسبة الإنجاز + مجموع ساعات (عاجل + هام)
export default function DaySummary({ stats, time }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <ProgressRing value={stats.rate} size={60} stroke={6}>
        <span className="text-sm font-bold text-slate-800 dark:text-white">{stats.total ? percent(stats.rate) : '—'}</span>
      </ProgressRing>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Clock size={13} />
            وقت العاجل + الهام
          </p>
          <p className="text-base font-bold text-slate-900 dark:text-white">{formatMinutes(time.total)}</p>
        </div>
        <ProgressBar value={time.total ? time.done / time.total : 0} className="mt-2 h-1.5" />
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          {stats.total ? `أنجزت ${stats.done} من ${stats.total}` : 'لا مهام بعد'}
          {time.total > 0 && ` · المتبقي ${formatMinutes(time.remaining)}`}
          {time.unestimated > 0 && ` · ${time.unestimated} بلا تقدير`}
        </p>
      </div>
    </div>
  );
}
