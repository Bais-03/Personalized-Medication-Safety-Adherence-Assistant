(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // src/components/CaregiverManager.jsx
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
  var updatePatient = (patientId, updates) => {
    const patients = loadPatients();
    const index = patients.findIndex(
      (patient) => patient.id === patientId
    );
    if (index === -1) return false;
    patients[index] = {
      ...patients[index],
      ...updates
    };
    return savePatients(patients);
  };
  var updateCaregiver = (patientId, caregiver) => {
    return updatePatient(patientId, {
      caregiver
    });
  };

  // src/components/CaregiverManager.jsx
  var DEFAULT_CAREGIVER = {
    name: "",
    relation: "",
    email: "",
    enabled: false,
    notifyAfterMinutes: 30,
    shareAdherence: true,
    shareMissedDose: true
  };
  function CaregiverManager({ patientId = "P-001" }) {
    const [patient, setPatient] = (0, import_react.useState)(null);
    const [form, setForm] = (0, import_react.useState)(DEFAULT_CAREGIVER);
    const [notice, setNotice] = (0, import_react.useState)("");
    const [noticeType, setNoticeType] = (0, import_react.useState)("success");
    const [showInvite, setShowInvite] = (0, import_react.useState)(false);
    const [showCaregiverView, setShowCaregiverView] = (0, import_react.useState)(false);
    const refreshPatient = () => {
      const currentPatient = getStoredPatient(patientId);
      setPatient(currentPatient);
      setForm(
        currentPatient?.caregiver ? { ...currentPatient.caregiver } : { ...DEFAULT_CAREGIVER }
      );
    };
    (0, import_react.useEffect)(() => {
      refreshPatient();
    }, [patientId]);
    const doseLog = patient?.doseLog || [];
    const missedDoses = (0, import_react.useMemo)(
      () => doseLog.filter((entry) => entry.status === "missed"),
      [doseLog]
    );
    const takenDoses = (0, import_react.useMemo)(
      () => doseLog.filter((entry) => entry.status === "taken"),
      [doseLog]
    );
    const adherencePercentage = doseLog.length > 0 ? Math.round(takenDoses.length / doseLog.length * 100) : 0;
    const updateField = (field, value) => {
      setForm((previous) => ({
        ...previous,
        [field]: value
      }));
    };
    const saveCaregiver = (event) => {
      event.preventDefault();
      if (!form.name.trim() || !form.email.trim() || !form.relation) {
        setNoticeType("error");
        setNotice("Please complete the caregiver name, email and relation.");
        return;
      }
      const success = updateCaregiver(patientId, {
        ...form,
        name: form.name.trim(),
        email: form.email.trim()
      });
      if (!success) {
        setNoticeType("error");
        setNotice("Unable to save caregiver details. Please try again.");
        return;
      }
      refreshPatient();
      setShowInvite(false);
      setNoticeType("success");
      setNotice("Caregiver details saved. The invitation is simulated only.");
    };
    const removeCaregiver = () => {
      const confirmed = window.confirm(
        "Remove this caregiver from the demo patient?"
      );
      if (!confirmed) return;
      const success = updateCaregiver(patientId, null);
      if (success) {
        refreshPatient();
        setNoticeType("success");
        setNotice("Caregiver removed from this demo patient.");
      } else {
        setNoticeType("error");
        setNotice("Could not remove caregiver.");
      }
    };
    const toggleCaregiverAccess = () => {
      const updated = {
        ...form,
        enabled: !form.enabled
      };
      const success = updateCaregiver(patientId, updated);
      if (success) {
        refreshPatient();
        setNoticeType("success");
        setNotice(
          updated.enabled ? "Caregiver access enabled in the demo." : "Caregiver access paused in the demo."
        );
      } else {
        setNoticeType("error");
        setNotice("Could not update caregiver access.");
      }
    };
    if (!patient) {
      return /* @__PURE__ */ React.createElement("section", { className: "cg-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 28 }), /* @__PURE__ */ React.createElement("h3", null, "Patient not found"), /* @__PURE__ */ React.createElement("p", null, "Please select a valid demo patient."));
    }
    const caregiver = patient.caregiver;
    return /* @__PURE__ */ React.createElement("section", { className: "cg-container" }, /* @__PURE__ */ React.createElement("div", { className: "cg-header" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "cg-eyebrow" }, "FAMILY SUPPORT"), /* @__PURE__ */ React.createElement("h2", null, "Caregiver Support"), /* @__PURE__ */ React.createElement("p", null, "Manage shared medication updates and caregiver access for", " ", /* @__PURE__ */ React.createElement("strong", null, patient.name), ".")), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-primary-btn",
        onClick: () => {
          setForm(
            caregiver ? { ...caregiver } : { ...DEFAULT_CAREGIVER }
          );
          setShowInvite(true);
        }
      },
      /* @__PURE__ */ React.createElement(import_lucide_react.UserPlus, { size: 18 }),
      caregiver ? "Edit caregiver" : "Invite caregiver"
    )), notice && /* @__PURE__ */ React.createElement("div", { className: `cg-notice ${noticeType}`, role: "status" }, noticeType === "success" ? /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 18 }) : /* @__PURE__ */ React.createElement(import_lucide_react.AlertTriangle, { size: 18 }), /* @__PURE__ */ React.createElement("span", null, notice), /* @__PURE__ */ React.createElement("button", { onClick: () => setNotice("") }, "Dismiss")), /* @__PURE__ */ React.createElement("div", { className: "cg-overview" }, /* @__PURE__ */ React.createElement("div", { className: "cg-overview-icon" }, /* @__PURE__ */ React.createElement(import_lucide_react.Users, { size: 24 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, caregiver ? "Caregiver configured" : "No caregiver added"), /* @__PURE__ */ React.createElement("p", null, caregiver ? "A caregiver profile is linked to this demo patient." : "Add a trusted person to demonstrate caregiver support.")), /* @__PURE__ */ React.createElement("span", { className: `cg-access ${caregiver?.enabled ? "enabled" : ""}` }, caregiver?.enabled ? "Access enabled" : "No active access")), caregiver ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "cg-profile-card" }, /* @__PURE__ */ React.createElement("div", { className: "cg-profile-top" }, /* @__PURE__ */ React.createElement("div", { className: "cg-avatar" }, /* @__PURE__ */ React.createElement(import_lucide_react.UserRound, { size: 27 })), /* @__PURE__ */ React.createElement("div", { className: "cg-profile-details" }, /* @__PURE__ */ React.createElement("h3", null, caregiver.name), /* @__PURE__ */ React.createElement("p", null, caregiver.relation), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(import_lucide_react.Mail, { size: 14 }), caregiver.email)), /* @__PURE__ */ React.createElement("span", { className: `cg-status ${caregiver.enabled ? "on" : "off"}` }, caregiver.enabled ? "Enabled" : "Paused")), /* @__PURE__ */ React.createElement("div", { className: "cg-profile-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-secondary-btn",
        onClick: toggleCaregiverAccess
      },
      caregiver.enabled ? "Pause access" : "Enable access"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-danger-btn",
        onClick: removeCaregiver
      },
      "Remove caregiver"
    ))), /* @__PURE__ */ React.createElement("div", { className: "cg-settings-card" }, /* @__PURE__ */ React.createElement("div", { className: "cg-section-title" }, /* @__PURE__ */ React.createElement(import_lucide_react.Settings, { size: 19 }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Sharing preferences"), /* @__PURE__ */ React.createElement("p", null, "Choose what the caregiver can see in this demo."))), /* @__PURE__ */ React.createElement("div", { className: "cg-setting-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Adherence summary"), /* @__PURE__ */ React.createElement("p", null, "Share the patient's taken-dose and adherence summary.")), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: form.shareAdherence,
        onChange: (event) => updateField("shareAdherence", event.target.checked),
        "aria-label": "Share adherence summary"
      }
    )), /* @__PURE__ */ React.createElement("div", { className: "cg-setting-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Missed-dose updates"), /* @__PURE__ */ React.createElement("p", null, "Share missed-dose records with the caregiver.")), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: form.shareMissedDose,
        onChange: (event) => updateField("shareMissedDose", event.target.checked),
        "aria-label": "Share missed-dose updates"
      }
    )), /* @__PURE__ */ React.createElement("div", { className: "cg-setting-row cg-delay-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Notify after"), /* @__PURE__ */ React.createElement("p", null, "Simulated delay before a caregiver alert.")), /* @__PURE__ */ React.createElement(
      "select",
      {
        value: form.notifyAfterMinutes,
        onChange: (event) => updateField(
          "notifyAfterMinutes",
          Number(event.target.value)
        )
      },
      /* @__PURE__ */ React.createElement("option", { value: 5 }, "5 minutes"),
      /* @__PURE__ */ React.createElement("option", { value: 15 }, "15 minutes"),
      /* @__PURE__ */ React.createElement("option", { value: 30 }, "30 minutes"),
      /* @__PURE__ */ React.createElement("option", { value: 60 }, "1 hour"),
      /* @__PURE__ */ React.createElement("option", { value: 120 }, "2 hours")
    )), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-primary-btn cg-save-btn",
        onClick: () => {
          const success = updateCaregiver(patientId, form);
          if (success) {
            refreshPatient();
            setNoticeType("success");
            setNotice("Caregiver sharing preferences saved.");
          } else {
            setNoticeType("error");
            setNotice("Could not save sharing preferences.");
          }
        }
      },
      /* @__PURE__ */ React.createElement(import_lucide_react.CheckCircle2, { size: 17 }),
      "Save preferences"
    )), /* @__PURE__ */ React.createElement("div", { className: "cg-preview-card" }, /* @__PURE__ */ React.createElement("div", { className: "cg-section-title" }, /* @__PURE__ */ React.createElement(import_lucide_react.Eye, { size: 19 }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "Caregiver view preview"), /* @__PURE__ */ React.createElement("p", null, "Preview the information allowed by sharing settings."))), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-secondary-btn",
        onClick: () => setShowCaregiverView(!showCaregiverView)
      },
      showCaregiverView ? "Hide preview" : "Open caregiver view"
    ), showCaregiverView && /* @__PURE__ */ React.createElement("div", { className: "cg-caregiver-view" }, /* @__PURE__ */ React.createElement("span", { className: "cg-eyebrow" }, "CAREGIVER DASHBOARD"), /* @__PURE__ */ React.createElement("h3", null, patient.name, "'s updates"), caregiver.shareAdherence && /* @__PURE__ */ React.createElement("div", { className: "cg-preview-stat" }, /* @__PURE__ */ React.createElement("span", null, "Recorded-dose adherence"), /* @__PURE__ */ React.createElement("strong", null, adherencePercentage, "%"), /* @__PURE__ */ React.createElement("small", null, "Based on ", doseLog.length, " saved dose record(s).")), caregiver.shareMissedDose && /* @__PURE__ */ React.createElement("div", { className: "cg-preview-stat" }, /* @__PURE__ */ React.createElement("span", null, "Missed-dose records"), /* @__PURE__ */ React.createElement("strong", null, missedDoses.length), /* @__PURE__ */ React.createElement("small", null, "Count of saved missed-dose entries.")), !caregiver.shareAdherence && !caregiver.shareMissedDose && /* @__PURE__ */ React.createElement("p", null, "No information is currently shared with this caregiver.")))) : /* @__PURE__ */ React.createElement("div", { className: "cg-empty" }, /* @__PURE__ */ React.createElement(import_lucide_react.UserPlus, { size: 34 }), /* @__PURE__ */ React.createElement("h3", null, "No caregiver yet"), /* @__PURE__ */ React.createElement("p", null, "Use the invitation form to add a caregiver to this synthetic patient record."), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "cg-primary-btn",
        onClick: () => setShowInvite(true)
      },
      /* @__PURE__ */ React.createElement(import_lucide_react.UserPlus, { size: 17 }),
      "Invite caregiver"
    )), showInvite && /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "cg-modal-backdrop",
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) {
            setShowInvite(false);
          }
        }
      },
      /* @__PURE__ */ React.createElement(
        "div",
        {
          className: "cg-modal",
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": "cg-modal-title"
        },
        /* @__PURE__ */ React.createElement("div", { className: "cg-modal-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "cg-eyebrow" }, "CAREGIVER INVITATION"), /* @__PURE__ */ React.createElement("h2", { id: "cg-modal-title" }, caregiver ? "Edit caregiver" : "Invite caregiver")), /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "cg-close",
            onClick: () => setShowInvite(false),
            "aria-label": "Close"
          },
          "\xD7"
        )),
        /* @__PURE__ */ React.createElement("form", { className: "cg-form", onSubmit: saveCaregiver }, /* @__PURE__ */ React.createElement("label", null, "Caregiver full name", /* @__PURE__ */ React.createElement(
          "input",
          {
            required: true,
            value: form.name,
            onChange: (event) => updateField("name", event.target.value),
            placeholder: "Enter full name"
          }
        )), /* @__PURE__ */ React.createElement("label", null, "Email address", /* @__PURE__ */ React.createElement(
          "input",
          {
            required: true,
            type: "email",
            value: form.email,
            onChange: (event) => updateField("email", event.target.value),
            placeholder: "caregiver@example.test"
          }
        )), /* @__PURE__ */ React.createElement("label", null, "Relationship", /* @__PURE__ */ React.createElement(
          "select",
          {
            required: true,
            value: form.relation,
            onChange: (event) => updateField("relation", event.target.value)
          },
          /* @__PURE__ */ React.createElement("option", { value: "" }, "Select relationship"),
          /* @__PURE__ */ React.createElement("option", null, "Parent"),
          /* @__PURE__ */ React.createElement("option", null, "Son"),
          /* @__PURE__ */ React.createElement("option", null, "Daughter"),
          /* @__PURE__ */ React.createElement("option", null, "Spouse"),
          /* @__PURE__ */ React.createElement("option", null, "Sibling"),
          /* @__PURE__ */ React.createElement("option", null, "Partner"),
          /* @__PURE__ */ React.createElement("option", null, "Friend"),
          /* @__PURE__ */ React.createElement("option", null, "Other")
        )), /* @__PURE__ */ React.createElement("div", { className: "cg-invite-note" }, /* @__PURE__ */ React.createElement(import_lucide_react.Bell, { size: 17 }), /* @__PURE__ */ React.createElement("span", null, "Saving this form simulates an invitation. No actual email will be sent.")), /* @__PURE__ */ React.createElement("div", { className: "cg-form-actions" }, /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            className: "cg-secondary-btn",
            onClick: () => setShowInvite(false)
          },
          "Cancel"
        ), /* @__PURE__ */ React.createElement("button", { type: "submit", className: "cg-primary-btn" }, /* @__PURE__ */ React.createElement(import_lucide_react.Mail, { size: 17 }), "Save invitation")))
      )
    ));
  }
})();
