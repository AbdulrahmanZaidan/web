import { Link } from 'react-router-dom'
import type { CampusEvent } from '../../types/campus-event'
import { apiDateToInput, formatDate } from '../../utils/format-date'

interface EventCardProps {
  event: CampusEvent
}

function EventCard({ event }: EventCardProps) {
  return (
    <article className="event-card">
      <p className="category-label">{event.category}</p>
      <h3>{event.title}</h3>
      <p><strong>Tarih:</strong> <time dateTime={`${apiDateToInput(event.date)}${event.time ? `T${event.time}` : ''}`}>{formatDate(event.date)}{event.time && ` · ${event.time}`}</time></p>
      {event.location && <p><strong>Yer:</strong> {event.location}</p>}
      <p><strong>Kontenjan:</strong> {event.capacity} kişi</p>
      {event.description && <p className="card-description">{event.description}</p>}
      <Link className="detail-link" to={`/events/${event._id}`} aria-label={`${event.title} detayları`}>
        Detayları gör →
      </Link>
    </article>
  )
}

export default EventCard
