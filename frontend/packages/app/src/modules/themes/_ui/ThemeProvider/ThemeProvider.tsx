import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { themeSlice } from '@modules/themes/_slices';
import {
  DEFAULT_THEME_ID,
  findTheme,
  STORAGE_KEY,
  THEMES,
} from '@modules/themes/_consts';
import type { RootState } from '@store/store';
import type { Theme, ThemeContextValue } from '@modules/themes/_types';

import '../../_styles/dark.css';
import '../../_styles/light.css';
import '../../_styles/nord.css';
import '../../_styles/solarized-dark.css';
import '../../_styles/solarized-light.css';
import '../../_styles/dracula.css';
import '../../_styles/rose-pine-moon.css';

import '../../_styles/bootstrap-theme-overrides.css';

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const dispatch = useDispatch();
  const themeId = useSelector(
    (state: RootState) => state['@themes/theme']?.themeId ?? DEFAULT_THEME_ID,
  );

  const theme = useMemo(
    () => findTheme(themeId) ?? findTheme(DEFAULT_THEME_ID)!,
    [themeId],
  );

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const initial = stored && findTheme(stored) ? stored : DEFAULT_THEME_ID;
    dispatch(themeSlice.actions.setTheme(initial));
  }, [dispatch]);

  const handleSetTheme = useCallback(
    (nextThemeId: string) => {
      dispatch(themeSlice.actions.setTheme(nextThemeId));
    },
    [dispatch],
  );

  const value = useMemo(
    () => ({ theme, setTheme: handleSetTheme, availableThemes: THEMES }),
    [theme, handleSetTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

ThemeProvider.displayName = 'ThemeProvider';

export { ThemeContext };
