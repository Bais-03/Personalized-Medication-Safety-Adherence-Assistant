
import {
  runChecks,
  INTERACTION_RULES,
  CONDITION_RULES,
  ALLERGY_OPTIONS,
} from './catalog'

const TEST_CASES = [
  {
    id: 'TC-01',
    description: 'Warfarin + Ibuprofen interaction',
    meds: ['warfarin', 'ibuprofen'],
    allergies: [],
    conditions: [],
    expected: ['R-101'],
  },
  {
    id: 'TC-02',
    description: 'Amoxicillin with recorded Penicillin allergy',
    meds: ['amoxicillin'],
    allergies: ['penicillin'],
    conditions: [],
    expected: ['A-PENICILLIN'],
  },
  {
    id: 'TC-03',
    description: 'Ibuprofen with Chronic Kidney Disease',
    meds: ['ibuprofen'],
    allergies: [],
    conditions: ['kidney-disease'],
    expected: ['C-102'],
  },
  {
    id: 'TC-04',
    description: 'Duplicate active ingredient: Paracetamol + Dolo',
    meds: ['paracetamol', 'dolo'],
    allergies: [],
    conditions: [],
    expected: ['D-001'],
  },
  {
    id: 'TC-05',
    description: 'Amlodipine with no recorded risk factors',
    meds: ['amlodipine'],
    allergies: [],
    conditions: [],
    expected: [],
  },
]

export function runSafetyTests() {
  let TP = 0
  let FP = 0
  let FN = 0

  const testedRules = new Set()
  const results = []

  let totalTime = 0

  for (const test of TEST_CASES) {
    const start = performance.now()

    const alerts = runChecks(
      test.meds,
      test.allergies,
      test.conditions
    )

    const elapsed = performance.now() - start
    totalTime += elapsed

    const actual = [...new Set(alerts.map(a => a.rule))]
    const expected = test.expected

    const matched = expected.filter(rule => actual.includes(rule))
    const falsePositives = actual.filter(rule => !expected.includes(rule))
    const falseNegatives = expected.filter(rule => !actual.includes(rule))

    TP += matched.length
    FP += falsePositives.length
    FN += falseNegatives.length

    expected.forEach(rule => testedRules.add(rule))

    results.push({
      test: test.id,
      description: test.description,
      expected,
      actual,
      TP: matched.length,
      FP: falsePositives.length,
      FN: falseNegatives.length,
      pass: falseNegatives.length === 0 && falsePositives.length === 0,
      responseTimeMs: Number(elapsed.toFixed(3)),
    })
  }

  const precision = TP + FP === 0 ? 0 : TP / (TP + FP)
  const recall = TP + FN === 0 ? 0 : TP / (TP + FN)

  const totalRules =
    INTERACTION_RULES.length +
    CONDITION_RULES.length +
    ALLERGY_OPTIONS.length +
    2 // D-001 and D-002

  const ruleCoverage = totalRules === 0
    ? 0
    : (testedRules.size / totalRules) * 100

  const report = {
    testCases: TEST_CASES.length,
    passed: results.filter(r => r.pass).length,
    failed: results.filter(r => !r.pass).length,
    TP,
    FP,
    FN,
    precision: Number((precision * 100).toFixed(2)) + '%',
    recall: Number((recall * 100).toFixed(2)) + '%',
    ruleCoverage: Number(ruleCoverage.toFixed(2)) + '%',
    averageResponseTimeMs: Number(
      (totalTime / TEST_CASES.length).toFixed(3)
    ),
    results,
  }

  console.table(results)
  console.log('Safety Engine Evaluation:', report)

  return report
}
