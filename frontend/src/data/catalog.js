// Deterministic rule data. Demo only: not a clinical reference, not medical advice.

export const CATALOG = [
  { id: 'metformin', name: 'Metformin', brand: 'Glycomet', ingredient: 'metformin', cls: 'Antidiabetic', strengths: ['500 mg', '850 mg'] },
  { id: 'amlodipine', name: 'Amlodipine', brand: 'Amlong', ingredient: 'amlodipine', cls: 'Calcium channel blocker', strengths: ['5 mg', '10 mg'] },
  { id: 'atorvastatin', name: 'Atorvastatin', brand: 'Lipitor', ingredient: 'atorvastatin', cls: 'Statin', strengths: ['10 mg', '20 mg'] },
  { id: 'simvastatin', name: 'Simvastatin', brand: 'Zocor', ingredient: 'simvastatin', cls: 'Statin', strengths: ['20 mg', '40 mg'] },
  { id: 'lisinopril', name: 'Lisinopril', brand: 'Listril', ingredient: 'lisinopril', cls: 'ACE inhibitor', strengths: ['5 mg', '10 mg'] },
  { id: 'spironolactone', name: 'Spironolactone', brand: 'Aldactone', ingredient: 'spironolactone', cls: 'Diuretic', strengths: ['25 mg'] },
  { id: 'warfarin', name: 'Warfarin', brand: 'Warf', ingredient: 'warfarin', cls: 'Anticoagulant', strengths: ['2 mg', '5 mg'] },
  { id: 'aspirin', name: 'Aspirin', brand: 'Ecosprin', ingredient: 'aspirin', cls: 'NSAID / antiplatelet', strengths: ['75 mg', '150 mg'] },
  { id: 'clopidogrel', name: 'Clopidogrel', brand: 'Plavix', ingredient: 'clopidogrel', cls: 'Antiplatelet', strengths: ['75 mg'] },
  { id: 'omeprazole', name: 'Omeprazole', brand: 'Omez', ingredient: 'omeprazole', cls: 'Proton pump inhibitor', strengths: ['20 mg'] },
  { id: 'amoxicillin', name: 'Amoxicillin', brand: 'Novamox', ingredient: 'amoxicillin', cls: 'Penicillin antibiotic', strengths: ['500 mg'] },
  { id: 'ibuprofen', name: 'Ibuprofen', brand: 'Brufen', ingredient: 'ibuprofen', cls: 'NSAID', strengths: ['200 mg', '400 mg'] },
  { id: 'paracetamol', name: 'Paracetamol', brand: 'Generic', ingredient: 'paracetamol', cls: 'Analgesic', strengths: ['500 mg', '650 mg'] },
  { id: 'dolo', name: 'Dolo 650', brand: 'Micro Labs', ingredient: 'paracetamol', cls: 'Analgesic', strengths: ['650 mg'] },
  { id: 'crocin', name: 'Crocin', brand: 'GSK', ingredient: 'paracetamol', cls: 'Analgesic', strengths: ['500 mg'] },
  { id: 'naproxen', name: 'Naproxen', brand: 'Naprosyn', ingredient: 'naproxen', cls: 'NSAID', strengths: ['250 mg', '500 mg'] },
  { id: 'diclofenac', name: 'Diclofenac', brand: 'Voveran', ingredient: 'diclofenac', cls: 'NSAID', strengths: ['50 mg'] },
  { id: 'celecoxib', name: 'Celecoxib', brand: 'Celebrex', ingredient: 'celecoxib', cls: 'COX-2 inhibitor', strengths: ['100 mg', '200 mg'] },
  { id: 'ketorolac', name: 'Ketorolac', brand: 'Ketorol', ingredient: 'ketorolac', cls: 'NSAID', strengths: ['10 mg'] },
  { id: 'sertraline', name: 'Sertraline', brand: 'Zoloft', ingredient: 'sertraline', cls: 'SSRI', strengths: ['50 mg'] },
  { id: 'fluoxetine', name: 'Fluoxetine', brand: 'Prozac', ingredient: 'fluoxetine', cls: 'SSRI', strengths: ['20 mg'] },
  { id: 'heparin', name: 'Heparin', brand: 'Generic', ingredient: 'heparin', cls: 'Anticoagulant', strengths: ['5000 units'] },
  { id: 'dabigatran', name: 'Dabigatran', brand: 'Pradaxa', ingredient: 'dabigatran', cls: 'Anticoagulant', strengths: ['110 mg', '150 mg'] },
  { id: 'amiodarone', name: 'Amiodarone', brand: 'Cordarone', ingredient: 'amiodarone', cls: 'Antiarrhythmic', strengths: ['200 mg'] },
  { id: 'clarithromycin', name: 'Clarithromycin', brand: 'Klaricid', ingredient: 'clarithromycin', cls: 'Macrolide antibiotic', strengths: ['250 mg', '500 mg'] },
  { id: 'erythromycin', name: 'Erythromycin', brand: 'Erythrocin', ingredient: 'erythromycin', cls: 'Macrolide antibiotic', strengths: ['250 mg', '500 mg'] },
  { id: 'gemfibrozil', name: 'Gemfibrozil', brand: 'Lopid', ingredient: 'gemfibrozil', cls: 'Fibrate', strengths: ['600 mg'] },
  { id: 'colchicine', name: 'Colchicine', brand: 'Colchicine', ingredient: 'colchicine', cls: 'Anti-gout', strengths: ['0.5 mg'] },
  { id: 'repaglinide', name: 'Repaglinide', brand: 'Repaglinide', ingredient: 'repaglinide', cls: 'Antidiabetic', strengths: ['0.5 mg', '1 mg'] },
  { id: 'fluconazole', name: 'Fluconazole', brand: 'Forcan', ingredient: 'fluconazole', cls: 'Antifungal', strengths: ['150 mg'] },
]


