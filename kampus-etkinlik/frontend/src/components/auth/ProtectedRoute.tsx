import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Loading } from '../StatusMessage'

// Yönetim, ekleme ve düzenleme sayfaları giriş ister.
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  // Token kontrolü bitmeden karar verilmez; yoksa yenileyen kullanıcı girişe atılır.
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  return children
}
export default ProtectedRoute
