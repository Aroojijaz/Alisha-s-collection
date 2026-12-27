# Security Specification — Alisha's Collection

## Data Invariants
1. Unauthenticated visitors can only read `categories`, `settings/storefront`, and `products` where `status == 'published'` and `priceAed is number && priceAed > 0`.
2. Draft products, archived products, unpriced products, admin profiles, and import history are never readable by customers or unauthenticated visitors.
3. Only the verified owner email (`aroojijazofficial@gmail.com` with `email_verified == true`) or an authorized document inside `/admins/{uid}` may mutate categories, products, settings, or import history.
4. No client can self-promote into `/admins/{uid}` or modify `createdAt` / `createdBy` immutable fields.
5. Products cannot transition to `status: 'published'` unless `priceAed` is a valid positive number (`> 0`).
6. All string fields and image lists enforce strict upper bounds (`images.size() <= 10`).

## Dirty Dozen Rejection Payloads
1. Unauthenticated `create` on `/products/AC-TEMP-001` -> `PERMISSION_DENIED`.
2. Customer attempting `get` or `list` on draft product (`status: 'draft'`) -> `PERMISSION_DENIED`.
3. Spoofed unverified admin email (`email_verified: false`) writing `/products/AC-TEMP-001` -> `PERMISSION_DENIED`.
4. Publishing a product with `priceAed: 0` or `priceAed: null` -> `PERMISSION_DENIED`.
5. Shadow field injection (`{ ..., isSuperAdmin: true }`) on `/products` -> `PERMISSION_DENIED`.
6. Self-registration write to `/admins/{attackerUid}` -> `PERMISSION_DENIED`.
7. Public read on `/admins/{adminUid}` or `/importHistory/{importId}` -> `PERMISSION_DENIED`.
8. Oversized document ID (> 128 chars or invalid regex) -> `PERMISSION_DENIED`.
9. Unbounded `images` array (`size > 10`) -> `PERMISSION_DENIED`.
10. Client-forged `createdAt` or `updatedAt` timestamp (`!= request.time`) -> `PERMISSION_DENIED`.
11. Mutating immutable `createdBy` on product update -> `PERMISSION_DENIED`.
12. Deleting `/settings/storefront` as a non-admin -> `PERMISSION_DENIED`.
