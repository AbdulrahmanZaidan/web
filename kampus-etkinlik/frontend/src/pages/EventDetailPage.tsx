import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { getEventById } from '../api/event-service'
import EventDetail from '../components/events/EventDetail'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useAuth } from '../context/AuthContext'
import type { CampusEvent } from '../types/campus-event'

function EventDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const [event, setEvent] = useState<CampusEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Detay listeden bulunmaz: adres doğrudan açılsa da sayfa kendi verisini ister.
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')
    getEventById(id)
      .then((found) => { if (!ignore) setEvent(found) })
      .catch((err: unknown) => { if (!ignore) setError(getErrorMessage(err)) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [id])

  if (loading) return <><title>Yükleniyor — Kampüs Etkinlikleri</title><Loading /></>
  if (error || !event) return <>
    <title>Etkinlik bulunamadı — Kampüs Etkinlikleri</title>
    <h2>Etkinlik</h2>
    <ErrorMessage message={error || 'Kayıt bulunamadı.'} />
    <Link className="button-link" to="/events">Etkinliklere dön</Link>
  </>
  const isOwner = user !== null && event.owner === user._id
  return <>
    <title>{`${event.title} — Kampüs Etkinlikleri`}</title>
    <h2>{event.title}</h2>
    <EventDetail event={event} canEdit={isOwner} />
  </>
}
export default EventDetailPage
