# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/users/{userId}`, `/transactions/{transactionId}`, and `/budgets/{budgetId}` belongs exclusively to a single verified user (`request.auth.uid`). No cross-user read, list, create, update, or delete is permitted.
2. **Verified Identity**: All read and write operations require an authenticated user whose email is verified (`request.auth.token.email_verified == true`).
3. **Immutable Ownership & Creation Time**: `ownerId` (or `uid` on `/users`) and `createdAt` can never be mutated after document creation.
4. **Server Temporal Integrity**: `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both creation and update.
5. **Strict Schema & Bounds**: Every string has bounded length, numeric amounts are finite bounds (`amount > 0` for transactions, `monthlyLimit >= 0` for budgets), dates strictly match `^\d{4}-\d{2}-\d{2}$`, and unknown shadow fields are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
6. **Path ID Hardening**: All document IDs (`userId`, `transactionId`, `budgetId`) must match `^[a-zA-Z0-9_\-]+$` with max length 128.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Read/Write**: Reading `/transactions` or writing `/transactions/tx1` with `auth == null`.
2. **Unverified Email Spoof**: Creating a transaction with `auth.token.email_verified == false`.
3. **Identity Spoofing on Create**: User A (`uid: "userA"`) creates a transaction with `ownerId: "userB"`.
4. **Cross-User Read (`get`)**: User A attempts `getDoc` on User B's `/transactions/txB` or `/users/userB`.
5. **Blanket List Query Scraping**: User A queries `/transactions` without `where('ownerId', '==', 'userA')` (or queries `where('ownerId', '==', 'userB')`).
6. **Shadow / Ghost Field Injection**: User A creates `/users/userA` or `/transactions/tx1` with an extra field `isAdmin: true` or `role: "superuser"`.
7. **Owner Reassignment on Update**: User A updates their own `/transactions/tx1` attempting to change `ownerId` to `"userB"`.
8. **Client Timestamp Forgery**: User A creates `/transactions/tx1` with a backdated `createdAt` (`new Date('2020-01-01')`) instead of `serverTimestamp()`.
9. **Immutable `createdAt` Tampering**: User A updates `/transactions/tx1` attempting to alter `createdAt`.
10. **Value Poisoning / Type Mismatch**: User A updates `amount` to `"-500"` (string or negative number) or `type` to `"transfer"`.
11. **Denial-of-Wallet Resource Poisoning**: User A submits a 5,000-character `description` or a 1,500-character document ID.
12. **Invalid Date / Month Poisoning**: User A submits `date: "not-a-date"` or `month: 13` or `year: 1800`.
