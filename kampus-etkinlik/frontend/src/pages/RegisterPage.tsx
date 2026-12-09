import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth-service'
import { getErrorMessage, getErrorStatus } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { validateRegister, type AuthErrors } from '../utils/validate-auth'

function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [errors, setErrors] = useState<AuthErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const found = validateRegister(name, email, password, password2)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await register(name.trim(), email.trim(), password)
    } catch (err) {
      setSubmitError(getErrorStatus(err) === 409 ? 'Bu e-posta zaten kayıtlı.' : getErrorMessage(err))
      setSubmitting(false)
      return
    }
    // Kayıt oldu: aynı bilgilerle giriş yapılır. Giriş olmazsa giriş sayfasına gidilir.
    try {
      await login(email.trim(), password)
      navigate('/admin')
    } catch {
      navigate('/login')
    }
  }

  return <><title>Kayıt Ol — Kampüs Etkinlikleri</title><h2>Kayıt Ol</h2>
    <form className="event-form auth-form" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
      {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}
      <div className="form-field">
        <label htmlFor="name">Ad Soyad</label>
        <input id="name" name="name" type="text" autoComplete="name" required maxLength={100} value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'name-error' : undefined} />
        {errors.name && <span className="hata-metni" id="name-error" role="alert">{errors.name}</span>}
      </div>
      <div className="form-field">
        <label htmlFor="email">E-posta</label>
        <input id="email" name="email" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'email-error' : undefined} />
        {errors.email && <span className="hata-metni" id="email-error" role="alert">{errors.email}</span>}
      </div>
      <div className="form-field">
        <label htmlFor="password">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={errors.password ? true : undefined} aria-describedby={errors.password ? 'password-error' : undefined} />
        {errors.password && <span className="hata-metni" id="password-error" role="alert">{errors.password}</span>}
      </div>
      <div className="form-field">
        <label htmlFor="password2">Şifre (tekrar)</label>
        <input id="password2" name="password2" type="password" autoComplete="new-password" required value={password2}
          onChange={(e) => setPassword2(e.target.value)}
          aria-invalid={errors.password2 ? true : undefined} aria-describedby={errors.password2 ? 'password2-error' : undefined} />
        {errors.password2 && <span className="hata-metni" id="password2-error" role="alert">{errors.password2}</span>}
      </div>
      <button type="submit" disabled={submitting}>{submitting ? 'Kayıt yapılıyor…' : 'Kayıt ol'}</button>
    </form>
    <p className="auth-links"><Link to="/login">Zaten hesabın var mı? Giriş yap</Link></p>
  </>
}
export default RegisterPage
