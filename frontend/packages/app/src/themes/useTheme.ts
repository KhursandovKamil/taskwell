import { useContext } from 'react';

import { ThemeContext } from './ThemeProvider';
import type { ThemeContextValue } from './themeRegistry';

/**
 * Hook to access the current theme, switch themes, and list available themes.
 *
 * Must be used within a `ThemeProvider`. Returns the active `Theme`, a
 * `setTheme(themeId)` function that persists to `localStorage`, and the list
 * of all themes registered in the theme registry.
 */
export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (ctx === null) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
};
