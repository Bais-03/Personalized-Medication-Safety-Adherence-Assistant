import { useEffect, useState } from 'react'
import { ArrowRight, Check, ShieldCheck, Users, Copy, AlertTriangle, Bell, PlayCircle } from 'lucide-react'
import { Capsule, Tablet } from './Illustrations.jsx'

const DOSES = [
  { n: 'Metformin', d: '500 mg', t: '8:00 AM', pill: 'tab2' },
  { n: 'Amlodipine', d: '5 mg', t: '1:00 PM', pill: 'cap' },
  { n: 'Dolo 650', d: '650 mg', t: '6:30 PM', pill: 'tab' },
  { n: 'Atorvastatin', d: '10 mg', t: '9:00 PM', pill: 'cap' },
]
const TOASTS = [
  { icon: ShieldCheck, tone: 'green', t: 'Interactions checked', s: '4 medicines · 0 conflicts' },
  { icon: Copy, tone: 'amber', t: 'Duplicate spotted', s: 'Crocin and Dolo 650: paracetamol' },
  { icon: Users, tone: 'sky', t: 'Care Circle notified', s: 'Aarav was told about the 1:00 PM dose' },
  { icon: AlertTriangle, tone: 'red', t: 'Allergy match', s: 'Amoxicillin vs penicillin allergy' },
]

export default function Hero({ openAuth, openDashboard }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setStep((s) => (s + 1) % 4), 2600)
    return () => clearInterval(id)
  }, [])
  const done = 1 + step
  const pct = Math.round((done / 4) * 100)
  const R = 34, C = 2 * Math.PI * R
  const T = TOASTS[step]

  return (
    <section className="hero" id="top">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-glow g1" aria-hidden="true" /><div className="hero-glow g2" aria-hidden="true" />
      <Capsule className="fp fp1" size={64} /><Tablet className="fp fp2" size={52} /><Capsule className="fp fp3" size={48} rot={30} a="#0369A1" />
      <div className="wrap hero-in">
        <div className="hero-copy">
          <span className="kicker"><ShieldCheck size={15} /> Personalized Medication Safety &amp; Adherence Assistant</span>
          <h1>Take the right medicine. <em>At the right time.</em> Without second-guessing.</h1>
          <p className="hero-lead">Schedules, interaction screening, duplicate detection and allergy checks in one calm workspace. Every warning shows the rule behind it and a sensible next step to raise with your pharmacist.</p>
          <div className="hero-cta">
            <button className="btn primary lg" onClick={openDashboard}>Start free demo <ArrowRight size={18} /></button>
            <button className="btn outline-light lg" onClick={openDashboard}><PlayCircle size={18} /> Try the live dashboard</button>
          </div>
          <ul className="hero-points">
            <li><Check size={15} /> Explainable alerts</li><li><Check size={15} /> Caregiver support</li><li><Check size={15} /> Supports your doctor</li>
          </ul>
        </div>

        <div className="hero-visual">
          <div className="device" aria-label="Preview of today's medication schedule">
            <div className="device-bar"><span /><span /><span /><b>Today · Medication schedule</b></div>
            <div className="device-top">
              <svg width="88" height="88" viewBox="0 0 88 88" className="ring" aria-hidden="true">
                <circle cx="44" cy="44" r={R} className="ring-bg" />
                <circle cx="44" cy="44" r={R} className="ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 44 44)" />
                <text x="44" y="49" textAnchor="middle" className="ring-t">{pct}%</text>
              </svg>
              <div><b>{done} of 4 doses taken</b><small>Next: {DOSES[Math.min(done, 3)].n} at {DOSES[Math.min(done, 3)].t}</small>
                <span className="mini-ok"><ShieldCheck size={13} /> No interactions found</span></div>
            </div>
            <ul className="device-list">
              {DOSES.map((d, i) => {
                const taken = i < done
                return (
                  <li key={d.n} className={taken ? 'taken' : ''}>
                    <span className="d-pill">{d.pill === 'tab' ? <Tablet size={30} /> : d.pill === 'tab2' ? <Tablet size={30} fill="#99F6E4" stroke="#0F766E" /> : <Capsule size={30} />}</span>
                    <span className="d-txt"><b>{d.n}</b><small>{d.d} · {d.t}</small></span>
                    <span className="d-st">{taken ? <><Check size={13} /> Taken</> : i === done ? 'Due' : 'Later'}</span>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className={`toast-card ${T.tone}`} key={step}>
            <span className="tc-ic"><T.icon size={18} /></span>
            <span><b>{T.t}</b><small>{T.s}</small></span>
          </div>
          <div className="floating-chip fc1"><Bell size={15} /> Reminder in 10 min</div>
        </div>
      </div>
    </section>
  )
}
