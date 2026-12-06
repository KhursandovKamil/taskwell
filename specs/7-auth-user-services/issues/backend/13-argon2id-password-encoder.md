# 13: Argon2id password hashing (PasswordEncoder)

**What to build:** Spring Security `PasswordEncoder` bean using argon2id for hashing and verifying passwords. Used by auth-service for signup, login, and reset-password. Configuration loaded from environment, never hardcoded.

**Blocked by:** 01-auth-service-scaffold

**Status:** ready-for-agent

- [ ] `PasswordEncoder` bean implementing argon2id hashing
- [ ] Configured in auth-service security configuration
- [ ] Used when hashing passwords on signup and reset-password
- [ ] Used when verifying passwords on login
