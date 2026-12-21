// In-memory access token storage (never stored in localStorage).
let accessToken = null

const getCookie = (name) => {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : ''
}

export const getAccessToken = () => accessToken
export const setAccessToken = (token) => {
  accessToken = token || null
}

async function apiRequest(path, { method = 'GET', body, includeCsrf = false } = {}) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  if (includeCsrf) {
    const csrf = getCookie('csrfToken')
    if (csrf) {
      headers['x-csrf-token'] = csrf
    }
  }

  const res = await fetch(`/api/auth${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const err = new Error(data.message || 'Authentication request failed')
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

export async function register({ name, email, password, confirmPassword, role = 'patient' }) {
  const res = await apiRequest('/register', {
    method: 'POST',
    body: { name, email, password, confirmPassword, role },
  })
  setAccessToken(res.data?.accessToken)
  return res.data
}

export async function login({ email, password }) {
  const res = await apiRequest('/login', {
    method: 'POST',
    body: { email, password },
  })
  setAccessToken(res.data?.accessToken)
  return res.data
}

export async function refreshSession() {
  if (!getCookie('csrfToken')) return null
  const res = await apiRequest('/refresh', {
    method: 'POST',
    includeCsrf: true,
  })
  setAccessToken(res.data?.accessToken)
  return res.data
}

export async function logout() {
  try {
    await apiRequest('/logout', {
      method: 'POST',
      includeCsrf: true,
    })
  } finally {
    setAccessToken(null)
  }
}

export async function getMe() {
  const res = await apiRequest('/me', { method: 'GET' })
  return res.data?.user || null
}
