# Security Specification — Denise Jesus Garimpo & Brechó

## 1. Data Invariants
1. **Public Catalog, Admin-Only Mutations**: All storefront visitors may read `pecas` and `config/loja` without authentication so the boutique catalog works seamlessly. Only a verified administrator (`isAdmin()`) may create, update, or delete `pecas` or update `config/loja`.
2. **Verified Identity & Anti-Spoofing**: Admin verification requires `request.auth != null && request.auth.token.email_verified == true` when matching the bootstrapped owner email (`denisejesusdasilva1988@gmail.com`) or a trusted `/admins/{uid}` record.
3. **Strict Schema & No Shadow Fields**: Every document write to `pecas` and `config` enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` constraints, valid field types, and bounded string/array sizes to prevent storage exhaustion and ghost fields.
4. **Immutable Ownership & Server Timestamps**: `ownerId` and `createdAt` on `pecas` are immutable after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
5. **Path Hardening**: All document IDs (`pecaId`, `configId`, `adminId`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create on `pecas`**: Anonymous visitor attempts `addDoc(collection(db, 'pecas'), validPayload)` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Create on `pecas`**: Signed-in customer (`customer@example.com`) attempts to create a piece -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User with `email: "denisejesusdasilva1988@gmail.com"` and `email_verified: false` attempts to write -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Signed-in non-admin attempts `setDoc(doc(db, 'admins', uid), { email: '...', createdAt: serverTimestamp() })` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Admin sends `pecas` payload with extra field `isFeaturedHack: true` -> `PERMISSION_DENIED`.
6. **Invalid Category Enum**: Admin sends `pecas` with `category: "eletronicos"` -> `PERMISSION_DENIED`.
7. **Empty Media Array**: Admin sends `pecas` with `media: []` -> `PERMISSION_DENIED`.
8. **Oversized Media Array (> 15 items)**: Admin sends `pecas` with 16 media items -> `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: Admin sends `createdAt: new Date(2020, 0, 1)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering on Update**: Admin attempts to modify `createdAt` or `ownerId` during `updateDoc` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Attacker attempts `setDoc(doc(db, 'pecas', 'bad$id!@#'), ...)` -> `PERMISSION_DENIED`.
12. **Public Read on `admins` Collection**: Non-admin attempts `getDoc(doc(db, 'admins', 'someUid'))` or `getDocs(collection(db, 'admins'))` -> `PERMISSION_DENIED`.
