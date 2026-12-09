import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as authService from '../api/auth-service'
import { TOKEN_KEY, getErrorStatus } from '../api/client'
import type { User } from '../types/user'

interface AuthContextValue {
  user: User | null
  // Sayfa açılırken token /auth/me ile kontrol ediliyor mu?
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Token varsa yanıt gelene kadar karar verilmez; yoksa yapacak bir şey yok.
  const [loading, setLoading] = useState(() => localStorage.getItem(TOKEN_KEY) !== null)

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    let ignore = false
    authService.getCurrentUser()
      .then((current) => { if (!ignore) setUser(current) })
      .catch((error: unknown) => {
        // 401: token'ın süresi dolmuş ya da geçersiz → sil.
        if (!ignore && getErrorStatus(error) === 401) localStorage.removeItem(TOKEN_KEY)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [])

  async function login(email: string, password: string) {
    const result = await authService.login(email, password)
    localStorage.setItem(TOKEN_KEY, result.token)
    setUser(result.user)
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (value === null) throw new Error('useAuth, AuthProvider içinde kullanılmalı.')
  return value
}
