(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // src/components/PatientReports.jsx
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

  // src/components/PatientReports.jsx
  var getLocalDate = () => {
    const date = /* @__PURE__ */ new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  var getMedicineName = (medId) => {
    const medicine = CATALOG.find((item) => item.id === medId);
    return medicine?.name || medId || "Unknown medicine";
  };
  var formatDate = (dateString) => {
    if (!dateString) return "Not available";
    return (/* @__PURE__ */ new Date(`${dateString}T12:00:00`)).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }
    );
  };
  var formatTime = (time) => {
    if (!time) return "\u2014";
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
  };
  function PatientReports({ patientId = "P-001" }) {
    const [patient, setPatient] = (0, import_react.useState)(null);
    const [startDate, setStartDate] = (0, import_react.useState)(getLocalDate());
    const [endDate, setEndDate] = (0, import_react.useState)(getLocalDate());
    const [notice, setNotice] = (0, import_react.useState)("");
    const refreshPatient = () => {
      setPatient(getStoredPatient(patientId));
    };
    (0, import_react.useEffect)(() => {
      refreshPatient();
    }, [patientId]);
    const filteredLogs = (0, import_react.useMemo)(() => {
      if (!patient) return [];
      return (patient.doseLog || []).filter((entry) => {
        return entry.date >= startDate && entry.date <= endDate;
      });
    }, [patient, startDate, endDate]);
    const takenCount = filteredLogs.filter(
      (entry) => entry.status === "taken"
    ).length;
    const missedCount = filteredLogs.filter(
      (entry) => entry.status === "missed"
    ).length;
    const pendingCount = filteredLogs.filter(
      (entry) => entry.status === "pending"
    ).length;
    const totalRecorded = filteredLogs.length;
    const completedCount = takenCount + missedCount;
    const adherence = completedCount > 0 ? Math.round(takenCount / completedCount * 100) : 0;
    const medicineSummary = (0, import_react.useMemo)(() => {
      if (!patient) return [];
      const summary = {};
      filteredLogs.forEach((entry) => {
        const medicine = (patient.medicines || []).find(
          (item) => item.id === entry.medicineId
        );
        const medId = medicine?.medId || entry.medicineId;
        if (!summary[medId]) {
          summary[medId] = {
            medId,
            name: getMedicineName(medId),
            taken: 0,
            missed: 0,
            pending: 0
          };
        }
        if (entry.status === "taken") {
          summary[medId].taken += 1;
        } else if (entry.status === "missed") {
          summary[medId].missed += 1;
        } else {
          summary[medId].pending += 1;
        }
      });
      return Object.values(summary);
    }, [patient, filteredLogs]);
    const recentLogs = [...filteredLogs].sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return b.scheduledTime.localeCompare(a.scheduledTime);
    });
    const handlePrint = () => {
      setNotice("Opening the print dialog. Choose Save as PDF to export.");
      window.print();
    };
    if (!patient) {
      return /* @__PURE__ */ React.createElement("section", { className: "pr-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 28 }), /* @__PURE__ */ React.createElement("h3", null, "Patient not found"), /* @__PURE__ */ React.createElement("p", null, "Please select a valid demo patient."));
    }
    return /* @__PURE__ */ React.createElement("section", { className: "pr-container" }, /* @__PURE__ */ React.createElement("div", { className: "pr-header" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "pr-eyebrow" }, "PATIENT ANALYTICS"), /* @__PURE__ */ React.createElement("h2", null, "Medication Reports"), /* @__PURE__ */ React.createElement("p", null, "Review medication adherence and dose history for", " ", /* @__PURE__ */ React.createElement("strong", null, patient.name), ".")), /* @__PURE__ */ React.createElement("button", { className: "pr-export-btn", onClick: handlePrint }, /* @__PURE__ */ React.createElement(import_lucide_react.Printer, { size: 18 }), "Print / Save PDF")), notice && /* @__PURE__ */ React.createElement("div", { className: "pr-notice", role: "status" }, /* @__PURE__ */ React.createElement(import_lucide_react.FileText, { size: 17 }), notice, /* @__PURE__ */ React.createElement("button", { onClick: () => setNotice("") }, "Dismiss")), /* @__PURE__ */ React.createElement("div", { className: "pr-patient-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-patient-icon" }, /* @__PURE__ */ React.createElement(import_lucide_react.Pill, { size: 23 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, patient.name), /* @__PURE__ */ React.createElement("span", null, "Patient ID: ", patient.id, " \xB7 Age: ", patient.age)), /* @__PURE__ */ React.createElement("span", { className: "pr-demo-label" }, "Synthetic demo data")), /* @__PURE__ */ React.createElement("div", { className: "pr-filter-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-filter-title" }, /* @__PURE__ */ React.createElement(import_lucide_react.CalendarDays, { size: 19 }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Report period"), /* @__PURE__ */ React.createElement("span", null, "Select the date range for the report."))), /* @__PURE__ */ React.createElement("div", { className: "pr-date-inputs" }, /* @__PURE__ */ React.createElement("label", null, "From", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        value: startDate,
        max: endDate,
        onChange: (event) => setStartDate(event.target.value)
      }
    )), /* @__PURE__ */ React.createElement("label", null, "To", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        value: endDate,
        min: startDate,
        onChange: (event) => setEndDate(event.target.value)
      }
    )))), /* @__PURE__ */ React.createElement("div", { className: "pr-stats" }, /* @__PURE__ */ React.createElement("div", { className: "pr-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-stat-icon blue" }, /* @__PURE__ */ React.createElement(import_lucide_react.FileText, { size: 21 })), /* @__PURE__ */ React.createElement("span", null, "Total records"), /* @__PURE__ */ React.createElement("strong", null, totalRecorded)), /* @__PURE__ */ React.createElement("div", { className: "pr-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-stat-icon green" }, /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 21 })), /* @__PURE__ */ React.createElement("span", null, "Taken doses"), /* @__PURE__ */ React.createElement("strong", null, takenCount)), /* @__PURE__ */ React.createElement("div", { className: "pr-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-stat-icon red" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 21 })), /* @__PURE__ */ React.createElement("span", null, "Missed doses"), /* @__PURE__ */ React.createElement("strong", null, missedCount)), /* @__PURE__ */ React.createElement("div", { className: "pr-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-stat-icon amber" }, /* @__PURE__ */ React.createElement(import_lucide_react.Clock, { size: 21 })), /* @__PURE__ */ React.createElement("span", null, "Pending records"), /* @__PURE__ */ React.createElement("strong", null, pendingCount))), /* @__PURE__ */ React.createElement("div", { className: "pr-adherence-card" }, /* @__PURE__ */ React.createElement("div", { className: "pr-adherence-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "pr-eyebrow" }, "ADHERENCE SUMMARY"), /* @__PURE__ */ React.createElement("h3", null, "Medication adherence")), /* @__PURE__ */ React.createElement("div", { className: "pr-adherence-value" }, adherence, "%")), /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "pr-progress-track",
        role: "progressbar",
        "aria-label": "Medication adherence",
        "aria-valuenow": adherence,
        "aria-valuemin": 0,
        "aria-valuemax": 100
      },
      /* @__PURE__ */ React.createElement(
        "div",
        {
          className: "pr-progress-fill",
          style: { width: `${adherence}%` }
        }
      )
    ), /* @__PURE__ */ React.createElement("p", null, completedCount === 0 ? "No completed dose records are available for this period." : `${takenCount} taken out of ${completedCount} completed dose records.`), /* @__PURE__ */ React.createElement("div", { className: "pr-formula" }, "Adherence = Taken \xF7 (Taken + Missed) \xD7 100")), /* @__PURE__ */ React.createElement("div", { className: "pr-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Medicine-wise summary"), /* @__PURE__ */ React.createElement("p", null, "Recorded doses grouped by medicine."))), /* @__PURE__ */ React.createElement("div", { className: "pr-table-wrapper" }, medicineSummary.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "pr-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.Pill, { size: 30 }), /* @__PURE__ */ React.createElement("p", null, "No medicine records found for this period.")) : /* @__PURE__ */ React.createElement("table", { className: "pr-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Medicine"), /* @__PURE__ */ React.createElement("th", null, "Taken"), /* @__PURE__ */ React.createElement("th", null, "Missed"), /* @__PURE__ */ React.createElement("th", null, "Pending"))), /* @__PURE__ */ React.createElement("tbody", null, medicineSummary.map((item) => /* @__PURE__ */ React.createElement("tr", { key: item.medId }, /* @__PURE__ */ React.createElement("td", null, item.name), /* @__PURE__ */ React.createElement("td", { className: "pr-taken-cell" }, item.taken), /* @__PURE__ */ React.createElement("td", { className: "pr-missed-cell" }, item.missed), /* @__PURE__ */ React.createElement("td", null, item.pending)))))), /* @__PURE__ */ React.createElement("div", { className: "pr-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Recent dose records"), /* @__PURE__ */ React.createElement("p", null, "Individual records within the selected period."))), /* @__PURE__ */ React.createElement("div", { className: "pr-history-list" }, recentLogs.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "pr-empty" }, /* @__PURE__ */ React.createElement(HistoryIcon, null), /* @__PURE__ */ React.createElement("p", null, "No dose history available for this period.")) : recentLogs.slice(0, 15).map((entry) => {
      const medicine = (patient.medicines || []).find(
        (item) => item.id === entry.medicineId
      );
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          className: "pr-history-row",
          key: entry.id
        },
        /* @__PURE__ */ React.createElement("div", { className: `pr-history-icon ${entry.status}` }, entry.status === "taken" ? /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 18 }) : entry.status === "missed" ? /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 18 }) : /* @__PURE__ */ React.createElement(import_lucide_react.Clock, { size: 18 })),
        /* @__PURE__ */ React.createElement("div", { className: "pr-history-info" }, /* @__PURE__ */ React.createElement("strong", null, getMedicineName(medicine?.medId || entry.medicineId)), /* @__PURE__ */ React.createElement("span", null, formatDate(entry.date), " \xB7", " ", formatTime(entry.scheduledTime))),
        /* @__PURE__ */ React.createElement("span", { className: `pr-status ${entry.status}` }, entry.status)
      );
    })), /* @__PURE__ */ React.createElement("div", { className: "pr-disclaimer" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 17 }), /* @__PURE__ */ React.createElement("p", null, "This report is generated from synthetic demonstration data. It is intended to support medication tracking and discussion with qualified healthcare professionals. It is not a medical diagnosis or a substitute for professional advice.")));
  }
  function HistoryIcon() {
    return /* @__PURE__ */ React.createElement(import_lucide_react.TrendingUp, { size: 30 });
  }
})();
