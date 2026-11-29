import themesReducer, { setTheme } from './themeSlice';
export type { ThemeState } from './themeSlice';
export { setTheme };

export const themesSlices = {
  '@themes/theme': themesReducer,
};
