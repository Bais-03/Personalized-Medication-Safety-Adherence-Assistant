import { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Check, RotateCcw, Trash2, Search, Plus, ShieldCheck, ShieldAlert, AlertTriangle, Users, Bell,
  Pill, PackageOpen, Flame, Clock, X, Stethoscope, Info, RefreshCw,
} from 'lucide-react'
import { CATALOG, ALLERGY_OPTIONS, CONDITION_OPTIONS, INITIAL_SCHEDULE, getMed, runChecks } from '../data/catalog.js'
import { Capsule, Tablet } from './Illustrations.jsx'
import { runSafetyTests } from '../data/safetyTests'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchMyProfile,
  addAllergyApi,
  removeAllergyApi,
  addConditionApi,
  removeConditionApi,
  fetchMedicationsApi,
  addMedicationApi,
  updateMedicationApi,
  deleteMedicationApi,
  fetchDosesApi,
  recordDoseApi,
  fetchAdherenceReportApi,
  fetchCaregiverApi,
  simulateMissedCheckInApi,
} from '../utils/apiClient.js'

const fmt = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const SEV = {
  critical: { label: 'Critical', cls: 'crit' }, major: { label: 'Major', cls: 'major' },
  moderate: { label: 'Moderate', cls: 'mod' }, minor: { label: 'Minor', cls: 'minor' },
}
const BASE_DAYS = [100, 75, 100, 100, 100, 100]
const DEFAULT_STOCK = { metformin: 18, amlodipine: 5, dolo: 22, atorvastatin: 11 }
const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const todayString = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function PillIcon({ id, size = 34 }) {
  const i = CATALOG.findIndex((m) => m.id === id)
  return i % 3 === 0 ? <Capsule size={size} /> : i % 3 === 1 ? <Tablet size={size} fill="#99F6E4" stroke="#0F766E" /> : <Tablet size={size} />
}

