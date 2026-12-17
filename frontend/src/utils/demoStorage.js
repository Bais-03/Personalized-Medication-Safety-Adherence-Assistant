
import {
  DEMO_PATIENTS,
  DEFAULT_PATIENT_ID,
} from "../data/demoPatients.js";

// Storage key used by this frontend prototype.
const STORAGE_KEY = "medication_safety_demo_v1";

// Create an independent copy of the original demo data.
const cloneData = (data) => JSON.parse(JSON.stringify(data));

// Generate the next unique ID for medicines or dose records.
const generateId = (items, prefix) => {
  const highestNumber = items.reduce((highest, item) => {
    const number = Number(item.id?.replace(prefix, ""));

    return Number.isFinite(number)
      ? Math.max(highest, number)
      : highest;
  }, 0);

  return `${prefix}${String(highestNumber + 1).padStart(3, "0")}`;
};

// Read data from browser localStorage.
export const loadPatients = () => {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
      const initialData = cloneData(DEMO_PATIENTS);
      savePatients(initialData);
      return initialData;
    }

    const parsedData = JSON.parse(savedData);

    if (!Array.isArray(parsedData)) {
      throw new Error("Invalid patient data format");
    }

    return parsedData;
  } catch (error) {
    console.error("Could not load demo patient data:", error);
    return cloneData(DEMO_PATIENTS);
  }
};

// Save the complete patient list.
export const savePatients = (patients) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    return true;
  } catch (error) {
    console.error("Could not save demo patient data:", error);
    return false;
  }
};

// Find a patient by ID.
export const getStoredPatient = (patientId = DEFAULT_PATIENT_ID) => {
  const patients = loadPatients();

  return patients.find((patient) => patient.id === patientId) || null;
};

// Update general patient information.
export const updatePatient = (patientId, updates) => {
  const patients = loadPatients();

  const index = patients.findIndex(
    (patient) => patient.id === patientId
  );

  if (index === -1) return false;

  patients[index] = {
    ...patients[index],
    ...updates,
  };

  return savePatients(patients);
};

// Add a new medicine to a patient.
export const addMedicine = (patientId, medicine) => {
  const patients = loadPatients();

  const patient = patients.find(
    (item) => item.id === patientId
  );

  if (!patient) return null;

  const newMedicine = {
    ...medicine,
    id: generateId(patient.medicines || [], "M"),
    active: true,
  };

  patient.medicines = [
    ...(patient.medicines || []),
    newMedicine,
  ];

  const saved = savePatients(patients);

  return saved ? newMedicine : null;
};

// Edit an existing medicine.
export const updateMedicine = (
  patientId,
  medicineId,
  updates
) => {
  const patients = loadPatients();

  const patient = patients.find(
    (item) => item.id === patientId
  );

  if (!patient) return false;

  const medicineIndex = patient.medicines.findIndex(
    (medicine) => medicine.id === medicineId
  );

  if (medicineIndex === -1) return false;

  patient.medicines[medicineIndex] = {
    ...patient.medicines[medicineIndex],
    ...updates,
    id: medicineId,
  };

  return savePatients(patients);
};

// Delete a medicine from a patient's schedule.
export const deleteMedicine = (patientId, medicineId) => {
  const patients = loadPatients();

  const patient = patients.find(
    (item) => item.id === patientId
  );

  if (!patient) return false;

  const medicineExists = patient.medicines.some(
    (medicine) => medicine.id === medicineId
  );

  if (!medicineExists) return false;

  patient.medicines = patient.medicines.filter(
    (medicine) => medicine.id !== medicineId
  );

  // Keep historical dose records for reporting.
  return savePatients(patients);
};

// Pause or resume a medicine.
export const toggleMedicineStatus = (patientId, medicineId) => {
  const patient = getStoredPatient(patientId);

  if (!patient) return false;

  const medicine = patient.medicines.find(
    (item) => item.id === medicineId
  );

  if (!medicine) return false;

  return updateMedicine(patientId, medicineId, {
    active: !medicine.active,
  });
};

// Record a dose as taken, missed or pending.
export const recordDose = ({
  patientId,
  medicineId,
  date,
  time,
  status,
}) => {
  const patients = loadPatients();

  const patient = patients.find(
    (item) => item.id === patientId
  );

  if (!patient) return null;

  const validStatuses = ["taken", "missed", "pending"];

  if (!validStatuses.includes(status)) {
    return null;
  }

  const existingIndex = patient.doseLog.findIndex(
    (dose) =>
      dose.medicineId === medicineId &&
      dose.date === date &&
      dose.time === time
  );

  const dose = {
    id:
      existingIndex >= 0
        ? patient.doseLog[existingIndex].id
        : generateId(patient.doseLog, "D"),
    medicineId,
    date,
    time,
    status,
    recordedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    patient.doseLog[existingIndex] = dose;
  } else {
    patient.doseLog.push(dose);
  }

  return savePatients(patients) ? dose : null;
};

// Update caregiver information.
export const updateCaregiver = (patientId, caregiver) => {
  return updatePatient(patientId, {
    caregiver,
  });
};

// Reset all changes and restore original demo data.
export const resetDemoData = () => {
  return savePatients(cloneData(DEMO_PATIENTS));
};

// Get the currently selected default patient.
export const getDefaultPatient = () => {
  return getStoredPatient(DEFAULT_PATIENT_ID);
};