export const ALLERGY_OPTIONS = [
  {
    id: 'penicillin',
    label: 'Penicillin',
    blocks: ['amoxicillin'],
    why: 'Amoxicillin is a penicillin-family antibiotic. A recorded penicillin allergy requires review before use.'
  },
  {
    id: 'nsaid',
    label: 'NSAID hypersensitivity',
    blocks: ['ibuprofen', 'aspirin', 'naproxen', 'diclofenac', 'ketorolac'],
    why: 'Some NSAID hypersensitivity reactions cross-react across multiple non-selective NSAIDs. The reaction history and specific tolerated medicines must be reviewed.'
  },
  {
    id: 'ibuprofen',
    label: 'Ibuprofen allergy',
    blocks: ['ibuprofen'],
    why: 'A recorded allergy to ibuprofen is a direct match. Whether other NSAIDs are safe depends on the type of reaction and requires clinical assessment.'
  },
  {
    id: 'aspirin',
    label: 'Aspirin allergy',
    blocks: ['aspirin'],
    why: 'A recorded aspirin allergy is a direct match. Cross-reactivity with other NSAIDs depends on the hypersensitivity phenotype.'
  },
  {
    id: 'macrolide',
    label: 'Macrolide antibiotic allergy',
    blocks: ['clarithromycin', 'erythromycin'],
    why: 'A recorded macrolide allergy requires review before use. Cross-reactivity between macrolides is uncertain and should not be assumed for every patient.'
  },
  {
    id: 'statin',
    label: 'Statin allergy',
    blocks: ['simvastatin', 'atorvastatin'],
    why: 'A recorded statin allergy requires review before use. Allergy to one statin does not automatically establish allergy to all statins.'
  },
  {
    id: 'metformin',
    label: 'Metformin allergy',
    blocks: ['metformin'],
    why: 'A recorded metformin allergy is a direct medication match and requires clinician review.'
  },
  {
    id: 'lisinopril',
    label: 'Lisinopril allergy',
    blocks: ['lisinopril'],
    why: 'A recorded lisinopril allergy is a direct match. A history of ACE-inhibitor-related angioedema requires particular caution and clinical review.'
  },
  {
    id: 'spironolactone',
    label: 'Spironolactone allergy',
    blocks: ['spironolactone'],
    why: 'A recorded spironolactone allergy is a direct medication match and requires clinician review.'
  },
  {
    id: 'clopidogrel',
    label: 'Clopidogrel allergy',
    blocks: ['clopidogrel'],
    why: 'A recorded clopidogrel allergy is a direct medication match and requires clinician review.'
  },
  {
    id: 'warfarin',
    label: 'Warfarin allergy',
    blocks: ['warfarin'],
    why: 'A recorded warfarin allergy is a direct medication match and requires clinician review.'
  },
  {
    id: 'amoxicillin',
    label: 'Amoxicillin allergy',
    blocks: ['amoxicillin'],
    why: 'A recorded amoxicillin allergy is a direct medication match. The nature of the reaction and related beta-lactam history should be reviewed.'
  }
];

