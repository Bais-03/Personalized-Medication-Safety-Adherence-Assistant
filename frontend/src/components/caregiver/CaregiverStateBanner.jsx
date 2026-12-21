import { ShieldAlert, AlertCircle, Info, Loader2 } from 'lucide-react'

export function CaregiverLoading({ label = 'Loading...' }) {
  return (
    <div className="person-a-card">
      <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Loader2 size={16} /> {label}
      </p>
    </div>
  )
}

export function CaregiverError({ error }) {
  if (!error) return null
  const isDenied = error.status === 403
  return (
    <div className={`alert ${isDenied ? 'mod' : 'crit'}`} role="alert">
      {isDenied ? <ShieldAlert size={18} /> : <AlertCircle size={18} />}
      <div>
        <b>{isDenied ? 'Access not granted' : 'Could not load data'}</b>
        <p>{error.message}</p>
      </div>
    </div>
  )
}

export function CaregiverEmpty({ message }) {
  return (
    <div className="person-a-card">
      <p className="empty" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Info size={16} /> {message}
      </p>
    </div>
  )
}

export function PatientSelector({ patients, selectedId, onChange, label = 'Select patient' }) {
  if (!patients.length) return null
  return (
    <div className="person-a-card report-toolbar">
      <label>
        {label}
        <select value={selectedId} onChange={(e) => onChange(e.target.value)}>
          {patients.map((p) => (
            <option key={p.patientId} value={p.patientId}>
              {p.patientName || 'Patient'} ({p.relationship})
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
