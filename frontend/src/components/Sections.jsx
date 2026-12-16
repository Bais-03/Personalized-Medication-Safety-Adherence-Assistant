import { useState } from 'react'
import {
  Clock, ArrowLeftRight, Copy, AlertTriangle, BellRing, BarChart3, Check, ArrowRight, Plus,
  ShieldCheck, Users, Lock, FileText, Layers,
} from 'lucide-react'
import { useReveal } from '../hooks.js'
import { ShelfScene, CircleScene, Capsule, Tablet } from './Illustrations.jsx'

export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useReveal()
  return <Tag ref={ref} className={`rv ${className}`} style={{ transitionDelay: delay + 'ms' }}>{children}</Tag>
}

export function Features() {
  return (
    <section className="features" id="features">
      <div className="wrap">
        <Reveal className="sec-head"><span className="eyebrow light">Capabilities</span><h2>More than a reminder app. <em>A second pair of eyes.</em></h2>
          <p>Six tools that work from the same medicine list, so a change in one place is checked everywhere.</p></Reveal>
        <div className="bento">
          <Reveal className="bt big">
            <span className="bt-ic"><ArrowLeftRight size={22} /></span>
            <h3>Interaction checks graded by severity</h3>
            <p>New medicines are screened against your whole list. Each result names the rule that fired, explains the mechanism in plain language and suggests what to ask your pharmacist.</p>
            <div className="ladder" aria-label="Severity levels">
              {[['Minor', 'minor', 'Monitor'], ['Moderate', 'mod', 'Discuss'], ['Major', 'major', 'Avoid unless prescribed'], ['Critical', 'crit', 'Do not take']].map(([l, c, s], i) => (
                <div key={l} className={`rung ${c}`} style={{ '--i': i }}><b>{l}</b><small>{s}</small></div>
              ))}
            </div>
          </Reveal>
          <Reveal className="bt" delay={80}><span className="bt-ic"><Clock size={22} /></span><h3>Smart schedules</h3><p>Flexible dose times, food notes and refill reminders that fit your routine.</p></Reveal>
          <Reveal className="bt" delay={140}><span className="bt-ic"><Copy size={22} /></span><h3>Duplicate detection</h3><p>Different brands with the same active ingredient, such as Crocin and Dolo 650, are flagged.</p></Reveal>
          <Reveal className="bt" delay={200}><span className="bt-ic"><AlertTriangle size={22} /></span><h3>Allergy alerts</h3><p>Every medicine is matched against the allergies and conditions you record.</p></Reveal>
          <Reveal className="bt" delay={260}><span className="bt-ic"><BellRing size={22} /></span><h3>Missed-dose follow-up</h3><p>A gentle nudge when a dose is not confirmed in time, then your Care Circle if you want.</p></Reveal>
          <Reveal className="bt wide" delay={320}>
            <div><span className="bt-ic"><BarChart3 size={22} /></span><h3>Progress reports</h3><p>Daily and weekly adherence you can share with your doctor before a review.</p></div>
            <div className="spark" aria-hidden="true">{[60, 80, 100, 70, 100, 100, 90, 100].map((h, i) => <i key={i} style={{ height: h + '%', '--d': i * 90 + 'ms' }} />)}</div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export function HowItWorks() {
  const steps = [
    { n: 1, t: 'Add your medicines', p: 'Enter your list, doses and allergies once. Brands map to their active ingredient automatically.', v: <div className="mini-list"><span><Capsule size={22} /> Metformin 500 mg</span><span><Tablet size={22} fill="#99F6E4" stroke="#0F766E" /> Amlodipine 5 mg</span><span className="add"><Plus size={14} /> Add medicine</span></div> },
    { n: 2, t: 'We check for risks', p: 'A rule engine screens for interactions, duplicates and contraindications, and shows the rule that matched.', v: <div className="mini-alert"><AlertTriangle size={16} /><div><b>Moderate</b><small>Rule R-106 · Simvastatin + Amlodipine</small></div></div> },
    { n: 3, t: 'Stay on track', p: 'Reminders, explained warnings and a suggested next step you can take to your pharmacist.', v: <div className="mini-done"><Check size={16} /> 4 of 4 doses taken<i /></div> },
  ]
  return (
    <section className="how" id="how">
      <div className="wrap">
        <Reveal className="sec-head"><span className="eyebrow">How it works</span><h2>Safer in <em>three steps</em></h2></Reveal>
        <div className="steps">
          <div className="steps-line" aria-hidden="true" />
          {steps.map((s, i) => (
            <Reveal key={s.n} className="step" delay={i * 120}>
              <span className="step-n">{s.n}</span>
              <div className="step-v">{s.v}</div>
              <h3>{s.t}</h3><p>{s.p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CareCircle({ openAuth }) {
  return (
    <section className="circle" id="circle">
      <div className="wrap two">
        <Reveal><CircleScene /></Reveal>
        <Reveal delay={100}>
          <span className="eyebrow">Care Circle</span>
          <h2>Someone looking out for you, <em>without the alarm</em></h2>
          <p className="lead">Invite a family member or friend. If a dose goes unconfirmed, they receive a calm check-in, shown in amber rather than emergency red.</p>
          <ul className="ticks">
            <li><Check size={16} /> You choose what is shared: adherence status and missed-dose alerts only</li>
            <li><Check size={16} /> Set the wait time before anyone is notified: 15, 30 or 60 minutes</li>
            <li><Check size={16} /> Weekly summary for your doctor, on your terms</li>
          </ul>
          <button className="btn primary" onClick={() => openAuth('signup')}>Create a circle <ArrowRight size={16} /></button>
        </Reveal>
      </div>
    </section>
  )
}

export function About() {
  const P = [
    [Layers, 'Rule-based', 'The same input always gives the same warning, so results are repeatable and reviewable.'],
    [FileText, 'Structured inputs', 'Works from a medicine list, a schedule and recorded allergies.'],
    [Lock, 'Demo data only', 'No real patient records are used, sent or stored.'],
  ]
  return (
    <section className="about" id="about">
      <div className="wrap two rev">
        <Reveal>
          <span className="eyebrow light">About</span>
          <h2>Built to support clinicians, <em>not replace them</em></h2>
          <p className="lead">This prototype helps people spot medication risks early. Every warning shows its rule and severity, so it is easy to understand and to discuss with a professional.</p>
          <div className="principles">
            {P.map(([I, t, d]) => <div key={t}><span><I size={18} /></span><div><b>{t}</b><small>{d}</small></div></div>)}
          </div>
          <div className="limits"><b>Limitations.</b> It does not diagnose or prescribe and does not cover every drug pair. Always confirm with a doctor or pharmacist.</div>
        </Reveal>
        <Reveal delay={100}><ShelfScene /></Reveal>
      </div>
    </section>
  )
}

const QA = [
  ['Does it replace my doctor or pharmacist?', 'No. It supports healthcare professionals by surfacing possible risks. Always confirm decisions with a qualified professional.'],
  ['How are interactions checked?', 'A deterministic rule engine matches your medicines against interaction, duplicate and allergy rules, then explains the match and the severity.'],
  ['Is my data real?', 'This prototype uses representative test data. The sign-up form does not send or store anything.'],
  ['Can a caregiver see my medicines?', 'Only what you share. The Care Circle is built around adherence status and missed-dose alerts.'],
  ['Why do brands like Crocin and Dolo 650 get flagged together?', 'Both contain paracetamol. Brand names differ, but the active ingredient is what counts toward a daily limit.'],
]
export function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="faq" id="faq">
      <div className="wrap faq-in">
        <Reveal className="faq-side">
          <span className="eyebrow">FAQ</span>
          <h2>Common <em>questions</em></h2>
          <p className="lead">Short answers about how the assistant works and what it does not do.</p>
          <div className="faq-note"><ShieldCheck size={18} /><span>Not medical advice. For urgent concerns, contact a healthcare professional.</span></div>
        </Reveal>
        <div className="faq-list">
          {QA.map(([q, a], i) => (
            <Reveal key={q} delay={i * 60}>
              <div className={`qa ${open === i ? 'open' : ''}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}><span>{q}</span><Plus size={18} /></button>
                <div className="qa-body"><div><p>{a}</p></div></div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Cta({ openAuth }) {
  return (
    <section className="cta-sec">
      <div className="wrap">
        <Reveal className="cta">
          <Capsule className="fp fp1" size={58} /><Tablet className="fp fp2" size={46} /><Capsule className="fp fp3" size={42} rot={25} a="#0369A1" />
          <h2>Take the guesswork out of medicines</h2>
          <p>Create a free demo account in seconds. No real data, nothing stored.</p>
          <div className="hero-cta">
            <button className="btn light lg" onClick={() => openAuth('signup')}>Sign up <ArrowRight size={18} /></button>
            <a className="btn outline-light lg" href="#dashboard">Back to the dashboard</a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div className="foot-brand">
          <span className="brand-mark"><ShieldCheck size={20} /></span>
          <div><b>Personalized Medication Safety &amp; Adherence Assistant</b><small>Prototype built with test data. Not medical advice.</small></div>
        </div>
        <nav aria-label="Footer"><a href="#dashboard">Dashboard</a><a href="#features">Features</a><a href="#about">About</a><a href="#faq">FAQ</a></nav>
      </div>
    </footer>
  )
}