// CONDITION_OPTIONS
export const CONDITION_OPTIONS = [
  {
    id: 'diabetes',
    label: 'Type 2 diabetes'
  },
  {
    id: 'hypertension',
    label: 'Hypertension'
  },
  {
    id: 'high-cholesterol',
    label: 'High cholesterol'
  },
  {
    id: 'kidney-disease',
    label: 'Chronic kidney disease'
  },
  {
    id: 'heart-failure',
    label: 'Heart failure'
  },
  {
    id: 'history-of-ulcer',
    label: 'History of stomach ulcer'
  }
];

//CONDITION_RULES

export const CONDITION_RULES = [
  {
    id: 'C-101',
    condition: 'hypertension',
    ingredient: 'ibuprofen',
    severity: 'moderate',
    title: 'Ibuprofen may worsen hypertension',
    why: 'NSAIDs such as ibuprofen may raise blood pressure or worsen existing hypertension.',
    next: 'Review blood pressure control and the need for ibuprofen with a clinician.',
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6f7e255f-48c9-4366-8725-7f8cbe1bb75'
  },
  {
    id: 'C-102',
    condition: 'kidney-disease',
    ingredient: 'ibuprofen',
    severity: 'major',
    title: 'Ibuprofen requires kidney-risk review',
    why: 'NSAIDs can reduce kidney blood flow and may worsen renal function, particularly in patients with impaired kidney function.',
    next: 'Have a clinician or pharmacist review kidney function, dose, and alternatives before use.',
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1e75287-b78b-48ec-bae2-92190a47ce13'
  },
  {
    id: 'C-103',
    condition: 'heart-failure',
    ingredient: 'ibuprofen',
    severity: 'major',
    title: 'Ibuprofen may worsen heart failure',
    why: 'NSAIDs may cause fluid retention and edema and can increase the risk of worsening heart failure.',
    next: 'Seek clinician review before using ibuprofen, especially with severe heart failure.',
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6f7e255f-48c9-4366-8725-7f8cbe1bb75'
  },
  {
    id: 'C-104',
    condition: 'history-of-ulcer',
    ingredient: 'ibuprofen',
    severity: 'major',
    title: 'Ibuprofen may increase gastrointestinal bleeding risk',
    why: 'NSAIDs can cause gastrointestinal ulceration and bleeding. A previous peptic ulcer or GI bleed increases risk.',
    next: 'Review the medication and safer alternatives with a clinician before use.',
    source: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/022348s028lbl.pdf'
  }
];

