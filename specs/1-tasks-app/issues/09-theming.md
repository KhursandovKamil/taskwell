# 09: Theming

**What to build:** Application-owned theming (not owned by the UI package): a `useTheme()` hook and `ThemeProvider` at application level, separate CSS file per theme, `localStorage` persistence, and an extensible theme registry so future themes can be added without app rework. Light/dark modes plus Nord, Solarized dark, Dracula, Rose Pine moon (dark), and Solarized light (light). All code lives in `frontend/packages/app/src/`.

**Blocked by:** 02 (frontend scaffold)

**Status:** ready-for-agent

- [ ] `ThemeProvider` + `useTheme()` hook at application level (`frontend/packages/app/src/`)
- [ ] separate CSS file per theme; themes: dark default, light default, Nord (dark), Solarized dark (dark), Dracula (dark), Rose Pine moon (dark), Solarized light (light)
- [ ] theme switcher toggles between all registered themes
- [ ] selected theme stored in `localStorage` and restored on reload
- [ ] adding a new theme requires only registering it in the theme registry (no app rework)
