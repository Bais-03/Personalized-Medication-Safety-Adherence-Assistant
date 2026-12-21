# MediSync Database Models & Relationships

All Mongoose schemas live in `backend/src/models/` and are exported from `backend/src/models/index.js`.

## Entity Relationship Overview

```mermaid
erDiagram
    User ||--o| PatientProfile : "owns (userId)"
    User ||--o{ Caregiver : "acts as (caregiverUserId)"
    User ||--o{ Notification : "receives (recipientId)"
    User ||--o{ AuditLog : "performs (actorId)"

    PatientProfile ||--o{ PatientMedication : "has schedule (patientId)"
    PatientProfile ||--o{ DoseLog : "logs doses (patientId)"
    PatientProfile ||--o{ Caregiver : "invites (patientId)"
    PatientProfile ||--o{ SafetyAlert : "receives alerts (patientId)"
    PatientProfile ||--o{ Notification : "subject of (patientId)"

    Medication ||--o{ PatientMedication : "prescribed as (medicationId)"
    PatientMedication ||--o{ DoseLog : "tracked by (patientMedicationId)"
    PatientMedication }o--o{ SafetyAlert : "referenced in (patientMedicationIds)"
    SafetyRule ||--o{ SafetyAlert : "triggers (safetyRuleId)"
```

---

## Models

### 1. `User` (`users`)
- **Purpose:** Authentication & role-based access control.
- **Fields:** `name`, `email` (unique, lowercase), `passwordHash` (`select: false`, stripped in `toJSON`/`toObject`), `role` (`patient | caregiver | admin`), `accountStatus` (`active | pending | suspended | deactivated`), `emailVerified`, `createdAt`, `updatedAt`.
- **Indexes:** `{ email: 1 }` (unique), `role`, `accountStatus`.
- **Security:** Plaintext passwords and JWTs are never stored. `passwordHash` is excluded from default queries and JSON serialization.

### 2. `PatientProfile` (`patientprofiles`)
- **Purpose:** Patient health profile used by the safety engine and adherence tracker.
- **Fields:** `userId` (ref `User`, unique), `dateOfBirth` (cannot be in future), `gender`, `bloodGroup`, `allergies` (normalized lowercase unique array), `medicalConditions` (normalized lowercase unique array), `emergencyContact` (embedded subdocument: `name`, `relationship`, `phone`, `email`), `timezone`, `timestamps`.
- **Indexes:** `{ userId: 1 }` (unique), `allergies`, `medicalConditions`.

### 3. `Medication` (`medications`)
- **Purpose:** Canonical medication catalog.
- **Fields:** `canonicalId` (unique, lowercase), `brandName`, `genericName`, `activeIngredients` (non-empty lowercase array), `strength`, `availableStrengths`, `dosageForm`, `route`, `therapeuticClasses`, `sourceMetadata` (embedded: `source`, `externalId`, `datasetVersion`, `importedAt`), `reviewStatus` (`pending | reviewed | approved | deprecated`), `timestamps`.
- **Indexes:** `{ canonicalId: 1 }` (unique), `{ genericName: 1, brandName: 1 }`, `activeIngredients`, `therapeuticClasses`, `reviewStatus`.

### 4. `PatientMedication` (`patientmedications`)
- **Purpose:** A patient's active or paused scheduled medication.
- **Fields:** `patientId` (ref `PatientProfile`), `medicationId` (ref `Medication`), `prescribedDosage`, `frequency`, `startDate`, `endDate` (`>= startDate`), `timings` (validated `HH:mm` array), `days` (`Mon`–`Sun`), `foodInstructions`, `prescriber` (embedded: `name`, `specialty`, `clinic`, `contact`), `active` (boolean), `timestamps`.
- **Indexes:** `{ patientId: 1, active: 1 }`, `{ patientId: 1, medicationId: 1 }`.

### 5. `DoseLog` (`doselogs`)
- **Purpose:** Scheduled and confirmed dose adherence records.
- **Fields:** `patientId` (ref `PatientProfile`), `patientMedicationId` (ref `PatientMedication`), `scheduledDate` (`YYYY-MM-DD`), `scheduledTime` (`HH:mm`), `status` (`pending | taken | missed | skipped`), `actualTakenTime` (`Date | null`), `recordedAt`, `timestamps`.
- **Indexes:** Unique compound `{ patientId: 1, patientMedicationId: 1, scheduledDate: 1, scheduledTime: 1 }`; query index `{ patientId: 1, scheduledDate: -1, status: 1 }`.

### 6. `Caregiver` (`caregivers`)
- **Purpose:** Caregiver relationship, sharing permissions, and missed-dose alert preferences.
- **Fields:** `patientId` (ref `PatientProfile`), `caregiverUserId` (ref `User | null`), `name`, `email`, `relationship`, `permissions` (embedded: `shareMedications`, `shareAdherence`, `shareMissedDose`, `shareSafetyAlerts`), `notificationPreferences` (embedded: `enabled`, `notifyAfterMinutes`, `channels`), `invitationStatus` (`pending | accepted | declined | paused | revoked`), `timestamps`.
- **Indexes:** Unique compound `{ patientId: 1, email: 1 }`, `caregiverUserId`, `invitationStatus`.

### 7. `SafetyRule` (`safetyrules`)
- **Purpose:** Deterministic, evidence-backed medication safety rules (no unverified clinical rules should be marked `approved`).
- **Fields:** `ruleId` (unique uppercase), `ruleType` (`interaction | allergy | duplicate-ingredient | therapeutic-duplication | condition`), `involvedIngredients`, `conditions`, `severity` (`critical | major | moderate | minor`), `explanation`, `recommendedNextStep`, `evidenceSources` (embedded array: `label`, `url`), `evidenceStatus` (`verified | provisional | unverified`), `reviewStatus` (`pending | approved | rejected`), `datasetVersion`, `timestamps`.
- **Indexes:** `{ ruleId: 1 }` (unique), `involvedIngredients`, `conditions`, `{ ruleType: 1, reviewStatus: 1, evidenceStatus: 1 }`.

### 8. `SafetyAlert` (`safetyalerts`)
- **Purpose:** Generated safety alerts persisted for a patient.
- **Fields:** `patientId` (ref `PatientProfile`), `patientMedicationIds` (`[ObjectId]` ref `PatientMedication`), `safetyRuleId` (ref `SafetyRule | null`), `matchedRuleCode`, `severity` (`critical | major | moderate | minor`), `explanation`, `status` (`active | acknowledged | resolved | dismissed`), `timestamps`.
- **Indexes:** `{ patientId: 1, status: 1, severity: 1 }`, `{ patientId: 1, matchedRuleCode: 1 }`.

### 9. `Notification` (`notifications`)
- **Purpose:** In-app and email notifications for reminders, missed doses, and caregiver alerts.
- **Fields:** `recipientId` (ref `User`), `patientId` (ref `PatientProfile`), `type` (`dose_reminder | missed_dose | safety_alert | caregiver_invite | refill_reminder | system`), `message`, `deliveryStatus` (`pending | sent | failed | read`), `timestamps`.
- **Indexes:** `{ recipientId: 1, deliveryStatus: 1, createdAt: -1 }`, `{ patientId: 1, createdAt: -1 }`.

### 10. `AuditLog` (`auditlogs`)
- **Purpose:** Immutable audit trail of sensitive actions (without storing secrets or tokens).
- **Fields:** `actorId` (ref `User`), `action`, `resourceType`, `resourceId`, `metadata`, `timestamp`.
- **Indexes:** `{ actorId: 1, timestamp: -1 }`, `{ resourceType: 1, resourceId: 1, timestamp: -1 }`.
