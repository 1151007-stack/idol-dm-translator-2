import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { ScreenshotTranslator } from './components/ScreenshotTranslator';
import { ReplyTranslator } from './components/ReplyTranslator';
import { ActiveTab, IdolSubscription, THEME_OPTIONS, ThemeId } from './types';
import { getDaysAgoIsoDate } from './lib/dateUtils';

const STORAGE_THEME_KEY = 'starnote_theme_v1';
const STORAGE_SUBS_KEY = 'starnote_subscriptions_v1';
const STORAGE_ACTIVE_IDOL_KEY = 'starnote_active_idol_v1';

const DEFAULT_SUBSCRIPTIONS: IdolSubscription[] = [
  {
    id: 'default-bias',
    nickname: '我的本命',
    platform: 'Bubble',
    groupName: '點擊右側鉛筆可修改',
    startDate: getDaysAgoIsoDate(99),
  },
];

function loadInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
      return saved as ThemeId;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'bubble';
}

function loadInitialSubscriptions(): IdolSubscription[] {
  try {
    const raw = localStorage.getItem(STORAGE_SUBS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_SUBSCRIPTIONS;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('screenshot');
  const [theme, setTheme] = useState<ThemeId>(loadInitialTheme);
  const [subscriptions, setSubscriptions] = useState<IdolSubscription[]>(loadInitialSubscriptions);
  const [activeIdolId, setActiveIdolId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_ACTIVE_IDOL_KEY);
      if (savedId) return savedId;
    } catch {
      // Ignore
    }
    return DEFAULT_SUBSCRIPTIONS[0].id;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    const themeMeta = THEME_OPTIONS.find((t) => t.id === theme);
    if (themeMeta?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SUBS_KEY, JSON.stringify(subscriptions));
    } catch {
      // Ignore
    }
  }, [subscriptions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_IDOL_KEY, activeIdolId);
    } catch {
      // Ignore
    }
  }, [activeIdolId]);

  const activeIdol =
    subscriptions.find((s) => s.id === activeIdolId) ?? subscriptions[0] ?? null;

  function handleAddIdol(sub: Omit<IdolSubscription, 'id'>) {
    const newIdol: IdolSubscription = {
      ...sub,
      id: `idol-${Date.now()}`,
    };
    setSubscriptions((prev) => [...prev, newIdol]);
    setActiveIdolId(newIdol.id);
  }

  function handleUpdateIdol(updated: IdolSubscription) {
    setSubscriptions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  function handleDeleteIdol(id: string) {
    setSubscriptions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) return DEFAULT_SUBSCRIPTIONS;
      if (activeIdolId === id) {
        setActiveIdolId(next[0].id);
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Left Sidebar (Wireframe: 聊天室翻譯 / 將你想說的話翻譯 / 訂閱天數) */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        subscriptions={subscriptions}
        activeIdolId={activeIdol?.id ?? ''}
        onSelectIdol={setActiveIdolId}
        onAddIdol={handleAddIdol}
        onUpdateIdol={handleUpdateIdol}
        onDeleteIdol={handleDeleteIdol}
      />

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 min-w-0">
            <span className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
              {activeTab === 'screenshot' ? '聊天室翻譯' : '將你想說的話翻譯'}
            </span>
            {activeIdol && (
              <>
                <span aria-hidden="true">/</span>
                <span className="truncate">{activeIdol.nickname}</span>
              </>
            )}
          </div>

          <ThemeSwitcher theme={theme} onChangeTheme={setTheme} />
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-5 sm:p-8 max-w-5xl w-full mx-auto">
          {activeTab === 'screenshot' ? (
            <ScreenshotTranslator activeIdol={activeIdol} />
          ) : (
            <ReplyTranslator activeIdol={activeIdol} />
          )}
        </main>
      </div>
    </div>
  );
}
