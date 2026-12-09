import { useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client'
import { getEvents } from '../api/event-service'
import EventFilter from '../components/events/EventFilter'
import EventList from '../components/events/EventList'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useEvents } from '../context/EventsContext'
import { categories, type CampusEvent, type Category } from '../types/campus-event'

// Yazarken her harfte değil, yazmaya ara verince istek atılır.
const SEARCH_DELAY = 300

function EventsPage() {
  const context = useEvents()
  const [searchText, setSearchText] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [filtered, setFiltered] = useState<CampusEvent[]>([])
  const [filterLoading, setFilterLoading] = useState(false)
  const [filterError, setFilterError] = useState('')
  // Arama kutusu ya da kategori bir kez değişince her değişiklikte getEvents yeniden çağrılır
  // (temizlenince de: /events). Hiç dokunulmadıysa Context'in ilk yüklediği liste gösterilir.
  const [touched, setTouched] = useState(false)
  const isFiltering = searchText.trim() !== '' || category !== ''

  // Süzmeyi backend yapar: /events?search=atölye&category=Seminer
  useEffect(() => {
    if (!touched) return
    let ignore = false
    setFilterLoading(true)
    setFilterError('')
    const timer = setTimeout(() => {
      getEvents({ search: searchText, category })
        .then((list) => { if (!ignore) setFiltered(list) })
        .catch((err: unknown) => { if (!ignore) setFilterError(getErrorMessage(err)) })
        .finally(() => { if (!ignore) setFilterLoading(false) })
    }, SEARCH_DELAY)
    return () => { ignore = true; clearTimeout(timer) }
  }, [searchText, category, touched])

  const events = touched ? filtered : context.events
  const loading = touched ? filterLoading : context.loading
  const error = touched ? filterError : context.error

  function handleSearchChange(text: string) {
    setSearchText(text)
    setTouched(true)
  }
  function handleCategoryChange(value: Category | '') {
    setCategory(value)
    setTouched(true)
  }

  return <>
    <title>Etkinlikler — Kampüs Etkinlikleri</title>
    <h2>Etkinlikler</h2>
    <EventFilter searchText={searchText} category={category} categories={categories}
      onSearchChange={handleSearchChange} onCategoryChange={handleCategoryChange} />
    {loading ? <Loading /> : error ? <ErrorMessage message={error} /> : <>
      {isFiltering && <p id="sonuc" role="status">{events.length} etkinlik bulundu.</p>}
      <EventList events={events}
        emptyText={isFiltering ? 'Aramanıza uygun etkinlik bulunamadı.' : 'Henüz etkinlik yok.'} />
    </>}
  </>
}
export default EventsPage
