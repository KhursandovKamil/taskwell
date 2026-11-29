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

export const themes: Theme[] = [
  {
    id: 'dark',
    name: 'Dark',
    className: 'theme-dark',
    cssFile: './dark.css',
    variant: 'dark',
  },
  {
    id: 'light',
    name: 'Light',
    className: 'theme-light',
    cssFile: './light.css',
    variant: 'light',
  },
  {
    id: 'nord',
    name: 'Nord',
    className: 'theme-nord',
    cssFile: './nord.css',
    variant: 'dark',
  },
  {
    id: 'solarized-dark',
    name: 'Solarized Dark',
    className: 'theme-solarized-dark',
    cssFile: './solarized-dark.css',
    variant: 'dark',
  },
  {
    id: 'dracula',
    name: 'Dracula',
    className: 'theme-dracula',
    cssFile: './dracula.css',
    variant: 'dark',
  },
  {
    id: 'rose-pine-moon',
    name: 'Rose Pine Moon',
    className: 'theme-rose-pine-moon',
    cssFile: './rose-pine-moon.css',
    variant: 'dark',
  },
  {
    id: 'solarized-light',
    name: 'Solarized Light',
    className: 'theme-solarized-light',
    cssFile: './solarized-light.css',
    variant: 'light',
  },
];

export const defaultThemeId = 'dark';

export const findTheme = (themeId: string): Theme | undefined =>
  themes.find((theme) => theme.id === themeId);

export const isDark = (theme: Theme): boolean => theme.variant === 'dark';
