# 02: Token storage closure

**What to build:** Non-persisted, module-level closure for the access token in memory. Not Redux, not localStorage.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] `authToken.ts` (or equivalent): private `let accessToken: string | null = null`, exported getters/setters/clear
- [ ] On page reload: closure is empty → first API call 401 → silent refresh via cookie → resume Bearer requests
- [ ] Logout: clear closure, redirect to login
- [ ] Refresh token never exposed to JavaScript (HttpOnly cookie only)
