import { getAccessToken, refreshSession } from './authClient.js'

export async function authFetch(url, { method = 'GET', body } = {}, retry = true) {
  const token = getAccessToken()
  if (!token) {
    const err = new Error('Not authenticated')
    err.status = 401
    throw err
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && retry) {
    const refreshed = await refreshSession().catch(() => null)
    if (refreshed?.accessToken) {
      return authFetch(url, { method, body }, false)
    }
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed')
    err.status = res.status
    err.data = data
    throw err
  }

  return data.data
}

// Patient profile, allergies & conditions
export const fetchMyProfile = () => authFetch('/api/patients/me')

export const addAllergyApi = (patientId, { substanceId, substanceName }) =>
  authFetch(`/api/patients/${patientId}/allergies`, {
    method: 'POST',
    body: {
      substanceId,
      substanceName,
      category: 'medication',
      verificationStatus: 'patient_reported',
      source: 'patient',
    },
  })

export const removeAllergyApi = (patientId, allergyId) =>
  authFetch(`/api/patients/${patientId}/allergies/${allergyId}`, {
    method: 'DELETE',
  })

export const addConditionApi = (patientId, { conditionId, name }) =>
  authFetch(`/api/patients/${patientId}/conditions`, {
    method: 'POST',
    body: {
      conditionId,
      name,
      status: 'active',
    },
  })

export const removeConditionApi = (patientId, conditionId) =>
  authFetch(`/api/patients/${patientId}/conditions/${conditionId}`, {
    method: 'DELETE',
  })

// Medications
export const fetchMedicationsApi = () => authFetch('/api/medications')

export const addMedicationApi = (payload) =>
  authFetch('/api/medications', {
    method: 'POST',
    body: payload,
  })

export const updateMedicationApi = (id, payload) =>
  authFetch(`/api/medications/${id}`, {
    method: 'PUT',
    body: payload,
  })

export const togglePauseMedicationApi = (id) =>
  authFetch(`/api/medications/${id}/toggle-pause`, {
    method: 'PATCH',
  })

export const deleteMedicationApi = (id) =>
  authFetch(`/api/medications/${id}`, {
    method: 'DELETE',
  })

// Doses & Adherence reports
export const fetchDosesApi = (date) =>
  authFetch(date ? `/api/doses?date=${encodeURIComponent(date)}` : '/api/doses')

export const recordDoseApi = (payload) =>
  authFetch('/api/doses', {
    method: 'POST',
    body: payload,
  })

export const checkMissedDosesApi = (payload) =>
  authFetch('/api/doses/check-missed', {
    method: 'POST',
    body: payload,
  })

export const fetchAdherenceReportApi = (range = 30) =>
  authFetch(`/api/reports/adherence?range=${encodeURIComponent(range)}`)

// Caregiver & Care Circle feed
export const fetchCaregiverApi = () => authFetch('/api/caregiver')

export const saveCaregiverApi = (payload) =>
  authFetch('/api/caregiver', {
    method: 'PUT',
    body: payload,
  })

export const toggleCaregiverApi = () =>
  authFetch('/api/caregiver/toggle', {
    method: 'PATCH',
  })

export const deleteCaregiverApi = () =>
  authFetch('/api/caregiver', {
    method: 'DELETE',
  })

export const simulateMissedCheckInApi = (payload) =>
  authFetch('/api/caregiver/simulate-missed', {
    method: 'POST',
    body: payload,
  })
