# Security Specification — Virtual Laboratory User Registration

## Overview & Password-Free Trade-Offs

This application implements the user's explicit request for a simple, password-free academic entry form collecting **Full Name**, **Email ID**, and **Occupation** (`users` collection in Firestore).

### Explicit Security Limitations
- **Not identity authentication**: Entering an email address does **not** prove ownership of that inbox. Returning-user lookup by email provides convenience only, not cryptographic authentication.
- **Recommended production upgrade**: Before broad institutional deployment with private grades or sensitive data, enable **Firebase Authentication** (e.g., Google Sign-In or Email/Password with email verification) and tighten `firestore.rules` so reads and writes require `request.auth != null && request.auth.uid == userId`.

### Implemented Safeguards
1. **Default-deny safety net**: Catch-all rule blocks every path not explicitly matched.
2. **Zero enumeration (`allow list: if false`)**: Neither `users` nor `emailIndex` permits list/query scraping from client SDKs.
3. **Immutable records (`allow update, delete: if false`)**: Registered profiles cannot be overwritten or deleted by unauthenticated clients.
4. **Hashed duplicate-email lock (`emailIndex`)**: Normalized lowercase emails are hashed with SHA-256 (`^[a-f0-9]{64}$`) in the client and written atomically alongside `users/{userId}` via `writeBatch`. Duplicate registrations fail safely without overwriting existing profiles.
5. **Strict schema & size validation**: Exact field allowlist (`hasAll` + `hasOnly`), regex guards on IDs and emails, min/max string length bounds, and server timestamp validation (`createdAt == request.time`).
6. **Zero admin secrets in frontend**: Only public Firebase web SDK config is used; no Admin SDK or private keys exist anywhere in client code.

## Data Invariants
1. Every document in `/users/{userId}` has `userId` equal to the path ID, matching `^[a-zA-Z0-9_\-]{10,128}$`.
2. Every document in `/users/{userId}` contains exactly `userId`, `fullName`, `email`, `occupation`, and `createdAt`.
3. `createdAt` must equal `request.time` (Firestore server timestamp) on creation.
4. Every document in `/emailIndex/{emailHash}` uses a 64-char lowercase hex SHA-256 digest ID, contains only `userId` and `createdAt`, and must reference a `users/{userId}` document existing after the atomic batch commits.
5. No client may list, update, or delete documents in `users` or `emailIndex`.

## Dirty Dozen Rejection Cases
1. **Shadow field injection on create**: Adding `isAdmin: true` to `/users/{userId}` -> DENIED (`hasOnly`).
2. **Missing required field**: Omitting `occupation` on `/users/{userId}` -> DENIED (`hasAll`).
3. **Client-forged timestamp**: Setting `createdAt` to a past/future client Date -> DENIED (`request.time`).
4. **Oversized name string**: `fullName` with 1000 characters -> DENIED (`size() <= 100`).
5. **Invalid email format**: `email: "not-an-email"` -> DENIED (regex check).
6. **Mismatched userId**: Path `/users/abc123456789` with payload `userId: "xyz987654321"` -> DENIED.
7. **ID poisoning**: Path `/users/a$b!c` or >128 chars -> DENIED (`isValidId`).
8. **Directory scraping**: Running `getDocs(collection(db, 'users'))` -> DENIED (`allow list: if false`).
9. **Profile overwrite**: Running `updateDoc` or `setDoc` on an existing `/users/{userId}` -> DENIED (`allow update: if false`).
10. **Profile deletion**: Running `deleteDoc` on `/users/{userId}` -> DENIED (`allow delete: if false`).
11. **Duplicate email claim**: Creating `/emailIndex/{existingHash}` when it already exists -> DENIED (`!exists` / create-only).
12. **Orphaned email index**: Creating `/emailIndex/{hash}` pointing to a non-existent `userId` -> DENIED (`existsAfter`).
