import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { getEventById } from '../api/event-service'
import EventForm from '../components/forms/EventForm'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import type { CampusEvent, EventFormData } from '../types/campus-event'
import { apiDateToInput } from '../utils/format-date'

function toFormData(event: CampusEvent): EventFormData {
  return {
    title: event.title, category: event.category,
    // API "15-10-2026" → kutu "2026-10-15"; çevrilmezse tarih kutusu boş görünür.
    date: apiDateToInput(event.date),
    time: event.time, location: event.location,
    capacity: String(event.capacity), description: event.description,
  }
}

function EditEventPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { updateEvent } = useEvents()
  const navigate = useNavigate()
  const [event, setEvent] = useState<CampusEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Adres elle yazılarak da açılabilir: etkinlik id ile API'den istenir.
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

  async function handleSubmit(data: EventFormData) {
    await updateEvent(id, data)
    navigate('/admin')
  }

  const heading = <><title>Etkinlik Güncelle — Kampüs Etkinlikleri</title><h2>Etkinlik Güncelle</h2></>
  if (loading) return <>{heading}<Loading /></>
  if (error || !event) return <>{heading}<ErrorMessage message={error || 'Kayıt bulunamadı.'} />
    <Link className="button-link" to="/admin">Yönetime dön</Link></>
  // Sahibi değilse form yerine mesaj. Asıl kontrol backend'de (403).
  if (!user || event.owner !== user._id) return <>{heading}
    <ErrorMessage message="Bu etkinlik size ait değil." />
    <Link className="button-link" to="/admin">Yönetime dön</Link></>
  return <>{heading}
    <EventForm key={event._id} initialData={toFormData(event)} submitText="Güncelle" onSubmit={handleSubmit} />
  </>
}
export default EditEventPage
