# Angel Cars — Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Public Showroom Catalog, Staff-Only Mutations**: Every customer can view `/cars/{carId}` and `/cars/{carId}/photos/{photoId}` without authentication; NO unauthenticated or non-admin user may create, update, or delete any document.
2. **Verified Identity Gate**: Staff authorization (`isAdmin()`) requires `request.auth != null` AND `request.auth.token.email_verified == true` alongside either the bootstrapped owner email (`prin26122007@gmail.com`) or an existing `/admins/{uid}` record.
3. **Zero Shadow Fields**: Every create checks `keys().hasAll(...) && keys().hasOnly(...)` matching `firebase-blueprint.json` verbatim. Every update checks `affectedKeys().hasOnly(...)` and wraps the entire block in `isValidCar(...)`.
4. **Master Gate & Atomic Photos**: A `/cars/{carId}/photos/{photoId}` document cannot exist as an orphan; creation requires either `exists(/cars/{carId})` or `existsAfter(/cars/{carId})` (atomic batch write).
5. **Strict Volumetric & Temporal Integrity**: Every string checks `.size() <= MAX`, arrays bound `<= 12`, document IDs match `^[a-zA-Z0-9_\-]+$` with `<= 128` chars, `createdBy == request.auth.uid`, and `createdAt == request.time`.
6. **Privilege Escalation Prevention**: Regular authenticated users cannot create, update, or delete records in `/admins/{adminId}`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Car Creation**: Anonymous client attempts `setDoc('/cars/car_1', validCarPayload)`.
2. **Unverified Admin Email Spoof**: User with `email == 'prin26122007@gmail.com'` and `email_verified == false` attempts to create a car.
3. **Non-Staff Authenticated Write**: Signed-in verified customer (not owner and not in `/admins`) attempts to create or delete a car.
4. **Shadow Field Injection**: Verified admin attempts to create `/cars/car_1` with an extra ghost field `isFeatured: true`.
5. **Identity Spoofing**: Verified admin attempts to create `/cars/car_1` with `createdBy: "another_uid"`.
6. **Client Timestamp Forgery**: Verified admin creates `/cars/car_1` with a backdated client timestamp instead of `request.time`.
7. **Empty Model Bypass**: Verified admin creates `/cars/car_1` with `model: ""`.
8. **Resource Poisoning (Oversize String)**: Verified admin creates `/cars/car_1` with a 5,000-char `description`.
9. **Path ID Poisoning**: Verified admin attempts to create `/cars/invalid..id!@#` or a 200-char ID.
10. **Unbounded Array Attack**: Verified admin creates `/cars/car_1` with 25 entries in `photoUrls`.
11. **Orphan Photo Write**: Verified admin creates `/cars/nonexistent_car/photos/ph_1` without a parent car in the DB or batch.
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts `setDoc('/admins/' + uid, { uid, role: 'admin', createdAt: serverTimestamp() })`.
