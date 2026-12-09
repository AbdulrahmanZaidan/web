import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function Navigation() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  function handleLogout() {
    logout()
    navigate('/')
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
