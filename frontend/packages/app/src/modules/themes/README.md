# Themes Module

Feature domain for UI theming: built-in light/dark themes, theme persistence, and a theme registry extensible without touching application code.

## Exports (from `src/modules/themes/index.ts`)

| Export                       | Description                            |
| ---------------------------- | -------------------------------------- |
| `ThemeProvider`              | React context provider for theme state |
| `ThemeContext`               | React context for theme                |
| `useTheme`                   | Hook to read and set the active theme  |
| `THEMES`                     | Registry of built-in themes            |
| `DEFAULT_THEME_ID`           | Default theme identifier               |
| `findTheme`                  | Look up a theme by id                  |
| `isDark`                     | Check if a theme is dark               |
| `Theme`, `ThemeContextValue` | TypeScript types                       |
| `themeSlice`                 | Redux Toolkit slice                    |
| `watchSetTheme`              | Redux saga for theme persistence       |

## Internal layout

```
src/modules/themes/
  index.ts            # public barrel (re-exports only)
  _consts/            # THEMES, DEFAULT_THEME_ID
  _types/             # Theme, ThemeContextValue types
  _slices/            # themeSlice + barrel
  _sagas/             # watchSetTheme saga
  _hooks/             # useTheme hook
  _styles/            # Theme-specific styles
  _ui/                # ThemeProvider, ThemeContext
```

## Conventions

- Slice name: `@themes/theme`; actions: `request` / `success` / `failure`.
- All `index.ts` files are pure re-export barrels — never implementation logic.
- Register slice in `src/store/store.ts` via spread (`...themesSlices`).
- Compose saga in `src/sagas/rootSaga.ts`.

Theme choice is persisted in the browser and survives a reload.
