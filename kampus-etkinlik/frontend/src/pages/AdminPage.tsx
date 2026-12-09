import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { apiDateToInput, formatDate } from '../utils/format-date'

function AdminPage() {
  const { events, loading, error, deleteEvent } = useEvents()
  const { user } = useAuth()
  const [deletingId, setDeletingId] = useState('')
  const [actionError, setActionError] = useState('')

  // Önce onay, sonra API, en son state. İstek başarısızsa satır listede kalır.
  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`"${title}" silinsin mi?`)) return
    setDeletingId(id)
    setActionError('')
    try {
      await deleteEvent(id)
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setDeletingId('')
    }
  }

  return <>
    <title>Etkinlik Yönetimi — Kampüs Etkinlikleri</title>
    <h2>Etkinlik Yönetimi</h2>
    <p><Link className="button-link" to="/admin/new">+ Yeni etkinlik</Link></p>
    {actionError && <ErrorMessage message={actionError} />}
    {loading ? <Loading /> : error ? <ErrorMessage message={error} /> :
      events.length === 0 ? <p className="empty-state" role="status">Henüz etkinlik yok.</p> :
      <table className="tablo">
        <caption className="sr-only">Etkinlik yönetimi listesi</caption>
        <thead><tr><th scope="col">Etkinlik</th><th scope="col">Tarih</th><th scope="col">Kategori</th><th scope="col">İşlemler</th></tr></thead>
        <tbody>{events.map((event) => {
          // Düzenle ve Sil yalnızca sahibine görünür.
          const isOwner = user !== null && event.owner === user._id
          return <tr key={event._id}>
            <td data-baslik="Etkinlik"><Link to={`/events/${event._id}`}>{event.title}</Link></td>
            <td data-baslik="Tarih"><time dateTime={apiDateToInput(event.date)}>{formatDate(event.date)}</time></td>
            <td data-baslik="Kategori">{event.category}</td>
            <td className="islem-hucre">{isOwner ? <div className="islemler">
              <Link className="button-link" to={`/admin/${event._id}/edit`} aria-label={`${event.title}: Düzenle`}>Düzenle</Link>
              <button className="buton-sil" type="button" aria-label={`${event.title}: Sil`}
                disabled={deletingId === event._id} onClick={() => handleDelete(event._id, event.title)}>
                {deletingId === event._id ? 'Siliniyor…' : 'Sil'}
              </button>
            </div> : <span className="islem-yok">—</span>}</td>
          </tr>
        })}</tbody>
      </table>}
  </>
}
export default AdminPage
