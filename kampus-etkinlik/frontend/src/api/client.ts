import axios, { AxiosError } from 'axios'

export const TOKEN_KEY = 'token'

// Bütün istekler bu tek istemciden geçer. Adres yalnızca .env'deki VITE_API_BASE_URL'den gelir.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})

// Her istekten hemen önce: localStorage'da token varsa "Authorization: Bearer <token>" eklenir.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// API her zaman JSON döndürür (204 hariç). Adres yanlışsa (ör. .env eksik) gelen HTML sayfası
// veri sanılmasın: yanıtsız hata gibi davranılır, ekranda "Sunucuya ulaşılamadı." görünür.
api.interceptors.response.use((response) => {
  const type = String(response.headers['content-type'] ?? '')
  if (response.status !== 204 && !type.includes('application/json')) {
    return Promise.reject(new AxiosError('API yanıtı JSON değil', AxiosError.ERR_BAD_RESPONSE, response.config, response.request))
  }
  return response
})

export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

// Yakalanan hatayı kullanıcıya gösterilecek tek bir cümleye çevirir.
export function getErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return 'Beklenmeyen bir hata oluştu.'
  // response yoksa istek sunucuya hiç ulaşmamıştır (backend kapalı, CORS, ağ yok).
  if (!error.response) return 'Sunucuya ulaşılamadı.'
  switch (error.response.status) {
    case 401: return 'Giriş yapmalısınız.'
    case 403: return 'Bu etkinlik size ait değil.'
    case 404: return 'Kayıt bulunamadı.'
  }
  const data = error.response.data as { error?: { message?: unknown } } | undefined
  const message = data?.error?.message
  return typeof message === 'string' && message ? message : 'Beklenmeyen bir hata oluştu.'
}
