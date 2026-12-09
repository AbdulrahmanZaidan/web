import { useNavigate } from 'react-router-dom'
import { useEvents } from '../context/EventsContext'
import type { EventFormData } from '../types/campus-event'
import EventForm from '../components/forms/EventForm'
const emptyForm: EventFormData = { title: '', category: '', date: '', time: '', location: '', capacity: '', description: '' }
function AddEventPage() {
  const { addEvent } = useEvents()
  const navigate = useNavigate()
  // addEvent API'ye gider ve yanıtı listeye ekler; başarılıysa yönetim sayfasına geçilir.
  async function handleSubmit(data: EventFormData) {
    await addEvent(data)
    navigate('/admin')
  }
  return <><title>Etkinlik Ekle — Kampüs Etkinlikleri</title><h2>Etkinlik Ekle</h2>
    <EventForm initialData={emptyForm} submitText="Kaydet" onSubmit={handleSubmit} />
  </>
}
export default AddEventPage
