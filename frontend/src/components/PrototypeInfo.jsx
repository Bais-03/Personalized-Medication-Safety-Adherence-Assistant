
import {
  ShieldCheck,
  Info,
  AlertTriangle,
  Code2,
  Users,
  Database,
} from 'lucide-react'

const CONTRIBUTIONS = [
  'Medication schedule management: add, edit, pause, and delete medicines.',
  'Dose history: record taken and missed doses and identify overdue doses.',
  'Caregiver support: manage caregiver details and sharing preferences.',
  'Patient reports: calculate adherence statistics from recorded dose history.',
  'Representative test data: use fictional patient records for demonstration.',
  'Workflow documentation: explain the complete patient journey.',
]

export default function PrototypeInfo() {
  return (
    <section className="person-a-section" id="prototype-info">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · Project documentation</span>
          <h2>About This Prototype</h2>
          <p>Understand the purpose, assumptions, and limitations of the demo.</p>
        </div>
      </div>

      <div className="prototype-info-grid">
        <article className="person-a-card">
          <Info size={22} />
          <h3>Project purpose</h3>
          <p>
            The Personalized Medication Safety & Adherence Assistant is a
            prototype designed to demonstrate medication schedule management,
            dose tracking, missed-dose identification, caregiver support,
            and adherence reporting.
          </p>
        </article>

        <article className="person-a-card">
          <Database size={22} />
          <h3>Demo data and storage</h3>
          <p>
            The application uses fictional patient records and browser
            localStorage to demonstrate data persistence. The data is
            stored locally in the browser and is not connected to a
            production database.
          </p>
        </article>

        <article className="person-a-card">
          <Users size={22} />
          <h3>Intended users</h3>
          <p>
            The prototype demonstrates workflows for patients and caregivers.
            It is intended as a software demonstration and can support
            discussions with qualified healthcare professionals.
          </p>
        </article>

        <article className="person-a-card">
          <Code2 size={22} />
          <h3>Person A contribution</h3>
          <ul>
            {CONTRIBUTIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      </div>

      <div className="person-a-card prototype-assumptions">
        <h3><ShieldCheck size={20} /> Assumptions</h3>
        <ul>
          <li>Patients enter correct medicine and schedule information.</li>
          <li>Patient and caregiver details are fictional demonstration data.</li>
          <li>Dose status is recorded manually by the user.</li>
          <li>Adherence percentages use recorded taken and missed doses.</li>
          <li>Caregiver notification preferences are stored as demo settings.</li>
        </ul>
      </div>

      <div className="person-a-card prototype-limitations">
        <h3><AlertTriangle size={20} /> Limitations</h3>
        <ul>
          <li>No real authentication or account security.</li>
          <li>No backend server or shared cloud database.</li>
          <li>No actual email, SMS, push notification, or automatic reminder.</li>
          <li>No automatic background monitoring of medication doses.</li>
          <li>No verification of prescriptions, drug interactions, or clinical suitability.</li>
          <li>Local demo data may be lost if browser storage is cleared.</li>
        </ul>
      </div>

      <div className="prototype-safety-notice">
        <ShieldCheck size={24} />
        <div>
          <h3>Important medical safety statement</h3>
          <p>
            This application is a demonstration prototype and is not a
            substitute for professional medical advice, diagnosis, or
            treatment. It does not prescribe medicines or recommend changes
            to prescribed doses. Patients should consult qualified healthcare
            professionals for medication-related decisions.
          </p>
        </div>
      </div>
    </section>
  )
}
