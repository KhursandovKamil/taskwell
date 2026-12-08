# 02: Add tools/keys/generate.sh RSA key-pair generator

**What to build:** A script generates an RS256 key pair matching the existing RS256 keys and copies `jwt-private.pem` into `auth-service` and `jwt-public.pem` into `user-service` at the classpath location each service expects. New developers and CI run this script before services can sign or verify JWTs.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `tools/keys/generate.sh` generates an RSA key pair matching existing RS256 keys
- [ ] Script copies `jwt-private.pem` into `auth-service` at its expected classpath location
- [ ] Script copies `jwt-public.pem` into `user-service` at its expected classpath location
- [ ] Script is runnable by new developers and CI as a one-time setup step
