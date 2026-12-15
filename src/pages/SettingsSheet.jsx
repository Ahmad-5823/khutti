import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Share2, Smartphone, Trash2, Sun, Moon, Monitor, Settings as SettingsIcon, ChevronDown, Database } from 'lucide-react';
import Sheet from '../components/Sheet.jsx';
import { useApp } from '../store/AppContext.jsx';
import { useUI } from '../store/UIContext.jsx';
import { DAY_START_OPTIONS, WEEK_START_OPTIONS } from '../logic/constants.js';
import { logicalToday } from '../logic/dates.js';
import { createBackup, backupFileName, parseBackup, storageSizeKB, getStorageAdapterName } from '../services/storage.js';
import { INSTALLABLE_EVENT, canPromptInstall, promptInstall, isIOS, isStandalone } from '../registerSW.js';

const THEMES = [
  { value: 'system', label: 'تلقائي', icon: Monitor },
  { value: 'light', label: 'نهاري', icon: Sun },
  { value: 'dark', label: 'ليلي', icon: Moon },
];

function hourLabel(h) {
  if (h === 0) return '12 منتصف الليل';
  if (h <= 5) return `${h} فجراً`;
  return `${h} صباحاً`;
}

function Group({ title, children }) {
  return (
    <section className="mb-6">
      <h3 className="mb-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">{title}</h3>
      {children}
    </section>
  );
}

export default function SettingsSheet({ open, onClose }) {
  const { state, actions } = useApp();
  const { toast, confirm } = useUI();
  const fileRef = useRef(null);
  const [installable, setInstallable] = useState(() => canPromptInstall());

  useEffect(() => {
    const update = () => setInstallable(canPromptInstall());
    window.addEventListener(INSTALLABLE_EVENT, update);
    return () => window.removeEventListener(INSTALLABLE_EVENT, update);
  }, []);

  const { settings } = state;
  const backupName = backupFileName(logicalToday(settings.dayStartHour));

  const exportBackup = () => {
    const blob = new Blob([createBackup(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('تم تصدير النسخة الاحتياطية');
  };

  const file = typeof File !== 'undefined' ? new File([createBackup(state)], backupName, { type: 'application/json' }) : null;
  const canShareFile = Boolean(file && navigator.canShare && navigator.canShare({ files: [file] }));

  const shareBackup = async () => {
    try {
      await navigator.share({ files: [file], title: 'نسخة احتياطية — خطّتي' });
    } catch (error) {
      if (error && error.name !== 'AbortError') toast('تعذّرت المشاركة، جرّب التصدير');
    }
  };

  const importBackup = async (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    try {
      const text = await selected.text();
      const data = parseBackup(text);
      const ok = await confirm({
        title: 'استيراد النسخة الاحتياطية؟',
        message: `ستُستبدل كل بياناتك الحالية بمحتوى الملف (${data.tasks.length} مهمة). يُفضّل تصدير نسخة من بياناتك الحالية أولاً.`,
        confirmLabel: 'استيراد واستبدال',
        danger: true,
      });
      if (!ok) return;
      actions.replaceState(data);
      toast('تم استيراد البيانات بنجاح');
      onClose();
    } catch (error) {
      toast(error.message || 'تعذّر قراءة الملف');
    }
  };

  const resetAll = async () => {
    const ok = await confirm({
      title: 'حذف كل البيانات؟',
      message: 'ستُحذف كل المهام والأهداف والسجلات من هذا الجهاز نهائياً. لا يمكن التراجع.',
      confirmLabel: 'حذف كل شيء',
      danger: true,
    });
    if (!ok) return;
    actions.resetAll();
    toast('تم حذف كل البيانات');
    onClose();
  };

  const counts = {
    tasks: state.tasks.length,
    goals: state.goals.length,
    milestones: state.milestones.length,
    weekly: state.weekly.length,
    days: state.dayLogs.length,
  };

  return (
    <Sheet open={open} onClose={onClose} title="الإعدادات" icon={<SettingsIcon size={20} />} tall>
      <Group title="المظهر">
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => actions.updateSettings({ theme: value })}
              aria-pressed={settings.theme === value}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-sm font-medium transition active:scale-[0.97] ${
                settings.theme === value ? 'chip-on' : 'chip-off'
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="التقويم">
        <div className="flex flex-col gap-3">
          <label className="block">
            <span className="label">يبدأ اليوم الجديد عند الساعة</span>
            <div className="relative">
              <select
                className="field appearance-none pe-10"
                value={settings.dayStartHour}
                onChange={(event) => actions.updateSettings({ dayStartHour: Number(event.target.value) })}
              >
                {DAY_START_OPTIONS.map((h) => (
                  <option key={h} value={h}>
                    {hourLabel(h)}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
            <span className="mt-1.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              ما تنجزه بعد منتصف الليل وقبل هذه الساعة يُحسب على يومك الحالي.
            </span>
          </label>

          <div>
            <span className="label">بداية الأسبوع</span>
            <div className="grid grid-cols-3 gap-2">
              {WEEK_START_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => actions.updateSettings({ weekStartsOn: option.value })}
                  aria-pressed={settings.weekStartsOn === option.value}
                  className={`chip ${settings.weekStartsOn === option.value ? 'chip-on' : 'chip-off'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Group>

      <Group title="النسخ الاحتياطي">
        <p className="mb-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          بياناتك محفوظة على هذا الجهاز فقط. صدّر نسخة احتياطية بين حين وآخر، أو قبل تغيير هاتفك.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-soft py-3.5" onClick={exportBackup}>
            <Download size={17} />
            تصدير JSON
          </button>
          <button type="button" className="btn-soft py-3.5" onClick={() => fileRef.current?.click()}>
            <Upload size={17} />
            استيراد
          </button>
          {canShareFile && (
            <button type="button" className="btn-soft col-span-2 py-3.5" onClick={shareBackup}>
              <Share2 size={17} />
              مشاركة النسخة (واتساب، Drive…)
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importBackup} />
      </Group>

      <Group title="التثبيت على الهاتف">
        {isStandalone() ? (
          <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-400/10 dark:text-brand-200">
            التطبيق مثبّت ويعمل بدون إنترنت ✓
          </p>
        ) : installable ? (
          <button type="button" className="btn-primary" onClick={() => promptInstall()}>
            <Smartphone size={18} />
            تثبيت التطبيق
          </button>
        ) : isIOS() ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
            في Safari: اضغط زر المشاركة ⬆️ ثم اختر «إضافة إلى الشاشة الرئيسية».
          </p>
        ) : (
          <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
            في Chrome: افتح القائمة ⋮ ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
          </p>
        )}
      </Group>

      <Group title="البيانات">
        <div className="mb-3 flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
          <Database size={16} className="mt-0.5 shrink-0 text-slate-400" />
          <span>
            {counts.tasks} مهمة · {counts.weekly} أولوية أسبوعية · {counts.milestones} محطة · {counts.goals} هدف ·{' '}
            {counts.days} يوم مؤرشف
            <br />
            الحجم: {`\u2066${storageSizeKB()} KB\u2069`} · الحفظ: {getStorageAdapterName()}
          </span>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 py-3.5 text-sm font-semibold text-rose-700 active:scale-[0.98] dark:bg-rose-400/10 dark:text-rose-300"
        >
          <Trash2 size={17} />
          حذف كل البيانات
        </button>
      </Group>

      <p className="pb-2 text-center text-[11px] text-slate-400 dark:text-slate-500">خطّتي · الإصدار 1.0.0</p>
    </Sheet>
  );
}
