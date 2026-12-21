# MediSync Role-Based Access Control (RBAC) & Permissions Matrix

MediSync enforces **deny-by-default**, **least-privilege** authorization at the Express middleware and service layers (`backend/src/middleware/rbacMiddleware.js`). Frontend UI checks are never relied upon for security.

---

## 1. Roles

| Role | DB Value | Registration | Verification Requirement |
|------|----------|--------------|--------------------------|
| **PATIENT** | `patient` | Public registration allowed | Email verification |
| **CAREGIVER** | `caregiver` | Public registration allowed | Email verification + patient invitation acceptance |
| **CLINICIAN** | `clinician` | **Cannot** be self-assigned during public registration | Admin-controlled professional verification (`clinicianVerification.status === 'verified'`) |
| **ADMIN** | `admin` | **Cannot** be self-assigned during public registration | Provisioned/promoted internally; all privileged actions audited |

---

## 2. Permissions Matrix

| Resource / Action | PATIENT | CAREGIVER | CLINICIAN | ADMIN |
|-------------------|---------|-----------|-----------|-------|
| View / update own `PatientProfile` | **Allow** (owner only) | **Deny** | **Deny** | **Deny** (no unrestricted PHI access) |
| Manage own `PatientMedication` & schedules | **Allow** (owner only) | **Deny** (cannot prescribe/modify) | **Deny** (read-only if authorized) | **Deny** |
| View permitted medications | **Allow** (owner only) | **Allow** (if `accepted` & `shareMedications: true`) | **Allow** (if verified & patient-authorized) | **Deny** |
| View adherence & missed-dose reports | **Allow** (owner only) | **Allow** (if `accepted` & `shareAdherence`/`shareMissedDose: true`) | **Allow** (if verified & patient-authorized) | **Deny** |
| View / review safety alerts | **Allow** (owner only) | **Allow** (if `accepted` & `shareSafetyAlerts: true`) | **Allow** (if verified & patient-authorized) | **Deny** |
| Manage caregiver invitations & permissions | **Allow** (owner only) | **Deny** | **Deny** | **Deny** |
| Manage clinician authorization | **Allow** (owner only) | **Deny** | **Deny** | **Deny** |
| Verify clinician accounts | **Deny** | **Deny** | **Deny** | **Allow** (audited) |
| Manage users, reference datasets & rule publication | **Deny** | **Deny** | **Deny** | **Allow** (audited) |

---

## 3. Reusable Middleware (`backend/src/middleware/rbacMiddleware.js`)

- `authenticateUser`: Verifies Bearer JWT, ensures account is `active`, and checks `passwordChangedAt`.
- `authorizeRoles(...roles)`: Deny-by-default role gate.
- `requirePatientOwnership`: Verifies `req.user.role === 'patient'`, rejects mismatched `body.userId`, and resolves `PatientProfile` from DB verifying `profile.userId === req.user._id` (prevents IDOR).
- `requireCaregiverPermission(permissionKey)`: Verifies `req.user.role === 'caregiver'`, checks for an `accepted` `Caregiver` record for `patientId`, and enforces the specific consent flag (`shareMedications`, `shareAdherence`, `shareMissedDose`, `shareSafetyAlerts`).
- `requireClinicianAccess`: Verifies `req.user.role === 'clinician'`, `clinicianVerification.status === 'verified'`, and an `active` entry for `req.user._id` in `PatientProfile.authorizedClinicians`.
- `requireAdmin`: Verifies `req.user.role === 'admin'` and writes an `AuditLog` entry for every privileged operation.
