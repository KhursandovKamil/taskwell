# 03: Frontend — Login page

**What to build:** `/login` route with email/password form. Submits to `POST /auth/login`, receives access token (stored in closure) and refresh token (HttpOnly cookie). On success, redirects to `/`.

**Blocked by:** 04-auth-service-auth-controller

**Status:** ready-for-agent

- [ ] `/login` route added to Router
- [ ] Login form: email, password fields with validation
- [ ] Form submit calls login API, stores access token in closure
- [ ] On success: redirect to `/`; on error: show message
