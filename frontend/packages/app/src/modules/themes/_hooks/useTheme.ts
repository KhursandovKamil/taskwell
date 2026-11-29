import { useContext } from 'react';

import { ThemeContext } from '@modules/themes/_ui/ThemeProvider';
import type { ThemeContextValue } from '@modules/themes/_types';

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (ctx === null) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
};
