import type { CampusEvent, EventPayload } from '../types/campus-event'
import { api } from './client'

export interface EventQuery {
  search?: string
  category?: string
}

// Boş değerler adrese eklenmez: /events?search=atölye&category=Seminer
function toParams(query: EventQuery): EventQuery {
  const params: EventQuery = {}
  const search = query.search?.trim()
  if (search) params.search = search
  if (query.category) params.category = query.category
  return params
}

export async function getEvents(query: EventQuery = {}): Promise<CampusEvent[]> {
  const response = await api.get<CampusEvent[]>('/events', { params: toParams(query) })
  return response.data
}

export async function getUpcomingEvents(): Promise<CampusEvent[]> {
  const response = await api.get<CampusEvent[]>('/events/upcoming')
  return response.data
}

export async function getEventById(id: string): Promise<CampusEvent> {
  const response = await api.get<CampusEvent>(`/events/${encodeURIComponent(id)}`)
  return response.data
}

export async function createEvent(payload: EventPayload): Promise<CampusEvent> {
  const response = await api.post<CampusEvent>('/events', payload)
  return response.data
}

export async function updateEvent(id: string, payload: EventPayload): Promise<CampusEvent> {
  const response = await api.patch<CampusEvent>(`/events/${encodeURIComponent(id)}`, payload)
  return response.data
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${encodeURIComponent(id)}`)
}
