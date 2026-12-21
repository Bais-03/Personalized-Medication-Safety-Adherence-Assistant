# MediSync – Existing Project Analysis & Backend Integration Plan

> **Document Purpose:** Task 0 architectural and integration analysis of the existing MediSync (`Personalized-Medication-Safety-Adherence-Assistant`) React + Vite frontend prior to Node.js / Express.js / MongoDB backend development.  
> **Scope:** Read-only analysis of existing frontend code. No backend implementation or frontend modifications have been performed.

---

## 1. Existing Project Architecture

### 1.1 Tech Stack & Repository Layout
- **Frontend Framework:** React `18.3.1` with Vite `5.4.11` (`frontend/package.json`)
- **Routing:** `react-router-dom` `6.30.1` (`BrowserRouter` in `frontend/src/App.jsx`)
- **Icons & Typography:** `lucide-react` (`0.460.0`), `@fontsource-variable/fraunces`, `@fontsource-variable/inter`
- **Backend Directory:** `backend/data/raw/` exists and is currently empty.

```text
Personalized-Medication-Safety-Adherence-Assistant/
├── backend/
│   ├── data/raw/                   # Empty placeholder directory
│   └── docs/
│       └── EXISTING_PROJECT_ANALYSIS.md
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx                 # Routes: "/" (landing) & "/dashboard/*" (app)
        ├── main.jsx                # Entry point
        ├── hooks.js                # useReveal, useCountUp, useTheme (localStorage: "pmsaa-theme")
        ├── styles.css              # Global & dashboard styles
        ├── data/
        │   ├── catalog.js          # 30-drug CATALOG, ALLERGY_OPTIONS, CONDITION_OPTIONS, CONDITION_RULES, INTERACTION_RULES, runChecks()
        │   ├── demoPatients.js     # 8 synthetic patients (P001–P008), DEFAULT_PATIENT_ID = "P001"
        │   └── safetyTests.js      # 5 deterministic unit test cases (TC-01..TC-05) for runChecks()
        ├── utils/
        │   └── demoStorage.js      # localStorage CRUD ("medication_safety_demo_v1")
        └── components/
            ├── Navbar.jsx          # Public landing navbar
            ├── Hero.jsx            # Landing hero (opens AuthModal or navigates to /dashboard)
            ├── StatsBand.jsx       # Landing stats
            ├── Sections.jsx        # Features, HowItWorks, CareCircle, About, Faq, Cta, Footer
            ├── AuthModal.jsx       # Login / Signup modal (client-side validation only)
            ├── AppNavbar.jsx       # Authenticated app navbar + logout
            ├── Dashboard.jsx       # Overview: schedule, adherence ring/bars, safety checker, alerts, care circle, refills, allergies/conditions
            ├── MedicationManager.jsx # Add, edit, pause/resume, delete medicines
            ├── DoseHistory.jsx     # Daily schedule view, mark taken/missed, manual "Check missed doses"
            ├── CaregiverManager.jsx# Add/edit/pause/remove caregiver & sharing permissions
            ├── PatientReports.jsx  # 7/30/90-day adherence summary, medicine-wise table, print/PDF
            ├── WorkflowGuide.jsx   # Interactive prototype walkthrough checklist
            ├── PrototypeInfo.jsx   # Prototype assumptions, limitations, safety disclaimer
            └── Illustrations.jsx   # SVG Pill/Capsule/Tablet illustrations
```

### 1.2 Current Data Persistence & State Audit (12 Core Features)

