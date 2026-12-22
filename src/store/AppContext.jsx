import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { reducer } from './reducer.js';
import { createInitialState, normalizeState } from './state.js';
import { loadState, saveState, requestPersistentStorage } from '../services/storage.js';
import { logicalToday } from '../logic/dates.js';

const AppContext = createContext(null);

export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const nowIso = () => new Date().toISOString();

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // 1) التحميل الأولي من طبقة الحفظ
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await loadState();
      const dayStartHour = raw?.settings?.dayStartHour ?? 4;
      const today = logicalToday(dayStartHour);
      const initial = raw ? normalizeState(raw, today) : createInitialState(today);
      if (cancelled) return;
      dispatch({ type: 'HYDRATE', state: initial });
      setReady(true);
      requestPersistentStorage();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) الحفظ الفوري بعد كل تغيير
  useEffect(() => {
    if (ready && state) saveState(state);
  }, [state, ready]);

  // 3) اكتشاف اليوم الجديد: عند الفتح، وعند العودة للتطبيق، وكل دقيقة
  useEffect(() => {
    if (!ready) return undefined;
    const check = () => {
      const current = stateRef.current;
      if (!current) return;
      const today = logicalToday(current.settings.dayStartHour);
      if (today > current.lastActiveDate) dispatch({ type: 'NEW_DAY', today, now: nowIso() });
    };
    check();
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', check);
    const timer = window.setInterval(check, 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', check);
      window.clearInterval(timer);
    };
  }, [ready]);

  const actions = useMemo(
    () => ({
      // اليوم
      closeDay: () => dispatch({ type: 'CLOSE_DAY', now: nowIso() }),
      dismissReview: () => dispatch({ type: 'REVIEW_DISMISS' }),

      // المهام
      addTask: (task) => {
        const id = uid();
        dispatch({ type: 'TASK_ADD', id, task, now: nowIso() });
        return id;
      },
      updateTask: (id, patch) => dispatch({ type: 'TASK_UPDATE', id, patch }),
      moveTask: (id, section) => dispatch({ type: 'TASK_MOVE', id, section }),
      snoozeTask: (id, date, returnSection) => dispatch({ type: 'TASK_SNOOZE', id, date, returnSection }),
      toggleTask: (id) => dispatch({ type: 'TASK_TOGGLE', id }),
      deleteTask: (id) => {
        const task = stateRef.current?.tasks.find((t) => t.id === id) || null;
        dispatch({ type: 'TASK_DELETE', id });
        return task;
      },
      restoreTask: (task) => dispatch({ type: 'TASK_RESTORE', task }),
      taskToWeekly: (id) => dispatch({ type: 'TASK_TO_WEEKLY', id, weeklyId: uid(), now: nowIso() }),

      // الأسبوع
      addWeekly: (item) => dispatch({ type: 'WEEKLY_ADD', id: uid(), item, now: nowIso() }),
      updateWeekly: (id, patch) => dispatch({ type: 'WEEKLY_UPDATE', id, patch }),
      toggleWeekly: (id) => dispatch({ type: 'WEEKLY_TOGGLE', id }),
      deleteWeekly: (id) => dispatch({ type: 'WEEKLY_DELETE', id }),
      sendWeeklyToDay: (id, section) =>
        dispatch({ type: 'WEEKLY_SEND', id, section, taskId: uid(), now: nowIso() }),

      // الشهر
      addMilestone: (milestone) => dispatch({ type: 'MILESTONE_ADD', id: uid(), milestone, now: nowIso() }),
      updateMilestone: (id, patch) => dispatch({ type: 'MILESTONE_UPDATE', id, patch }),
      carryMilestone: (id, month) =>
        dispatch({ type: 'MILESTONE_CARRY', id, month, goalCopyId: uid(), now: nowIso() }),
      toggleMilestone: (id) => dispatch({ type: 'MILESTONE_TOGGLE', id }),
      deleteMilestone: (id) => dispatch({ type: 'MILESTONE_DELETE', id }),

      // السنة
      addGoal: (goal) => dispatch({ type: 'GOAL_ADD', id: uid(), goal, now: nowIso() }),
      updateGoal: (id, patch) => dispatch({ type: 'GOAL_UPDATE', id, patch }),
      carryGoal: (id, year) => dispatch({ type: 'GOAL_CARRY', id, year, copyId: uid(), now: nowIso() }),
      deleteGoal: (id) => dispatch({ type: 'GOAL_DELETE', id }),

      // الإعدادات والبيانات
      updateSettings: (patch) => dispatch({ type: 'SETTINGS_UPDATE', patch }),
      replaceState: (raw) => {
        const hour = raw?.settings?.dayStartHour ?? 4;
        dispatch({ type: 'REPLACE_STATE', state: normalizeState(raw, logicalToday(hour)) });
      },
      resetAll: () => {
        const hour = stateRef.current?.settings.dayStartHour ?? 4;
        dispatch({ type: 'RESET', today: logicalToday(hour) });
      },
    }),
    []
  );

  const getState = useCallback(() => stateRef.current, []);

  if (!ready || !state) return null;

  return <AppContext.Provider value={{ state, actions, getState }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

// اليوم النشط + هل نخطط للغد مسبقاً (بعد إغلاق اليوم يدوياً)
export function useActiveDay() {
  const { state } = useApp();
  const calendarToday = logicalToday(state.settings.dayStartHour);
  return {
    day: state.lastActiveDate,
    calendarToday,
    isAhead: state.lastActiveDate > calendarToday,
  };
}
