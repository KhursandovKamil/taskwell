# 01: Design-system Spinner component

**What to build:** A reusable `Spinner` component in the design system (`@taskwell/ui`) wrapping react-bootstrap's Spinner, with an optional `small` boolean prop (default medium). Used by the export UI and future loading states across the app.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `Spinner` component exported from `src/index.ts` alongside existing components
- [ ] Renders at default medium size when `small` is unset or false
- [ ] Renders at small size when `small` is set
- [ ] Unit test covering both sizes
