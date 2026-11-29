export interface Theme {
  id: string;
  name: string;
  className: string;
  cssFile: string;
  variant: 'dark' | 'light';
}

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (themeId: string) => void;
  availableThemes: Theme[];
}
