# MediSync Caregiver Module – Project Analysis & Implementation Plan

> **Document Purpose:** Phase 1 architectural analysis and implementation plan for the MediSync **Caregiver Module** (backend + frontend), based on a complete inspection of the existing repository.  
> **Status:** Analysis & Planning only. No existing code has been modified.

---

## 1. Existing Frontend Architecture Analysis

### 1.1 Routing, Auth & Session Identification
- **Entry & Routing (`frontend/src/App.jsx`):**
  - Uses `react-router-dom` `BrowserRouter` with two top-level route trees:
    - `/` — Public landing page (`Navbar`, `Hero`, `StatsBand`, `Features`, `HowItWorks`, `CareCircle`, `About`, `Faq`, `Cta`, `Footer`).
    - `/dashboard/*` — Authenticated/demo app shell (`DashboardLayout` with `AppNavbar` + `<Outlet key={user?.id || 'demo'} />`), containing:
      - `/dashboard` (`Dashboard`)
      - `/dashboard/medications` (`MedicationManager`)
      - `/dashboard/dose-history` (`DoseHistory`)
      - `/dashboard/caregivers` (`CaregiverManager` — **patient-side** caregiver invitation/permission manager)
      - `/dashboard/reports` (`PatientReports`)
      - `/dashboard/workflow` (`WorkflowGuide`)
      - `/dashboard/about` (`PrototypeInfo`)
- **User Identification & Role Storage:**
  - `frontend/src/utils/authClient.js` keeps `accessToken` strictly **in-memory** (`let accessToken = null`), relies on `HttpOnly` `refreshToken` + `csrfToken` cookies (`credentials: 'include'`), and proxies `/api` to `http://localhost:5000` (`frontend/vite.config.js`).
  - `frontend/src/context/AuthContext.jsx` exposes `{ user, authLoading }` via `useAuth()`.
  - `user` contains `{ id, name, email, role, accountStatus, emailVerified, createdAt }`, where `user.role` is `'patient'` or `'caregiver'` (selected during registration in `AuthModal.jsx` and returned from `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/me`).
  - **Gap:** Currently, when a user registers/logs in with `role: 'caregiver'`, `AuthModal.jsx` navigates them to `/dashboard`, which mounts the **patient** `Dashboard.jsx` and calls `/api/patients/me` & `/api/medications` — both of which return `403` (`Only patients can perform this action`) for a caregiver!

### 1.2 Reusable UI, Styling & Components
- **Styling (`frontend/src/styles.css`):**
  - Provides reusable layout and card primitives: `.person-a-section`, `.person-a-heading`, `.person-a-card`, `.person-a-card-heading`, `.person-a-stats`, `.person-a-message`, `.person-a-note`, `.dcard`, `.dcard-h`, `.medicine-list`, `.medicine-item`, `.medicine-status` (`active` / `paused` / `taken` / `missed` / `pending`), `.dose-history-list`, `.dose-history-item`, `.report-progress`, `.report-table`, `.btn` (`primary`, `ghost`, `sm`).
- **Existing Patient Features & Safety Engine:**
  - `frontend/src/data/catalog.js` contains `CATALOG`, `ALLERGY_OPTIONS`, `CONDITION_OPTIONS`, `CONDITION_RULES`, `INTERACTION_RULES`, and `runChecks(medIds, allergyIds, conditions)`.
  - `frontend/src/utils/apiClient.js` centralizes authenticated fetch calls (`authFetch`) with automatic `401` token refresh retry.

---

## 2. Existing Backend Architecture Analysis

### 2.1 Express App, DB & Middleware
- **App (`backend/src/app.js`, `backend/src/server.js`, `backend/src/config/db.js`):**
  - ES Modules Express 4 app on port `5000` with `helmet`, `cors`, `express-rate-limit`, `morgan`, `cookie-parser`, `notFound`, `errorHandler`, and `connectDB()` using `MONGODB_URI`.
