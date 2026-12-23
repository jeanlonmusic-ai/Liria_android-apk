# Liria Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`memories`, `devices`, `agenda`, `creations`, `messages`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Subcollection documents must satisfy the Master Gate (`exists(/databases/$(database)/documents/users/$(userId))`) and verify `ownerId == request.auth.uid`.
3. `createdAt` and `uid`/`ownerId` fields are immutable once created, and all timestamps must match `request.time`.
4. All strings enforce strict `.size()` caps, IDs match `^[a-zA-Z0-9_\-]+$`, and updates explicitly allowlist modified fields via `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Cross-user read of `/users/u2/memories/m1` by `u1`
3. Unverified email write (`email_verified: false`) to `/users/u1`
4. Shadow field injection (`isAdmin: true`) in `/users/u1` creation
5. Identity spoofing (`uid: "victim"`) in `/users/u1` creation
6. Oversized ID poisoning (`> 128` chars) on `/users/u1/devices/<150-char-id>`
7. Client-forged timestamp (`createdAt: "2020-01-01"`) on `/users/u1/agenda/a1`
8. Mutating immutable `ownerId` on `/users/u1/devices/d1` update
9. Mutating immutable `createdAt` on `/users/u1/agenda/a1` update
10. Invalid enum value (`category: "hacked"`) on `/users/u1/memories/m1`
11. Oversized text (`content` > 12000 chars) on `/users/u1/messages/msg1`
12. Unscoped collection list query without matching `request.auth.uid == userId`
