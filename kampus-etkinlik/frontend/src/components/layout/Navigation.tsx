import { startTransition } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function Navigation() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  // Ana sayfaya gidiş ve çıkış aynı geçişte uygulanır. Ayrı olursa korumalı bir sayfadayken
  // (ör. /admin) önce kullanıcı silinir ve sayfa ana sayfa yerine girişe yönlenir.
  function handleLogout() {
    startTransition(() => {
      navigate('/')
      logout()
    })
  }
  return <nav aria-label="Ana menü">
    <NavLink to="/" end>Ana Sayfa</NavLink>
    <NavLink to="/events" end>Etkinlikler</NavLink>
    {/* Token kontrolü sürerken oturum bağlantıları gösterilmez; yanlış menü bir an bile görünmez. */}
    {!loading && (user ? <>
      <NavLink to="/admin">Yönetim</NavLink>
      <span className="nav-user" aria-label="Giriş yapan kullanıcı">{user.name}</span>
      <button type="button" className="nav-logout" onClick={handleLogout}>Çıkış</button>
    </> : <>
      <NavLink to="/login">Giriş</NavLink>
      <NavLink to="/register">Kayıt</NavLink>
    </>)}
  </nav>
}
export default Navigation
