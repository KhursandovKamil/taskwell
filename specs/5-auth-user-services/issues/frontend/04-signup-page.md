# 04: Frontend — Signup page

**What to build:** `/signup` route for new account creation. Submits to `POST /auth/signup`, receives `accountId`. Account is unverified; user is directed to verify email before accessing the app.

**Blocked by:** 04-auth-service-auth-controller

**Status:** Implemented

- [x] `/signup` route added to Router
- [x] Signup form: email, password, firstName, lastName
- [x] Form submit calls signup API
- [x] On success: redirect to `/verify-email` with account context
