# MediSync Caregiver Module – Complete Documentation & Audit Report

> **Status:** Integrated, audited, and verified via automated backend unit/integration tests and Vite production build.

---

## 1. Features Implemented

### Patient Side
- Invite multiple registered caregivers by email with relationship type (`parent`, `child`, `spouse`, `relative`, `other`) and notification delay (`5`, `15`, `30`, `60`, `120` min).
- View all `pending`, `accepted`, `rejected`, and `revoked` relationships.
- Toggle all 7 fine-grained permissions individually via backend-enforced APIs.
- Revoke caregiver access with a confirmation dialog that immediately invalidates future access.
- Direct **Manage** link from the Patient Dashboard **Care Circle** card to `/dashboard/caregivers`.

### Caregiver Side
- Dedicated **Caregiver Dashboard** (`/dashboard`) showing connected patients, upcoming/missed/taken doses, unread notifications, and pending invitations.
- **Invitations** (`/dashboard/caregiver/invitations`): View received invitations (patient display name, relationship, status), Accept or Reject, and view connected patients.
- **Connected Patients** (`/dashboard/caregiver/patients` & `/dashboard/caregiver/patients/:patientId`): Read-only patient overview showing only permitted fields.
- **Medication Schedule & Missed Doses** (`/dashboard/caregiver/schedule` & `/dashboard/caregiver/missed-doses`): Filter by patient and date; shows `Upcoming`, `Pending`, `Taken`, and `Missed` statuses.
- **Safety Alerts** (`/dashboard/caregiver/safety-alerts`): Permission-gated safety alerts with severity badges, explanation, and explicit non-prescribing notice.
- **Adherence Reports** (`/dashboard/caregiver/reports`): Daily (1d), weekly (7d), and monthly (30d) summaries plus medicine-wise table.
- **Notifications** (`/dashboard/caregiver/notifications`): Upcoming-dose reminders, missed-dose alerts, invitation updates, timestamps, and mark-as-read action.
- **Settings** (`/dashboard/caregiver/settings`): Account details, granted permissions per patient, and Disconnect action.

---

## 2. Database Relationships

No duplicate user or patient collections were created. All relationships reuse existing `User`, `PatientProfile`, `PatientMedication`, `DoseLog`, `SafetyAlert`, and `Notification` collections:

```mermaid
erDiagram
    User ||--o| PatientProfile : "owns (userId)"
    User ||--o{ Caregiver : "linked as (caregiverUserId)"
    PatientProfile ||--o{ Caregiver : "invites (patientId)"
    PatientProfile ||--o{ PatientMedication : "has schedule (patientId)"
    PatientProfile ||--o{ DoseLog : "tracks doses (patientId)"
    PatientProfile ||--o{ SafetyAlert : "generates alerts (patientId)"
    User ||--o{ Notification : "receives (recipientId)"
    PatientProfile ||--o{ Notification : "subject of (patientId)"
```

### Key Indexes on `Caregiver`
- Unique partial `{ patientId: 1, email: 1 }` where `invitationStatus` in `['pending', 'accepted']`
- Unique partial `{ patientId: 1, caregiverUserId: 1 }` where `caregiverUserId` is `objectId` and `invitationStatus` in `['pending', 'accepted']`
- Query indexes: `{ caregiverUserId: 1, invitationStatus: 1, active: 1 }`, `{ email: 1, invitationStatus: 1 }`

### Key Index on `Notification`
- Unique sparse `{ dedupeKey: 1 }` to guarantee idempotency across cron ticks and server restarts.

---

## 3. API Endpoints

### Invitation & Permission Management (`/api/caregivers`)
| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| `POST` | `/api/caregivers/invite` | `PATIENT` (rate-limited) | Invite registered caregiver (`pending`). |
| `GET` | `/api/caregivers/invitations` | `PATIENT` / `CAREGIVER` | Sent (patient) or received (caregiver) invitations. |
| `PATCH` | `/api/caregivers/invitations/:id/accept` | Intended `CAREGIVER` (rate-limited) | Accept invitation (`accepted`). |
| `PATCH` | `/api/caregivers/invitations/:id/reject` | Intended `CAREGIVER` (rate-limited) | Reject invitation (`rejected`). |
| `GET` | `/api/caregivers/connected-patients` | `CAREGIVER` | Active accepted patient connections (no PHI). |
| `PATCH` | `/api/caregivers/relationships/:id/permissions` | Owning `PATIENT` | Update any of the 7 permission flags, `notifyAfterMinutes`, or `active`. |
| `DELETE` | `/api/caregivers/relationships/:id` | Owning `PATIENT` or connected `CAREGIVER` | Immediately revoke / disconnect (`revoked`, `active: false`). |

