// Veri gösteren her sayfanın ortak durum yazıları.
export function Loading() {
  return <p className="notice" role="status">Yükleniyor…</p>
}

export function ErrorMessage({ message }: { message: string }) {
  return <p className="notice notice-error" role="alert">{message}</p>
}
