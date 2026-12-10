# 06: Frontend — Register-user page (OWNER/ADMIN only)

**What to build:** `/register-user` route for OWNER/ADMIN to create a new user under their account. Form includes email, password, firstName, lastName, optional role (default USER).

**Blocked by:** 04-auth-service-auth-controller

**Status:** Implemented

- [x] `/register-user` route added to Router
- [x] Form: email, password, firstName, lastName, role dropdown (ADMIN/USER)
- [x] Submit calls `POST /auth/register-user` with bearer token
- [x] On success: redirect to user list (`/users`)
