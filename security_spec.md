# Security Specification — University Tracker (`firestore.rules`)

## 1. Data Invariants
1. **Strict Single-Tenant Isolation**: Every document in `/users/{userId}` belongs exclusively to the verified user whose `request.auth.uid == userId` and `resource.data.ownerId == request.auth.uid`.
2. **Email Verification Enforcement**: Every read and write operation on `/users/{userId}` requires `request.auth.token.email_verified == true`.
3. **Zero PII Exposure**: No authenticated user may `get` or `list` another user's `/users/{otherUserId}` document. Collection-wide `list` is explicitly denied (`allow list: if false;`).
4. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` are strictly immutable after creation. Both `createdAt` (on create) and `updatedAt` (on create & update) must equal `request.time`.
5. **Bounded Payloads**: All strings enforce `.size()` upper bounds, all arrays enforce `.size() <= MAX` bounds and first-element type validation when non-empty, and all document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
6. **No Shadow Fields**: Create enforces `hasAll` + `hasOnly` on the exact blueprint schema; Update enforces action-based `affectedKeys().hasOnly(...)` and runs `isValidUserWorkspace(incoming())`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: `auth = null` attempting `get` or `create` on `/users/uid_1`. -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: `auth = { uid: "uid_1", token: { email: "a@b.com", email_verified: false } }` writing `/users/uid_1`. -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: `auth = { uid: "uid_2", email_verified: true }` calling `get(/users/uid_1)`. -> `PERMISSION_DENIED`.
4. **Collection Scraping (`list`)**: Any authenticated user calling `list(/users)`. -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: `uid_1` creating `/users/uid_1` with `{ ownerId: "uid_2", ... }`. -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: `uid_1` creating or updating `/users/uid_1` with extra ghost key `isAdmin: true`. -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: `uid_1` updating `ownerId` or `createdAt` on `/users/uid_1`. -> `PERMISSION_DENIED`.
8. **Fake Client Timestamp**: `uid_1` sending a hardcoded timestamp instead of `serverTimestamp()` (`request.time`) for `updatedAt`. -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Requesting `/users/${'a'.repeat(300)}` or `/users/bad$id!`. -> `PERMISSION_DENIED`.
10. **Array Overflow DoS**: Sending `plan` with `> 250` items or `activeCourses` with `> 30` items. -> `PERMISSION_DENIED`.
11. **Value Poisoning on Valid Key**: Updating `lang` to `"de"` (outside `['ar','en','fr']`) or `displayName` to a 5KB string. -> `PERMISSION_DENIED`.
12. **Malformed Array Element Type**: Sending `plan: [12345]` (number instead of map object). -> `PERMISSION_DENIED`.
