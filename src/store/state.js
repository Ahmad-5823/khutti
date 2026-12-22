import { SECTION_ORDER, ACTIVE_SECTIONS, GOAL_COLORS } from '../logic/constants.js';
import { wakeDueTasks } from '../logic/rollover.js';
import { SCHEMA_VERSION } from '../services/storage.js';

export const DEFAULT_SETTINGS = {
  theme: 'system', // system | light | dark
  dayStartHour: 4, // اليوم يبدأ الساعة 4 فجراً
  weekStartsOn: 6, // 6 = السبت، 0 = الأحد، 1 = الاثنين
};

export function createInitialState(today) {
  return {
    schemaVersion: SCHEMA_VERSION,
    lastActiveDate: today, // اليوم النشط الذي تخطط له الآن
    settings: { ...DEFAULT_SETTINGS },
    goals: [],
    milestones: [],
    weekly: [],
    tasks: [],
    dayLogs: [],
    review: null,
  };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;
const isDate = (v) => typeof v === 'string' && DATE_RE.test(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const arr = (v) => (Array.isArray(v) ? v : []);
const orNull = (v) => (isStr(v) ? v : null);

/**
 * يضمن أن أي حالة (محفوظة أو مستوردة) سليمة البنية،
 * ويملأ الحقول الناقصة بقيم افتراضية — هذا أيضاً مكان ترحيل الإصدارات مستقبلاً.
 */
export function normalizeState(raw, today) {
  const base = createInitialState(today);
  if (!raw || typeof raw !== 'object') return base;

  const lastActiveDate = isDate(raw.lastActiveDate) ? raw.lastActiveDate : today;
  const settings = { ...DEFAULT_SETTINGS, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) };
  if (!['system', 'light', 'dark'].includes(settings.theme)) settings.theme = 'system';
  settings.dayStartHour = Math.min(6, Math.max(0, Number(settings.dayStartHour) || 0));
  if (![0, 1, 6].includes(Number(settings.weekStartsOn))) settings.weekStartsOn = 6;
  settings.weekStartsOn = Number(settings.weekStartsOn);

  const goals = arr(raw.goals)
    .filter((g) => g && isStr(g.id) && isStr(g.title))
    .map((g, i) => ({
      id: g.id,
      title: g.title,
      year: Number(g.year) || Number(lastActiveDate.slice(0, 4)),
      color: isStr(g.color) ? g.color : GOAL_COLORS[i % GOAL_COLORS.length],
      carriedFrom: orNull(g.carriedFrom),
      finalRatio: typeof g.finalRatio === 'number' ? Math.min(1, Math.max(0, g.finalRatio)) : null,
      closed: Boolean(g.closed),
      createdAt: g.createdAt || new Date().toISOString(),
    }));
  const goalIds = new Set(goals.map((g) => g.id));

  const milestones = arr(raw.milestones)
    .filter((m) => m && isStr(m.id) && isStr(m.title))
    .map((m) => ({
      id: m.id,
      title: m.title,
      goalId: goalIds.has(m.goalId) ? m.goalId : null,
      month: typeof m.month === 'string' && MONTH_RE.test(m.month) ? m.month : lastActiveDate.slice(0, 7),
      done: Boolean(m.done),
      closed: Boolean(m.closed),
      createdAt: m.createdAt || new Date().toISOString(),
    }));
  const milestoneIds = new Set(milestones.map((m) => m.id));

  const tasks = arr(raw.tasks)
    .filter((t) => t && isStr(t.id) && isStr(t.title))
    .map((t) => {
      const status = t.status === 'done' ? 'done' : 'open';
      return {
        id: t.id,
        title: t.title,
        section: SECTION_ORDER.includes(t.section) ? t.section : 'important',
        startDate: isDate(t.startDate) ? t.startDate : lastActiveDate,
        status,
        doneDate: status === 'done' && isDate(t.doneDate) ? t.doneDate : null,
        estimate: [15, 30, 60, 120].includes(Number(t.estimate)) ? Number(t.estimate) : null,
        goalId: goalIds.has(t.goalId) ? t.goalId : null,
        milestoneId: milestoneIds.has(t.milestoneId) ? t.milestoneId : null,
        weeklyId: orNull(t.weeklyId),
        // التأجيل لتاريخ محدد (المهمة في صندوق «لاحقاً» حتى snoozeUntil ثم تعود إلى returnSection)
        snoozeUntil: t.section === 'parked' && isDate(t.snoozeUntil) ? t.snoozeUntil : null,
        returnSection:
          t.section === 'parked' && isDate(t.snoozeUntil) && ACTIVE_SECTIONS.includes(t.returnSection)
            ? t.returnSection
            : t.section === 'parked' && isDate(t.snoozeUntil)
              ? 'important'
              : null,
        createdAt: t.createdAt || new Date().toISOString(),
      };
    });
  const taskIds = new Set(tasks.map((t) => t.id));

  const weekly = arr(raw.weekly)
    .filter((w) => w && isStr(w.id) && isStr(w.title))
    .map((w) => ({
      id: w.id,
      title: w.title,
      weekStart: isDate(w.weekStart) ? w.weekStart : lastActiveDate,
      milestoneId: milestoneIds.has(w.milestoneId) ? w.milestoneId : null,
      done: Boolean(w.done),
      closed: Boolean(w.closed),
      sentTaskId: taskIds.has(w.sentTaskId) ? w.sentTaskId : null,
      createdAt: w.createdAt || new Date().toISOString(),
    }));
  const weeklyIds = new Set(weekly.map((w) => w.id));
  for (const task of tasks) {
    if (task.weeklyId && !weeklyIds.has(task.weeklyId)) task.weeklyId = null;
  }

  const dayLogs = arr(raw.dayLogs).filter((d) => d && isDate(d.date));

  const review =
    raw.review && typeof raw.review === 'object' && isDate(raw.review.to)
      ? {
          from: raw.review.from,
          to: raw.review.to,
          gap: Number(raw.review.gap) || 1,
          manual: Boolean(raw.review.manual),
          carriedIds: arr(raw.review.carriedIds),
          expiredIds: arr(raw.review.expiredIds),
          returnedIds: arr(raw.review.returnedIds),
        }
      : null;

  // أي مهمة مؤجلة فات موعدها (مثلاً بعد استيراد نسخة قديمة) تعود إلى قسمها
  const awake = wakeDueTasks(tasks, lastActiveDate).tasks;

  return {
    schemaVersion: SCHEMA_VERSION,
    lastActiveDate,
    settings,
    goals,
    milestones,
    weekly,
    tasks: awake,
    dayLogs,
    review,
  };
}
