
import { useState } from 'react'
import {
  UserPlus,
  Pill,
  Clock,
  Bell,
  Users,
  FileText,
  ShieldCheck,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react'

const STEPS = [
  {
    title: 'Patient signs up or logs in',
    description: 'The patient enters the application through the login or signup interface.',
    detail: 'The prototype uses simulated authentication. A successful login opens the patient dashboard.',
    icon: UserPlus,
  },
  {
    title: 'Patient adds medicines',
    description: 'The patient enters medicine details and creates a medication schedule.',
    detail: 'The Medication Manager supports medicine selection, dose, time, schedule days, food notes, editing, pausing, and deletion.',
    icon: Pill,
  },
  {
    title: 'Medication schedule is maintained',
    description: 'The system displays the medicines scheduled for the selected day.',
    detail: 'The demo uses the saved medicine schedule to determine which medicines are scheduled on a particular weekday.',
    icon: Clock,
  },
  {
    title: 'Dose status is recorded',
    description: 'The patient can mark a dose as taken or missed.',
    detail: 'Dose History stores the medicine ID, date, scheduled time, status, and confirmation time.',
    icon: CheckCircle2,
  },
  {
    title: 'Missed doses are identified',
    description: 'Overdue doses without a taken confirmation can be marked as missed.',
    detail: 'The patient clicks Check missed doses. This is a manual demo check, not automatic background monitoring.',
    icon: Bell,
  },
  {
    title: 'Caregiver support is configured',
    description: 'A caregiver can be added with selected sharing permissions and a notification delay.',
    detail: 'The prototype stores caregiver information and preferences locally. Invitations and notifications are simulated.',
    icon: Users,
  },
  {
    title: 'Patient adherence report is generated',
    description: 'The patient can review adherence statistics and print the report.',
    detail: 'Reports summarize recorded taken and missed doses over a selected period. They can be printed or saved as PDF.',
    icon: FileText,
  },
]

export default function WorkflowGuide() {
  const [expanded, setExpanded] = useState(0)
  const [completed, setCompleted] = useState([])

  const toggleCompleted = (index) => {
    setCompleted((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index]
    )
  }

  const progress = Math.round((completed.length / STEPS.length) * 100)

  return (
    <section className="person-a-section" id="workflow-guide">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · End-to-end workflow</span>
          <h2>How the Assistant Works</h2>
          <p>Follow the complete patient journey through the prototype.</p>
        </div>

        <button
          className="btn ghost sm"
          onClick={() => {
            setCompleted([])
            setExpanded(0)
          }}
        >
          <RotateCcw size={15} /> Reset checklist
        </button>
      </div>

      <div className="person-a-card workflow-progress-card">
        <div className="workflow-progress-heading">
          <strong>Demo workflow progress</strong>
          <span>{completed.length} / {STEPS.length} completed</span>
        </div>

        <div className="report-progress">
          <div
            className="report-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p>{progress}% of the demo checklist completed.</p>
      </div>

      <div className="workflow-list">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          const isExpanded = expanded === index
          const isCompleted = completed.includes(index)

          return (
            <article className="person-a-card workflow-step" key={step.title}>
              <button
                className="workflow-step-header"
                onClick={() => setExpanded(isExpanded ? -1 : index)}
                aria-expanded={isExpanded}
              >
                <span className="workflow-step-number">
                  {isCompleted ? <CheckCircle2 size={20} /> : index + 1}
                </span>

                <span className="workflow-step-icon">
                  <Icon size={19} />
                </span>

                <span className="workflow-step-title">
                  <strong>{step.title}</strong>
                  <small>{step.description}</small>
                </span>

                <ChevronDown
                  className={isExpanded ? 'rotate' : ''}
                  size={19}
                />
              </button>

              {isExpanded && (
                <div className="workflow-step-details">
                  <p>{step.detail}</p>

                  <label className="workflow-check">
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => toggleCompleted(index)}
                    />
                    Mark this step as completed
                  </label>
                </div>
              )}
            </article>
          )
        })}
      </div>

      <div className="person-a-card workflow-summary">
        <h3><ShieldCheck size={19} /> End-to-end demonstration path</h3>

        <p>
          Login → Add medicines → Review schedule → Record dose →
          Identify missed dose → Configure caregiver → Generate report
        </p>
      </div>

      <p className="person-a-note">
        Checklist completion is for demonstration purposes. It does not
        automatically perform the workflow steps.
      </p>
    </section>
  )
}
