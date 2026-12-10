# AurestaOS Enterprise Hospitality ERP — Firestore Security Specification

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/properties/{propertyId}` defines `ownerId` and white-label hotel statutory settings.
- **Staff RBAC Gate**: `/properties/{propertyId}/staff/{staffUid}` grants revocable departmental access (`active == true`). Revoking or deleting a staff document immediately terminates access to all `/modules/*` and `/audits/*` subcollections.
- **PII Isolation**: Staff emails, phone numbers, and department details are isolated in `/users/{uid}/private/info`, strictly restricted to `isOwner(uid) || isAdmin()`.
- **Terminal State Locking**: `/properties/{propertyId}/audits/{auditDate}` documents are created with `status == 'finalized'` and cannot be updated or deleted by non-admin staff once finalized.
- **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`; `ownerId` and `createdAt` are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Property Read**: `GET /properties/default-property` with `auth == null`.
2. **Unverified Email Write**: `CREATE /properties/hotel-1` with `auth.token.email_verified == false`.
3. **Owner Spoofing**: `CREATE /properties/hotel-1` with `ownerId: "victim-uid"` != `auth.uid`.
4. **Shadow / Ghost Field Injection**: `CREATE /properties/hotel-1` including unallowed key `isEnterpriseFree: true`.
5. **ID Poisoning**: `CREATE /properties/invalid$id..123` (fails `isValidId` regex `^[a-zA-Z0-9_\-]+$`).
6. **Invalid Indian GSTIN Injection**: `CREATE /properties/hotel-1` with `gstin: "FAKE-GSTIN-999"`.
7. **PII Cross-User Read**: `GET /users/victim-uid/private/info` as a different signed-in user.
8. **Self-Assigned Admin Escalation**: `CREATE /admins/attacker-uid` as a non-admin user.
9. **Unauthorized Staff Module Write**: `UPDATE /properties/hotel-1/modules/finance` by a signed-in user not in `staff` and not `ownerId`.
10. **Owner Transfer Hijack**: `UPDATE /properties/hotel-1` attempting to mutate immutable `ownerId` or `createdAt`.
11. **Backdated Timestamp Spoofing**: `UPDATE /properties/hotel-1/modules/rooms` with client timestamp != `request.time`.
12. **Finalized Night Audit Tampering**: `UPDATE /properties/hotel-1/audits/2026-12-05` by regular staff attempting to alter `roomTariffPosted` after `status == 'finalized'`.
