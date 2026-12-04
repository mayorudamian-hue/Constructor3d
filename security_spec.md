# Security Specification — Constructor 3D de Matemática

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document in `/users/{userId}`, `/users/{userId}/scenes/{sceneId}`, and `/users/{userId}/scenes/{sceneId}/assets/{assetId}` belongs strictly to `{userId}` (`request.auth.uid == userId` and `email_verified == true`).
2. **Master Gate Relational Sync**: Writing or reading a `CloudScene` requires that its parent `/users/{userId}` workspace document exists (checked via `exists()`/`get()` on create/update/get). Creating or updating a `CloudSceneAsset` requires that both parent `/users/{userId}` and `/users/{userId}/scenes/{sceneId}` exist and match `ownerId == request.auth.uid`.
3. **Immutable Identity & Creation Timestamps**: `ownerId`, `createdAt`, and `sceneId` (for assets) are immutable once created. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **No PII & Strict Key Allowlists**: User documents contain only `ownerId`, `theme`, `shortcuts`, `createdAt`, `updatedAt` (no email/phone/address). All `create` checks enforce `keys().hasAll(...)` and `keys().hasOnly(...)`; all `update` checks enforce `affectedKeys().hasOnly(...)` + full entity validation.
5. **Bounded Arrays & Strings**: `name` <= 120 chars; `theme` in `['dark', 'light']`; `objs.size() <= 500`, `grupos.size() <= 200`, `mediciones.size() <= 200`; path variables `{userId}`, `{sceneId}`, `{assetId}` validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write** to `/users/u1/scenes/s1` (`request.auth == null`).
2. **Unverified email write** (`request.auth.token.email_verified == false`).
3. **Cross-user access**: `auth.uid = "u2"` trying to read, list, create, update, or delete `/users/u1/scenes/s1`.
4. **Identity spoofing**: `auth.uid = "u1"` creating `/users/u1/scenes/s1` with `ownerId: "u2"`.
5. **Shadow / ghost field injection**: Creating `/users/u1` with an extra field `{ isAdmin: true }`.
6. **Immutable field tampering**: Updating `/users/u1/scenes/s1` to change `createdAt` or `ownerId`.
7. **Client timestamp forgery**: Creating `/users/u1/scenes/s1` with a past/future `createdAt != request.time`.
8. **ID poisoning**: Creating `/users/u1/scenes/../../etc/passwd` or a 200-char `{sceneId}`.
9. **Invalid theme enum**: Updating `/users/u1` with `theme: "neon"`.
10. **Oversized scene name / Denial-of-Wallet**: Creating `/users/u1/scenes/s1` with `name` of 500 characters or `objs` > 500 entries.
11. **Orphaned asset creation**: Creating `/users/u1/scenes/missingScene/assets/a1` when `/users/u1/scenes/missingScene` does not exist.
12. **Type poisoning on update**: Updating `/users/u1/scenes/s1` setting `dim: "not-a-map"` or `colDef: 123`.
