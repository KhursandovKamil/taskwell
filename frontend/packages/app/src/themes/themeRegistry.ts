/**
 * Theme registry.
 *
 * Application-owned theming (frontend spec, ticket 09). Every theme is
 * registered here with its CSS file path and light/dark variant. Adding a new
 * theme requires only adding one entry to this registry — no provider,
 * component, or page rework is needed.
 */

export interface Theme {
  /** Stable theme id; used as the localStorage key and CSS class suffix. */
  id: string;
  /** Human-readable name shown in the theme switcher. */
  name: string;
  /** CSS class applied to the document root when this theme is active. */
  className: string;
  /** Relative path to the theme's CSS file (from this directory). */
  cssFile: string;
  /** 'dark' | 'light' variant. */
  variant: 'dark' | 'light';
}

/** Value exposed by ThemeProvider and consumed through useTheme(). */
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

/** Theme used when no persisted preference exists. */
export const defaultThemeId = 'dark';

/**
 * Look up a registered theme by id. Returns undefined for unknown ids so
 * callers can decide how to handle an invalid stored preference.
 */
export const findTheme = (themeId: string): Theme | undefined =>
  themes.find((theme) => theme.id === themeId);

export const isDark = (theme: Theme): boolean => theme.variant === 'dark';
