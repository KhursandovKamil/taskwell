import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { defaultThemeId, findTheme, themes } from './themeRegistry';
import type { Theme, ThemeContextValue } from './themeRegistry';

// Bundle every theme's CSS so all theme variables are available the moment a
// theme class is applied to the document root.
import './dark.css';
import './light.css';
import './nord.css';
import './solarized-dark.css';
import './solarized-light.css';
import './dracula.css';
import './rose-pine-moon.css';

const STORAGE_KEY = 'taskwell-theme';
const ROOT = document.documentElement;

/** Removes every theme class and the data-theme attribute from the document root. */
function clearRootTheme() {
  ROOT.removeAttribute('data-theme');
  for (const theme of themes) {
    ROOT.classList.remove(theme.className);
  }
}

/** Applies a theme's class and data-theme attribute to the document root. */
function applyTheme(theme: Theme) {
  clearRootTheme();
  ROOT.classList.add(theme.className);
  ROOT.setAttribute('data-theme', theme.id);
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Application-level theme provider.
 *
 * Manages the current theme, applies a class + `data-theme` attribute to the
 * document root, persists the selection to `localStorage`, and restores it on
 * mount.
 */
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const resolved = stored ? findTheme(stored) : undefined;
    return resolved ?? findTheme(defaultThemeId)!;
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleSetTheme = useCallback((nextThemeId: string) => {
    const next = findTheme(nextThemeId);
    if (!next) {
      return;
    }
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, nextThemeId);
    } catch {
      // localStorage may be unavailable or blocked (e.g. private browsing).
    }
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme: handleSetTheme, availableThemes: themes }),
    [theme, handleSetTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

ThemeProvider.displayName = 'ThemeProvider';

export { ThemeContext };
