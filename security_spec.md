# Security Specification — Aamna AI Chat

## 1. Data Invariants
1. All chat messages, memories, and settings live under `/users/{userId}/...` and are accessible strictly to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Every document includes `ownerId == request.auth.uid`, which is immutable after creation.
3. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
4. All document IDs (`userId`, `settingId`, `messageId`, `memoryId`) must match `^[a-zA-Z0-9_\\-]+$` and be at most 128 characters.
5. Chat message text is bounded to 1..2000 characters; memory facts to 2..400 characters; personality instructions to 0..1000 characters.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Cross-user message read**: User B attempts `get` on `/users/userA/messages/msg1`. Expected: `PERMISSION_DENIED`.
2. **Cross-user list query**: User B queries `/users/userA/messages` without owning `userA`. Expected: `PERMISSION_DENIED`.
3. **Unverified email write**: User with `email_verified: false` creates a message. Expected: `PERMISSION_DENIED`.
4. **Owner spoofing on create**: User A creates a message with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **Shadow field injection**: User A creates a message with an extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **Oversized message payload**: User A creates a message with `text` > 2000 chars. Expected: `PERMISSION_DENIED`.
7. **Invalid document ID poisoning**: User A writes to `/users/userA/messages/bad$id!`. Expected: `PERMISSION_DENIED`.
8. **Client-forged timestamp**: User A creates a memory with a past `createdAt` timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
9. **Message text tampering**: User A updates an existing message's `text` field instead of `status`. Expected: `PERMISSION_DENIED`.
10. **Immutable ownerId mutation**: User A updates settings trying to change `ownerId`. Expected: `PERMISSION_DENIED`.
11. **Invalid enum value**: User A sets `delayMode: "invalid_mode"` in settings. Expected: `PERMISSION_DENIED`.
12. **Out-of-bounds delay range**: User A sets `customMinSec: -5` or `customMaxSec: 999`. Expected: `PERMISSION_DENIED`.
