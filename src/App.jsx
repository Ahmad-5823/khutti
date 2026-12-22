import { useCallback, useEffect, useMemo, useState } from 'react';
import BottomNav from './components/BottomNav.jsx';
import ReviewModal from './components/ReviewModal.jsx';
import TodayPage from './pages/TodayPage.jsx';
import WeekPage from './pages/WeekPage.jsx';
import MonthPage from './pages/MonthPage.jsx';
import YearPage from './pages/YearPage.jsx';
import SettingsSheet from './pages/SettingsSheet.jsx';
import { ShellContext } from './shell.js';
import { useApp } from './store/AppContext.jsx';
import { staleGoals, staleMilestones, staleWeekly } from './logic/carryover.js';
import { useUI } from './store/UIContext.jsx';
import { SW_UPDATE_EVENT, applyUpdate } from './registerSW.js';

const TAB_KEY = 'khutti:tab';
const PAGES = { today: TodayPage, week: WeekPage, month: MonthPage, year: YearPage };
const THEME_COLORS = { light: '#f6f5f1', dark: '#0f1214' };

function readTab() {
  try {
    const saved = window.sessionStorage.getItem(TAB_KEY);
    return PAGES[saved] ? saved : 'today';
  } catch (error) {
    return 'today';
  }
}

// تطبيق الوضع الليلي/النهاري وتحديث لون شريط الحالة
function useTheme(theme) {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      const color = dark ? THEME_COLORS.dark : THEME_COLORS.light;
      const metas = document.querySelectorAll('meta[name="theme-color"]');
      metas.forEach((meta, index) => {
        if (index === 0) {
          meta.removeAttribute('media');
          meta.setAttribute('content', color);
        } else {
          meta.remove();
        }
      });
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

export default function App() {
  const { state } = useApp();
  const { toast } = useUI();
  const [tab, setTab] = useState(readTab);
  const [addRequest, setAddRequest] = useState({ tab: 'today', n: 0 });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useTheme(state.settings.theme);

  const goTo = useCallback((next) => {
    setTab(next);
    setAddRequest({ tab: next, n: 0 });
    window.scrollTo({ top: 0 });
    try {
      window.sessionStorage.setItem(TAB_KEY, next);
    } catch (error) {
      // غير متاح — لا مشكلة
    }
  }, []);

  // اختصار "مهمة جديدة" من أيقونة التطبيق (/?new=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === '1') {
      setTab('today');
      setAddRequest({ tab: 'today', n: 1 });
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // إشعار عند توفر نسخة جديدة من التطبيق
  useEffect(() => {
    const onUpdate = (event) => {
      toast('نسخة جديدة من التطبيق جاهزة', {
        duration: Infinity,
        action: { label: 'تحديث', onClick: () => applyUpdate(event.detail) },
      });
    };
    window.addEventListener(SW_UPDATE_EVENT, onUpdate);
    return () => window.removeEventListener(SW_UPDATE_EVENT, onUpdate);
  }, [toast]);

  const shell = useMemo(() => ({ openSettings: () => setSettingsOpen(true), goTo }), [goTo]);
  const pending = useMemo(
    () => ({
      week: staleWeekly(state).length > 0,
      month: staleMilestones(state).length > 0,
      year: staleGoals(state).length > 0,
    }),
    [state]
  );
  const Page = PAGES[tab];

  return (
    <ShellContext.Provider value={shell}>
      <main className="mx-auto min-h-dvh max-w-md px-4 pb-nav">
        <Page key={tab} addSignal={addRequest.tab === tab ? addRequest.n : 0} />
      </main>

      <BottomNav
        tab={tab}
        onSelect={goTo}
        pending={pending}
        onAdd={() => setAddRequest((prev) => ({ tab, n: prev.tab === tab ? prev.n + 1 : 1 }))}
      />

      <ReviewModal />
      {settingsOpen && <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />}
    </ShellContext.Provider>
  );
}
