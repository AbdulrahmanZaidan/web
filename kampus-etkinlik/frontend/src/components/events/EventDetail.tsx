import { Link } from 'react-router-dom'
import type { CampusEvent } from '../../types/campus-event'
import { apiDateToInput, formatDate } from '../../utils/format-date'

interface EventDetailProps {
  event: CampusEvent
  // Yalnızca giriş yapan kullanıcı etkinliğin sahibiyse true.
  canEdit: boolean
}

function EventDetail({ event, canEdit }: EventDetailProps) {
  return (
    <article className="detail-grid without-image">
      <div>
        <h2>Etkinlik Bilgileri</h2>
        <dl>
          <dt>Tarih</dt><dd><time dateTime={`${apiDateToInput(event.date)}${event.time ? `T${event.time}` : ''}`}>{formatDate(event.date)}{event.time && ` · ${event.time}`}</time></dd>
          {event.location && <><dt>Yer</dt><dd>{event.location}</dd></>}
          <dt>Kategori</dt><dd>{event.category}</dd>
          <dt>Kontenjan</dt><dd>{event.capacity} kişi</dd>
        </dl>
        {event.description && <p>{event.description}</p>}
        <div className="detail-actions">
          {canEdit && <Link className="button-link" to={`/admin/${event._id}/edit`}>Bu etkinliği güncelle</Link>}
          <Link to="/events">Listeye dön</Link>
        </div>
      </div>
    </article>
  )
}

export default EventDetail
