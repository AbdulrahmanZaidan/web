# Kampüs Etkinlikleri — Sprint 11: Frontend ile backend'i bağlama

**Öğrenci:** Abdelrahman Zidan · **Numara:** 2321032807

React arayüzü artık sahte veri yerine kendi Express + MongoDB API'mizle konuşur: etkinlik listesi,
detay, yaklaşanlar, arama/kategori, kayıt, giriş, oturum, ekleme, düzenleme ve silme.
Bütün istekler **Axios** ile tek ortak istemciden (`src/api/client.ts`) geçer; `fetch` yoktur.
API adresi yalnızca `VITE_API_BASE_URL`'den gelir; kodda sabit adres yoktur. `src/data` silindi.

## Çalıştırma (iki terminal)

Backend (terminal 1):

```bash
cd kampus-etkinlik/backend
npm install
cp .env.example .env    # MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN
npm run seed
npm run dev             # http://localhost:3000
```

Frontend (terminal 2):

```bash
cd kampus-etkinlik/frontend
npm install
cp .env.example .env    # VITE_API_BASE_URL=http://localhost:3000
npm run dev             # http://localhost:5173
```

Windows PowerShell'de kopyalama: `Copy-Item .env.example .env`. `.env` değişince Vite ve backend yeniden başlatılır.

| Dosya | Anahtar | Örnek |
|---|---|---|
| `frontend/.env` | `VITE_API_BASE_URL` | `http://localhost:3000` |
| `backend/.env` | `CORS_ORIGIN` | `http://localhost:5173` (sonda `/` yok) |

`.env` dosyaları repoda yoktur; yalnızca `.env.example` dosyaları vardır.

## Neler değişti

| Dosya | Görev |
|---|---|
| `frontend/src/api/client.ts` | `axios.create({ baseURL })`, token ekleyen request interceptor, hata mesajı yardımcısı |
| `frontend/src/api/event-service.ts` | `getEvents`, `getUpcomingEvents`, `getEventById`, `createEvent`, `updateEvent`, `deleteEvent` |
| `frontend/src/api/auth-service.ts` | `register`, `login`, `getCurrentUser` (`GET /auth/me`) |
| `frontend/src/context/AuthContext.tsx` | `user`, `loading`, `login`, `logout`; token `localStorage`'da, açılışta `/auth/me` |
| `frontend/src/context/EventsContext.tsx` | Liste API'den; `loading`, `error`; önce API sonra state |
| `frontend/src/components/auth/ProtectedRoute.tsx` | `/admin`, `/admin/new`, `/admin/:id/edit` giriş ister |
| `frontend/src/types/` | `_id`, `owner`, `User` tipi |
| `frontend/src/utils/format-date.ts` | `apiDateToInput` ("15-10-2026" → "2026-10-15"), `inputDateToApi` |
| `backend/src/app.js` | `cors({ origin: process.env.CORS_ORIGIN })`: yalnızca frontend adresi |

## Arayüz sözleşmesi

- Sayfa adresleri vizedeki gibi: `/events`, `/events/:id`, `/admin`, `/admin/new`, `/admin/:id/edit`, `/login`, `/register`.
- Form id'leri: `title`, `category`, `date`, `time`, `location`, `capacity`, `description`; `name`, `email`, `password`.
- Veri beklenirken “Yükleniyor…”, liste boşsa “Henüz etkinlik yok.”, API'ye ulaşılamazsa `role="alert"` ile
  “Sunucuya ulaşılamadı.”, olmayan etkinlikte “Kayıt bulunamadı.”
- Hata mesajları: yanıt yok → “Sunucuya ulaşılamadı.”, 401 → “Giriş yapmalısınız.” (girişte “E-posta ya da şifre hatalı.”),
  403 → “Bu etkinlik size ait değil.”, 404 → “Kayıt bulunamadı.”, 409 (kayıt) → “Bu e-posta zaten kayıtlı.”
- Giriş yapınca menüde Yönetim, kullanıcının adı ve Çıkış; değilse Giriş ve Kayıt. Çıkış token'ı siler.
- Düzenle/Sil ve “Bu etkinliği güncelle” yalnızca `owner === user._id` olduğunda görünür. Asıl kontrol backend'dedir (403).
- Ana sayfa `GET /events/upcoming`; arama ve kategori `GET /events?search=…&category=…` (süzmeyi backend yapar).
- Gönderim sürerken düğme kilitlenir (“Gönderiliyor…”, “Giriş yapılıyor…”): çift tıklama tek kayıt.

## Testler

```bash
cd kampus-etkinlik/backend && npm test     # 82 test (CORS testi dahil)
cd kampus-etkinlik/frontend && npm test && npm run lint && npm run build
```

Kontrol: <http://localhost:3000/health> → `"student": "2321032807"`.

**[Backend kurulum, REST sözleşmesi ve Postman rehberi](kampus-etkinlik/backend/README.md)**

