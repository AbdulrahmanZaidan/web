import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apiDateToInput, inputDateToApi, formatDate } from '../src/utils/format-date.ts'
import { validateLogin, validateRegister } from '../src/utils/validate-auth.ts'

const root = fileURLToPath(new URL('..', import.meta.url))

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? sourceFiles(path) : [path]
  })
}

test('Tarih: API (GG-AA-YYYY) ↔ input type="date" (YYYY-AA-GG)', () => {
  assert.equal(apiDateToInput('15-10-2026'), '2026-10-15')
  assert.equal(inputDateToApi('2026-10-15'), '15-10-2026')
  assert.equal(inputDateToApi(apiDateToInput('05-01-2027')), '05-01-2027')
  assert.equal(apiDateToInput('2026-10-15'), '')
  assert.equal(inputDateToApi('15-10-2026'), '')
  assert.equal(inputDateToApi(''), '')
  assert.equal(formatDate('15-10-2026'), '15 Ekim 2026')
})

test('Giriş ve kayıt alan kontrolleri', () => {
  assert.deepEqual(validateLogin('ayse@kampus.edu.tr', '123456'), {})
  assert.ok(validateLogin('ayse', '123456').email)
  assert.ok(validateLogin('ayse@kampus', '123456').email)
  assert.ok(validateLogin('ayse@kampus.edu.tr', '12345').password)
  assert.deepEqual(validateRegister('Ayşe Yılmaz', 'ayse@kampus.edu.tr', '123456', '123456'), {})
  assert.ok(validateRegister('Ay', 'ayse@kampus.edu.tr', '123456', '123456').name)
  assert.ok(validateRegister('Ayşe', 'ayse@kampus.edu.tr', '123456', '654321').password2)
})

test('Sözleşme: Axios, tek istemci, fetch yok, sabit adres yok, src/data silindi', () => {
  const files = sourceFiles(join(root, 'src'))
  const all = files.map((file) => readFileSync(file, 'utf8')).join('\n')
  assert.doesNotMatch(all, /\bfetch\s*\(/, 'fetch kullanılmaz')
  assert.doesNotMatch(all, /localhost|127\.0\.0\.1|https?:\/\//, 'kodda sabit adres yok')
  assert.equal(existsSync(join(root, 'src/data')), false, 'src/data silindi')
  // axios yalnızca ortak istemcide import edilir.
  const axiosFiles = files.filter((file) => /from 'axios'/.test(readFileSync(file, 'utf8')))
  assert.deepEqual(axiosFiles.map((file) => file.slice(root.length)), ['src/api/client.ts'])
  const client = readFileSync(join(root, 'src/api/client.ts'), 'utf8')
  assert.match(client, /axios\.create\(\{\s*baseURL: import\.meta\.env\.VITE_API_BASE_URL,?\s*\}\)/)
  assert.match(client, /interceptors\.request\.use/)
  assert.match(client, /`Bearer \$\{token\}`/)
  assert.match(client, /interceptors\.response\.use/, 'JSON olmayan yanıt veri sayılmaz')
  for (const text of ['Sunucuya ulaşılamadı.', 'Giriş yapmalısınız.', 'Bu etkinlik size ait değil.', 'Kayıt bulunamadı.']) {
    assert.ok(client.includes(text), text)
  }
  assert.match(client, /interceptors\.response\.use/, 'JSON olmayan yanıt veri sayılmaz')
  for (const text of ['Sunucuya ulaşılamadı.', 'Giriş yapmalısınız.', 'Bu etkinlik size ait değil.', 'Kayıt bulunamadı.']) {
    assert.ok(client.includes(text), text)
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.ok(pkg.dependencies.axios)
  const example = readFileSync(join(root, '.env.example'), 'utf8')
  assert.match(example, /^VITE_API_BASE_URL=http:\/\/localhost:3000$/m)
  assert.match(readFileSync(join(root, '.gitignore'), 'utf8'), /^\.env$/m)
})

test('Sözleşme: form alanlarının id değerleri', () => {
  const form = readFileSync(join(root, 'src/components/forms/EventForm.tsx'), 'utf8')
  for (const id of ['title', 'category', 'date', 'time', 'location', 'capacity', 'description']) {
    assert.match(form, new RegExp(`id="${id}"`), id)
  }
  const register = readFileSync(join(root, 'src/pages/RegisterPage.tsx'), 'utf8')
  for (const id of ['name', 'email', 'password']) assert.match(register, new RegExp(`id="${id}"`), id)
  const login = readFileSync(join(root, 'src/pages/LoginPage.tsx'), 'utf8')
  for (const id of ['email', 'password']) assert.match(login, new RegExp(`id="${id}"`), id)
})