| # | Feature | Current Implementation | Data Source / Storage |
|---|---------|------------------------|-----------------------|
| 1 | **User Login & Registration UI** | `AuthModal.jsx` validates `name` (≥2 chars on signup), email regex, `pw` (≥8 chars), then calls `onSuccess()` → `navigate('/dashboard')`. `AppNavbar.jsx` `onLogout` → `navigate('/')`. | **Ephemeral React state only.** No backend auth, no token, no session persistence. |
| 2 | **Patient Profiles** | `demoPatients.js` defines 8 synthetic patients (`P001`–`P008`). Components default to `patientId = DEFAULT_PATIENT_ID` (`"P001"`). No patient switcher UI exists. | **Hardcoded seed + `localStorage`** (`medication_safety_demo_v1` via `demoStorage.js`). |
| 3 | **Medication Management** | `MedicationManager.jsx` supports Add, Edit, Pause/Resume, and Delete using `CATALOG` for drug names & strengths. | **`localStorage`** (`loadPatients` / `savePatients`) + hardcoded `CATALOG`. |
| 4 | **Drug-Drug Interaction Detection** | `runChecks()` in `catalog.js` checks pairwise active `ingredient` matches against `INTERACTION_RULES` (`R-101`–`R-130`+). | **Hardcoded rules** in `catalog.js`, evaluated in `Dashboard.jsx` via `useMemo` on React state. |
| 5 | **Duplicate Ingredient Detection** | `runChecks()` groups `medIds` by `byId[id].ingredient`; flags rule `D-001` (`major`) if `list.length > 1`. | **Hardcoded logic** in `catalog.js`, evaluated in `Dashboard.jsx`. |
| 6 | **Therapeutic Duplication Detection** | `runChecks()` groups monitored classes (`NSAID`, `Statin`, `Anticoagulant`, `SSRI`) by `cls`; flags rule `D-002` (`moderate`) if >1 distinct active `ingredient` is present in a class. | **Hardcoded logic** in `catalog.js`, evaluated in `Dashboard.jsx`. |
| 7 | **Allergy Screening** | `runChecks()` checks `allergyIds` against `ALLERGY_OPTIONS` (`blocks` list); flags `A-<ID>` (`critical`). | **Hardcoded rules** in `catalog.js`; `Dashboard.jsx` stores toggles in **React `useState(['penicillin'])`** (disconnected from `localStorage`). |
| 8 | **Medical-Condition-Based Warnings** | `runChecks()` checks `conditions` against `CONDITION_RULES` (`C-101`–`C-104`); flags `major`/`moderate` cautions. | **Hardcoded rules** in `catalog.js`; `Dashboard.jsx` stores toggles in **React `useState(['hypertension', 'diabetes', 'high-cholesterol'])`** (disconnected from `localStorage`). |
| 9 | **Medication Schedules** | **Split across two places:** `Dashboard.jsx` uses `INITIAL_SCHEDULE` in React `useState`; `MedicationManager.jsx` & `DoseHistory.jsx` use `patient.medicines` in `localStorage`. | **React `useState`** (`Dashboard.jsx`) & **`localStorage`** (`MedicationManager.jsx`). |
| 10 | **Dose History** | `DoseHistory.jsx` filters `patient.medicines` by weekday & `!paused`, reads/writes `patient.doseLog`, and has a manual `Check missed doses` button for overdue doses. | **`localStorage`** (`patient.doseLog`). |
| 11 | **Adherence Reports** | `PatientReports.jsx` computes 7/30/90-day adherence (`taken / (taken + missed)`) from `patient.doseLog`. `Dashboard.jsx` computes today's ring from `schedule` state + hardcoded `BASE_DAYS = [100, 75, 100, 100, 100, 100]`. | **`localStorage`** (`PatientReports.jsx`) & **Hardcoded + React state** (`Dashboard.jsx`). |
| 12 | **Caregiver Management** | `CaregiverManager.jsx` manages `patient.caregiver` (name, relation, email, enabled, notifyAfterMinutes, shareAdherence, shareMissedDose). `Dashboard.jsx` has a hardcoded "Care Circle" (`Aarav`, `Dr. Iyer`, simulated feed). | **`localStorage`** (`CaregiverManager.jsx`) & **Hardcoded + React state** (`Dashboard.jsx`). |

---

## 2. Proposed Backend Architecture

### 2.1 Technology Stack
- **Runtime:** Node.js (LTS)
- **Web Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication & Security:** `jsonwebtoken` (JWT), `bcryptjs` / `bcrypt` (password hashing), `cors`, `helmet`, `express-rate-limit`
- **Validation:** `zod` or `express-validator` (request payload validation)
- **Configuration:** `dotenv` (`PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`)

