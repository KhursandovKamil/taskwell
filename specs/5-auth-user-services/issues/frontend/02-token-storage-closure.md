# 02: Token storage closure

**What to build:** Non-persisted, module-level closure for the access token in memory. Not Redux, not localStorage.

**Blocked by:** None

**Status:** Implemented

- [x] `authToken.ts` (or equivalent): private `let accessToken: string | null = null`, exported getters/setters/clear
- [x] On page reload: closure is empty → first API call 401 → silent refresh via cookie → resume Bearer requests
- [x] Logout: clear closure, redirect to login
- [x] Refresh token never exposed to JavaScript (HttpOnly cookie only)
