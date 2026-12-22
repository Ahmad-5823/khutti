import { addDays, weekStartOf } from '../logic/dates.js';
import { startNewDay, isSnoozed } from '../logic/rollover.js';
import { SECTION_ORDER, ACTIVE_SECTIONS } from '../logic/constants.js';
import { carryGoal, carryMilestone } from '../logic/carryover.js';
import { createInitialState } from './state.js';

/*
 * كل التعديلات على البيانات تمر من هنا.
 * المعرّفات والأوقات (id / now) تأتي جاهزة مع الإجراء حتى يبقى الـ reducer دالة نقية.
 */

const goalOfMilestone = (state, milestoneId) =>
  milestoneId ? state.milestones.find((m) => m.id === milestoneId)?.goalId || null : null;

// إذا رُبط عنصر بمحطة شهرية، يُستنتج الهدف السنوي منها تلقائياً
function normalizeLink(state, { goalId = null, milestoneId = null }) {
  if (milestoneId && state.milestones.some((m) => m.id === milestoneId)) {
    return { milestoneId, goalId: goalOfMilestone(state, milestoneId) };
  }
  if (goalId && state.goals.some((g) => g.id === goalId)) return { milestoneId: null, goalId };
  return { milestoneId: null, goalId: null };
}

/**
 * أين توضع المهمة: إذا كان القسم نشطاً والتاريخ بعد اليوم النشط ← تنتظر في المؤجل حتى ذلك التاريخ
 * وإلا ← توضع في قسمها مباشرة
 */
function placement(state, section, date) {
  if (ACTIVE_SECTIONS.includes(section) && date && date > state.lastActiveDate) {
    return { section: 'parked', snoozeUntil: date, returnSection: section };
  }
  return { section, snoozeUntil: null, returnSection: null };
}

const mapTask = (state, id, fn) => ({
  ...state,
  tasks: state.tasks.map((t) => (t.id === id ? fn(t) : t)),
});

