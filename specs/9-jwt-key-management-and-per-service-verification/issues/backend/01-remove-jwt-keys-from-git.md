# 01: Remove JWT signing keys from git and gitignore them

**What to build:** `jwt-private.pem` and `jwt-public.pem` are no longer tracked in git in `auth-service` or `user-service`; any already-committed copies are removed from local git history (these commits are not yet pushed). Both key files are added to `.gitignore` so they can never be re-committed. The keys remain on disk for local development.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] JWT signing keys removed from git tracking in `auth-service` and `user-service`
- [ ] Committed key copies removed from local git history (unpushed commits)
- [ ] `.gitignore` ignores `jwt-private.pem` and `jwt-public.pem` so they cannot be re-committed
- [ ] Keys still present on disk for local development after the change