---

# Kampüs Etkinlikleri — Sprint 10: Kayıt, giriş ve JWT

**Öğrenci:** Abdelrahman Zidan · **Numara:** 2321032807

`kampus-etkinlik/backend` klasöründeki Express + MongoDB API'ye kimlik ve yetki eklendi:
`POST /auth/register` (parola bcrypt hash olarak saklanır), `POST /auth/login` (JWT `token` + `user`),
`GET /auth/me`. Etkinlik POST, PATCH, DELETE artık `Authorization: Bearer <token>` ister (yoksa 401);
her etkinliğin bir `owner`'ı vardır ve başkasının etkinliğini değiştirmeye çalışan 403 alır.
GET istekleri Sprint 9'daki gibi token'sız çalışır. Hiçbir yanıtta `passwordHash` yoktur.
Frontend, Sprint 6 sürümüdür; API bağlantısı Sprint 11'de yapılacaktır. Vercel ayarı değişmez.

**[Backend kurulum, REST sözleşmesi ve Postman rehberi](kampus-etkinlik/backend/README.md)**

Repository kökünden Windows PowerShell ile:

```powershell
cd kampus-etkinlik/backend
npm install
Copy-Item .env.example .env   # MONGODB_URI, JWT_SECRET ve JWT_EXPIRES_IN'i doldurun
npm run seed
npm run dev
```