// severity: major | moderate | minor
export const INTERACTION_RULES = [
  // Warfarin: increased bleeding risk / INR changes
  {
    id: "R-101", a: "warfarin", b: "ibuprofen", severity: "major",
    title: "Warfarin + Ibuprofen",
    why: "Concomitant use increases the risk of serious bleeding.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-102", a: "warfarin", b: "aspirin", severity: "major",
    title: "Warfarin + Aspirin",
    why: "Both medicines affect hemostasis and can increase bleeding risk.",
    next: "Requires clinician review and bleeding-risk monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-103", a: "warfarin", b: "clopidogrel", severity: "major",
    title: "Warfarin + Clopidogrel",
    why: "Combining anticoagulant and antiplatelet therapy increases bleeding risk.",
    next: "Requires clinician review and bleeding-risk monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-104", a: "warfarin", b: "naproxen", severity: "major",
    title: "Warfarin + Naproxen",
    why: "Concurrent NSAID use can increase bleeding risk with warfarin.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-105", a: "warfarin", b: "diclofenac", severity: "major",
    title: "Warfarin + Diclofenac",
    why: "Concurrent NSAID use can increase bleeding risk with warfarin.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-106", a: "warfarin", b: "celecoxib", severity: "major",
    title: "Warfarin + Celecoxib",
    why: "Concurrent NSAID use can increase bleeding risk with warfarin.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-107", a: "warfarin", b: "ketorolac", severity: "major",
    title: "Warfarin + Ketorolac",
    why: "Concurrent NSAID use can increase bleeding risk with warfarin.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-108", a: "warfarin", b: "sertraline", severity: "major",
    title: "Warfarin + Sertraline",
    why: "SSRIs may increase bleeding risk when used with warfarin.",
    next: "Requires clinician review and monitoring for bleeding.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-109", a: "warfarin", b: "fluoxetine", severity: "major",
    title: "Warfarin + Fluoxetine",
    why: "SSRIs may increase bleeding risk and fluoxetine may affect warfarin metabolism.",
    next: "Requires clinician review and closer INR and bleeding-risk monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-110", a: "warfarin", b: "heparin", severity: "major",
    title: "Warfarin + Heparin",
    why: "Concurrent anticoagulant treatment can increase bleeding risk.",
    next: "Requires clinician-directed anticoagulation management.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-111", a: "warfarin", b: "dabigatran", severity: "major",
    title: "Warfarin + Dabigatran",
    why: "Concurrent anticoagulant use can increase bleeding risk.",
    next: "Requires clinician review of anticoagulation therapy.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ee94789-72d2-4c42-9dbd-0501e9767d97"
  },
  {
    id: "R-112", a: "warfarin", b: "amiodarone", severity: "major",
    title: "Warfarin + Amiodarone",
    why: "Amiodarone may increase warfarin effect and INR through metabolic inhibition.",
    next: "Requires clinician review and closer INR monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=541c9a70-adaf-4ef3-94ba-ad4e70dfa057"
  },
  {
    id: "R-113", a: "warfarin", b: "clarithromycin", severity: "moderate",
    title: "Warfarin + Clarithromycin",
    why: "Antibiotic use may alter INR and anticoagulant response.",
    next: "Requires clinician review and INR monitoring when starting or stopping.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=541c9a70-adaf-4ef3-94ba-ad4e70dfa057"
  },
  {
    id: "R-114", a: "warfarin", b: "erythromycin", severity: "moderate",
    title: "Warfarin + Erythromycin",
    why: "Antibiotic use may alter INR and anticoagulant response.",
    next: "Requires clinician review and INR monitoring when starting or stopping.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=541c9a70-adaf-4ef3-94ba-ad4e70dfa057"
  },
  {
    id: "R-115", a: "warfarin", b: "fluconazole", severity: "major",
    title: "Warfarin + Fluconazole",
    why: "Fluconazole inhibits warfarin metabolism and may increase INR and bleeding risk.",
    next: "Requires clinician review and closer INR monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=541c9a70-adaf-4ef3-94ba-ad4e70dfa057"
  },

  // Statin interactions
  {
    id: "R-116", a: "simvastatin", b: "amlodipine", severity: "moderate",
    title: "Simvastatin + Amlodipine",
    why: "Amlodipine increases simvastatin exposure; dose limits apply.",
    next: "Requires clinician review of simvastatin dose and muscle symptoms.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=db0f4c5a-e8e4-3ab1-e053-2995a90a1f9a"
  },
  {
    id: "R-117", a: "simvastatin", b: "amiodarone", severity: "moderate",
    title: "Simvastatin + Amiodarone",
    why: "Amiodarone increases simvastatin exposure and muscle toxicity risk; dose limits apply.",
    next: "Requires clinician review of simvastatin dose and muscle symptoms.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=db0f4c5a-e8e4-3ab1-e053-2995a90a1f9a"
  },
  {
    id: "R-118", a: "simvastatin", b: "gemfibrozil", severity: "major",
    title: "Simvastatin + Gemfibrozil",
    why: "The combination is associated with increased statin-related muscle toxicity risk and is recommended to be avoided.",
    next: "Requires clinician review of lipid-lowering therapy.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-119", a: "simvastatin", b: "clarithromycin", severity: "major",
    title: "Simvastatin + Clarithromycin",
    why: "Clarithromycin inhibits CYP3A4 and can increase simvastatin exposure and muscle toxicity risk.",
    next: "Requires clinician review before concurrent use.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=db0f4c5a-e8e4-3ab1-e053-2995a90a1f9a"
  },
  {
    id: "R-120", a: "simvastatin", b: "erythromycin", severity: "major",
    title: "Simvastatin + Erythromycin",
    why: "Erythromycin can inhibit statin metabolism and increase muscle toxicity risk.",
    next: "Requires clinician review before concurrent use.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=db0f4c5a-e8e4-3ab1-e053-2995a90a1f9a"
  },
  {
    id: "R-121", a: "simvastatin", b: "fluconazole", severity: "moderate",
    title: "Simvastatin + Fluconazole",
    why: "Fluconazole may increase statin exposure and muscle toxicity risk.",
    next: "Requires clinician review and monitoring for muscle symptoms.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-122", a: "simvastatin", b: "colchicine", severity: "moderate",
    title: "Simvastatin + Colchicine",
    why: "Concurrent use may increase the risk of muscle-related toxicity.",
    next: "Requires clinician review and monitoring for muscle symptoms.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-123", a: "atorvastatin", b: "gemfibrozil", severity: "major",
    title: "Atorvastatin + Gemfibrozil",
    why: "The combination is associated with increased statin-related muscle toxicity risk and is recommended to be avoided.",
    next: "Requires clinician review of lipid-lowering therapy.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-124", a: "atorvastatin", b: "clarithromycin", severity: "moderate",
    title: "Atorvastatin + Clarithromycin",
    why: "Clarithromycin can increase statin exposure and myopathy risk.",
    next: "Requires clinician review for interaction management and muscle toxicity.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-125", a: "atorvastatin", b: "erythromycin", severity: "moderate",
    title: "Atorvastatin + Erythromycin",
    why: "Erythromycin may increase statin exposure and muscle toxicity risk.",
    next: "Requires clinician review and monitoring for muscle symptoms.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-126", a: "atorvastatin", b: "fluconazole", severity: "moderate",
    title: "Atorvastatin + Fluconazole",
    why: "Fluconazole may increase statin exposure and muscle toxicity risk.",
    next: "Requires clinician review and monitoring for muscle symptoms.",
    source: "https://tools.acc.org/LDL/index.html"
  },
  {
    id: "R-127", a: "atorvastatin", b: "colchicine", severity: "moderate",
    title: "Atorvastatin + Colchicine",
    why: "Concurrent use may increase the risk of muscle-related toxicity.",
    next: "Requires clinician review and monitoring for muscle symptoms.",
    source: "https://tools.acc.org/LDL/index.html"
  },

  // Lisinopril interactions
  {
    id: "R-128", a: "lisinopril", b: "spironolactone", severity: "moderate",
    title: "Lisinopril + Spironolactone",
    why: "Both medicines can increase serum potassium and raise hyperkalemia risk.",
    next: "Requires clinician review and frequent serum potassium monitoring.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=faade1f8-f901-40f9-a5a2-2a00e8aa94d1"
  },
  {
    id: "R-129", a: "lisinopril", b: "ibuprofen", severity: "moderate",
    title: "Lisinopril + Ibuprofen",
    why: "NSAIDs may reduce antihypertensive effect and increase renal impairment risk with ACE inhibitors.",
    next: "Requires clinician review and renal function monitoring, especially in at-risk patients.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=faade1f8-f901-40f9-a5a2-2a00e8aa94d1"
  },
  {
    id: "R-130", a: "lisinopril", b: "naproxen", severity: "moderate",
    title: "Lisinopril + Naproxen",
    why: "NSAIDs may reduce antihypertensive effect and increase renal impairment risk with ACE inhibitors.",
    next: "Requires clinician review and renal function monitoring, especially in at-risk patients.",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=faade1f8-f901-40f9-a5a2-2a00e8aa94d1"
  }
];


