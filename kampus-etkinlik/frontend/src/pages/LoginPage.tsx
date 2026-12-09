import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getErrorMessage, getErrorStatus } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { validateLogin, type AuthErrors } from '../utils/validate-auth'

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<AuthErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const found = validateLogin(email, password)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await login(email.trim(), password)
      navigate('/admin')
    } catch (err) {
      // Hangisinin yanlış olduğu söylenmez. Form temizlenmez.
      setSubmitError(getErrorStatus(err) === 401 ? 'E-posta ya da şifre hatalı.' : getErrorMessage(err))
      setSubmitting(false)
    }
  }

  return <><title>Giriş Yap — Kampüs Etkinlikleri</title><h2>Giriş Yap</h2>
    <form className="event-form auth-form" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
      {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}
      <div className="form-field">
        <label htmlFor="email">E-posta</label>
        <input id="email" name="email" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'email-error' : undefined} />
        {errors.email && <span className="hata-metni" id="email-error" role="alert">{errors.email}</span>}
      </div>
      <div className="form-field">
        <label htmlFor="password">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={errors.password ? true : undefined} aria-describedby={errors.password ? 'password-error' : undefined} />
        {errors.password && <span className="hata-metni" id="password-error" role="alert">{errors.password}</span>}
      </div>
      <button type="submit" disabled={submitting}>{submitting ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
    </form>
    <p className="auth-links"><Link to="/forgot-password">Şifremi unuttum</Link><Link to="/register">Hesabın yok mu? Kayıt ol</Link></p>
  </>
}
export default LoginPage
