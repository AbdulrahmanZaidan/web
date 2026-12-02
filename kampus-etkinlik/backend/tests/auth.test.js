// Sprint 10: kayıt, giriş, JWT, /auth/me, korumalı yazma ve sahiplik.
// Puanlama tablosundaki her madde ve "sık yapılan hatalar" burada denenir.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import {
  backendDir, createClient, createTestEnv, run, runServerUntilExit, startServer, stopServer,
} from "./helpers.js";

const PORT = 3097;
const { json, send, seen } = createClient(PORT);
const register = (body) => send("POST", "/auth/register", typeof body === "string" ? body : JSON.stringify(body));
const login = (body) => send("POST", "/auth/login", typeof body === "string" ? body : JSON.stringify(body));
const me = (headers) => json("/auth/me", { headers });
const isError = (data) => Object.keys(data).length === 1 && typeof data.error?.message === "string";
const EVENT = { title: "Sahiplik Denemesi", category: "Seminer", date: "20-12-2026", capacity: 10 };

test("Sprint 10: kayıt, giriş, JWT ve sahiplik", async (t) => {
  const { mongo, env } = await createTestEnv(PORT);
  t.after(() => mongo.stop());
  const db = await mongoose.createConnection(env.MONGODB_URI).asPromise();
  t.after(() => db.close());
  const users = db.collection("users");
  const events = db.collection("events");

  await t.test("Seed: 1 seed kullanıcısı (hash'li), 6 etkinliğin owner'ı o; iki kez çalışır", async () => {
    for (let i = 0; i < 2; i++) {
      const { stdout } = await run(process.execPath, ["src/seed.js"], { cwd: backendDir, env });
      assert.match(stdout, /6 etkinlik eklendi/);
    }
    const all = await users.find().toArray();
    assert.equal(all.length, 1, "kullanıcılar da temizlenir; unique hatası olmaz");
    assert.match(all[0].passwordHash, /^\$2[aby]\$10\$.{53}$/, "bcrypt hash, maliyet 10");
    assert.ok(!("password" in all[0]));
    const list = await events.find().toArray();
    assert.equal(list.length, 6);
    assert.ok(list.every((event) => event.owner instanceof mongoose.Types.ObjectId && event.owner.equals(all[0]._id)));
  });

  let server = await startServer(env);
  t.after(() => stopServer(server));

  const ayse = { name: "Ayşe", email: "ayse@ornek.com", password: "gizli123" };
  const burak = { name: "Burak", email: "burak@ornek.com", password: "gizli456" };
  let userA;
  let userB;
  let tokenA;
  let tokenB;

  await t.test("Register: 201 ve yalnızca _id, name, email", async () => {
    const { status, data } = await register({ ...ayse, email: "  Ayse@ORNEK.com " });
    assert.equal(status, 201);
    assert.deepEqual(Object.keys(data), ["_id", "name", "email"]);
    assert.match(data._id, /^[a-f0-9]{24}$/);
    assert.equal(data.name, "Ayşe");
    assert.equal(data.email, "ayse@ornek.com", "lowercase + trim");
    userA = data;
    const second = await register(burak);
    assert.equal(second.status, 201);
    userB = second.data;
  });

  await t.test("Parola veritabanında düz metin değil, bcrypt hash", async () => {
    const docA = await users.findOne({ email: "ayse@ornek.com" });
    const docB = await users.findOne({ email: "burak@ornek.com" });
    assert.ok(!("password" in docA));
    assert.match(docA.passwordHash, /^\$2[aby]\$10\$.{53}$/);
    assert.ok(!docA.passwordHash.includes("gizli123"));
    assert.ok(await bcrypt.compare("gizli123", docA.passwordHash));
    assert.ok(!(await bcrypt.compare("gizli124", docA.passwordHash)));
    // Aynı parola, farklı salt: iki hash farklı (=== ile karşılaştırılamaz).
    const again = await register({ name: "Aynı Parola", email: "ayni@ornek.com", password: "gizli123" });
    const docC = await users.findOne({ _id: new mongoose.Types.ObjectId(again.data._id) });
    assert.notEqual(docC.passwordHash, docA.passwordHash);
    assert.ok(docA.createdAt instanceof Date && docA.updatedAt instanceof Date, "timestamps");
  });

  await t.test("Register: aynı e-posta (harf/boşluk farkı olsa da) 409", async () => {
    for (const email of ["ayse@ornek.com", "AYSE@ornek.com", "  ayse@Ornek.Com  "]) {
      const { status, data } = await register({ ...ayse, email, password: "baskaparola" });
      assert.equal(status, 409, email);
      assert.ok(isError(data));
    }
    assert.equal(await users.countDocuments({ email: "ayse@ornek.com" }), 1);
  });

  await t.test("Register: eksik/geçersiz alan 400, kayıt oluşmaz", async () => {
    const before = await users.countDocuments();
    const bad = [
      { email: "e1@ornek.com", password: "gizli123" },
      { name: "Eksik", password: "gizli123" },
      { name: "Eksik", email: "e2@ornek.com" },
      { name: "", email: "e3@ornek.com", password: "gizli123" },
      { name: "   ", email: "e4@ornek.com", password: "gizli123" },
      { name: "Eksik", email: "", password: "gizli123" },
      { name: "Eksik", email: "e5@ornek.com", password: "" },
      { name: "Kısa", email: "e6@ornek.com", password: "12345" },
      { name: "Uzun", email: "e7@ornek.com", password: "a".repeat(73) },
      { name: "Format", email: "eposta-degil", password: "gizli123" },
      { name: 5, email: "e8@ornek.com", password: "gizli123" },
      { name: "Tip", email: { $ne: "" }, password: "gizli123" },
      { name: "Tip", email: "e9@ornek.com", password: 12345678 },
      { name: "Tip", email: "e10@ornek.com", password: ["gizli123"] },
    ];
    for (const body of bad) {
      const { status, data } = await register(body);
      assert.equal(status, 400, JSON.stringify(body));
      assert.ok(isError(data));
    }
    for (const raw of ["{}", "null", "[]", '{"name":', undefined]) {
      assert.equal((await register(raw)).status, 400, String(raw));
    }
    assert.equal(await users.countDocuments(), before);
    // Sınır: tam 6 karakter kabul edilir.
    assert.equal((await register({ name: "Altı", email: "alti@ornek.com", password: "123456" })).status, 201);
  });

  await t.test("Login: 200 { token, user }; token geçerli JWT (sub, 1 saat)", async () => {
    const { status, data } = await login({ email: ayse.email, password: ayse.password });
    assert.equal(status, 200);
    assert.deepEqual(Object.keys(data), ["token", "user"], "alan adı token; accessToken/jwt değil");
    assert.deepEqual(data.user, userA);
    tokenA = data.token;
    const { header, payload } = jwt.decode(tokenA, { complete: true });
    assert.equal(header.alg, "HS256");
    assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "sub"], "payload'da yalnızca sub ve süre");
    assert.equal(payload.sub, userA._id);
    assert.equal(payload.exp - payload.iat, 3600, "JWT_EXPIRES_IN=1h");
    assert.equal(jwt.verify(tokenA, env.JWT_SECRET).sub, userA._id, "JWT_SECRET ile imzalı");
    // E-posta büyük harfle ve boşlukla yazılsa da giriş yapılır.
    const upper = await login({ email: " BURAK@ornek.com ", password: burak.password });
    assert.equal(upper.status, 200);
    assert.equal(upper.data.user._id, userB._id);
    tokenB = upper.data.token;
  });

  await t.test("Login: yanlış parola ve kayıtsız e-posta aynı mesajla 401", async () => {
    const wrong = await login({ email: ayse.email, password: "yanlisparola" });
    const unknown = await login({ email: "kimse@ornek.com", password: "gizli123" });
    const wrongCase = await login({ email: ayse.email, password: "GIZLI123" });
    for (const response of [wrong, unknown, wrongCase]) {
      assert.equal(response.status, 401);
      assert.ok(isError(response.data));
    }
    assert.deepEqual(unknown.data, wrong.data, "aynı gövde: kimin kayıtlı olduğu anlaşılmaz");
    assert.deepEqual(wrongCase.data, wrong.data);
  });

  await t.test("Login: eksik alan 400; nesneyle sorgu enjeksiyonu yapılamaz", async () => {
    for (const body of [
      {}, { email: ayse.email }, { password: "gizli123" }, { email: "", password: "gizli123" },
      { email: { $ne: "" }, password: "gizli123" }, { email: { $gt: "" }, password: { $gt: "" } },
    ]) {
      const { status, data } = await login(body);
      assert.equal(status, 400, JSON.stringify(body));
      assert.ok(!("token" in data));
    }
    assert.equal((await login('{"email":')).status, 400);
  });

  await t.test("/auth/me: geçerli token'la 200, token sahibini döndürür", async () => {
    const a = await me({ Authorization: `Bearer ${tokenA}` });
    assert.equal(a.status, 200);
    assert.deepEqual(a.data, userA);
    const b = await me({ Authorization: `Bearer ${tokenB}` });
    assert.deepEqual(b.data, userB);
  });

  await t.test("/auth/me: yok, Bearer'sız, bozuk, başka secret, süresi dolmuş → 401", async () => {
    const sign = (payload, secret = env.JWT_SECRET, options = {}) => jwt.sign(payload, secret, options);
    const [h, p, s] = tokenA.split(".");
    const sahtePayload = Buffer.from(JSON.stringify({ ...jwt.decode(tokenA), sub: userB._id })).toString("base64url");
    const noneHeader = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const lastChars = ["A", "B", "Q", "w", "-", "_"].filter((c) => c !== tokenA.at(-1));
    const cases = {
      "başlık yok": undefined,
      "boş başlık": "",
      "sadece Bearer": "Bearer",
      "Bearer ve boşluk": "Bearer ",
      "Bearer öneki yok": tokenA,
      "küçük harf bearer": `bearer ${tokenA}`,
      "Token öneki": `Token ${tokenA}`,
      "Basic": `Basic ${Buffer.from("a:b").toString("base64")}`,
      "Bearer'dan sonra boşluk yok": `Bearer${tokenA}`,
      "yarım token": `Bearer ${h}.${p}`,
      "rastgele metin": "Bearer abc.def.ghi",
      "payload değiştirilmiş (sub = B), imza eski": `Bearer ${h}.${sahtePayload}.${s}`,
      "imzasız (alg none)": `Bearer ${noneHeader}.${p}.`,
      "başka secret": `Bearer ${sign({ sub: userA._id }, "baska-bir-secret")}`,
      "süresi dolmuş": `Bearer ${sign({ sub: userA._id, exp: Math.floor(Date.now() / 1000) - 10 })}`,
      "HS512 ile imzalı": `Bearer ${sign({ sub: userA._id }, env.JWT_SECRET, { algorithm: "HS512" })}`,
      "sub yok": `Bearer ${sign({ id: userA._id })}`,
      "sub ObjectId değil": `Bearer ${sign({ sub: "admin" })}`,
      "silinmiş kullanıcı": `Bearer ${sign({ sub: "507f1f77bcf86cd799439011" })}`,
      ...Object.fromEntries(lastChars.map((c) => [`son harf ${c}`, `Bearer ${tokenA.slice(0, -1)}${c}`])),
    };
    for (const [name, value] of Object.entries(cases)) {
      const { status, data } = await me(value === undefined ? {} : { Authorization: value });
      assert.equal(status, 401, name);
      assert.ok(isError(data), name);
    }
  });

  let eventId;

  await t.test("POST /events: token'sız 401, kayıt oluşmaz", async () => {
    const before = await events.countDocuments();
    for (const token of [undefined, "bozuk.token.degeri", jwt.sign({ sub: userA._id }, "baska-secret")]) {
      const { status, data } = await send("POST", "/events", JSON.stringify(EVENT), token);
      assert.equal(status, 401);
      assert.ok(isError(data));
    }
    const noPrefix = await json("/events", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: tokenA }, body: JSON.stringify(EVENT),
    });
    assert.equal(noPrefix.status, 401);
    assert.equal(await events.countDocuments(), before);
  });

  await t.test("POST /events: owner token'dan; body'deki owner yok sayılır", async () => {
    const { status, data } = await send("POST", "/events", JSON.stringify({ ...EVENT, owner: userB._id }), tokenA);
    assert.equal(status, 201);
    assert.equal(data.owner, userA._id);
    const doc = await events.findOne({ _id: new mongoose.Types.ObjectId(data._id) });
    assert.ok(doc.owner instanceof mongoose.Types.ObjectId, "owner ObjectId olarak saklanır");
    assert.ok(doc.owner.equals(userA._id));
    eventId = data._id;
    // Geçersiz owner değeri de bir şey değiştirmez.
    const other = await send("POST", "/events", JSON.stringify({ ...EVENT, owner: "abc" }), tokenB);
    assert.equal(other.status, 201);
    assert.equal(other.data.owner, userB._id);
  });

  await t.test("PATCH/DELETE: token'sız 401", async () => {
    assert.equal((await send("PATCH", "/events/" + eventId, '{"capacity":1}')).status, 401);
    assert.equal((await send("DELETE", "/events/" + eventId)).status, 401);
    assert.equal((await json("/events/" + eventId)).data.capacity, 10);
  });

  await t.test("Sahiplik: B, A'nın etkinliğini değiştiremez ve silemez → 403", async () => {
    const before = (await json("/events/" + eventId)).data;
    for (const body of [{ capacity: 1 }, { title: "B değiştirdi" }, { owner: userB._id }, {}]) {
      const { status, data } = await send("PATCH", "/events/" + eventId, JSON.stringify(body), tokenB);
      assert.equal(status, 403, JSON.stringify(body));
      assert.ok(isError(data));
    }
    const del = await send("DELETE", "/events/" + eventId, undefined, tokenB);
    assert.equal(del.status, 403);
    assert.ok(isError(del.data));
    assert.deepEqual((await json("/events/" + eventId)).data, before, "403'ten sonra kayıt aynen duruyor");
  });

  await t.test("Önce 404, sonra 403: olmayan etkinlik için 'yetkin yok' denmez", async () => {
    for (const id of ["507f1f77bcf86cd799439011", "yok"]) {
      assert.equal((await send("PATCH", "/events/" + id, '{"capacity":1}', tokenB)).status, 404);
      assert.equal((await send("DELETE", "/events/" + id, undefined, tokenB)).status, 404);
    }
  });

  await t.test("Seed etkinliklerini (seed kullanıcısının) başkası değiştiremez → 403", async () => {
    const [first] = (await json("/events")).data.filter((event) => event.owner !== userA._id && event.owner !== userB._id);
    assert.equal((await send("PATCH", "/events/" + first._id, '{"capacity":1}', tokenA)).status, 403);
    assert.equal((await send("DELETE", "/events/" + first._id, undefined, tokenA)).status, 403);
  });

  await t.test("Sahibi: PATCH 200 (owner değişmez), owner gönderirse 400, DELETE 204", async () => {
    const ok = await send("PATCH", "/events/" + eventId, JSON.stringify({ capacity: 55, title: "A Güncelledi" }), tokenA);
    assert.equal(ok.status, 200);
    assert.equal(ok.data.capacity, 55);
    assert.equal(ok.data.title, "A Güncelledi");
    assert.equal(ok.data.owner, userA._id);
    const owner = await send("PATCH", "/events/" + eventId, JSON.stringify({ owner: userB._id }), tokenA);
    assert.equal(owner.status, 400);
    assert.equal(owner.data.error.message, "owner cannot be changed");
    assert.equal((await json("/events/" + eventId)).data.owner, userA._id);
    const del = await send("DELETE", "/events/" + eventId, undefined, tokenA);
    assert.equal(del.status, 204);
    assert.equal(del.text, "");
    assert.equal((await send("DELETE", "/events/" + eventId, undefined, tokenA)).status, 404);
    assert.equal((await json("/events/" + eventId)).status, 404);
  });

  await t.test("Okuma serbest: Sprint 9 GET'leri token istemez", async () => {
    assert.equal((await json("/health")).data.student, "2321032807");
    const list = await json("/events");
    assert.equal(list.status, 200);
    assert.ok(list.data.length >= 6);
    assert.equal((await json("/events/" + list.data[0]._id)).status, 200);
    assert.equal((await json("/events/upcoming")).status, 200);
    assert.equal((await json("/events?search=atölye&category=Atölye")).status, 200);
  });

  await t.test("Kullanıcı silinirse /auth/me 401", async () => {
    const { data } = await register({ name: "Silinecek", email: "silinecek@ornek.com", password: "gizli123" });
    const { token } = (await login({ email: "silinecek@ornek.com", password: "gizli123" })).data;
    await users.deleteOne({ _id: new mongoose.Types.ObjectId(data._id) });
    assert.equal((await me({ Authorization: `Bearer ${token}` })).status, 401);
  });

  await t.test("Başka bir JWT_SECRET ile açılan sunucu eski token'ları reddeder", async () => {
    await stopServer(server);
    server = await startServer({ ...env, JWT_SECRET: env.JWT_SECRET + "-degisti" });
    assert.equal((await me({ Authorization: `Bearer ${tokenA}` })).status, 401);
    await stopServer(server);
    server = await startServer(env);
    assert.equal((await me({ Authorization: `Bearer ${tokenA}` })).status, 200);
  });

  await t.test("Hiçbir yanıtta passwordHash yok", () => {
    assert.ok(seen.length > 50);
    for (const text of seen) {
      assert.ok(!text.includes("passwordHash"), text);
      assert.ok(!/\$2[aby]\$\d{2}\$/.test(text), "yanıtta bcrypt hash'i olmamalı");
    }
  });

  await t.test("JWT_SECRET yoksa sunucu açılmaz (yedek secret yok)", async () => {
    const { JWT_SECRET, ...rest } = env;
    for (const extra of [{}, { JWT_SECRET: "" }]) {
      const { code, output } = await runServerUntilExit({ ...rest, ...extra });
      assert.equal(code, 1);
      assert.match(output, /JWT_SECRET tanımlı değil/);
      assert.doesNotMatch(output, /API: http/);
    }
  });

  await t.test("JWT_EXPIRES_IN geçersizse sunucu açılmaz", async () => {
    const { code, output } = await runServerUntilExit({ ...env, JWT_EXPIRES_IN: "bir saat" });
    assert.equal(code, 1);
    assert.match(output, /JWT_EXPIRES_IN geçersiz/);
  });
});

test("Kaynak kod: secret koda yazılmamış, decode yerine verify", async () => {
  const files = [];
  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (path.endsWith(".js")) files.push(path);
    }
  };
  await walk(join(backendDir, "src"));
  const all = (await Promise.all(files.map((file) => readFile(file, "utf8")))).join("\n");
  assert.doesNotMatch(all, /JWT_SECRET\s*(\|\||\?\?)/, "secret için yedek değer yok");
  assert.doesNotMatch(all, /\.decode\(/, "jwt.decode kullanılmaz");
  assert.match(all, /jwt\.verify\(token, process\.env\.JWT_SECRET/);
  assert.match(all, /jwt\.sign\([\s\S]{0,80}?process\.env\.JWT_SECRET/);
  assert.doesNotMatch(all, /mongodb\+srv:\/\/[^"'`\s]*@/, "Atlas adresi kodda yok");
  const gitignore = await readFile(join(backendDir, ".gitignore"), "utf8");
  assert.match(gitignore, /^\.env$/m);
  const example = await readFile(join(backendDir, ".env.example"), "utf8");
  assert.match(example, /^JWT_SECRET=/m);
  assert.match(example, /^JWT_EXPIRES_IN=1h$/m);
});
