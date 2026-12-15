// الأقسام الأربعة لليوم — الترتيب هنا هو ترتيب العرض
export const SECTION_ORDER = ['urgent', 'important', 'optional', 'parked'];
export const ACTIVE_SECTIONS = ['urgent', 'important', 'optional'];

// قواعد الترحيل: عدد الأيام المسموح بها في القسم قبل أن تحتاج المهمة قراراً
export const RULES = {
  importantMaxDays: 2, // اليوم + يوم تأجيل واحد
  optionalMaxDays: 3, // اليوم ← غداً ← بعد غد
  urgentSoftLimit: 3, // تنبيه هادئ إذا تجاوزت المهام العاجلة هذا العدد
  maxYearGoals: 5,
  minYearGoals: 3,
};

export const SECTIONS = {
  urgent: {
    id: 'urgent',
    label: 'عاجل',
    hint: 'يجب إنجازه اليوم — يُرحَّل تلقائياً حتى يُنجز',
    dot: 'bg-rose-500 dark:bg-rose-400',
    text: 'text-rose-700 dark:text-rose-300',
    soft: 'bg-rose-50 dark:bg-rose-400/10',
    border: 'border-rose-200/70 dark:border-rose-400/15',
    check: 'border-rose-400 bg-rose-500 dark:border-rose-400 dark:bg-rose-400',
    ring: 'border-rose-300 dark:border-rose-400/50',
    bar: 'bg-rose-500 dark:bg-rose-400',
    chip: 'bg-rose-500 text-white dark:bg-rose-400 dark:text-ink-900',
  },
  important: {
    id: 'important',
    label: 'هام',
    hint: 'اليوم، ويُمنح فرصة واحدة فقط ليوم الغد',
    dot: 'bg-amber-500 dark:bg-amber-400',
    text: 'text-amber-700 dark:text-amber-300',
    soft: 'bg-amber-50 dark:bg-amber-400/10',
    border: 'border-amber-200/70 dark:border-amber-400/15',
    check: 'border-amber-400 bg-amber-500 dark:border-amber-400 dark:bg-amber-400',
    ring: 'border-amber-300 dark:border-amber-400/50',
    bar: 'bg-amber-500 dark:bg-amber-400',
    chip: 'bg-amber-500 text-white dark:bg-amber-400 dark:text-ink-900',
  },
  optional: {
    id: 'optional',
    label: 'غير هام',
    hint: 'عند توفر وقت إضافي — مهلة 3 أيام',
    dot: 'bg-sky-500 dark:bg-sky-400',
    text: 'text-sky-700 dark:text-sky-300',
    soft: 'bg-sky-50 dark:bg-sky-400/10',
    border: 'border-sky-200/70 dark:border-sky-400/15',
    check: 'border-sky-400 bg-sky-500 dark:border-sky-400 dark:bg-sky-400',
    ring: 'border-sky-300 dark:border-sky-400/50',
    bar: 'bg-sky-500 dark:bg-sky-400',
    chip: 'bg-sky-500 text-white dark:bg-sky-400 dark:text-ink-900',
  },
  parked: {
    id: 'parked',
    label: 'غير عاجل وغير هام',
    short: 'مؤجل / مستبعد',
    hint: 'مهام مؤجلة ليوم آخر أو مستبعدة',
    dot: 'bg-slate-400 dark:bg-slate-500',
    text: 'text-slate-600 dark:text-slate-300',
    soft: 'bg-slate-100 dark:bg-white/5',
    border: 'border-slate-200 dark:border-white/10',
    check: 'border-slate-400 bg-slate-500 dark:border-slate-400 dark:bg-slate-500',
    ring: 'border-slate-300 dark:border-slate-500/60',
    bar: 'bg-slate-400 dark:bg-slate-500',
    chip: 'bg-slate-600 text-white dark:bg-slate-400 dark:text-ink-900',
  },
};

export const ESTIMATES = [
  { value: null, label: 'بدون' },
  { value: 15, label: '15د' },
  { value: 30, label: '30د' },
  { value: 60, label: '1س' },
  { value: 120, label: '2س' },
];

// ألوان الأهداف السنوية — درجات متوسطة تُقرأ جيداً في الوضعين
export const GOAL_COLORS = [
  '#2f9e8f', // أخضر مزرق
  '#3b82f6', // أزرق
  '#8b5cf6', // بنفسجي
  '#e0952b', // كهرماني
  '#e25a74', // وردي
  '#16a34a', // أخضر
  '#6366f1', // نيلي
  '#ea7a3b', // برتقالي
];

export const WEEK_START_OPTIONS = [
  { value: 6, label: 'السبت' },
  { value: 0, label: 'الأحد' },
  { value: 1, label: 'الاثنين' },
];

export const DAY_START_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