- **Auth (`backend/src/services/authService.js`, `backend/src/middleware/authMiddleware.js`):**
  - JWT access tokens (`15m`), rotating `HttpOnly` refresh tokens (`RefreshSession` with SHA-256 `tokenHash` + reuse detection), CSRF double-submit verification (`csrfMiddleware.js`), `bcryptjs` hashing, Zod validation (`validate.js`).
  - `authenticateUser` (`requireAuth`) verifies the Bearer JWT and attaches `req.user` (`_id`, `name`, `email`, `role`, `accountStatus`).
- **RBAC (`backend/src/middleware/rbacMiddleware.js`):**
  - Already defines `ROLES = { PATIENT: 'patient', CAREGIVER: 'caregiver', CLINICIAN: 'clinician', ADMIN: 'admin' }`.
  - Already implements:
    - `authorizeRoles(...allowedRoles)`
    - `requirePatientOwnership`
    - `requireCaregiverPermission(permissionKey)` — checks `req.user.role === 'caregiver'`, queries `Caregiver.findOne({ patientId, caregiverUserId: req.user._id, invitationStatus: 'accepted' })`, and verifies `caregiver.permissions[permissionKey] === true`.

### 2.2 Existing Models & Services Relevant to Caregivers
- **`Caregiver` model (`backend/src/models/Caregiver.js`):**
  - Already exists with `patientId` (ref `PatientProfile`), `caregiverUserId` (ref `User`, default `null`), `name`, `email`, `relationship`, `permissions` (`shareMedications`, `shareAdherence`, `shareMissedDose`, `shareSafetyAlerts`), `notificationPreferences` (`enabled`, `notifyAfterMinutes`, `channels`), `invitationStatus` (`'pending' | 'accepted' | 'declined' | 'paused' | 'revoked'`).
  - Unique compound index on `{ patientId: 1, email: 1 }`.
