import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getErrorMessage } from '../api/client'
import * as eventService from '../api/event-service'
import type { CampusEvent, Category, EventFormData, EventPayload } from '../types/campus-event'
import { inputDateToApi } from '../utils/format-date'

interface EventsContextValue {
  events: CampusEvent[]
  loading: boolean
  error: string
  addEvent: (data: EventFormData) => Promise<CampusEvent>
  updateEvent: (id: string, data: EventFormData) => Promise<CampusEvent>
  deleteEvent: (id: string) => Promise<void>
}
const EventsContext = createContext<EventsContextValue | null>(null)

// Form verisi → API gövdesi: kontenjan sayı, tarih "GG-AA-YYYY". owner gönderilmez.
export function toPayload(data: EventFormData): EventPayload {
  return {
    title: data.title.trim(),
    category: data.category as Category,
    capacity: Number(data.capacity),
    date: inputDateToApi(data.date),
    time: data.time,
    location: data.location.trim(),
    description: data.description.trim(),
  }
}

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Yalnızca ilk açılışta: bağımlılık dizisi boş.
  useEffect(() => {
    let ignore = false
    eventService.getEvents()
      .then((list) => { if (!ignore) setEvents(list) })
      .catch((err: unknown) => { if (!ignore) setError(getErrorMessage(err)) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [])

  // Sıra: önce API, sonra state. Listeye backend'in yanıtı (içinde _id ve owner) eklenir.
  async function addEvent(data: EventFormData) {
    const created = await eventService.createEvent(toPayload(data))
    setEvents((current) => [...current, created])
    return created
  }
  async function updateEvent(id: string, data: EventFormData) {
    const updated = await eventService.updateEvent(id, toPayload(data))
    setEvents((current) => current.map((event) => (event._id === id ? updated : event)))
    return updated
  }
  async function deleteEvent(id: string) {
    await eventService.deleteEvent(id)
    setEvents((current) => current.filter((event) => event._id !== id))
  }

  return <EventsContext.Provider value={{ events, loading, error, addEvent, updateEvent, deleteEvent }}>
    {children}
  </EventsContext.Provider>
}

export function useEvents() {
  const value = useContext(EventsContext)
  if (value === null) throw new Error('useEvents, EventsProvider içinde kullanılmalı.')
  return value
}