### Caregiver Monitoring Portal (`/api/caregiver-portal`, `CAREGIVER` only, read-only)
| Method | Endpoint | Required Permission | Purpose |
|--------|----------|---------------------|---------|
| `GET` | `/api/caregiver-portal/dashboard` | `CAREGIVER` role | Summary counts + permitted per-patient cards. |
| `GET` | `/api/caregiver-portal/patients/:patientId/overview` | Active accepted relationship | Name, relationship, timezone, permitted counts. |
| `GET` | `/api/caregiver-portal/patients/:patientId/medications` | `viewMedicationList` | Paginated medication list. |
| `GET` | `/api/caregiver-portal/patients/:patientId/schedule` | `viewMedicationSchedule` | Paginated medication schedule. |
| `GET` | `/api/caregiver-portal/patients/:patientId/doses` | `viewDoseStatus` | Taken, pending, missed buckets + paginated history. |
| `GET` | `/api/caregiver-portal/patients/:patientId/safety-alerts` | `viewSafetyAlerts` | Paginated safety alerts (`unavailable: true` if none). |
| `GET` | `/api/caregiver-portal/patients/:patientId/adherence` | `viewAdherenceReports` | Daily (1d), weekly (7d), monthly (30d) summaries. |
| `GET` | `/api/caregiver-portal/notifications` | `CAREGIVER` role | Paginated notifications. |
| `PATCH` | `/api/caregiver-portal/notifications/:id/read` | Recipient `CAREGIVER` | Mark notification read & store `readAt`. |

---

## 4. Permission Matrix

| Permission Flag | Default | Controls |
|-----------------|---------|----------|
| `viewMedicationList` | `true` | `/medications` & medication names in alerts |
| `viewMedicationSchedule` | `true` | `/schedule`, next dose, & scheduled time in alerts |
| `viewDoseStatus` | `true` | `/doses` & dashboard taken/missed/upcoming counts |
| `viewSafetyAlerts` | `false` | `/safety-alerts` |
| `viewAdherenceReports` | `true` | `/adherence` & 7-day overview adherence |
| `receiveUpcomingDoseNotifications` | `true` | Automated upcoming-dose reminders (15-min window) |
| `receiveMissedDoseNotifications` | `true` | Automated missed-dose alerts (after `notifyAfterMinutes`) |

---

## 5. Security Implementation
- **Backend-Enforced RBAC:** All routes enforce `authenticateUser`, `authorizeRoles`, `requirePatientOwnership`, or `requireCaregiverPermission(permissionKey)` in `backend/src/middleware/rbacMiddleware.js`.
- **IDOR Prevention:** Patient IDs and relationship IDs are always verified against the authenticated user in MongoDB; unpermitted, pending, rejected, paused, or revoked access returns `403`.
- **Read-Only Caregiver Monitoring:** Caregivers receive `403` on all patient medication and dose-logging write endpoints (`POST /api/medications`, `POST /api/doses`).
- **PHI Minimization:** Invitation responses omit allergies, conditions, and medications. Caregiver email notifications (`sendCaregiverAlertEmail`) use a generic subject (`"MediSync Care Circle Update"`) with zero medical details in subject or body preview.
- **Revocation Guard:** `caregiverNotificationService.js` re-fetches live relationship status immediately before dispatching each notification.
- **Secrets Audit:** `git ls-files` confirmed no `.env` files are committed to Git. No passwords or JWTs are stored in `Caregiver` or `Notification` documents.

---

## 6. Actual Testing Results

- **Backend (`cd backend && npm test`):**
  - **Command result:** Exit code `0`
  - **Test suites:** `11 passed, 11 total`
  - **Tests:** `56 passed, 56 total`
  - Suites executed: `caregiverE2E.test.js`, `caregiverNotifications.test.js`, `caregiverPortal.test.js`, `caregiverApi.test.js`, `caregiverModel.test.js`, `rbac.test.js`, `auth.test.js`, `patients.test.js`, `userWorkflow.test.js`, `models.test.js`, `health.test.js`.
  - Covers Workflows 1–6 (invitation, permission toggle, read-only monitoring, safety alerts, revocation, idempotent notifications & duplicate prevention), IDOR prevention, retry/failure handling, and existing Patient/Auth regressions.
- **Frontend (`cd frontend && npm run build`):**
  - **Command result:** Exit code `0`
  - Built `1613` modules cleanly in `4.92s` (`dist/assets/index-DujvXVOm.js`).

---

## 7. Known Limitations
1. **Live MongoDB Connection:** Automated backend API tests use mocked Mongoose models because local `mongod` is not running on `127.0.0.1:27017` in this environment. Configure `MONGODB_URI` in `backend/.env` (local `mongod` or MongoDB Atlas) for full live database persistence and cron execution.
2. **Email Delivery Provider:** Without `SMTP_*` variables configured in `backend/.env`, `sendEmail` operates in safe `noop` fallback (`delivered: false`) and leaves notifications in `'pending'` status rather than falsely marking them `'sent'`.
3. **Frontend Component Tests:** No Vitest/React Testing Library runner is currently installed in `frontend/package.json`; frontend verification used Vite production compilation (`npm run build`).
4. **Demo Mode:** Unauthenticated browsing of `/dashboard` continues to display synthetic demo data, while authenticated accounts use the live REST APIs with zero hardcoded patient data.
