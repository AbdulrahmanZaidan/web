// API "GG-AA-YYYY" ("15-10-2026") verir ve bekler; input type="date" "YYYY-AA-GG" ister.
const API_DATE = /^(\d{2})-(\d{2})-(\d{4})$/
const INPUT_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

// API → kutu: "15-10-2026" → "2026-10-15". Biçim yanlışsa boş metin.
export function apiDateToInput(date: string): string {
  if (!API_DATE.test(date)) return ''
  return date.split('-').reverse().join('-')
}

// Kutu → API: "2026-10-15" → "15-10-2026". Biçim yanlışsa boş metin.
export function inputDateToApi(date: string): string {
  if (!INPUT_DATE.test(date)) return ''
  return date.split('-').reverse().join('-')
}

// "15-10-2026" → "15 Ekim 2026"
export function formatDate(date: string): string {
  const match = API_DATE.exec(date)
  if (!match) return date
  const [, day, month, year] = match.map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}
