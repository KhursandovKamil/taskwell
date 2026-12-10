# 14: Email sending — verification tokens and temp passwords

**What to build:** SMTP configuration and email sender service used by auth-service to deliver email verification tokens (signup, register-user) and temporary passwords (forgot-password). Email templates for each purpose.

**Blocked by:** 01-auth-service-scaffold

**Status:** Implemented

- [x] SMTP host/port/credentials from config/environment
- [x] `EmailSender` service: `sendVerificationEmail(to, token)`, `sendTempPasswordEmail(to, tempPassword)`
- [x] Email verification token email body includes the token and expiry
- [x] Temp password email body includes the temp password and expiry
- [x] auth-service controller calls email sender after generating tokens/passwords