export function reducer(state, action) {
  switch (action.type) {
    /* ------------ الحالة العامة ------------ */
    case 'HYDRATE':
    case 'REPLACE_STATE':
      return action.state;

    case 'RESET':
      return createInitialState(action.today);

    case 'SETTINGS_UPDATE':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    /* ------------ محرك الأيام ------------ */
    case 'NEW_DAY':
      if (action.today <= state.lastActiveDate) return state;
      return startNewDay(state, action.today, { manual: false, now: action.now });

    case 'CLOSE_DAY':
      return startNewDay(state, addDays(state.lastActiveDate, 1), { manual: true, now: action.now });

    case 'REVIEW_DISMISS':
      return { ...state, review: null };

    /* ------------ المهام اليومية ------------ */
    case 'TASK_ADD': {
      const link = normalizeLink(state, action.task);
      const section = SECTION_ORDER.includes(action.task.section) ? action.task.section : 'important';
      const task = {
        id: action.id,
        title: action.task.title.trim(),
        ...placement(state, section, action.task.date),
        startDate: state.lastActiveDate,
        status: 'open',
        doneDate: null,
        estimate: action.task.estimate || null,
        goalId: link.goalId,
        milestoneId: link.milestoneId,
        weeklyId: null,
        createdAt: action.now,
      };
      return { ...state, tasks: [...state.tasks, task] };
    }

    case 'TASK_UPDATE': {
      const current = state.tasks.find((t) => t.id === action.id);
      if (!current) return state;
      const patch = { ...action.patch };
      if ('goalId' in patch || 'milestoneId' in patch) {
        Object.assign(
          patch,
          normalizeLink(state, {
            goalId: 'goalId' in patch ? patch.goalId : current.goalId,
            milestoneId: 'milestoneId' in patch ? patch.milestoneId : current.milestoneId,
          })
        );
      }
      if (patch.title !== undefined) patch.title = patch.title.trim();

      // القسم "الفعلي" للمهمة المؤجلة لتاريخ هو القسم الذي ستعود إليه
      const snoozed = isSnoozed(current);
      const effectiveSection = snoozed ? current.returnSection : current.section;
      const targetSection = patch.section || effectiveSection;
      const date = 'date' in patch ? patch.date : snoozed ? current.snoozeUntil : undefined;
      delete patch.section;
      delete patch.date;

      const place = placement(state, targetSection, date);
      // تغيير القسم أو إخراج المهمة من التأجيل يبدأ عدّاداً جديداً
      if (place.section !== 'parked' && (place.section !== current.section || snoozed)) {
        place.startDate = state.lastActiveDate;
      }
      return mapTask(state, action.id, (t) => ({ ...t, ...patch, ...place }));
    }

    case 'TASK_SNOOZE': {
      if (!action.date || action.date <= state.lastActiveDate) return state;
      const returnSection = ACTIVE_SECTIONS.includes(action.returnSection) ? action.returnSection : 'important';
      return mapTask(state, action.id, (t) => ({
        ...t,
        section: 'parked',
        snoozeUntil: action.date,
        returnSection,
      }));
    }

    case 'TASK_MOVE':
      return mapTask(state, action.id, (t) =>
        t.section === action.section && !isSnoozed(t)
          ? t
          : { ...t, section: action.section, startDate: state.lastActiveDate, snoozeUntil: null, returnSection: null }
      );

    case 'TASK_TOGGLE': {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      const nowDone = task.status !== 'done';
      const next = mapTask(state, action.id, (t) => ({
        ...t,
        status: nowDone ? 'done' : 'open',
        doneDate: nowDone ? state.lastActiveDate : null,
      }));
      if (task.weeklyId) {
        next.weekly = next.weekly.map((w) => (w.id === task.weeklyId ? { ...w, done: nowDone } : w));
      }
      return next;
    }

    case 'TASK_DELETE': {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        weekly: state.weekly.map((w) => (w.sentTaskId === action.id ? { ...w, sentTaskId: null } : w)),
      };
    }

    case 'TASK_RESTORE': {
      if (state.tasks.some((t) => t.id === action.task.id)) return state;
      const task = { ...action.task, ...normalizeLink(state, action.task) };
      if (task.weeklyId && !state.weekly.some((w) => w.id === task.weeklyId)) task.weeklyId = null;
      return {
        ...state,
        tasks: [...state.tasks, task],
        weekly: state.weekly.map((w) => (w.id === task.weeklyId ? { ...w, sentTaskId: task.id } : w)),
      };
    }

    // "نقل للخطة الأسبوعية" — من قرار المراجعة أو من إجراءات المهمة
    case 'TASK_TO_WEEKLY': {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      const weekStart = weekStartOf(state.lastActiveDate, state.settings.weekStartsOn);
      const tasks = state.tasks.filter((t) => t.id !== action.id);
      const origin = task.weeklyId ? state.weekly.find((w) => w.id === task.weeklyId) : null;
      if (origin) {
        // المهمة جاءت أصلاً من أولوية أسبوعية: نعيد الأولوية للأسبوع الحالي
        return {
          ...state,
          tasks,
          weekly: state.weekly.map((w) =>
            w.id === origin.id ? { ...w, weekStart, sentTaskId: null, done: false, closed: false } : w
          ),
        };
      }
      const item = {
        id: action.weeklyId,
        title: task.title,
        weekStart,
        milestoneId: task.milestoneId,
        done: false,
        sentTaskId: null,
        createdAt: action.now,
      };
      return { ...state, tasks, weekly: [...state.weekly, item] };
    }

    /* ------------ الأولويات الأسبوعية ------------ */
    case 'WEEKLY_ADD': {
      const link = normalizeLink(state, { milestoneId: action.item.milestoneId });
      const item = {
        id: action.id,
        title: action.item.title.trim(),
        weekStart: action.item.weekStart,
        milestoneId: link.milestoneId,
        done: false,
        sentTaskId: null,
        createdAt: action.now,
      };
      return { ...state, weekly: [...state.weekly, item] };
    }

    case 'WEEKLY_UPDATE': {
      const patch = { ...action.patch };
      if (patch.title !== undefined) patch.title = patch.title.trim();
      if ('milestoneId' in patch) {
        patch.milestoneId = normalizeLink(state, { milestoneId: patch.milestoneId }).milestoneId;
      }
      const item = state.weekly.find((w) => w.id === action.id);
      let tasks = state.tasks;
      // مزامنة الربط والعنوان مع المهمة المُرسلة لليوم
      if (item?.sentTaskId && ('milestoneId' in patch || patch.title)) {
        tasks = tasks.map((t) =>
          t.id === item.sentTaskId
            ? {
                ...t,
                ...(patch.title ? { title: patch.title } : {}),
                ...('milestoneId' in patch
                  ? { milestoneId: patch.milestoneId, goalId: goalOfMilestone(state, patch.milestoneId) }
                  : {}),
              }
            : t
        );
      }
      return {
        ...state,
        tasks,
        weekly: state.weekly.map((w) => (w.id === action.id ? { ...w, ...patch } : w)),
      };
    }

    case 'WEEKLY_TOGGLE': {
      const item = state.weekly.find((w) => w.id === action.id);
      if (!item) return state;
      const nowDone = !item.done;
      const tasks = state.tasks.map((t) => {
        if (t.id !== item.sentTaskId) return t;
        if (nowDone && t.status === 'open') return { ...t, status: 'done', doneDate: state.lastActiveDate };
        if (!nowDone && t.status === 'done' && t.doneDate === state.lastActiveDate) {
          return { ...t, status: 'open', doneDate: null };
        }
        return t;
      });
      return {
        ...state,
        tasks,
        weekly: state.weekly.map((w) => (w.id === action.id ? { ...w, done: nowDone } : w)),
      };
    }

    case 'WEEKLY_DELETE':
      return {
        ...state,
        weekly: state.weekly.filter((w) => w.id !== action.id),
        tasks: state.tasks.map((t) => (t.weeklyId === action.id ? { ...t, weeklyId: null } : t)),
      };

    case 'WEEKLY_SEND': {
      const item = state.weekly.find((w) => w.id === action.id);
      if (!item) return state;
      const existing = item.sentTaskId && state.tasks.find((t) => t.id === item.sentTaskId);
      if (existing && existing.status === 'open') return state;
      const task = {
        id: action.taskId,
        title: item.title,
        section: action.section,
        startDate: state.lastActiveDate,
        status: 'open',
        doneDate: null,
        estimate: null,
        milestoneId: item.milestoneId,
        goalId: goalOfMilestone(state, item.milestoneId),
        weeklyId: item.id,
        snoozeUntil: null,
        returnSection: null,
        createdAt: action.now,
      };
      return {
        ...state,
        tasks: [...state.tasks, task],
        weekly: state.weekly.map((w) => (w.id === item.id ? { ...w, sentTaskId: task.id, done: false } : w)),
      };
    }

    /* ------------ المحطات الشهرية ------------ */
    case 'MILESTONE_ADD': {
      const milestone = {
        id: action.id,
        title: action.milestone.title.trim(),
        goalId: action.milestone.goalId || null,
        month: action.milestone.month,
        done: false,
        createdAt: action.now,
      };
      return { ...state, milestones: [...state.milestones, milestone] };
    }

    case 'MILESTONE_UPDATE': {
      const patch = { ...action.patch };
      if (patch.title !== undefined) patch.title = patch.title.trim();
      const next = {
        ...state,
        milestones: state.milestones.map((m) => (m.id === action.id ? { ...m, ...patch } : m)),
      };
      if ('goalId' in patch) {
        next.tasks = state.tasks.map((t) => (t.milestoneId === action.id ? { ...t, goalId: patch.goalId } : t));
      }
      return next;
    }

    case 'MILESTONE_CARRY':
      return carryMilestone(state, action.id, action.month, action.goalCopyId, action.now);

    case 'MILESTONE_TOGGLE':
      return {
        ...state,
        milestones: state.milestones.map((m) => (m.id === action.id ? { ...m, done: !m.done } : m)),
      };

    case 'MILESTONE_DELETE':
      return {
        ...state,
        milestones: state.milestones.filter((m) => m.id !== action.id),
        weekly: state.weekly.map((w) => (w.milestoneId === action.id ? { ...w, milestoneId: null } : w)),
        tasks: state.tasks.map((t) => (t.milestoneId === action.id ? { ...t, milestoneId: null } : t)),
      };

    /* ------------ الأهداف السنوية ------------ */
    case 'GOAL_ADD': {
      const goal = {
        id: action.id,
        title: action.goal.title.trim(),
        year: action.goal.year,
        color: action.goal.color,
        createdAt: action.now,
      };
      return { ...state, goals: [...state.goals, goal] };
    }

    case 'GOAL_CARRY':
      return carryGoal(state, action.id, action.year, action.copyId, action.now).state;

    case 'GOAL_UPDATE': {
      const patch = { ...action.patch };
      if (patch.title !== undefined) patch.title = patch.title.trim();
      return { ...state, goals: state.goals.map((g) => (g.id === action.id ? { ...g, ...patch } : g)) };
    }

    case 'GOAL_DELETE': {
      const removedMilestones = new Set(
        state.milestones.filter((m) => m.goalId === action.id).map((m) => m.id)
      );
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.id),
        milestones: state.milestones.filter((m) => m.goalId !== action.id),
        weekly: state.weekly.map((w) =>
          removedMilestones.has(w.milestoneId) ? { ...w, milestoneId: null } : w
        ),
        tasks: state.tasks.map((t) =>
          t.goalId === action.id || removedMilestones.has(t.milestoneId)
            ? { ...t, goalId: null, milestoneId: null }
            : t
        ),
      };
    }

    default:
      return state;
  }
}
