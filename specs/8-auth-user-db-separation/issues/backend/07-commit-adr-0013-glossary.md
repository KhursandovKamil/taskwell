# 07: Commit ADR 0013 and glossary terms (Auth user, User profile, Username)

**What to build:** Commit the already-drafted ADR 0013 (separate databases for auth and user services, superseding ADR 0012) and the glossary additions (Auth user, User profile, Username), recording the decision that `auth-service` owns `auth_db` and `user-service` owns `users_db`, communicating only via synchronous REST client.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] ADR 0013 committed; ADR 0012 noted as superseded
- [ ] Glossary terms Auth user, User profile, Username committed
