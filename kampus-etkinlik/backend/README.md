# Kampüs API — Sprint 10: Kayıt, giriş ve JWT

**Öğrenci:** Abdelrahman Zidan · **Numara:** 2321032807

Sprint 9'daki CRUD API'sine kullanıcı kaydı, giriş, JWT ve sahiplik eklendi.
Kullanıcı kaydolur, giriş yapar, token alır; etkinliği yalnızca sahibi değiştirebilir.
Okuma (GET) Sprint 9'daki gibi serbesttir. Frontend bağlantısı Sprint 11 kapsamındadır.

## Dosya yapısı

| Dosya | Görev |
|---|---|
| `.env.example` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` (sahte değerler) |
| `src/config/database.js` | `connectDatabase()`: `process.env.MONGODB_URI` ile bağlanır, URI'yi yazdırmaz |
| `src/config/jwt.js` | `checkJwtConfig()`: `JWT_SECRET` yoksa / `JWT_EXPIRES_IN` geçersizse hata |
| `src/models/user-model.js` | **YENİ** · `User`: `name`, `email` (unique, lowercase, trim), `passwordHash`; `toJSON` hash'i gizler |
| `src/models/event-model.js` | `Event` + `owner` (ObjectId, `ref: "User"`, zorunlu) |
| `src/controllers/auth-controller.js` | **YENİ** · `register`, `login`, `me` |
| `src/middleware/auth.js` | **YENİ** · `requireAuth`: `Bearer` token'ı `jwt.verify` ile doğrular, `req.user = { id }` |
| `src/routes/auth-routes.js` | **YENİ** · `POST /register`, `POST /login`, `GET /me` |
| `src/routes/event-routes.js` | GET serbest; POST, PATCH, DELETE önce `requireAuth` |
| `src/controllers/event-controller.js` | owner token'dan; güncelle/sil: bul → 404 → sahibi değilse 403 → işlem |
| `src/utils/date.js` | `parseDate`, `formatDate`, `todayStart`: "GG-AA-YYYY" ↔ `Date` |
| `src/data/seed-events.js` | Altı örnek etkinlik, ikisi geçmiş tarihli |
| `src/seed.js` | `npm run seed`: etkinlikleri ve kullanıcıları siler, seed kullanıcısı + 6 etkinlik ekler |
| `src/app.js` | `/auth` ve `/events` rotaları, 404 ve hata yakalayıcı |
| `src/server.js` | Önce `JWT_SECRET` kontrolü, sonra veritabanı, sonra `app.listen` |
| `requests/kampus-api.json` | Sprint 10 Postman collection'ı: 39 istek, 132 test |
| `requests/run-results.json` | Newman sonucu: 39 istek, 132 test, 0 hata |
| `tests/api.test.js` | Collection'daki 39 isteğin gerçek sunucuya gönderilmesi + Sprint 9 davranışları |
| `tests/auth.test.js` | Sprint 10: kayıt, hash, giriş, 401 durumları, owner, 403, secret kontrolleri |

## Kurulum

Node.js 22 veya üzeri. Repository kökünden:

```bash
cd kampus-etkinlik/backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

`.env` içini kendi değerlerinizle doldurun:

```dotenv
PORT=3000
MONGODB_URI=<Atlas bağlantı adresiniz>/kampus
JWT_SECRET=<uzun rastgele değer>
JWT_EXPIRES_IN=1h
CORS_ORIGIN=http://localhost:5173
```

