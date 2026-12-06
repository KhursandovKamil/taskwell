# 05: Frontend — Email verification, forgot-password, reset-password pages

**What to build:** Three routes: `/verify-email` (submit token, mark verified), `/forgot-password` (request temp password by email), `/reset-password` (submit temp password + new password).

**Blocked by:** 04-auth-service-auth-controller

**Status:** ready-for-agent

- [ ] `/verify-email` route: token input form, calls `POST /auth/verify-email`
- [ ] `/forgot-password` route: email input form, calls `POST /auth/forgot-password`
- [ ] `/reset-password` route: temp password + new password form, calls `POST /auth/reset-password`
- [ ] Each shows success/error states and appropriate redirects