function Card({ className = '', title, icon: Icon, right, children, id }) {
  return (
    <section className={`dcard ${className}`} id={id}>
      <header className="dcard-h"><h3>{Icon && <Icon size={17} />} {title}</h3>{right}</header>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  const [schedule, setSchedule] = useState(() => (isAuthenticated ? [] : INITIAL_SCHEDULE))
  const [allergies, setAllergies] = useState(() => (isAuthenticated ? [] : ['penicillin']))
  const [conditions, setConditions] = useState(() =>
    isAuthenticated ? [] : ['hypertension', 'diabetes', 'high-cholesterol']
  )
  const [patientProfile, setPatientProfile] = useState(null)
  const [caregiver, setCaregiver] = useState(null)
  const [weeklyBars, setWeeklyBars] = useState([])
  const [loading, setLoading] = useState(isAuthenticated)

  const [query, setQuery] = useState('')
  const [candidate, setCandidate] = useState(null)
  const [feed, setFeed] = useState(() =>
    isAuthenticated
      ? []
      : [
          { id: 1, tone: 'green', t: '8:02 AM', msg: 'Metformin confirmed. Aarav saw the update.' },
          { id: 2, tone: 'sky', t: 'Yesterday', msg: 'Weekly report shared with Dr. Iyer.' },
        ]
  )
  const [grace, setGrace] = useState(30)
  const [stock, setStock] = useState(() => (isAuthenticated ? {} : DEFAULT_STOCK))
  const [reminded, setReminded] = useState({})
  const [toasts, setToasts] = useState([])
  const [hover, setHover] = useState(null)
  const tid = useRef(0)

  const notify = (msg, tone = 'green') => {
    const id = ++tid.current
    setToasts((t) => [...t.slice(-2), { id, msg, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }

  const loadAuthenticatedDashboard = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    const todayStr = todayString()
    const todayWeekday = new Date().toLocaleDateString('en-US', { weekday: 'short' })

    try {
      const [profileRes, medsRes, dosesRes, reportRes, caregiverRes] = await Promise.all([
        fetchMyProfile(),
        fetchMedicationsApi(),
        fetchDosesApi(todayStr),
        fetchAdherenceReportApi(7),
        fetchCaregiverApi(),
      ])

      const profile = profileRes?.profile || null
      setPatientProfile(profile)
      setAllergies(
        (profile?.allergies || [])
          .filter((a) => a.verificationStatus !== 'refuted')
          .map((a) => a.substanceId)
      )
      setConditions(
        (profile?.medicalConditions || [])
          .filter((c) => c.status !== 'resolved')
          .map((c) => c.conditionId || String(c.name || '').toLowerCase())
      )

      const meds = medsRes?.medications || []
      const doses = dosesRes?.doses || []

      const activeTodayMeds = meds.filter(
        (m) => !m.paused && (!m.days?.length || m.days.includes(todayWeekday))
      )

      const mappedSchedule = activeTodayMeds.map((m) => {
        const doseRecord = doses.find(
          (d) => d.medicineId === m.id && d.date === todayStr && d.scheduledTime === m.time
        )
        return {
          id: m.id,
          medId: m.medId,
          dose: m.dose,
          time: m.time,
          note: m.foodNote || 'Scheduled dose',
          taken: doseRecord?.status === 'taken',
        }
      })
      setSchedule(mappedSchedule)

      const nextStock = {}
      const nextReminded = {}
      for (const m of activeTodayMeds) {
        nextStock[m.id] = m.stockDaysLeft ?? 30
        if (m.refillReminded) nextReminded[m.id] = true
      }
      setStock(nextStock)
      setReminded(nextReminded)

      setWeeklyBars(reportRes?.report?.weeklyBars || [])
      setCaregiver(caregiverRes?.caregiver || null)
      if (caregiverRes?.caregiver?.notifyAfterMinutes) {
        setGrace(caregiverRes.caregiver.notifyAfterMinutes)
      }
      setFeed(caregiverRes?.feed || [])
    } catch (err) {
      notify(err.message || 'Could not load dashboard data', 'amber')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isAuthenticated) {
      loadAuthenticatedDashboard()
    }
  }, [isAuthenticated, user?.id, loadAuthenticatedDashboard])

  const medIds = schedule.map((s) => s.medId).filter((id) => Boolean(getMed(id)))
  const alerts = useMemo(
    () => runChecks(medIds, allergies, conditions),
    [medIds, allergies, conditions]
  )

  const taken = schedule.filter((s) => s.taken).length
  const pct = schedule.length ? Math.round((taken / schedule.length) * 100) : 0
  const today = new Date()

  const week = isAuthenticated
    ? weeklyBars.length === 7
      ? weeklyBars.map((b, idx) => (idx === 6 && schedule.length > 0 && !b.hasRecords ? pct : b.pct))
      : [0, 0, 0, 0, 0, 0, pct]
    : [...BASE_DAYS, pct]

  const avg = Math.round(week.reduce((a, b) => a + b, 0) / week.length)
  const labels = isAuthenticated && weeklyBars.length === 7
    ? weeklyBars.map((b) => b.label)
    : week.map((_, i) => {
        const d = new Date(today)
        d.setDate(d.getDate() - (6 - i))
        return d.toLocaleDateString('en', { weekday: 'short' })
      })

  const nextDose = schedule.filter((s) => !s.taken).sort((a, b) => a.time.localeCompare(b.time))[0]

  const toggle = async (id) => {
    const it = schedule.find((x) => x.id === id)
    if (!it) return
    const nextTaken = !it.taken

    if (isAuthenticated) {
      try {
        await recordDoseApi({
          medicineId: id,
          date: todayString(),
          scheduledTime: it.time,
          status: nextTaken ? 'taken' : 'pending',
        })
        setSchedule((s) => s.map((x) => (x.id === id ? { ...x, taken: nextTaken } : x)))
        if (nextTaken) {
          notify(`${getMed(it.medId)?.name || it.medId} marked as taken`)
          setFeed((f) => [
            { id: Date.now(), tone: 'green', t: 'Just now', msg: `${getMed(it.medId)?.name || it.medId} confirmed.` },
            ...f,
          ].slice(0, 5))
        }
        const reportRes = await fetchAdherenceReportApi(7).catch(() => null)
        if (reportRes?.report?.weeklyBars) {
          setWeeklyBars(reportRes.report.weeklyBars)
        }
      } catch (err) {
        notify(err.message || 'Could not update dose', 'amber')
      }
      return
    }

    setSchedule((s) => s.map((x) => (x.id === id ? { ...x, taken: nextTaken } : x)))
    if (nextTaken) {
      notify(`${getMed(it.medId).name} marked as taken`)
      setFeed((f) => [{ id: Date.now(), tone: 'green', t: 'Just now', msg: `${getMed(it.medId).name} confirmed. Care Circle updated.` }, ...f].slice(0, 5))
    }
  }

  const remove = async (id) => {
    const it = schedule.find((x) => x.id === id)
    if (!it) return

    if (isAuthenticated) {
      try {
        await deleteMedicationApi(id)
        setSchedule((s) => s.filter((x) => x.id !== id))
        notify(`${getMed(it.medId)?.name || it.medId} removed from your list`, 'sky')
      } catch (err) {
        notify(err.message || 'Could not remove medicine', 'amber')
      }
      return
    }

    setSchedule((s) => s.filter((x) => x.id !== id))
    notify(`${getMed(it.medId).name} removed from your list`, 'sky')
  }

  const reset = () => {
    if (isAuthenticated) {
      loadAuthenticatedDashboard()
      notify('Synced latest data from your account', 'sky')
      return
    }
    setSchedule(INITIAL_SCHEDULE)
    setAllergies(['penicillin'])
    setConditions(['hypertension', 'diabetes', 'high-cholesterol'])
    setCandidate(null)
    setQuery('')
    setStock(DEFAULT_STOCK)
    setReminded({})
    notify('Demo reset', 'sky')
  }

  // Safety checker
  const matches = CATALOG.filter((m) => !query || (m.name + m.brand + m.ingredient).toLowerCase().includes(query.toLowerCase()))
  const quick = ['ibuprofen', 'crocin', 'warfarin', 'amoxicillin', 'omeprazole', 'spironolactone']
  const quickList = query ? matches.slice(0, 6) : quick.map(getMed)

  const result = useMemo(() => {
    if (!candidate) return null

    const before = new Set(
      runChecks(medIds, allergies, conditions).map((a) => a.key)
    )

    const after = runChecks(
      [...medIds, candidate],
      allergies,
      conditions
    )

    return after.filter((a) => !before.has(a.key))
  }, [candidate, medIds, allergies, conditions])

  const alreadyOn = candidate && medIds.includes(candidate)

  const addCandidate = async () => {
    const m = getMed(candidate)
    if (!m) return

    if (isAuthenticated) {
      try {
        const res = await addMedicationApi({
          medId: m.id,
          dose: m.strengths[0],
          time: '20:00',
          days: ALL_DAYS,
          foodNote: 'Added from safety check',
          stockDaysLeft: 30,
        })
        const created = res.medication
        setSchedule((s) => [
          ...s,
          {
            id: created.id,
            medId: created.medId,
            dose: created.dose,
            time: created.time,
            note: created.foodNote || 'Added from safety check',
            taken: false,
          },
        ])
        setStock((s) => ({ ...s, [created.id]: created.stockDaysLeft ?? 30 }))
        notify(`${m.name} added to your schedule`)
        setCandidate(null)
        setQuery('')
      } catch (err) {
        notify(err.message || 'Could not add medicine', 'amber')
      }
      return
    }

    setSchedule((s) => [...s, { id: 's' + Date.now(), medId: m.id, dose: m.strengths[0], time: '20:00', note: 'Added from safety check', taken: false }])
    setStock((s) => ({ ...s, [m.id]: 30 }))
    notify(`${m.name} added to your schedule`)
    setCandidate(null)
    setQuery('')
  }

  const toggleAllergy = async (allergyOption) => {
    const on = allergies.includes(allergyOption.id)

    if (isAuthenticated && patientProfile?._id) {
      try {
        let res
        if (on) {
          const existing = (patientProfile.allergies || []).find(
            (a) => a.substanceId === allergyOption.id
          )
          if (!existing) return
          res = await removeAllergyApi(patientProfile._id, existing._id)
        } else {
          res = await addAllergyApi(patientProfile._id, {
            substanceId: allergyOption.id,
            substanceName: allergyOption.label,
          })
        }
        if (res?.profile) {
          setPatientProfile(res.profile)
          setAllergies(
            (res.profile.allergies || [])
              .filter((a) => a.verificationStatus !== 'refuted')
              .map((a) => a.substanceId)
          )
        }
      } catch (err) {
        notify(err.message || 'Could not update allergy', 'amber')
      }
      return
    }

    setAllergies((x) => (on ? x.filter((i) => i !== allergyOption.id) : [...x, allergyOption.id]))
  }

  const toggleCondition = async (conditionOption) => {
    const on = conditions.includes(conditionOption.id)

    if (isAuthenticated && patientProfile?._id) {
      try {
        let res
        if (on) {
          const existing = (patientProfile.medicalConditions || []).find(
            (c) => (c.conditionId || String(c.name || '').toLowerCase()) === conditionOption.id
          )
          if (!existing) return
          res = await removeConditionApi(patientProfile._id, existing._id)
        } else {
          res = await addConditionApi(patientProfile._id, {
            conditionId: conditionOption.id,
            name: conditionOption.label,
          })
        }
        if (res?.profile) {
          setPatientProfile(res.profile)
          setConditions(
            (res.profile.medicalConditions || [])
              .filter((c) => c.status !== 'resolved')
              .map((c) => c.conditionId || String(c.name || '').toLowerCase())
          )
        }
      } catch (err) {
        notify(err.message || 'Could not update condition', 'amber')
      }
      return
    }

    setConditions((x) => (on ? x.filter((i) => i !== conditionOption.id) : [...x, conditionOption.id]))
  }

  const missed = async () => {
    if (!nextDose) { notify('No pending doses to simulate', 'sky'); return }
    const m = getMed(nextDose.medId)
    const medName = m?.name || nextDose.medId

    if (isAuthenticated) {
      try {
        const res = await simulateMissedCheckInApi({
          medicineName: medName,
          graceMinutes: grace,
        })
        setFeed(res?.feed || [])
        notify(`Check-in sent to ${caregiver?.name || 'your caregiver'} (amber, not alarm red)`, 'amber')
      } catch (err) {
        notify(err.message || 'Could not record check-in', 'amber')
      }
      return
    }

    setFeed((f) => [{ id: Date.now(), tone: 'amber', t: 'Just now', msg: `${medName} not confirmed after ${grace} min. Aarav got a calm check-in.` }, ...f].slice(0, 5))
    notify('Check-in sent to Aarav (amber, not alarm red)', 'amber')
  }

  const handleRefillRemind = async (s, m) => {
    if (isAuthenticated) {
      try {
        await updateMedicationApi(s.id, { refillReminded: true })
        setReminded((r) => ({ ...r, [s.id]: true }))
        notify(`Refill reminder set for ${m.name}`)
      } catch (err) {
        notify(err.message || 'Could not set refill reminder', 'amber')
      }
      return
    }
    setReminded((r) => ({ ...r, [s.medId]: true }))
    notify(`Refill reminder set for ${m.name}`)
  }

  const tl = (ts) => ts.tone
  useEffect(() => { if (candidate && !CATALOG.find((m) => m.id === candidate)) setCandidate(null) }, [candidate])
  useEffect(() => {
    runSafetyTests()
  }, [])

  const lowest = schedule
    .map((s) => ({
      medId: s.medId,
      left: stock[isAuthenticated ? s.id : s.medId] ?? 30,
    }))
    .sort((a, b) => a.left - b.left)[0]
  const critCount = alerts.filter((a) => a.severity === 'critical' || a.severity === 'major').length

  if (loading) {
    return (
      <section className="dash-sec" id="dashboard">
        <div className="wrap">
          <p>Loading your medication dashboard...</p>
        </div>
      </section>
    )
  }

  return (
    <section className="dash-sec" id="dashboard">
      <div className="wrap">
        <div className="dash-head">
          <div>
            <span className="eyebrow">{isAuthenticated ? `Welcome, ${user.name}` : 'Live dashboard'}</span>
            <h2>Your medication day, <em>under control</em></h2>
          </div>
          <div className="dash-meta">
            <span className="date-chip"><Clock size={14} /> {today.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <span className="demo-chip">{isAuthenticated ? 'Synced account' : 'Demo data'}</span>
            <button className="btn ghost sm" onClick={reset}>
              {isAuthenticated ? <><RefreshCw size={14} /> Sync</> : <><RotateCcw size={14} /> Reset</>}
            </button>
          </div>
        </div>

        <div className="dgrid">
          {/* Schedule */}
          <Card className="c-sched" title="Today's schedule" icon={Pill} right={<span className="count">{taken}/{schedule.length} taken</span>}>
            <div className="pbar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style={{ width: pct + '%' }} /></div>
            <ul className="doses">
              {[...schedule].sort((a, b) => a.time.localeCompare(b.time)).map((s) => {
                const m = getMed(s.medId) || { name: s.medId }
                const isNext = nextDose && nextDose.id === s.id
                return (
                  <li key={s.id} className={`dose ${s.taken ? 'taken' : ''} ${isNext ? 'next' : ''}`}>
                    <span className="pillbox"><PillIcon id={s.medId} /></span>
                    <span className="dose-t"><b>{m.name} <em>{s.dose}</em></b><small>{fmt(s.time)} · {s.note}</small></span>
                    {isNext && <span className="tag-next">Next</span>}
                    <button className={`take ${s.taken ? 'on' : ''}`} onClick={() => toggle(s.id)} aria-pressed={s.taken} aria-label={`${s.taken ? 'Undo' : 'Mark'} ${m.name} as taken`}>
                      <Check size={15} /> {s.taken ? 'Taken' : 'Mark taken'}
                    </button>
                    <button className="x-btn" onClick={() => remove(s.id)} aria-label={`Remove ${m.name}`}><Trash2 size={14} /></button>
                  </li>
                )
              })}
              {!schedule.length && <li className="empty">No medicines yet. Use the safety check to add one.</li>}
            </ul>
          </Card>

          {/* Adherence */}
          <Card className="c-adh" title="Adherence" icon={Flame} right={<span className="count">7-day avg {avg}%</span>}>
            <div className="adh-top">
              <div className="bigring" style={{ '--p': pct }}><span><b>{pct}</b>%</span></div>
              <div className="adh-txt">
                <b>
                  {!schedule.length
                    ? 'No medicines scheduled today'
                    : pct === 100
                      ? 'All done for today'
                      : `${schedule.length - taken} dose${schedule.length - taken === 1 ? '' : 's'} left today`}
                </b>
                <small>{isAuthenticated ? 'Calculated from your dose logs' : '4-day full streak before today'}</small>
              </div>
            </div>
            <div className="bars" onMouseLeave={() => setHover(null)}>
              {week.map((v, i) => (
                <div key={i} className={`bar-col ${i === 6 ? 'today' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${labels[i]} ${v}%`}>
                  <span className={`bar-tip ${hover === i ? 'show' : ''}`}>{v}%</span>
                  <i style={{ height: Math.max(6, v) + '%' }} className={v === 100 ? 'full' : v < 80 ? 'low' : ''} />
                  <small>{labels[i]}</small>
                </div>
              ))}
            </div>
          </Card>

          {/* Status */}
          <Card className="c-status" title="Safety status" icon={ShieldCheck}>
            <div className={`status ${alerts.length ? (critCount ? 'bad' : 'warn') : 'good'}`}>
              {alerts.length ? <ShieldAlert size={34} /> : <ShieldCheck size={34} />}
              <b>{alerts.length ? `${alerts.length} item${alerts.length > 1 ? 's' : ''} to review` : 'No conflicts found'}</b>
              <small>{alerts.length ? 'See the explanations below and raise them with a pharmacist.' : 'Checked against all rules in this demo set.'}</small>
            </div>
            <dl className="kv"><div><dt>Medicines</dt><dd>{schedule.length}</dd></div><div><dt>Allergies</dt><dd>{allergies.length}</dd></div><div><dt>Rules run</dt><dd>{alerts.length ? 'Flagged' : 'Clear'}</dd></div></dl>
          </Card>

          {/* Safety checker */}
          <Card className="c-check" title="Check a new medicine" icon={Search} right={<span className="hint">Screens against your list and allergies</span>}>
            <label className="search"><Search size={16} /><input value={query} onChange={(e) => { setQuery(e.target.value); setCandidate(null) }} placeholder="Search a medicine, brand or ingredient" aria-label="Search medicine" /></label>
            <div className="chips" role="listbox" aria-label="Medicine suggestions">
              {!query && <span className="chips-l">Try:</span>}
              {quickList.map((m) => (
                <button key={m.id} role="option" aria-selected={candidate === m.id} className={`chip ${candidate === m.id ? 'on' : ''}`} onClick={() => setCandidate(m.id)}>{m.name}</button>
              ))}
              {query && !quickList.length && <span className="chips-l">No match in the demo catalog.</span>}
            </div>
            <div className="result" aria-live="polite">
              {!candidate && <p className="placeholder"><Info size={15} /> Pick a medicine to see how it fits with what you already take.</p>}
              {candidate && alreadyOn && <p className="placeholder"><Info size={15} /> {getMed(candidate).name} is already on your list.</p>}
              {candidate && !alreadyOn && result && (
                <>
                  <div className="res-h"><b>{getMed(candidate).name}</b> <small>{getMed(candidate).cls} · {getMed(candidate).strengths.join(' / ')}</small></div>
                  {result.length === 0 && (
                    <div className="alert good"><ShieldCheck size={18} /><div><b>No known conflicts in the demo rules</b><p>The demo covers a limited set of medicines. Confirm with a pharmacist before starting anything new.</p></div></div>
                  )}
                  {result.map((a) => (
                    <article key={a.key} className={`alert ${SEV[a.severity].cls}`}>
                      <AlertTriangle size={18} />
                      <div>
                        <div className="a-top"><span className="sev">{SEV[a.severity].label}</span><span className="rule">{a.kind} · Rule {a.rule}</span></div>
                        <b>{a.title}</b>
                        {a.pair && <small className="pair">{a.pair}</small>}
                        <p><strong>Why:</strong> {a.why}</p>
                        <p><strong>Next step:</strong> {a.next}</p>
                      </div>
                    </article>
                  ))}
                  <div className="res-act">
                    <button className="btn primary sm" onClick={addCandidate}><Plus size={15} /> {result.length ? 'Add anyway (prescriber approved)' : 'Add to my schedule'}</button>
                    <button className="btn ghost sm" onClick={() => setCandidate(null)}>Dismiss</button>
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* Alerts */}
          <Card className="c-alerts" title="Active alerts" icon={AlertTriangle} right={<span className={`count ${alerts.length ? 'warn' : ''}`}>{alerts.length}</span>}>
            {alerts.length === 0 && <div className="alert good"><ShieldCheck size={18} /><div><b>All clear</b><p>No interactions, duplicates or allergy matches among your current medicines.</p></div></div>}
            <div className="alert-list">
              {alerts.map((a) => (
                <article key={a.key} className={`alert ${SEV[a.severity].cls}`}>
                  <AlertTriangle size={18} />
                  <div>
                    <div className="a-top"><span className="sev">{SEV[a.severity].label}</span><span className="rule">{a.kind} · {a.rule}</span></div>
                    <b>{a.title}</b>
                    <p>{a.why}</p>
                    <p className="nx"><strong>Next:</strong> {a.next}</p>
                    {a.source && (
                      <p className="nx">
                        <strong>Evidence:</strong> {a.source}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <ul className="checks">
              <li><Check size={15} /> <span><b>Interactions</b> screened across {schedule.length} medicines</span></li>
              <li><Check size={15} /> <span><b>Duplicates</b> matched by active ingredient</span></li>
              <li><Check size={15} /> <span><b>Allergies</b> compared against {allergies.length} recorded</span></li>
            </ul>
          </Card>

          {/* Care circle */}
          <Card
            className="c-care"
            title="Care Circle"
            icon={Users}
            right={<Link className="link-btn" to="/dashboard/caregivers">Manage</Link>}
          >
            <div className="members">
              {isAuthenticated ? (
                caregiver ? (
                  <div className="member">
                    <span className="av a">{caregiver.name.charAt(0).toUpperCase()}</span>
                    <span><b>{caregiver.name}</b><small>{caregiver.relation} · {caregiver.enabled ? 'missed-dose alerts' : 'paused'}</small></span>
                  </div>
                ) : (
                  <p className="empty">No caregiver added yet. Configure one in Caregivers.</p>
                )
              ) : (
                <>
                  <div className="member"><span className="av a">A</span><span><b>Aarav</b><small>Son · missed-dose alerts</small></span></div>
                  <div className="member"><span className="av b"><Stethoscope size={16} /></span><span><b>Dr. Iyer</b><small>Weekly adherence report</small></span></div>
                </>
              )}
            </div>
            <div className="seg" role="group" aria-label="Notify after">
              <span>Notify after</span>
              {[15, 30, 60].map((g) => <button key={g} className={grace === g ? 'on' : ''} onClick={() => setGrace(g)} aria-pressed={grace === g}>{g} min</button>)}
            </div>
            <button className="btn amber sm full" onClick={missed}><Bell size={15} /> Simulate a missed dose</button>
            <ul className="feed">
              {feed.map((f) => <li key={f.id} className={tl(f)}><i /><span><small>{f.t}</small>{f.msg}</span></li>)}
            </ul>
          </Card>

          {/* Refills */}
          <Card className="c-refill" title="Refill tracker" icon={PackageOpen}>
            <ul className="refills">
              {schedule.map((s) => {
                const m = getMed(s.medId) || { name: s.medId }
                const key = isAuthenticated ? s.id : s.medId
                const left = stock[key] ?? 30
                const low = left <= 7
                return (
                  <li key={s.id}>
                    <div className="rf-t"><b>{m.name}</b><small className={low ? 'low' : ''}>{left} days left</small></div>
                    <div className="rf-bar"><i className={low ? 'low' : ''} style={{ width: Math.min(100, (left / 30) * 100) + '%' }} /></div>
                    {low && (
                      <button className="link-btn" disabled={reminded[key]} onClick={() => handleRefillRemind(s, m)}>
                        {reminded[key] ? 'Reminder set' : 'Remind me to refill'}
                      </button>
                    )}
                  </li>
                )
              })}
              {!schedule.length && <li className="empty">No active medicines to track refills for.</li>}
            </ul>
            {lowest && (
              <div className={`next-refill ${lowest.left <= 7 ? '' : 'ok'}`}>
                <PackageOpen size={16} /> <span>Next refill: <b>{getMed(lowest.medId)?.name || lowest.medId}</b> in {lowest.left} days</span>
              </div>
            )}
          </Card>

          {/* Allergies */}
          <Card className="c-allergy" title="Allergies & conditions" icon={ShieldAlert}>
            <p className="muted-p">Toggle what applies. Alerts update instantly.</p>
            <div className="toggles">
              {ALLERGY_OPTIONS.map((a) => {
                const on = allergies.includes(a.id)
                return (
                  <button key={a.id} className={`tg ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleAllergy(a)}>
                    <span className="sw"><i /></span><span><b>{a.label}</b><small>{on ? 'Recorded' : 'Not recorded'}</small></span>
                  </button>
                )
              })}
            </div>

            <div className="sub-h">Medical conditions</div>

            <div className="toggles">
              {CONDITION_OPTIONS.map((c) => {
                const on = conditions.includes(c.id)

                return (
                  <button
                    key={c.id}
                    className={`tg ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleCondition(c)}
                  >
                    <span className="sw"><i /></span>
                    <span>
                      <b>{c.label}</b>
                      <small>{on ? 'Recorded' : 'Not recorded'}</small>
                    </span>
                  </button>
                )
              })}
            </div>

            <p className="tip"><Info size={14} /> Try adding Ibuprofen, then switch on NSAIDs.</p>
          </Card>
        </div>
      </div>
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.msg}<button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Dismiss"><X size={13} /></button></div>)}</div>
    </section>
  )
}
