import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { getUpcomingEvents } from '../api/event-service'
import EventList from '../components/events/EventList'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import type { CampusEvent } from '../types/campus-event'

function HomePage() {
  const [upcoming, setUpcoming] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Yaklaşanları backend süzer ve sıralar: GET /events/upcoming
  useEffect(() => {
    let ignore = false
    getUpcomingEvents()
      .then((list) => { if (!ignore) setUpcoming(list) })
      .catch((err: unknown) => { if (!ignore) setError(getErrorMessage(err)) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [])

  return <>
    <title>Ana Sayfa — Kampüs Etkinlikleri</title>
    <h2>Ana Sayfa</h2>
    <p className="intro">Kampüsteki etkinlikleri keşfedin. İlginizi çeken etkinliğin ayrıntılarına göz atın.</p>
    <section aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading">Yaklaşan Etkinlikler</h2>
      {loading ? <Loading /> : error ? <ErrorMessage message={error} /> :
        <EventList events={upcoming} className="upcoming-grid" emptyText="Yaklaşan etkinlik yok." />}
      <p className="all-events"><Link to="/events">Tüm etkinlikleri gör →</Link></p>
    </section>
  </>
}
export default HomePage