- `MONGODB_URI`: Atlas › cluster › Connect › Drivers; `<db_password>` yerine şifre; `.net/` sonrasına `kampus`.
- `JWT_SECRET`: token'ları imzalayan gizli anahtar. Bilen herkes sahte token üretebilir; uzun ve rastgele olmalı.
  Üretmek için (Node.js `crypto.randomBytes`):

  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```

- `CORS_ORIGIN` (Sprint 11): tarayıcıda API'yi kullanabilecek tek adres, frontend'in adresi. Harfi harfine eşleşmeli:
  sonda `/` yok, port doğru; `localhost` ile `127.0.0.1` farklıdır. Yoksa hiçbir siteye izin verilmez.
- `JWT_EXPIRES_IN`: token süresi (`1h` = 1 saat). Süresi dolan token 401 alır, kullanıcı yeniden giriş yapar.

`JWT_SECRET` yoksa sunucu açılmaz: `Sunucu başlatılamadı: JWT_SECRET tanımlı değil (.env dosyasına ekleyin)`.
Kodda "secret yoksa şunu kullan" diye bir yedek değer **yoktur**; secret her yerde `process.env.JWT_SECRET`'tan okunur.
`.env` Git'e gönderilmez (`.gitignore`). `.env.example` yalnızca sahte değerler içerir.

```bash
npm run seed   # "Seed kullanıcısı oluşturuldu: seed@kampus.edu.tr" ve "6 etkinlik eklendi"
npm run dev    # "MongoDB bağlandı (Atlas): ...mongodb.net/kampus" ve "API: http://localhost:3000"
```

Seed her çalıştığında etkinlikleri **ve kullanıcıları** siler (yoksa ikinci çalıştırmada aynı e-posta
unique hatası verir), bir seed kullanıcısı oluşturur ve altı etkinliğin `owner`'ı olarak onu verir.
Seed kullanıcısının parolası rastgeledir ve yalnızca bcrypt hash'i saklanır; bilinmesi gerekmez.

## Kimlik: nasıl çalışıyor?

- **Parola hash'lenir, şifrelenmez.** `bcryptjs.hash(parola, 10)` tek yönlüdür: `gizli123` → `$2b$10$…`.
  Her kayıtta rastgele salt eklendiği için aynı parola farklı hash verir; girişte `bcrypt.compare` kullanılır.
- **JWT imzalı bir giriş kartıdır.** Payload'da yalnızca `sub` (kullanıcının `_id`'si), `iat` ve `exp` vardır;
  parola yoktur. İmza `JWT_SECRET` ile `HS256` olarak atılır; payload'ı değiştiren biri imzayı tutturamaz.
- **401 / 403.** 401 = "Seni tanımıyorum" (token yok, `Bearer ` öneki yok, bozuk, başka secret, süresi dolmuş).
  403 = "Seni tanıyorum ama bu senin değil" (B kullanıcısı A'nın etkinliğini değiştirmeye çalışıyor).

## Schema kuralları

| Model | Alan | Kural |
|---|---|---|
| User | `name` | zorunlu, `trim`, en fazla 100 karakter |
| User | `email` | zorunlu, **unique**, **lowercase**, **trim**, e-posta biçimi |
| User | `passwordHash` | zorunlu; düz parola hiçbir zaman yazılmaz |
| User | — | `timestamps: true`; `toJSON` yalnızca `_id`, `name`, `email` döndürür |
| Event | `title` | zorunlu, `trim`, 3–100 karakter |
| Event | `category` | zorunlu, `Seminer`, `Atölye`, `Söyleşi`, `Yarışma` değerlerinden biri |
| Event | `date` | zorunlu, `Date`; API'de `"GG-AA-YYYY"` (`2026-12-20`, `31-02-2026` → 400) |
| Event | `capacity` | sayı, en az 0, varsayılan 0 |
| Event | `time`, `location` | metin, varsayılan `""` |
| Event | `description` | metin, en fazla 500 karakter |
| Event | `owner` | **zorunlu**, `ObjectId`, `ref: "User"`; değeri token'dan gelir |

## REST sözleşmesi

| Method | Endpoint | Token | Başarılı | Hata |
|---|---|---|---|---|
| GET | `/health` | — | 200 | — |
| POST | `/auth/register` | — | 201 `{ _id, name, email }` | 400 eksik alan / parola < 6, 409 aynı e-posta |
| POST | `/auth/login` | — | 200 `{ token, user }` | 400 eksik alan, 401 yanlış e-posta veya parola |
| GET | `/auth/me` | **Bearer** | 200 `{ _id, name, email }` | 401 |
| GET | `/events` `?search=` & `?category=` | — | 200 | — |
| GET | `/events/upcoming` | — | 200 · tarihe göre sıralı | — |
| GET | `/events/:id` | — | 200 | 404 |
| POST | `/events` | **Bearer** | 201 · `owner` = token sahibi | 400, 401 |
| PATCH | `/events/:id` | **Bearer** (sahibi) | 200 · güncel kayıt | 400, 401, 403, 404 |
| DELETE | `/events/:id` | **Bearer** (sahibi) | 204 · gövde yok | 401, 403, 404 |

Hata biçimi her yerde `{ "error": { "message": "…" } }`. **Hiçbir yanıtta `passwordHash` yoktur.**

```http
POST /auth/register
{ "name": "Ayşe", "email": "ayse@ornek.com", "password": "gizli123" }
→ 201 { "_id": "…", "name": "Ayşe", "email": "ayse@ornek.com" }