### 2.2 Layered Backend Structure (`backend/`)
```text
backend/
├── src/
│   ├── config/
│   │   ├── db.js                   # Mongoose connection & retry logic
│   │   └── env.js                  # Validated environment variables
│   ├── models/
│   │   ├── User.js                 # Auth accounts (patient / caregiver roles)
│   │   ├── Patient.js              # Patient profile, allergies, conditions, embedded/ref caregiver
│   │   ├── MedicationCatalog.js    # Reference catalog (seeded from frontend catalog.js)
│   │   ├── PatientMedication.js    # Scheduled medicines per patient
│   │   ├── DoseLog.js              # Taken/missed/pending dose records
│   │   ├── SafetyRule.js           # Interaction, condition, and allergy rules (or seeded rule tables)
│   │   └── NotificationLog.js      # Caregiver alert / missed-dose check-in feed
│   ├── services/
│   │   ├── authService.js          # Registration, login, JWT issuing
│   │   ├── safetyEngine.js         # Server-side port of runChecks() preserving all deterministic rules
│   │   ├── adherenceService.js     # 7/30/90-day adherence & overdue missed-dose detection
│   │   └── caregiverService.js     # Caregiver CRUD & missed-dose notification simulation/logging
│   ├── controllers/                # Thin HTTP handlers calling services
│   ├── routes/                     # Express routers (/api/auth, /api/patients, /api/medications, etc.)
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT verification & req.user attachment
│   │   ├── errorHandler.js         # Centralized JSON error formatting
│   │   └── validate.js             # Request schema validation
│   ├── seed/
│   │   └── seedDemoData.js         # Idempotent seeder for catalog, rules, and demo patients (P001–P008)
│   └── app.js                      # Express app setup (CORS, JSON parser, routes, error handler)
├── server.js                       # Entry point
├── package.json
└── .env.example
```

---

## 3. Required Database Collections (MongoDB / Mongoose)

1. **`users`**
   - `_id`, `name`, `email` (unique, indexed), `passwordHash`, `role` (`'patient' | 'caregiver' | 'admin'`), `patientId` (ref `Patient`), `createdAt`, `updatedAt`.
2. **`patients`**
   - `_id`, `externalId` (e.g., `"P001"` for demo compatibility), `userId` (ref `User`), `name`, `age`, `gender`, `bloodGroup`, `conditions` (`[String]` normalized to slug IDs e.g. `'hypertension'`, `'diabetes'`), `allergies` (`[String]` slug IDs e.g. `'penicillin'`, `'nsaid'`), `caregiver` (subdocument: `name`, `relation`, `email`, `phone`, `enabled`, `notifyAfterMinutes`, `shareAdherence`, `shareMissedDose`), `createdAt`, `updatedAt`.
3. **`medication_catalog`**
   - `_id`, `medId` (unique string e.g. `'metformin'`), `name`, `brand`, `ingredient`, `cls`, `strengths` (`[String]`).
4. **`patient_medications`**
   - `_id`, `patientId` (ref `Patient`, indexed), `medId` (string ref to catalog), `dose`, `time` (`"HH:mm"`), `times` (`[String]` optional for multi-dose support), `days` (`['Mon'..'Sun']`), `foodNote`, `paused` (`Boolean`, default `false`), `stockDaysLeft` (`Number`, default `30`), `refillReminded` (`Boolean`, default `false`), `startDate`, `endDate`, `createdAt`, `updatedAt`.
5. **`dose_logs`**
   - `_id`, `patientId` (ref `Patient`, indexed), `medicationId` (ref `PatientMedication`), `medId` (string), `date` (`"YYYY-MM-DD"`, indexed), `scheduledTime` (`"HH:mm"`), `status` (`'taken' | 'missed' | 'pending'`), `confirmedAt` (`String | null`), `recordedAt` (`Date`), compound unique index on `(patientId, medicationId, date, scheduledTime)`.
6. **`safety_rules`** (or 3 typed collections / discriminated schema: `interaction`, `condition`, `allergy`)
   - `ruleId` (`'R-101'`, `'C-101'`, `'A-PENICILLIN'`), `type`, `severity`, `a`, `b`, `condition`, `ingredient`, `blocks`, `title`, `why`, `next`, `source`.
