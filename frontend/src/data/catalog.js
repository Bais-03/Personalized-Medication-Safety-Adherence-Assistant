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
]

export const ALLERGY_OPTIONS = [
  { id: 'penicillin', label: 'Penicillin', blocks: ['amoxicillin'], why: 'Amoxicillin belongs to the penicillin family, so a recorded penicillin allergy is a direct match.' },
  { id: 'nsaid', label: 'NSAIDs', blocks: ['ibuprofen', 'aspirin'], why: 'Ibuprofen and aspirin are NSAIDs. A recorded NSAID sensitivity can mean rash, wheeze or swelling.' },
]

// severity: major | moderate | minor
export const INTERACTION_RULES = [
  { id: 'R-101', a: 'warfarin', b: 'ibuprofen', severity: 'major', title: 'Higher bleeding risk', why: 'NSAIDs irritate the stomach lining and also affect clotting, which stacks on top of warfarin.', next: 'Do not combine without a prescriber. Ask about a non-NSAID pain option.' },
  { id: 'R-102', a: 'warfarin', b: 'aspirin', severity: 'major', title: 'Higher bleeding risk', why: 'Both reduce clotting through different routes, so bleeding risk rises more than with either one alone.', next: 'Confirm with your doctor that this pairing is intended and monitored.' },
  { id: 'R-103', a: 'aspirin', b: 'ibuprofen', severity: 'moderate', title: 'Reduced aspirin protection, stomach risk', why: 'Ibuprofen can block aspirin from reaching its target and adds to stomach irritation.', next: 'Ask a pharmacist about timing, or a different pain reliever.' },
  { id: 'R-104', a: 'clopidogrel', b: 'omeprazole', severity: 'moderate', title: 'Clopidogrel may work less well', why: 'Omeprazole slows the liver enzyme that activates clopidogrel.', next: 'Ask whether a different stomach-protecting medicine suits you better.' },
  { id: 'R-105', a: 'lisinopril', b: 'spironolactone', severity: 'moderate', title: 'Potassium can climb too high', why: 'Both medicines make the body hold on to potassium. Together the level can rise.', next: 'Usually managed with blood tests. Keep those appointments.' },
  { id: 'R-106', a: 'simvastatin', b: 'amlodipine', severity: 'moderate', title: 'Simvastatin dose cap applies', why: 'Amlodipine raises simvastatin levels, increasing the chance of muscle side effects.', next: 'Ask your prescriber about the dose limit or an alternative statin.' },
  { id: 'R-107', a: 'lisinopril', b: 'ibuprofen', severity: 'moderate', title: 'Weaker blood-pressure control, kidney strain', why: 'NSAIDs can blunt ACE inhibitors and put extra load on the kidneys.', next: 'Limit NSAID use and mention it at your next review.' },
  { id: 'R-108', a: 'clopidogrel', b: 'aspirin', severity: 'moderate', title: 'Additive bleeding risk', why: 'Two antiplatelets together raise bleeding risk. This is sometimes intentional.', next: 'Fine if prescribed together. If not, check with your doctor.' },
  { id: 'R-109', a: 'warfarin', b: 'paracetamol', severity: 'minor', title: 'Regular high doses can shift INR', why: 'Frequent paracetamol use can nudge warfarin effect upward over several days.', next: 'Occasional use is usually fine. Tell your clinic if you take it daily.' },
]

const byId = Object.fromEntries(CATALOG.map((m) => [m.id, m]))
export const getMed = (id) => byId[id]
export const SEVERITY_ORDER = { critical: 0, major: 1, moderate: 2, minor: 3 }

// Same input always gives the same alerts.
export function runChecks(medIds, allergyIds) {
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

  // Pairwise interactions
  for (const r of INTERACTION_RULES) {
    const hit = (x) => ids.some((id) => byId[id].ingredient === x)
    if (hit(r.a) && hit(r.b)) {
      const meds = ids.filter((id) => [r.a, r.b].includes(byId[id].ingredient))
      alerts.push({ key: r.id, rule: r.id, kind: 'Interaction', severity: r.severity, meds, title: r.title,
        why: r.why, next: r.next, pair: `${cap(r.a)} + ${cap(r.b)}` })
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
