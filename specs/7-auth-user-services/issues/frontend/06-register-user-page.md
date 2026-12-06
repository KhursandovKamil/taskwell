# 06: Frontend — Register-user page (OWNER/ADMIN only)

**What to build:** `/register-user` route for OWNER/ADMIN to create a new user under their account. Form includes email, password, firstName, lastName, optional role (default USER).

**Blocked by:** 04-auth-service-auth-controller

**Status:** ready-for-agent

- [ ] `/register-user` route added to Router
- [ ] Form: email, password, firstName, lastName, role dropdown (ADMIN/USER)
- [ ] Submit calls `POST /auth/register-user` with bearer token
- [ ] On success: redirect to user list (`/users`)
