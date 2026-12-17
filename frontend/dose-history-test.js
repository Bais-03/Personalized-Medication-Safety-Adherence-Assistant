(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // src/components/DoseHistory.jsx
  var import_react = __require("react");
  var import_lucide_react = __require("lucide-react");

  // src/data/catalog.js
  var CATALOG = [
    { id: "metformin", name: "Metformin", brand: "Glycomet", ingredient: "metformin", cls: "Antidiabetic", strengths: ["500 mg", "850 mg"] },
    { id: "amlodipine", name: "Amlodipine", brand: "Amlong", ingredient: "amlodipine", cls: "Calcium channel blocker", strengths: ["5 mg", "10 mg"] },
    { id: "atorvastatin", name: "Atorvastatin", brand: "Lipitor", ingredient: "atorvastatin", cls: "Statin", strengths: ["10 mg", "20 mg"] },
    { id: "simvastatin", name: "Simvastatin", brand: "Zocor", ingredient: "simvastatin", cls: "Statin", strengths: ["20 mg", "40 mg"] },
    { id: "lisinopril", name: "Lisinopril", brand: "Listril", ingredient: "lisinopril", cls: "ACE inhibitor", strengths: ["5 mg", "10 mg"] },
    { id: "spironolactone", name: "Spironolactone", brand: "Aldactone", ingredient: "spironolactone", cls: "Diuretic", strengths: ["25 mg"] },
    { id: "warfarin", name: "Warfarin", brand: "Warf", ingredient: "warfarin", cls: "Anticoagulant", strengths: ["2 mg", "5 mg"] },
    { id: "aspirin", name: "Aspirin", brand: "Ecosprin", ingredient: "aspirin", cls: "NSAID / antiplatelet", strengths: ["75 mg", "150 mg"] },
    { id: "clopidogrel", name: "Clopidogrel", brand: "Plavix", ingredient: "clopidogrel", cls: "Antiplatelet", strengths: ["75 mg"] },
    { id: "omeprazole", name: "Omeprazole", brand: "Omez", ingredient: "omeprazole", cls: "Proton pump inhibitor", strengths: ["20 mg"] },
    { id: "amoxicillin", name: "Amoxicillin", brand: "Novamox", ingredient: "amoxicillin", cls: "Penicillin antibiotic", strengths: ["500 mg"] },
    { id: "ibuprofen", name: "Ibuprofen", brand: "Brufen", ingredient: "ibuprofen", cls: "NSAID", strengths: ["200 mg", "400 mg"] },
    { id: "paracetamol", name: "Paracetamol", brand: "Generic", ingredient: "paracetamol", cls: "Analgesic", strengths: ["500 mg", "650 mg"] },
    { id: "dolo", name: "Dolo 650", brand: "Micro Labs", ingredient: "paracetamol", cls: "Analgesic", strengths: ["650 mg"] },
    { id: "crocin", name: "Crocin", brand: "GSK", ingredient: "paracetamol", cls: "Analgesic", strengths: ["500 mg"] }
  ];
  var ALLERGY_OPTIONS = [
    { id: "penicillin", label: "Penicillin", blocks: ["amoxicillin"], why: "Amoxicillin belongs to the penicillin family, so a recorded penicillin allergy is a direct match." },
    { id: "nsaid", label: "NSAIDs", blocks: ["ibuprofen", "aspirin"], why: "Ibuprofen and aspirin are NSAIDs. A recorded NSAID sensitivity can mean rash, wheeze or swelling." }
  ];
  var INTERACTION_RULES = [
    { id: "R-101", a: "warfarin", b: "ibuprofen", severity: "major", title: "Higher bleeding risk", why: "NSAIDs irritate the stomach lining and also affect clotting, which stacks on top of warfarin.", next: "Do not combine without a prescriber. Ask about a non-NSAID pain option." },
    { id: "R-102", a: "warfarin", b: "aspirin", severity: "major", title: "Higher bleeding risk", why: "Both reduce clotting through different routes, so bleeding risk rises more than with either one alone.", next: "Confirm with your doctor that this pairing is intended and monitored." },
    { id: "R-103", a: "aspirin", b: "ibuprofen", severity: "moderate", title: "Reduced aspirin protection, stomach risk", why: "Ibuprofen can block aspirin from reaching its target and adds to stomach irritation.", next: "Ask a pharmacist about timing, or a different pain reliever." },
    { id: "R-104", a: "clopidogrel", b: "omeprazole", severity: "moderate", title: "Clopidogrel may work less well", why: "Omeprazole slows the liver enzyme that activates clopidogrel.", next: "Ask whether a different stomach-protecting medicine suits you better." },
    { id: "R-105", a: "lisinopril", b: "spironolactone", severity: "moderate", title: "Potassium can climb too high", why: "Both medicines make the body hold on to potassium. Together the level can rise.", next: "Usually managed with blood tests. Keep those appointments." },
    { id: "R-106", a: "simvastatin", b: "amlodipine", severity: "moderate", title: "Simvastatin dose cap applies", why: "Amlodipine raises simvastatin levels, increasing the chance of muscle side effects.", next: "Ask your prescriber about the dose limit or an alternative statin." },
    { id: "R-107", a: "lisinopril", b: "ibuprofen", severity: "moderate", title: "Weaker blood-pressure control, kidney strain", why: "NSAIDs can blunt ACE inhibitors and put extra load on the kidneys.", next: "Limit NSAID use and mention it at your next review." },
    { id: "R-108", a: "clopidogrel", b: "aspirin", severity: "moderate", title: "Additive bleeding risk", why: "Two antiplatelets together raise bleeding risk. This is sometimes intentional.", next: "Fine if prescribed together. If not, check with your doctor." },
    { id: "R-109", a: "warfarin", b: "paracetamol", severity: "minor", title: "Regular high doses can shift INR", why: "Frequent paracetamol use can nudge warfarin effect upward over several days.", next: "Occasional use is usually fine. Tell your clinic if you take it daily." }
  ];
  var byId = Object.fromEntries(CATALOG.map((m) => [m.id, m]));
  var RULE_COUNT = INTERACTION_RULES.length + ALLERGY_OPTIONS.length + 1;

  // src/data/demoPatients.js
  var DEMO_PATIENTS = [
    {
      id: "P001",
      name: "Aarav Sharma",
      age: 58,
      gender: "Male",
      bloodGroup: "B+",
      conditions: ["Type 2 Diabetes", "Hypertension"],
      allergies: [],
      caregiver: {
        name: "Neha Sharma",
        relationship: "Daughter",
        email: "neha.demo@example.com",
        phone: "9000000001",
        notificationDelay: 30,
        sharedInformation: ["medications", "doseHistory", "missedDoses"],
        active: true
      },
      medicines: [
        {
          id: "M001",
          medId: "metformin",
          dose: "500 mg",
          frequency: "Twice daily",
          times: ["08:00", "20:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "With food",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        },
        {
          id: "M002",
          medId: "amlodipine",
          dose: "5 mg",
          frequency: "Once daily",
          times: ["09:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Any time",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: [
        {
          id: "D001",
          medicineId: "M001",
          date: "2026-12-16",
          time: "08:00",
          status: "taken",
          recordedAt: "2026-12-16T08:05:00"
        },
        {
          id: "D002",
          medicineId: "M001",
          date: "2026-12-16",
          time: "20:00",
          status: "taken",
          recordedAt: "2026-12-16T20:10:00"
        },
        {
          id: "D003",
          medicineId: "M002",
          date: "2026-12-16",
          time: "09:00",
          status: "missed",
          recordedAt: "2026-12-16T09:45:00"
        }
      ]
    },
    {
      id: "P002",
      name: "Priya Deshmukh",
      age: 46,
      gender: "Female",
      bloodGroup: "O+",
      conditions: ["Hypertension"],
      allergies: [],
      caregiver: null,
      medicines: [
        {
          id: "M003",
          medId: "lisinopril",
          dose: "10 mg",
          frequency: "Once daily",
          times: ["08:30"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Before or after food",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        },
        {
          id: "M004",
          medId: "atorvastatin",
          dose: "10 mg",
          frequency: "Once daily",
          times: ["21:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Any time",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: []
    },
    {
      id: "P003",
      name: "Rohan Patil",
      age: 67,
      gender: "Male",
      bloodGroup: "A+",
      conditions: ["Heart condition", "Hypertension"],
      allergies: [],
      caregiver: {
        name: "Sonal Patil",
        relationship: "Wife",
        email: "sonal.demo@example.com",
        phone: "9000000002",
        notificationDelay: 15,
        sharedInformation: ["medications", "doseHistory", "missedDoses"],
        active: true
      },
      medicines: [
        {
          id: "M005",
          medId: "warfarin",
          dose: "2 mg",
          frequency: "Once daily",
          times: ["19:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "As directed",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        },
        {
          id: "M006",
          medId: "omeprazole",
          dose: "20 mg",
          frequency: "Once daily",
          times: ["07:30"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Before breakfast",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: []
    },
    {
      id: "P004",
      name: "Ananya Kulkarni",
      age: 34,
      gender: "Female",
      bloodGroup: "AB+",
      conditions: ["None recorded"],
      allergies: ["penicillin"],
      caregiver: null,
      medicines: [
        {
          id: "M007",
          medId: "paracetamol",
          dose: "500 mg",
          frequency: "As needed",
          times: ["12:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "After food",
          startDate: "2026-12-10",
          endDate: null,
          active: true,
          notes: "Demo schedule only"
        }
      ],
      doseLog: []
    },
    {
      id: "P005",
      name: "Vikram Joshi",
      age: 72,
      gender: "Male",
      bloodGroup: "O-",
      conditions: ["Type 2 Diabetes", "Kidney disease"],
      allergies: [],
      caregiver: {
        name: "Amit Joshi",
        relationship: "Son",
        email: "amit.demo@example.com",
        phone: "9000000003",
        notificationDelay: 30,
        sharedInformation: ["medications", "missedDoses"],
        active: true
      },
      medicines: [
        {
          id: "M008",
          medId: "metformin",
          dose: "500 mg",
          frequency: "Once daily",
          times: ["08:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "With breakfast",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo data; not a treatment recommendation"
        }
      ],
      doseLog: []
    },
    {
      id: "P006",
      name: "Meera Iyer",
      age: 53,
      gender: "Female",
      bloodGroup: "B-",
      conditions: ["High cholesterol"],
      allergies: ["nsaid"],
      caregiver: null,
      medicines: [
        {
          id: "M009",
          medId: "atorvastatin",
          dose: "20 mg",
          frequency: "Once daily",
          times: ["21:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Any time",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: []
    },
    {
      id: "P007",
      name: "Kabir Khan",
      age: 41,
      gender: "Male",
      bloodGroup: "A-",
      conditions: ["None recorded"],
      allergies: [],
      caregiver: {
        name: "Sara Khan",
        relationship: "Sister",
        email: "sara.demo@example.com",
        phone: "9000000004",
        notificationDelay: 60,
        sharedInformation: ["medications"],
        active: true
      },
      medicines: [
        {
          id: "M010",
          medId: "omeprazole",
          dose: "20 mg",
          frequency: "Once daily",
          times: ["07:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Before breakfast",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: []
    },
    {
      id: "P008",
      name: "Sana Fernandes",
      age: 61,
      gender: "Female",
      bloodGroup: "AB-",
      conditions: ["Hypertension", "High cholesterol"],
      allergies: [],
      caregiver: null,
      medicines: [
        {
          id: "M011",
          medId: "amlodipine",
          dose: "5 mg",
          frequency: "Once daily",
          times: ["09:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Any time",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        },
        {
          id: "M012",
          medId: "simvastatin",
          dose: "20 mg",
          frequency: "Once daily",
          times: ["21:00"],
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          foodInstruction: "Evening",
          startDate: "2026-12-01",
          endDate: null,
          active: true,
          notes: "Demo schedule"
        }
      ],
      doseLog: []
    }
  ];
  var DEFAULT_PATIENT_ID = "P001";

  // src/utils/demoStorage.js
  var STORAGE_KEY = "medication_safety_demo_v1";
  var cloneData = (data) => JSON.parse(JSON.stringify(data));
  var generateId = (items, prefix) => {
    const highestNumber = items.reduce((highest, item) => {
      const number = Number(item.id?.replace(prefix, ""));
      return Number.isFinite(number) ? Math.max(highest, number) : highest;
    }, 0);
    return `${prefix}${String(highestNumber + 1).padStart(3, "0")}`;
  };
  var loadPatients = () => {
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
  var savePatients = (patients) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
      return true;
    } catch (error) {
      console.error("Could not save demo patient data:", error);
      return false;
    }
  };
  var getStoredPatient = (patientId = DEFAULT_PATIENT_ID) => {
    const patients = loadPatients();
    return patients.find((patient) => patient.id === patientId) || null;
  };
  var recordDose = ({
    patientId,
    medicineId,
    date,
    time,
    status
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
      (dose2) => dose2.medicineId === medicineId && dose2.date === date && dose2.time === time
    );
    const dose = {
      id: existingIndex >= 0 ? patient.doseLog[existingIndex].id : generateId(patient.doseLog, "D"),
      medicineId,
      date,
      time,
      status,
      recordedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (existingIndex >= 0) {
      patient.doseLog[existingIndex] = dose;
    } else {
      patient.doseLog.push(dose);
    }
    return savePatients(patients) ? dose : null;
  };

  // src/components/DoseHistory.jsx
  var getLocalDate = () => {
    const date = /* @__PURE__ */ new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  var getDayName = (dateString) => {
    const date = /* @__PURE__ */ new Date(`${dateString}T12:00:00`);
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];
  };
  var formatTime = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
  };
  var getMedicineName = (medId) => {
    const medicine = CATALOG.find((item) => item.id === medId);
    return medicine?.name || medId;
  };
  function DoseHistory({ patientId = "P-001" }) {
    const [patient, setPatient] = (0, import_react.useState)(null);
    const [selectedDate, setSelectedDate] = (0, import_react.useState)(getLocalDate());
    const [notice, setNotice] = (0, import_react.useState)("");
    const [checking, setChecking] = (0, import_react.useState)(false);
    const refreshPatient = () => {
      setPatient(getStoredPatient(patientId));
    };
    (0, import_react.useEffect)(() => {
      refreshPatient();
    }, [patientId]);
    const scheduledDoses = (0, import_react.useMemo)(() => {
      if (!patient) return [];
      const selectedDay = getDayName(selectedDate);
      const log = patient.doseLog || [];
      return (patient.medicines || []).filter(
        (medicine) => !medicine.paused && (medicine.days || []).includes(selectedDay)
      ).map((medicine) => {
        const existingLog = log.find(
          (entry) => entry.medicineId === medicine.id && entry.date === selectedDate && entry.scheduledTime === medicine.time
        );
        return {
          medicineId: medicine.id,
          medId: medicine.medId,
          name: getMedicineName(medicine.medId),
          dose: medicine.dose,
          time: medicine.time,
          foodNote: medicine.foodNote,
          status: existingLog?.status || "pending",
          confirmedAt: existingLog?.confirmedAt || null
        };
      }).sort((a, b) => a.time.localeCompare(b.time));
    }, [patient, selectedDate]);
    const historyEntries = (0, import_react.useMemo)(() => {
      if (!patient) return [];
      return (patient.doseLog || []).filter((entry) => entry.date === selectedDate).map((entry) => {
        const medicine = (patient.medicines || []).find(
          (item) => item.id === entry.medicineId
        );
        return {
          ...entry,
          name: medicine ? getMedicineName(medicine.medId) : "Deleted medicine",
          dose: medicine?.dose || ""
        };
      }).sort(
        (a, b) => b.scheduledTime.localeCompare(a.scheduledTime)
      );
    }, [patient, selectedDate]);
    const takenCount = scheduledDoses.filter(
      (dose) => dose.status === "taken"
    ).length;
    const missedCount = scheduledDoses.filter(
      (dose) => dose.status === "missed"
    ).length;
    const pendingCount = scheduledDoses.filter(
      (dose) => dose.status === "pending"
    ).length;
    const adherence = scheduledDoses.length > 0 ? Math.round(
      takenCount / scheduledDoses.length * 100
    ) : 0;
    const saveDose = (dose, status) => {
      const success = recordDose(
        patientId,
        dose.medicineId,
        selectedDate,
        dose.time,
        status
      );
      if (!success) {
        setNotice("Could not save the dose record. Please try again.");
        return;
      }
      refreshPatient();
      setNotice(
        status === "taken" ? `${dose.name} recorded as taken.` : `${dose.name} recorded as missed. A follow-up reminder is simulated.`
      );
    };
    const checkMissedDoses = () => {
      if (!patient) return;
      setChecking(true);
      const now = /* @__PURE__ */ new Date();
      const today = getLocalDate();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      let newlyMissed = 0;
      scheduledDoses.forEach((dose) => {
        const isPastDate = selectedDate < today;
        const isPastTime = selectedDate === today && dose.time <= currentTime;
        if (dose.status === "pending" && (isPastDate || isPastTime)) {
          const success = recordDose(
            patientId,
            dose.medicineId,
            selectedDate,
            dose.time,
            "missed"
          );
          if (success) newlyMissed += 1;
        }
      });
      refreshPatient();
      setChecking(false);
      setNotice(
        newlyMissed > 0 ? `${newlyMissed} unconfirmed dose(s) marked as missed. Follow-up reminders are simulated in this demo.` : "No overdue unconfirmed doses found for this date."
      );
    };
    if (!patient) {
      return /* @__PURE__ */ React.createElement("section", { className: "dh-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 28 }), /* @__PURE__ */ React.createElement("h3", null, "Patient not found"), /* @__PURE__ */ React.createElement("p", null, "Please select a valid demo patient."));
    }
    return /* @__PURE__ */ React.createElement("section", { className: "dh-container" }, /* @__PURE__ */ React.createElement("div", { className: "dh-header" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "dh-eyebrow" }, "ADHERENCE TRACKING"), /* @__PURE__ */ React.createElement("h2", null, "Dose History"), /* @__PURE__ */ React.createElement("p", null, "Review scheduled doses and track medication adherence for ", /* @__PURE__ */ React.createElement("strong", null, patient.name), ".")), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "dh-check-btn",
        onClick: checkMissedDoses,
        disabled: checking
      },
      /* @__PURE__ */ React.createElement(import_lucide_react.RefreshCw, { size: 17 }),
      checking ? "Checking..." : "Check missed doses"
    )), notice && /* @__PURE__ */ React.createElement("div", { className: "dh-notice", role: "status" }, /* @__PURE__ */ React.createElement(import_lucide_react.Bell, { size: 17 }), /* @__PURE__ */ React.createElement("span", null, notice), /* @__PURE__ */ React.createElement("button", { onClick: () => setNotice("") }, "Dismiss")), /* @__PURE__ */ React.createElement("div", { className: "dh-date-card" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(import_lucide_react.CalendarDays, { size: 20 }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Select date"), /* @__PURE__ */ React.createElement("span", null, "View the schedule for a particular day"))), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        value: selectedDate,
        onChange: (event) => {
          setSelectedDate(event.target.value);
          setNotice("");
        }
      }
    )), /* @__PURE__ */ React.createElement("div", { className: "dh-stats" }, /* @__PURE__ */ React.createElement("div", { className: "dh-stat taken" }, /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 21 }), /* @__PURE__ */ React.createElement("span", null, "Taken"), /* @__PURE__ */ React.createElement("strong", null, takenCount)), /* @__PURE__ */ React.createElement("div", { className: "dh-stat missed" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 21 }), /* @__PURE__ */ React.createElement("span", null, "Missed"), /* @__PURE__ */ React.createElement("strong", null, missedCount)), /* @__PURE__ */ React.createElement("div", { className: "dh-stat pending" }, /* @__PURE__ */ React.createElement(import_lucide_react.Clock, { size: 21 }), /* @__PURE__ */ React.createElement("span", null, "Pending"), /* @__PURE__ */ React.createElement("strong", null, pendingCount)), /* @__PURE__ */ React.createElement("div", { className: "dh-stat adherence" }, /* @__PURE__ */ React.createElement(import_lucide_react.History, { size: 21 }), /* @__PURE__ */ React.createElement("span", null, "Adherence"), /* @__PURE__ */ React.createElement("strong", null, adherence, "%"))), /* @__PURE__ */ React.createElement("div", { className: "dh-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Daily dose schedule"), /* @__PURE__ */ React.createElement("p", null, scheduledDoses.length, " scheduled dose(s) for this date"))), /* @__PURE__ */ React.createElement("div", { className: "dh-dose-list" }, scheduledDoses.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "dh-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.Pill, { size: 30 }), /* @__PURE__ */ React.createElement("h3", null, "No scheduled doses"), /* @__PURE__ */ React.createElement("p", null, "There are no active medicines scheduled for this day.")) : scheduledDoses.map((dose) => /* @__PURE__ */ React.createElement(
      "article",
      {
        className: `dh-dose-card ${dose.status}`,
        key: `${dose.medicineId}-${dose.time}`
      },
      /* @__PURE__ */ React.createElement("div", { className: "dh-dose-time" }, /* @__PURE__ */ React.createElement(import_lucide_react.Clock, { size: 17 }), /* @__PURE__ */ React.createElement("strong", null, formatTime(dose.time))),
      /* @__PURE__ */ React.createElement("div", { className: "dh-dose-info" }, /* @__PURE__ */ React.createElement("h4", null, dose.name), /* @__PURE__ */ React.createElement("p", null, dose.dose), dose.foodNote && /* @__PURE__ */ React.createElement("span", null, dose.foodNote), dose.confirmedAt && /* @__PURE__ */ React.createElement("small", null, "Confirmed at ", formatTime(dose.confirmedAt))),
      /* @__PURE__ */ React.createElement("div", { className: "dh-dose-actions" }, /* @__PURE__ */ React.createElement("span", { className: `dh-status ${dose.status}` }, dose.status.charAt(0).toUpperCase() + dose.status.slice(1)), dose.status !== "taken" && /* @__PURE__ */ React.createElement(
        "button",
        {
          className: "dh-taken-btn",
          onClick: () => saveDose(dose, "taken")
        },
        /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 15 }),
        "Mark taken"
      ), dose.status !== "missed" && /* @__PURE__ */ React.createElement(
        "button",
        {
          className: "dh-missed-btn",
          onClick: () => saveDose(dose, "missed")
        },
        "Mark missed"
      ))
    ))), /* @__PURE__ */ React.createElement("div", { className: "dh-section-heading dh-history-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Recorded dose history"), /* @__PURE__ */ React.createElement("p", null, "Saved entries for ", selectedDate))), /* @__PURE__ */ React.createElement("div", { className: "dh-history-list" }, historyEntries.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "dh-no-history" }, "No dose records saved for this date.") : historyEntries.map((entry) => /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "dh-history-row",
        key: entry.id
      },
      /* @__PURE__ */ React.createElement("div", { className: `dh-history-icon ${entry.status}` }, entry.status === "taken" ? /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 18 }) : entry.status === "missed" ? /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 18 }) : /* @__PURE__ */ React.createElement(import_lucide_react.Clock, { size: 18 })),
      /* @__PURE__ */ React.createElement("div", { className: "dh-history-info" }, /* @__PURE__ */ React.createElement("strong", null, entry.name), /* @__PURE__ */ React.createElement("span", null, entry.dose, " \xB7 ", formatTime(entry.scheduledTime))),
      /* @__PURE__ */ React.createElement("span", { className: `dh-status ${entry.status}` }, entry.status)
    ))), /* @__PURE__ */ React.createElement("p", { className: "dh-disclaimer" }, "Demo behavior: missed-dose detection runs when you select \u201CCheck missed doses\u201D. Follow-up reminders are simulated; no real notifications are sent."));
  }
})();
