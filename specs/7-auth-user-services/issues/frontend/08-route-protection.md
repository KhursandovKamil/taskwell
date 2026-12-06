# 08: Frontend — Route protection

**What to build:** Router wraps protected routes (`/tasks`, `/notifications`, `/users`, etc.) so unauthenticated users are redirected to `/login`. Auth pages (`/login`, `/signup`) redirect authenticated users away.

**Blocked by:** 07-auth-slice-saga

**Status:** ready-for-agent

- [ ] `RequireAuth` wrapper component or route guard
- [ ] `/tasks`, `/notifications`, `/users`, `/register-user` require authentication
- [ ] `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` redirect if already authenticated
- [ ] Unauthenticated access to protected route redirects to `/login` with return URL