POST /auth/login
{ "email": "ayse@ornek.com", "password": "gizli123" }
→ 200 { "token": "eyJhbGciOi…", "user": { "_id": "…", "name": "Ayşe", "email": "ayse@ornek.com" } }

GET /auth/me
Authorization: Bearer eyJhbGciOi…
→ 200 { "_id": "…", "name": "Ayşe", "email": "ayse@ornek.com" }
```

- **Register:** `name`, `email`, `password` metin ve dolu olmalı (değilse 400); parola en az 6 karakter
  (bcrypt yalnızca ilk 72 baytı kullandığı için en fazla 72 bayt). `Ayse@ORNEK.com ` ile `ayse@ornek.com`
  aynı e-postadır → 409.
- **Login:** kullanıcı yoksa da parola yanlışsa da aynı yanıt: 401 `Invalid email or password`
  (saldırgan e-posta deneyerek kimin kayıtlı olduğunu öğrenemez). Token `jwt.sign({ sub }, JWT_SECRET, { expiresIn })`.
- **Middleware:** başlık `Bearer ` ile başlamıyorsa 401; token `jwt.verify` ile doğrulanır (`decode` değil;
  algoritma `HS256` ile sabit, `alg: none` kabul edilmez). Hata fırlatırsa 401. Başarılıysa `req.user = { id: sub }`.
- **/auth/me:** token geçerli ama kullanıcı silinmişse 401.
- **POST /events:** `owner` body'den değil token'dan gelir; body'ye yazılan `owner` yok sayılır
  (`{ ...izinliAlanlar, owner: req.user.id }`: owner en sonda yazılır).
- **PATCH/DELETE:** önce etkinlik bulunur → yoksa 404 → `owner.toString() !== req.user.id` ise 403 → değilse
  güncelle (200) / sil (204). Önce 404, sonra 403: olmayan şey için "yetkin yok" denmez. `owner` ObjectId,
  `req.user.id` metin olduğundan karşılaştırmadan önce aynı türe çevrilir.
- **PATCH:** sadece gönderilen alanlar değişir. Boş gövde, `_id` / `createdAt` / `updatedAt` / `__v` / **`owner`**,
  yalnızca bilinmeyen alanlar, geçersiz kategori ya da tarih → 400. Biri geçersizse hiçbiri kaydedilmez.
- **DELETE:** ilk istek 204 (gövde yok), aynı istek tekrar 404.
- **`?search=`:** başlıkta büyük/küçük harf ayırmadan arar; `(`, `*`, `?` gibi işaretler düz metindir.
- **`/events/upcoming`:** bugün (UTC) ve sonrası, tarih ve saate göre en yakın önce.
- Geçersiz biçimli id (`/events/yok`): 404, 500 değil. Beklenmeyen hata: 500 `Server error`, sunucu çökmez.

## Postman ve newman

1. `npm run seed`, sonra `npm run dev`.
2. Postman › **Import** › `requests/kampus-api.json`.
3. Collection'a sağ tık › **Run collection** › **Run**. Beklenen: **39 istek, 132 test, 0 hata**.

Token her seferinde kopyalanmaz: `07 Giriş A` ve `08 Giriş B` isteklerinin **Tests** sekmesi yanıttaki
token'ı `pm.collectionVariables.set("tokenA", …)` ile collection değişkenine kaydeder. Yazma isteklerinin
**Authorization** sekmesinde **Bearer Token** seçili, değer `{{tokenA}}` ya da `{{tokenB}}`.
Collection her çalıştırmada yeni e-postalar üretir (`02`'nin pre-request script'i), bu yüzden seed'siz de
tekrar tekrar çalışır. Collection düzeyindeki test her yanıtta `passwordHash` olmadığını kontrol eder.

| İstekler | Ne denenir |
|---|---|
| 01 | `/health`, öğrenci no |
| 02–06 | A ve B kaydı (201), aynı e-posta farklı harfle (409), eksik alan ve kısa parola (400) |
| 07–10 | A ve B girişi (`{ token, user }`), yanlış parola ve kayıtsız e-posta aynı mesajla 401 |
| 11–15 | `/auth/me`: token'la 200; token yok, son harfi değişmiş, `Bearer` öneki yok, başka secret → 401 |
| 16–22 | GET'ler token'sız; token'sız POST 401; A body'ye B'nin id'sini yazsa da owner A olur |
| 23–32 | Token'sız PATCH 401, B'nin PATCH/DELETE'i 403, A'nın PATCH'i 200, `owner` değiştirme 400 |
| 33–39 | Arama, yaklaşan etkinlikler, token'sız DELETE 401, A'nın DELETE'i 204, tekrar 404, liste sayısı |

Aynı testler terminalde:

```bash
npx newman run requests/kampus-api.json
```

`requests/run-results.json` bu collection'ın newman JSON reporter çıktısıdır (yerel MongoDB'de, temiz seed ile):

```bash
npx newman run requests/kampus-api.json -r cli,json --reporter-json-export requests/run-results.json
```

### Elle denenecek senaryo

1. `POST /auth/register` ile A ve B kullanıcılarını kaydedin (201).
2. İkisiyle de `POST /auth/login` yapın, token'larını alın.
3. A'nın token'ıyla `POST /events` → 201, `owner` = A'nın `_id`'si.
4. B'nin token'ıyla aynı etkinliğe `PATCH` ve `DELETE` → 403.
5. A'nın token'ıyla `PATCH` → 200, `DELETE` → 204.
6. Token'ın son harfini değiştirip `GET /auth/me` → 401.

## Otomatik test

```bash
npm test
```

Testler Atlas'a dokunmaz: geçici, boş bir MongoDB açar (ilk çalıştırmada MongoDB ikili dosyası bir kez
indirilir) ve her çalıştırmada rastgele bir `JWT_SECRET` üretir. Seed'i iki kez çalıştırır, gerçek sunucuyu
başlatır, collection'daki 39 isteği sırayla gönderir. `tests/auth.test.js` ayrıca şunları kontrol eder:

- veritabanında parola bcrypt hash'i (`$2b$10$…`), aynı parola iki kullanıcıda farklı hash;
- 409 harf/boşluk farkında da; eksik, boş, metin olmayan (`{"$ne": ""}`) alanlar 400 ve kayıt oluşmaz;
- token payload'ı yalnızca `sub`, `iat`, `exp`; süre 1 saat; yanlış parola = kayıtsız e-posta yanıtı;
- `/auth/me` için 401: başlık yok, `Bearer` yok, küçük harf `bearer`, son harfi değişmiş, payload'ı değişmiş,
  `alg: none`, başka secret, süresi dolmuş, `HS512`, `sub` yok, silinmiş kullanıcı;
- token'sız POST/PATCH/DELETE 401; body'deki `owner` yok sayılır; B → 403 ve kayıt değişmez; 404 önce gelir;
- `JWT_SECRET` yoksa ya da `JWT_EXPIRES_IN` geçersizse sunucu açılmaz; kodda yedek secret ve `jwt.decode` yok;
- testler boyunca alınan hiçbir yanıtta `passwordHash` ya da bcrypt hash'i yok.

## Teslim kontrolü

```bash
git status
git ls-files -- '*node_modules*' '*.env'          # çıktı boş olmalı
git log --all -- '*.env'                          # çıktı boş olmalı: .env hiç commit edilmemiş
git log -p | grep -nE "mongodb\+srv://[^\"]+@"    # gerçek adres: çıktı boş olmalı
```

Temiz klonda: `npm install` → `.env` oluştur → `npm run seed` → `npm run dev` hatasız çalışır.
