# 02: Auth-service database schema

**What to build:** JPA entities and repository for `users` and `refresh_tokens`. `users` is the shared core table: `parent_id IS NULL` = account (role OWNER), `parent_id IS NOT NULL` = user (role ADMIN/USER).

**Blocked by:** 01-auth-service-scaffold

**Status:** Implemented

- [x] `User` entity extends `BaseEntity`, fields: parentId, email, passwordHash, firstName, lastName, surname, avatarUrl, isHidden, isDeleted, isVerified, emailVerificationToken, emailVerificationExpiresAt, role
- [x] `RefreshToken` entity: subjectId, tokenHash, expiresAt, revokedAt, insertedOn, updatedOn, ipAddress, userAgent
- [x] `UserRepository extends JpaRepository<User, Long>` with `findByEmail`, `findByIdAndParentIdIsNull` (accounts), `findByParentId` (users in account)
- [x] `RefreshTokenRepository` with `findByTokenHash`, `deleteBySubjectId`
- [x] Migrations applied and verified against local PostgreSQL
