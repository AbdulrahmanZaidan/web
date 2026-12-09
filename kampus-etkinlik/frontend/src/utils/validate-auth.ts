// Vizedeki alan kontrolleri. E-posta biçimi backend'deki User şemasıyla aynı.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface AuthErrors { name?: string; email?: string; password?: string; password2?: string }

export function validateLogin(email: string, password: string): AuthErrors {
  const errors: AuthErrors = {}
  if (!EMAIL.test(email.trim())) errors.email = 'Geçerli bir e-posta girin.'
  if (password.length < 6) errors.password = 'Şifre en az 6 karakter olmalı.'
  return errors
}

export function validateRegister(name: string, email: string, password: string, password2: string): AuthErrors {
  const errors = validateLogin(email, password)
  if (name.trim().length < 3) errors.name = 'Ad soyad en az 3 karakter olmalı.'
  if (password2 !== password || !password2) errors.password2 = 'Şifreler aynı değil.'
  return errors
}
