# 05: `user-service` optional `User profile` created lazily on first save

**What to build:** A user can view their own profile. Saving a profile creates the `users_db.profiles` row 1:1 with the user only on the first save, and updates it on later saves (no duplicate rows). Phone is mandatory; address, country code, city, LinkedIn URL, Facebook URL, website, and bio are optional. No profile row exists after signup — it is created only when the user first saves their profile. Profile rows use the user's id as PK + FK + unique to enforce 1:1.

**Blocked by:** 02

**Status:** Implemented

- [x] `GET /users/{id}/profile` returns the profile or empty when none exists
- [x] First profile save creates the row; subsequent saves update the same row (no duplicates)
- [x] Phone mandatory; all other profile fields optional and leaveable blank
- [x] No profile row is created during signup
- [x] Controller-layer tests against an embedded database verify lazy creation and updates
