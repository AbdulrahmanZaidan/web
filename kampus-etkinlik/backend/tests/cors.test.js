// Sprint 11: CORS yalnızca CORS_ORIGIN adresine izin verir.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { backendDir, createTestEnv, startServer, stopServer } from "./helpers.js";

const PORT = 3096;
const ALLOWED = "http://localhost:5173";
const base = `http://127.0.0.1:${PORT}`;

// Tarayıcının gönderdiği ön kontrol (preflight) isteği: POST + Authorization + JSON.
const preflight = (origin) => fetch(`${base}/events`, {
  method: "OPTIONS",
  headers: {
    Origin: origin,
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "authorization,content-type",
  },
});

test("Sprint 11: CORS yalnızca CORS_ORIGIN", async (t) => {
  const { mongo, env } = await createTestEnv(PORT);
  t.after(() => mongo.stop());

  await t.test("İzin verilen adres: başlık o adresi taşır, '*' değil", async (st) => {
    const server = await startServer(env);
    st.after(() => stopServer(server));
    const get = await fetch(`${base}/events`, { headers: { Origin: ALLOWED } });
    assert.equal(get.status, 200);
    assert.equal(get.headers.get("access-control-allow-origin"), ALLOWED);
    const pre = await preflight(ALLOWED);
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("access-control-allow-origin"), ALLOWED);
    assert.match(pre.headers.get("access-control-allow-headers") ?? "", /authorization/i);

    // Başka site, 127.0.0.1 ya da başka port tarayıcı için farklı adreslerdir. Yanıttaki başlık
    // her zaman yalnızca CORS_ORIGIN olur; Origin ile eşleşmediği için tarayıcı yanıtı engeller.
    for (const origin of ["https://kotu-site.example", "http://127.0.0.1:5173", "http://localhost:4173"]) {
      const res = await fetch(`${base}/events`, { headers: { Origin: origin } });
      assert.equal(res.headers.get("access-control-allow-origin"), ALLOWED, origin);
      const pre2 = await preflight(origin);
      assert.equal(pre2.headers.get("access-control-allow-origin"), ALLOWED, origin);
    }
  });

  await t.test("CORS_ORIGIN yoksa hiçbir siteye izin verilmez", async (st) => {
    const { CORS_ORIGIN, ...rest } = env;
    assert.equal(CORS_ORIGIN, ALLOWED);
    const server = await startServer(rest);
    st.after(() => stopServer(server));
    const res = await fetch(`${base}/events`, { headers: { Origin: ALLOWED } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });

  await t.test("Kaynak ve .env.example: origin process.env.CORS_ORIGIN'den", async () => {
    const app = await readFile(join(backendDir, "src/app.js"), "utf8");
    assert.match(app, /cors\(\{\s*origin:\s*process\.env\.CORS_ORIGIN/);
    assert.doesNotMatch(app, /cors\(\)/);
    const example = await readFile(join(backendDir, ".env.example"), "utf8");
    assert.match(example, /^CORS_ORIGIN=http:\/\/localhost:5173$/m);
  });
});