Git Bash/macOS/Linux için kopyalama komutu: `cp .env.example .env`.
`JWT_SECRET` üretmek için: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`.
`JWT_SECRET` yoksa sunucu açılmaz; kodda yedek secret yoktur.
Kontrol: <http://localhost:3000/health>. Test: backend içinde `npm test`.
Postman dosyası: `kampus-etkinlik/backend/requests/kampus-api.json` (39 istek, 132 test);
sonuç: `run-results.json`. Terminalde: `npx newman run requests/kampus-api.json`.
Teslim: her adım ayrı commit; `.env`, gerçek Atlas adresi/şifresi ve gerçek `JWT_SECRET` hiçbir commit'te yer almaz.

---

Canlı proje adresi: https://abdelrahmanzidan-frontend.vercel.app/

# Sprint 6 ve Vize — Önceki aşamanın belgeleri

**Öğrenci:** Abdelrahman Zidan · **Numara:** 2321032807

**GitHub:** https://github.com/AbdulrahmanZaidan/web

React, TypeScript ve React Router ile kampüs etkinlikleri uygulaması. Sprint 5 üzerine
Router, Context, yönetim ve kontrollü form doğrulaması eklendi. Mevcut bej tasarım korundu.

> Yayın notu: Yukarıdaki adres mevcut proje adresidir. Bu sürümün canlı yayını ve
> öğretmenin istediği `isimsoyisim-frontend.vercel.app` alan adı ayrıca doğrulanmalıdır.
> Planlanan teslim alan adı: https://abdelrahmanzidan-frontend.vercel.app/

## Kurulum ve çalıştırma

Node.js **24** ve npm kullanın. GitHub repository kökünden:

```bash
cd kampus-etkinlik/frontend
npm install
npm run dev
```

Terminalde yazan yerel adresi açın (genellikle http://localhost:5173).
ZIP içindeyseniz önce `web-main` klasörünü açın. `frontend` klasörünün içindeyseniz
`cd` komutunu tekrar çalıştırmayın. HTML dosyasını çift tıklamayın; Vite sunucusunu kullanın.

```bash
npm test
npm run lint
npm run build
npm run preview
```

`npm test`, Node test runner ile doğrulama sınırlarını ve Türkçe filtrelemeyi kontrol eder.
`npm run build`, strict TypeScript kontrolünü ve üretim derlemesini çalıştırır.
Önizleme adresi genellikle http://localhost:4173; durdurmak için Ctrl+C.

## Route listesi — 10 route

| Adres | Sayfa | Görevi |
|---|---|---|
| `/` | HomePage | Tarihe göre sıralanmış ilk iki etkinlik |
| `/events` | EventsPage | Arama ve kategori filtresi |
| `/events/:id` | EventDetailPage | ID ile etkinlik detayı |
| `/admin` | AdminPage | Liste, düzenleme, onaylı silme |
| `/admin/new` | AddEventPage | Yeni etkinlik |
| `/admin/:id/edit` | EditEventPage | Dolu form ile güncelleme |
| `/login` | LoginPage | Giriş formu demosu |
| `/register` | RegisterPage | Kayıt formu demosu |
| `/forgot-password` | ForgotPasswordPage | Şifre yenileme demosu |
| `*` | NotFoundPage | Bilinmeyen sayfa |

Olmayan etkinlik ID'si de NotFoundPage gösterir. Menü NavLink; sayfa bağlantıları Link;
kayıttan sonra yönlendirme useNavigate kullanır. Geri/ileri düğmeleri çalışır.

## Klasör yapısı

Tüm güncel uygulama `kampus-etkinlik/frontend` altındadır.

| Klasör/dosya | İçerik |
|---|---|
| `src/components/layout/` | Header, Navigation, Footer |
| `src/components/events/` | EventCard, EventList, EventFilter, EventDetail |
| `src/components/forms/EventForm.tsx` | Ekle/güncelle için ortak kontrollü form |
| `src/pages/` | Yukarıdaki 10 sayfa |
| `src/context/EventsContext.tsx` | EventsProvider ve useEvents |
| `src/types/campus-event.ts` | CampusEvent, Category, EventFormData, EventFormErrors |
| `src/data/events.ts` | Altı başlangıç etkinliği |
| `src/utils/` | filter-events, format-date, validate-event |
| `src/App.tsx` | Header, Navigation, Routes ve Footer kabuğu; sayfa state'i yok |
| `src/main.tsx` | BrowserRouter → EventsProvider → App |
| `tests/validation.test.mjs` | Saf fonksiyonların otomatik testleri |
| `vercel.json` | SPA deep-link ve yenileme ayarı |

`types/page.ts`, eski `page` state'i ve `go()` kaldırıldı. Sprint 1–3 dosyaları korundu.

## Veri akışı

- EventsProvider başlangıç listesini `useState` ile tutar.
- `addEvent`: yeni dizi; `updateEvent`: map; `deleteEvent`: filter. Kaynak dizi mutasyona uğramaz.
- Ana Sayfa, Etkinlikler, Detay ve yönetim sayfaları aynı Context verisini kullanır.
- Form kendi başına kayıt yapmaz; doğrulanmış veriyi `onSubmit(data)` ile sayfaya verir.
- Ekle/güncelle tamamlanınca `/admin` açılır. Silme önce etkinlik adını içeren `window.confirm` sorar.
- Formda olmayan mevcut afiş, düzenleme sırasında korunur.
- Arama ve kategori state'i yalnızca EventsPage içindedir. Başlık/açıklama araması Türkçe harfleri destekler.

**Sprint 6 frontend sürümünde backend bağlantısı, gerçek oturum, e-posta gönderimi ve kalıcı kayıt yoktur.**
`/admin` herkese açıktır. Sayfa yenilenince altı örnek etkinlik geri gelir;
localStorage/sessionStorage kullanılmaz. Bu davranış dersin gereksinimidir.

## Form doğrulaması

| Form/alan | Kural |
|---|---|
| Etkinlik adı | trim sonrası en az 3 karakter |
| Kategori | Seçilmeli |
| Tarih, saat, yer | Boş olamaz |
| Kontenjan | 1–1000 arası tam sayı |
| Açıklama | trim sonrası en az 10 karakter |
| Giriş | E-posta @ içermeli, şifre en az 6 karakter |
| Kayıt | Giriş kuralları + ad soyad en az 3 karakter + şifreler aynı |
| Şifremi unuttum | E-posta @ içermeli |

Formlar `noValidate` kullanır; hatalar alan altında Türkçe gösterilir ve `aria-invalid`,
`aria-describedby` ile ilişkilendirilir. Başarılı auth formları yalnızca demo mesajı gösterir.

## Vercel ayarları

| Ayar | Değer |
|---|---|
| Git repository | `AbdulrahmanZaidan/web` |
| Production branch | `main` |
| Root Directory | `kampus-etkinlik/frontend` |
| Framework Preset | Vite |
| Node.js | 24.x |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Root Directory sadece `frontend` değildir; repository içinde `kampus-etkinlik` vardır.
`vercel.json` bu frontend klasöründedir. `/events/event-2` gibi bağlantıların doğrudan
ve yenilendiğinde açılması için index.html rewrite tanımlıdır.
Öğretmenin istediği alan adı biçimi **isimsoyisim-frontend.vercel.app** olmalıdır.
Mevcut `sprint2-ashy.vercel.app` adı tek başına bu isim şartını karşılamaz.

## Git ve teslim

Çalışma tamamlandıktan ve kontroller geçtikten sonra repository kökünden:

```bash
git add .
git commit -m "Complete sprint 6 and midterm frontend"
git tag frontend
git push origin main
git push origin frontend
```

Commit ve `frontend` etiketi zaten oluşturulduysa yeniden oluşturmayın.
`node_modules`, `dist` ve yerel ayarlar Git'e eklenmez.
GitHub Actions, push ve pull request üzerinde test, lint ve build çalıştırır.

Dersin teslim kutusuna **public GitHub repository adresi** yazılır:
https://github.com/AbdulrahmanZaidan/web


## Teknik kaynaklar

- https://reactrouter.com/start/declarative/routing
- https://react.dev/reference/react/createContext
- https://vercel.com/docs/frameworks/frontend/vite