- **Existing Patient-Side Caregiver Endpoints (`backend/src/routes/caregiverRoutes.js`):**
  - Currently mounted at `/api/caregiver` with `authenticateUser, requirePatientOwnership`:
    - `GET /api/caregiver` (returns `{ caregiver, feed }`)
    - `PUT /api/caregiver` (create/update patient's caregiver)
    - `PATCH /api/caregiver/toggle` (pause/enable)
    - `DELETE /api/caregiver` (remove)
    - `POST /api/caregiver/simulate-missed` (log missed-dose check-in in `Notification`)
  - **Gap:** There are **zero** endpoints for a logged-in `CAREGIVER` user (`role === 'caregiver'`)!
- **Existing Services (`doseService.js`, `medicationService.js`, `emailService.js`, `auditService.js`):**
  - `doseService.getAdherenceReport(patientId, range)` and `doseService.listDoseLogs(patientId, { date })` already accept `patientId` directly — they can be reused by caregiver read-only services once consent is verified!
  - `medicationService.listPatientMedications(patientId)` already accepts `patientId` directly and can be reused when `shareMedications` is granted!
  - `Notification` model (`backend/src/models/Notification.js`) and `emailService.js` already exist and can be reused for caregiver invitations and missed-dose notifications.

---

## 3. Existing Features & Components to Reuse

1. **Authentication & Session:** `authService.js`, `authRoutes.js`, `authClient.js`, `AuthContext.jsx`, `AuthModal.jsx` (do not duplicate auth).
2. **RBAC Middleware:** `authenticateUser`, `authorizeRoles`, `requireCaregiverPermission(permissionKey)` in `backend/src/middleware/rbacMiddleware.js`.
3. **Database Models:** `Caregiver`, `PatientProfile`, `PatientMedication`, `Medication`, `DoseLog`, `Notification`, `SafetyAlert`, `AuditLog`, `User`.
4. **Backend Services:** `medicationService.listPatientMedications`, `doseService.listDoseLogs`, `doseService.getAdherenceReport`, `emailService.sendEmail`, `auditService.logAuditEvent`.
5. **Frontend Utilities & CSS:** `authFetch` in `apiClient.js`, `CATALOG` in `catalog.js`, `runChecks()` in `catalog.js` (for displaying safety alerts when `shareSafetyAlerts` is permitted), and `.person-a-*` / `.dcard` CSS classes in `styles.css`.

---

## 4. Patient-Caregiver Relationship, Gaps & Security Risks

### 4.1 Current Linking Gap
- When a patient invites a caregiver via `PUT /api/caregiver`, `Caregiver.caregiverUserId` is currently left `null` (even if a `User` with that email already exists, or registers later).
- **Required Fix:**
  1. On `PUT /api/caregiver` (patient invites caregiver by email): look up `User.findOne({ email, role: 'caregiver' })` and link `caregiverUserId` if found; send invitation email/in-app `Notification`.
  2. On `POST /api/auth/register` (when `role === 'caregiver'`): link any existing `Caregiver` invitation docs matching `email` to `caregiverUserId = user._id`.
  3. Provide caregiver invitation endpoints (`GET /api/caregiver-portal/invitations`, `POST /api/caregiver-portal/invitations/:id/accept`, `POST .../decline`) so the caregiver explicitly accepts or declines before gaining read access.

### 4.2 Security Risks & Mitigations
1. **IDOR (Insecure Direct Object Reference):** A caregiver could pass another patient's `patientId` in URL params (`/api/caregiver-portal/patients/:patientId/...`).
   - *Mitigation:* Every caregiver-portal patient route must run `authenticateUser` + `requireCaregiverPermission(permissionKey)` which verifies `Caregiver.findOne({ patientId, caregiverUserId: req.user._id, invitationStatus: 'accepted' })` AND `permissions[permissionKey] === true` AND `notificationPreferences.enabled !== false`.
2. **Paused / Revoked / Declined Access Bypass:** Currently `requireCaregiverPermission` checks `invitationStatus: 'accepted'`, which blocks `'paused'` and `'revoked'`, **but** if `notificationPreferences.enabled` is `false` while `invitationStatus` is `'accepted'`, it should also be checked consistently.
3. **Unpermitted Field Leakage:**
   - If `shareSafetyAlerts` is `false`, safety alerts and medical conditions/allergies must **not** be returned.
   - If `shareMedications` is `false`, medication list must **not** be returned.
   - If `shareAdherence` is `false`, adherence report must **not** be returned.
   - If `shareMissedDose` is `false`, missed-dose feed/alerts must **not** be returned.
4. **Write Privilege Escalation:** Caregivers must **never** be able to add, edit, pause, or delete a patient's medications, allergies, conditions, or dose logs. All caregiver-portal patient data endpoints are strictly read-only (`GET`).
5. **Email Enumeration / Unauthorized Invitation Acceptance:** Accepting/declining an invitation must verify `invitation.email === req.user.email` (or `invitation.caregiverUserId === req.user._id`).

---

## 5. Required Database Changes

- **`Caregiver` (`backend/src/models/Caregiver.js`):**
  - Existing schema already covers almost all needs! Add:
    - `respondedAt: { type: Date, default: null }` (tracks when invitation was accepted/declined).
    - `invitedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }` (optional metadata).
    - Index `{ caregiverUserId: 1, invitationStatus: 1 }` and `{ email: 1, invitationStatus: 1 }` for fast caregiver portal queries.
- **`rbacMiddleware.js` (`requireCaregiverPermission`):**
  - Ensure `caregiver.notificationPreferences?.enabled !== false` is also enforced alongside `invitationStatus === 'accepted'` (or ensure `toggleCaregiverAccess` sets `invitationStatus: 'paused'` consistently, and restore `'accepted'` rather than `'pending'` if it was previously accepted!). *Note:* Right now `toggleCaregiverAccess` in `caregiverService.js` sets `invitationStatus = nextEnabled ? 'pending' : 'paused'`, which would demote an `'accepted'` caregiver back to `'pending'` when re-enabled! Fix by storing `previousStatus` or restoring `'accepted'` when `caregiverUserId` is already linked and accepted.

---

## 6. Proposed Backend Files & API Endpoints

### 6.1 New Backend Files
- `backend/src/services/notifications/caregiverPortalService.js` — Caregiver-facing queries (invitations, linked patients, permission-filtered medications, adherence, missed-dose alerts, safety alerts, notifications).
- `backend/src/controllers/caregiverPortalController.js` — Thin HTTP handlers for `/api/caregiver-portal/*`.
- `backend/src/routes/caregiverPortalRoutes.js` — Express router mounted at `/api/caregiver-portal`.
- `backend/tests/caregiverPortal.test.js` — Unit & integration tests for invitations, RBAC, IDOR prevention, consent scoping, and read-only enforcement.

### 6.2 Existing Backend Files to Update (in Implementation Phase)
- `backend/src/models/Caregiver.js` — Add `respondedAt` and `{ email: 1, invitationStatus: 1 }` index.
- `backend/src/services/authService.js` — Link pending `Caregiver` records by email when a `caregiver` user registers.
- `backend/src/services/notifications/caregiverService.js` — Link `caregiverUserId` on `upsertCaregiver` if a `caregiver` user exists with that email; preserve `'accepted'` status on toggle resume; send in-app/email invitation notification.
- `backend/src/middleware/rbacMiddleware.js` — Verify `notificationPreferences?.enabled !== false` in `requireCaregiverPermission`.
- `backend/src/app.js` — Mount `app.use('/api/caregiver-portal', caregiverPortalRoutes)`.

### 6.3 Proposed API Endpoints (`/api/caregiver-portal`)
All routes require `authenticateUser` + `authorizeRoles(ROLES.CAREGIVER)`:

| Method | Endpoint | Permission Check | Description |
|--------|----------|------------------|-------------|
| `GET` | `/api/caregiver-portal/invitations` | `CAREGIVER` role | List pending/active invitations matching `caregiverUserId` or `req.user.email`. |
| `POST` | `/api/caregiver-portal/invitations/:id/accept` | `CAREGIVER` role + email/user match | Accept invitation; sets `invitationStatus: 'accepted'`, `caregiverUserId: req.user._id`, `respondedAt`. |
| `POST` | `/api/caregiver-portal/invitations/:id/decline` | `CAREGIVER` role + email/user match | Decline invitation; sets `invitationStatus: 'declined'`. |
| `GET` | `/api/caregiver-portal/patients` | `CAREGIVER` role | List patients who have `accepted` & `enabled` consent for this caregiver, with their granted permission flags. |
| `GET` | `/api/caregiver-portal/patients/:patientId/overview` | `requireCaregiverPermission()` | Patient summary (name, granted permissions, today's adherence summary if `shareAdherence`, missed-dose count if `shareMissedDose`). |
| `GET` | `/api/caregiver-portal/patients/:patientId/medications` | `requireCaregiverPermission('shareMedications')` | Read-only list of patient's scheduled medications. |
| `GET` | `/api/caregiver-portal/patients/:patientId/adherence?range=7\|30\|90` | `requireCaregiverPermission('shareAdherence')` | Read-only adherence report (reuses `doseService.getAdherenceReport`). |
| `GET` | `/api/caregiver-portal/patients/:patientId/missed-doses` | `requireCaregiverPermission('shareMissedDose')` | Read-only missed-dose logs & check-in feed. |
| `GET` | `/api/caregiver-portal/patients/:patientId/safety-alerts` | `requireCaregiverPermission('shareSafetyAlerts')` | Read-only active safety alerts (`SafetyAlert` / `runChecks` summary). |
| `GET` | `/api/caregiver-portal/notifications` | `CAREGIVER` role | List caregiver's `Notification` records; `PATCH /notifications/:id/read` to mark read. |

---

## 7. Proposed Frontend Files & Navigation Changes

### 7.1 New Frontend Files
- `frontend/src/utils/caregiverApiClient.js` — Wrapper around `authFetch` for `/api/caregiver-portal/*`.
- `frontend/src/components/CaregiverDashboard.jsx` — Main caregiver view: pending invitations (Accept / Decline), linked patients selector, and permission-scoped cards (Adherence summary, Medications list, Missed-dose alerts, Safety alerts, Notifications).
- `frontend/src/components/CaregiverPatients.jsx` — Detailed read-only patient view (`/dashboard/caregiver/patients/:patientId` or tab view) showing only the sections permitted by the patient's consent flags.

### 7.2 Frontend Navigation & Routing Updates (in Implementation Phase)
- **`frontend/src/App.jsx`:**
  - When `user?.role === 'caregiver'`:
    - `/dashboard` renders `CaregiverDashboard` (instead of patient `Dashboard`), or redirects to `/dashboard/caregiver`.
    - Add `/dashboard/caregiver` and `/dashboard/caregiver/patients/:patientId` routes.
- **`frontend/src/components/AppNavbar.jsx`:**
  - Read `user` from `useAuth()`.
  - When `user?.role === 'caregiver'`, show caregiver-appropriate nav links (`Caregiver Home`, `Workflow Guide`, `About & Safety`) instead of patient-only links (`Medications`, `Dose History`, `Caregivers`, `Reports`).
  - When `user?.role === 'patient'` or demo mode, keep the exact existing patient navigation unchanged.
- **`frontend/src/components/CaregiverManager.jsx` (Patient side):**
  - Already supports `shareAdherence`, `shareMissedDose`, `enabled`, `notifyAfterMinutes`. Optionally add checkboxes for `shareMedications` and `shareSafetyAlerts` so patients can grant/revoke all 4 permissions supported by the backend `Caregiver` model.

---

## 8. Testing Strategy
1. **Backend Unit & Integration Tests (`backend/tests/caregiverPortal.test.js`):**
   - Caregiver registration links existing pending invitations by email.
   - Invitation accept/decline authorization (only the invited caregiver can accept/decline).
   - `requireCaregiverPermission` blocks `pending`, `declined`, `paused`, `revoked`, and unrelated patients (`403`).
   - Consent scoping: `shareMedications: false` returns `403` on `/medications`; `shareAdherence: false` returns `403` on `/adherence`; `shareSafetyAlerts: false` returns `403` on `/safety-alerts`.
   - Patient role cannot access `/api/caregiver-portal/*` (`403`), and Caregiver role cannot mutate patient medications/doses (`403`).
2. **Frontend Build & Manual E2E Flow:**
   - `npm run build` in `frontend/` verifies zero import/syntax errors.
   - Manual flow: Patient registers -> adds meds/doses -> invites Caregiver email -> Caregiver registers/logs in -> accepts invitation -> views permitted patient data -> Patient pauses/revokes permission -> Caregiver immediately loses access.

---

## 9. Phased Implementation Order
1. **Backend Model & Linking Updates:** Update `Caregiver.js`, `authService.js`, `caregiverService.js`, and `rbacMiddleware.js`.
2. **Backend Caregiver Portal API:** Implement `caregiverPortalService.js`, `caregiverPortalController.js`, `caregiverPortalRoutes.js`, and mount in `app.js`.
3. **Backend Automated Tests:** Write and pass `caregiverPortal.test.js` alongside all existing test suites.
4. **Frontend API Client & Components:** Add `caregiverApiClient.js`, `CaregiverDashboard.jsx`, and `CaregiverPatients.jsx` using existing `.person-a-*` / `.dcard` styles.
5. **Frontend Role-Aware Routing & Navbar:** Update `App.jsx`, `AppNavbar.jsx`, and `CaregiverManager.jsx` (adding `shareMedications` & `shareSafetyAlerts` toggles), then run `npm run build`.
