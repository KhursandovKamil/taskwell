# 15: Common module — shared auth/user DTOs

**What to build:** Add shared DTO records to `backend/common` per ADR 0002: authentication request/response, user account DTOs, used by both auth-service and user-service controllers.

**Blocked by:** 02-auth-service-schema

**Status:** Implemented

- [x] `AuthRequestDTO` (email, password), `AuthResponseDTO` (accessToken)
- [x] `UserDTO` (id, email, firstName, lastName, role, isVerified, isHidden, isDeleted)
- [x] `AccountDTO` (id, email, firstName, lastName, isVerified)
- [x] `SignupRequestDTO`, `RegisterUserRequestDTO`
- [x] DTOs use Jakarta validation annotations matching spec constraints
