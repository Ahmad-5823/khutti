import { Clock } from 'lucide-react';
import { ProgressBar } from './Progress.jsx';
import { formatMinutes } from '../logic/format.js';

// شريط صغير أعلى صفحة اليوم: المنجز + مجموع ساعات (عاجل + هام)
export default function DaySummary({ stats, time }) {
  if (!stats.total) return null;
  return (
    <div className="px-1">
      <div className="flex items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-300">
        <span>
          أنجزت <b className="text-slate-900 dark:text-white">{stats.done}</b> من {stats.total}
        </span>
        {time.total > 0 && (
          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            عاجل + هام: <b className="text-slate-900 dark:text-white">{formatMinutes(time.total)}</b>
            {time.done > 0 && ` (بقي ${formatMinutes(time.remaining)})`}
          </span>
        )}
      </div>
      <ProgressBar value={stats.rate} className="mt-2 h-1.5" />
    </div>
  );
}