7. **`notification_logs`** (Care Circle feed)
   - `_id`, `patientId` (ref `Patient`), `tone` (`'green' | 'amber' | 'sky'`), `message`, `type` (`'dose_taken' | 'missed_dose' | 'report_shared'`), `createdAt`.

---

## 4. Proposed REST API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Create user + linked patient profile; returns `{ token, user, patient }`.
- `POST /api/auth/login` — Verify credentials with bcrypt; returns `{ token, user, patient }`.
- `GET /api/auth/me` — (Protected) Return current authenticated user & linked patient summary.

### Patient Profile, Allergies & Conditions (`/api/patients`)
- `GET /api/patients/me` — Get current user's patient profile (medicines, allergies, conditions, caregiver).
- `PATCH /api/patients/me` — Update patient demographics, `allergies`, or `conditions`.
- `POST /api/patients/me/reset-demo` — (Optional dev/demo endpoint) Restore demo patient state.

### Catalog & Safety Engine (`/api/catalog`, `/api/safety`)
- `GET /api/catalog` — Search/list medicines (`?q=`).
- `GET /api/catalog/options` — Return `ALLERGY_OPTIONS` and `CONDITION_OPTIONS`.
- `POST /api/safety/check` — Run `safetyEngine` on `{ medIds, allergies, conditions }` (or current patient's active meds + optional `candidateMedId`) and return `{ alerts, newAlerts }`.

### Medication Management (`/api/medications`)
- `GET /api/medications` — List patient's scheduled medications.
- `POST /api/medications` — Add a new medication to schedule.
- `PATCH /api/medications/:id` — Update dose, time, days, foodNote, or `stockDaysLeft`.
- `PATCH /api/medications/:id/toggle-pause` — Toggle `paused` state.
- `DELETE /api/medications/:id` — Remove medication (preserving historical `dose_logs`).

### Dose History & Adherence (`/api/doses`, `/api/reports`)
- `GET /api/doses?date=YYYY-MM-DD` — Get scheduled doses and recorded statuses for a date.
- `POST /api/doses` — Record/upsert dose status (`taken` / `missed` / `pending`).
- `POST /api/doses/check-missed` — Scan overdue scheduled doses for today and mark unconfirmed ones as `missed`.
- `GET /api/reports/adherence?range=7|30|90` — Return overall adherence %, taken/missed counts, medicine-wise breakdown, and recent records.

### Caregiver Management (`/api/caregiver`)
- `GET /api/caregiver` — Get caregiver details & notification feed.
- `PUT /api/caregiver` — Create or update caregiver details & sharing preferences.
- `PATCH /api/caregiver/toggle` — Pause or enable caregiver access.
- `DELETE /api/caregiver` — Remove caregiver.
- `POST /api/caregiver/simulate-missed` — Record a Care Circle missed-dose check-in event in `notification_logs`.

---

## 5. Frontend Components Needing API Integration

| Component | Current State / Storage | Required API Integration |
|-----------|-------------------------|--------------------------|
| `App.jsx` | No auth guard on `/dashboard/*`; `logout` only navigates to `/` | Store JWT + auth state (e.g., `AuthContext`), guard `/dashboard/*` routes (while optionally keeping a "Try demo" guest/demo token flow if desired), clear token on logout. |
| `AuthModal.jsx` | Client-side validation only | Call `POST /api/auth/login` or `POST /api/auth/register`, display server errors (401/409), store JWT on success. |
| `Dashboard.jsx` | Hardcoded `INITIAL_SCHEDULE`, `DEFAULT_STOCK`, `BASE_DAYS`, `allergies`, `conditions`, `feed` | Fetch patient profile, active medications, today's doses, 7-day adherence, and Care Circle feed; call `POST /api/safety/check` (or keep `runChecks` as instant client preview + server verification); persist allergy/condition toggles via `PATCH /api/patients/me`. |
| `MedicationManager.jsx` | `loadPatients()` / `savePatients()` (`localStorage`) | Fetch via `GET /api/medications`; mutate via `POST`, `PATCH`, `PATCH .../toggle-pause`, `DELETE /api/medications/:id`. |
| `DoseHistory.jsx` | `loadPatients()` / `savePatients()` (`localStorage`) | Fetch via `GET /api/doses?date=...`; record via `POST /api/doses`; overdue check via `POST /api/doses/check-missed`. |
| `CaregiverManager.jsx` | `loadPatients()` / `savePatients()` (`localStorage`) | Fetch via `GET /api/caregiver`; mutate via `PUT /api/caregiver`, `PATCH /api/caregiver/toggle`, `DELETE /api/caregiver`. |
| `PatientReports.jsx` | `loadPatients()` (`localStorage`) | Fetch computed report via `GET /api/reports/adherence?range=...`. |
| `Hero.jsx` | "Open dashboard" / "Try demo" navigates directly to `/dashboard` | Either log in with a demo account token automatically or prompt login if unauthenticated. |

*(Note: `Navbar.jsx`, `StatsBand.jsx`, `Sections.jsx`, `WorkflowGuide.jsx`, `PrototypeInfo.jsx`, `Illustrations.jsx`, and `useTheme` in `hooks.js` do not require backend APIs.)*

---

## 6. Potential Compatibility Issues & Schema Mismatches

1. **Medicine Schema Mismatch (`demoPatients.js` vs `MedicationManager.jsx`):**
   - `demoPatients.js` uses `times: ["08:00", "20:00"]` (array), `active: true`, `foodInstruction`, `notes`.
   - `MedicationManager.jsx` and `DoseHistory.jsx` use `time: "08:00"` (string), `paused: false`, `foodNote`.
   - **Resolution:** Standardize the API response to include `time` (and optionally `times`), `paused` (boolean), and `foodNote`, or normalize in a serializer so existing UI components work without breaking.
2. **DoseLog Field Name Mismatch (`demoStorage.js` vs `DoseHistory.jsx` / `PatientReports.jsx`):**
   - `demoPatients.js` and `demoStorage.js` (`recordDose`) use `time` and `recordedAt`.
   - `DoseHistory.jsx` and `PatientReports.jsx` read/write `scheduledTime` and `confirmedAt`.
   - **Resolution:** Backend `DoseLog` model and API responses must expose `scheduledTime` and `confirmedAt` (and optionally `time` / `recordedAt` aliases) to match `DoseHistory.jsx` and `PatientReports.jsx`.
3. **Caregiver Field Name Mismatch (`demoPatients.js` vs `CaregiverManager.jsx`):**
   - `demoPatients.js` uses `relationship`, `notificationDelay`, `sharedInformation: [...]`, `active`.
   - `CaregiverManager.jsx` uses `relation`, `notifyAfterMinutes`, `shareAdherence`, `shareMissedDose`, `enabled`.
   - **Resolution:** Backend `Caregiver` schema and API should use `CaregiverManager.jsx`'s field names (`relation`, `notifyAfterMinutes`, `shareAdherence`, `shareMissedDose`, `enabled`) and seed `demoPatients` accordingly.
4. **Condition Format Mismatch (`demoPatients.js` vs `catalog.js`):**
   - `demoPatients.js` stores display strings (`"Type 2 Diabetes"`, `"Hypertension"`, `"Kidney disease"`, `"Heart condition"`).
   - `catalog.js` `CONDITION_OPTIONS`, `CONDITION_RULES`, and `runChecks()` require slug IDs (`"diabetes"`, `"hypertension"`, `"kidney-disease"`, `"heart-failure"`, `"high-cholesterol"`, `"history-of-ulcer"`).
   - **Resolution:** Store canonical slug IDs in MongoDB `Patient.conditions` so `runChecks()` / `safetyEngine.js` works consistently.
5. **Disconnected `Dashboard.jsx` State:**
   - `Dashboard.jsx` currently ignores `demoStorage.js` and uses hardcoded `INITIAL_SCHEDULE`. Connecting `Dashboard.jsx` to the backend will unify it with `MedicationManager.jsx`, `DoseHistory.jsx`, `CaregiverManager.jsx`, and `PatientReports.jsx`.
6. **Vite Proxy / CORS:**
   - Frontend runs on Vite (default `http://localhost:5173`), backend on Express (e.g., `http://localhost:5000`). Configure CORS in Express and/or a Vite `/api` proxy in `frontend/vite.config.js`.

---

## 7. Existing Safety Rules That Must Be Preserved

All deterministic logic in `frontend/src/data/catalog.js` and verified by `frontend/src/data/safetyTests.js` (`TC-01` through `TC-05`) **must be preserved identically** in the backend `safetyEngine.js`:

1. **Allergy Screening (`A-<ID>`, severity: `critical`, kind: `Allergy`):**
   - Match patient's recorded `allergies` against `ALLERGY_OPTIONS` (12 options: `penicillin`, `nsaid`, `ibuprofen`, `aspirin`, `macrolide`, `statin`, `metformin`, `lisinopril`, `spironolactone`, `clopidogrel`, `warfarin`, `amoxicillin`) and their `blocks` medication IDs.
2. **Duplicate Active Ingredient (`D-001`, severity: `major`, kind: `Duplicate`):**
   - Deduplicate `medIds`, group by `byId[id].ingredient`, and emit `D-001` whenever `list.length > 1` (e.g., `paracetamol` + `dolo` + `crocin`).
3. **Therapeutic Class Duplication (`D-002`, severity: `moderate`, kind: `duplicate-class`):**
   - Monitor **only** `["NSAID", "Statin", "Anticoagulant", "SSRI"]`.
   - Flag `D-002` only when **>1 distinct active ingredient** exists within the same monitored class (so two brands of the same ingredient trigger `D-001`, not `D-002`).
4. **Condition-Based Warnings (`C-101`–`C-104`, severity: `major` / `moderate`, kind: `Condition`):**
   - `C-101`: `hypertension` + `ibuprofen` (`moderate`)
   - `C-102`: `kidney-disease` + `ibuprofen` (`major`)
   - `C-103`: `heart-failure` + `ibuprofen` (`major`)
   - `C-104`: `history-of-ulcer` + `ibuprofen` (`major`)
5. **Pairwise Drug-Drug Interactions (`R-101`–`R-130`+, severity: `major` / `moderate`, kind: `Interaction`):**
   - Match pairs by active `ingredient` (`a` and `b`), preserving `title`, `why`, `next`, `source` URLs, and `pair` label.
6. **Deterministic Ordering & Alert Shape:**
   - Sort alerts by `SEVERITY_ORDER`: `critical (0) < major (1) < moderate (2) < minor (3)`.
   - Preserve alert fields (`key`, `rule`, `kind`, `severity`, `meds`, `title`, `why`, `next`, `source`, `pair`) and ensure `safetyTests.js` (`TC-01`–`TC-05`) continues to pass with 100% precision and 100% recall.
7. **Clinical Disclaimer:**
   - Maintain non-clinical demonstration disclaimers and "prescriber/pharmacist review" messaging.

---

## 8. Phased Implementation Plan

- **Phase 1: Backend Foundation & Database Setup**
  - Initialize `backend/package.json`, Express app, MongoDB/Mongoose connection, `.env.example`, error handler, and health check (`GET /api/health`).
- **Phase 2: Database Models & Seeding**
  - Create Mongoose schemas (`User`, `Patient`, `MedicationCatalog`, `PatientMedication`, `DoseLog`, `SafetyRule`, `NotificationLog`) and an idempotent seed script importing `CATALOG`, rules, and normalized `DEMO_PATIENTS`.
- **Phase 3: Authentication & Patient Profile APIs**
  - Implement `POST /api/auth/register`, `POST /api/auth/login` (bcrypt + JWT), `GET /api/auth/me`, and `GET/PATCH /api/patients/me`.
- **Phase 4: Safety Engine & Catalog APIs**
  - Port `runChecks()` to `backend/src/services/safetyEngine.js` with unit tests matching `safetyTests.js`; expose `/api/catalog` and `POST /api/safety/check`.
- **Phase 5: Medication, Dose History, Adherence & Caregiver APIs**
  - Implement CRUD for `/api/medications`, `/api/doses` (including `check-missed`), `/api/reports/adherence`, and `/api/caregiver`.
- **Phase 6: Frontend Integration (Incremental, Non-Destructive)**
  - Add a thin API client (`frontend/src/utils/api.js`) and Auth context, wire `AuthModal`, `MedicationManager`, `DoseHistory`, `CaregiverManager`, `PatientReports`, and `Dashboard` to the REST API without redesigning any UI.
