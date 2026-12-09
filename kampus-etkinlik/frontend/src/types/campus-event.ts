export type Category = 'Seminer' | 'Atölye' | 'Söyleşi' | 'Yarışma'

// API'den gelen etkinlik. MongoDB kimliği _id; tarih "GG-AA-YYYY".
export interface CampusEvent {
  _id: string
  title: string
  category: Category
  capacity: number
  date: string
  time: string
  location: string
  description: string
  // Etkinliği oluşturan kullanıcının _id'si.
  owner: string
  createdAt?: string
  updatedAt?: string
}

// API'ye gönderilen gövde. owner yok: sahibi backend token'dan belirler.
export interface EventPayload {
  title: string
  category: Category
  capacity: number
  date: string
  time: string
  location: string
  description: string
}

// Form alanları metin döndürür; tarih "YYYY-AA-GG" (input type="date").
export interface EventFormData {
  title: string
  category: Category | ''
  date: string
  time: string
  location: string
  capacity: string
  description: string
}
export type EventFormErrors = Partial<Record<keyof EventFormData, string>>
export const categories: Category[] = ['Seminer', 'Atölye', 'Söyleşi', 'Yarışma']
