import { useEffect, useRef, useState } from 'react'
import { X, Eye, EyeOff, ShieldCheck, Check } from 'lucide-react'
import { login as loginRequest, register as registerRequest } from '../utils/authClient.js'

export default function AuthModal({ mode, setMode, onClose, onSuccess }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [role, setRole] = useState('patient')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const first = useRef(null)
  const signup = mode === 'signup'

  useEffect(() => {
    first.current?.focus()
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  useEffect(() => { setErr(''); setOk('') }, [mode])

  const submit = async (e) => {
    e.preventDefault()

    let r = ''

    if (signup && name.trim().length < 2) {
      r = 'Please enter your name.'
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      r = 'Enter a valid email address.'
    } else if (pw.length < 8) {
      r = 'Password must be at least 8 characters.'
    } else if (signup && pw !== confirmPw) {
      r = 'Passwords do not match.'
    }

    setErr(r)
    if (r) return

    setSubmitting(true)
    try {
      const data = signup
        ? await registerRequest({
            name: name.trim(),
            email: email.trim(),
            password: pw,
            confirmPassword: confirmPw,
            role,
          })
        : await loginRequest({
            email: email.trim(),
            password: pw,
          })

      setOk(signup ? 'Account created. Redirecting...' : 'Logged in. Redirecting...')
      onSuccess(data)
    } catch (error) {
      setErr(error.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-t">
        <aside className="modal-side" aria-hidden="true">
          <ShieldCheck size={30} />
          <h3>Safer medicines start with a clear picture.</h3>
          <ul><li><Check size={14} /> Explainable alerts</li><li><Check size={14} /> Caregiver support</li><li><Check size={14} /> Secure authentication</li></ul>
        </aside>
        <div className="modal-main">
          <button className="icon-btn x" onClick={onClose} aria-label="Close"><X size={18} /></button>
          <h2 id="auth-t">{signup ? 'Create your account' : 'Welcome back'}</h2>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!signup} onClick={() => setMode('login')}>Log in</button>
            <button type="button" role="tab" aria-selected={signup} onClick={() => setMode('signup')}>Sign up</button>
          </div>
          <form onSubmit={submit} noValidate>
            {signup && <label>Full name<input ref={first} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
            <label>Email<input ref={signup ? null : first} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <label>Password
              <span className="pw"><input type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} />
                <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
            </label>
            {signup && (
              <>
                <label>Confirm password
                  <input type={show ? 'text' : 'password'} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" />
                </label>
                <label>Account role
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="patient">Patient</option>
                    <option value="caregiver">Caregiver</option>
                  </select>
                </label>
              </>
            )}
            <div className="err" role="alert">{err}</div>
            <button className="btn primary full" type="submit" disabled={submitting}>
              {submitting ? 'Please wait...' : signup ? 'Create account' : 'Log in'}
            </button>
            {ok && <div className="ok-box"><Check size={16} /> {ok}</div>}
          </form>
        </div>
      </div>
    </div>
  )
}