const byId = Object.fromEntries(CATALOG.map((m) => [m.id, m]))
export const getMed = (id) => byId[id]
export const SEVERITY_ORDER = { critical: 0, major: 1, moderate: 2, minor: 3 }

// Same input always gives the same alerts.
export function runChecks(medIds, allergyIds, conditions = []) {
  const alerts = []
  const ids = [...new Set(medIds)]

  // Allergy matches
  for (const al of ALLERGY_OPTIONS) {
    if (!allergyIds.includes(al.id)) continue
    for (const id of ids) {
      if (al.blocks.includes(id)) {
        alerts.push({
          key: `allergy-${al.id}-${id}`, rule: `A-${al.id.toUpperCase()}`, kind: 'Allergy', severity: 'critical',
          meds: [id], title: `${byId[id].name} conflicts with your ${al.label} allergy`, why: al.why,
          next: 'Do not take this. Contact your prescriber or pharmacist for an alternative.',
        })
      }
    }
  }

  // Duplicate ingredient
  const seen = {}
  for (const id of ids) (seen[byId[id].ingredient] ||= []).push(id)
  for (const [ing, list] of Object.entries(seen)) {
    if (list.length > 1) {
      alerts.push({
        key: `dup-${ing}`, rule: 'D-001', kind: 'Duplicate', severity: 'major', meds: list,
        title: `Duplicate ingredient: ${ing}`,
        why: `${list.map((i) => byId[i].name).join(' and ')} both contain ${ing}. Taking both can push you past the safe daily limit.`,
        next: 'Keep one product and remove the other from your schedule.',
      })
    }
  }

  // Duplicate therapeutic class
  const classGroups = {};

  ids.forEach(id => {
    const m = byId[id];
    if (!m) return;

    // Only screen classes where duplicate therapy
    // may create meaningful medication safety risks.
    const monitoredClasses = [
      "NSAID",
      "Statin",
      "Anticoagulant",
      "SSRI"
    ];

    if (!monitoredClasses.includes(m.cls)) return;

    classGroups[m.cls] ||= [];
    classGroups[m.cls].push(id);
  });

  Object.entries(classGroups).forEach(([cls, list]) => {
    // Only flag different active ingredients.
    const ingredients = [
      ...new Set(list.map(id => byId[id].ingredient))
    ];

    if (ingredients.length > 1) {
      alerts.push({
        key: `dup-class-${cls}`,
        rule: "D-002",
        kind: "duplicate-class",
        severity: "moderate",
        meds: list,
        title: `Possible therapeutic duplication: ${cls}`,
        why: `Multiple medicines from the ${cls} class are present. This may increase adverse-effect risk or indicate overlapping therapy.`,
        next: "Review the indication, dosing, and intended duration with a clinician."
      });
    }
  });

  // Condition-based safety cautions
  for (const r of CONDITION_RULES) {
    if (!conditions.includes(r.condition)) continue;

    const meds = ids.filter(
      id => byId[id]?.ingredient === r.ingredient
    );

    if (meds.length > 0) {
      alerts.push({
        key: r.id,
        rule: r.id,
        kind: 'Condition',
        severity: r.severity,
        meds,
        title: r.title,
        why: r.why,
        next: r.next,
        source: r.source
      });
    }
  }

  // Pairwise interactions
  for (const r of INTERACTION_RULES) {
    const hit = (x) => ids.some((id) => byId[id].ingredient === x)
    if (hit(r.a) && hit(r.b)) {
      const meds = ids.filter((id) => [r.a, r.b].includes(byId[id].ingredient))
      alerts.push({ key: r.id, rule: r.id, kind: 'Interaction', severity: r.severity, meds, title: r.title,
        why: r.why, next: r.next, source: r.source, pair: `${cap(r.a)} + ${cap(r.b)}` })
    }
  }
  return alerts.sort((x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity])
}
const cap = (s) => s[0].toUpperCase() + s.slice(1)
export const RULE_COUNT = INTERACTION_RULES.length + ALLERGY_OPTIONS.length + 1

export const INITIAL_SCHEDULE = [
  { id: 's1', medId: 'metformin', dose: '500 mg', time: '08:00', note: 'With breakfast', taken: true },
  { id: 's2', medId: 'amlodipine', dose: '5 mg', time: '13:00', note: 'Any time, same hour daily', taken: false },
  { id: 's3', medId: 'dolo', dose: '650 mg', time: '18:30', note: 'After food, if needed', taken: false },
  { id: 's4', medId: 'atorvastatin', dose: '10 mg', time: '21:00', note: 'Evening', taken: false },
]

export const WEEK = [
  { d: 'Mon', v: 100 }, { d: 'Tue', v: 75 }, { d: 'Wed', v: 100 }, { d: 'Thu', v: 100 },
  { d: 'Fri', v: 50 }, { d: 'Sat', v: 100 }, { d: 'Sun', v: null },
]
