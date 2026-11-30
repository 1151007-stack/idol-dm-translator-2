import { Moon, Palette } from 'lucide-react';
import { THEME_OPTIONS, ThemeId } from '../types';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
}

export function ThemeSwitcher({ theme, onChangeTheme }: ThemeSwitcherProps) {
  const current = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];

  return (
    <div className="flex items-center gap-3 shrink-0" role="group" aria-label="主題顏色切換">
      <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
        <Palette className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{current.name}</span>
      </span>

      <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
        {THEME_OPTIONS.map((option) => {
          const isActive = option.id === theme;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChangeTheme(option.id)}
              title={option.name}
              aria-label={`切換為${option.name}主題`}
              aria-pressed={isActive}
              className={`relative w-6 h-6 rounded-md flex items-center justify-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                isActive
                  ? 'scale-105 ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                  : 'hover:scale-105 opacity-85 hover:opacity-100'
              }`}
              style={{ backgroundColor: option.swatch }}
            >
              {option.isDark && (
                <Moon className="w-3 h-3 text-sky-300" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
