// Testlerin ortak yardımcıları. Gerçek Atlas'a dokunulmaz: her test dosyası
// geçici, boş bir MongoDB (mongodb-memory-server) ve kendi portunda gerçek sunucuyu açar.
import { spawn, execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server-core";

export const run = promisify(execFile);
export const backendDir = fileURLToPath(new URL("..", import.meta.url));

// Geçici veritabanı ve test ortamı. JWT_SECRET her çalıştırmada rastgele üretilir.
// DOTENV_CONFIG_PATH: geliştiricinin kendi .env dosyası testlere karışmasın.
export async function createTestEnv(port) {
  const mongo = await MongoMemoryServer.create();
  const env = {
    ...process.env,
    PORT: String(port),
    MONGODB_URI: mongo.getUri("kampus"),
    JWT_SECRET: randomBytes(48).toString("hex"),
    JWT_EXPIRES_IN: "1h",
    CORS_ORIGIN: "http://localhost:5173",
    DOTENV_CONFIG_PATH: "/nonexistent/.env",
  };
  return { mongo, env };
}

// Gerçek sunucuyu (src/server.js) ayrı bir süreç olarak başlatır.
export async function startServer(env) {
  const child = spawn(process.execPath, ["src/server.js"], { cwd: backendDir, env });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  const deadline = Date.now() + 20000;
  while (!output.includes("API: http://localhost:")) {
    if (child.exitCode !== null) throw new Error(`Sunucu kapandı:\n${output}`);
    if (Date.now() > deadline) throw new Error(`Sunucu açılmadı:\n${output}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { child, output: () => output };
}

export async function stopServer(server) {
  if (server.child.exitCode !== null) return;
  server.child.kill();
  await new Promise((resolve) => server.child.once("exit", resolve));
}

// Sunucuyu çalıştırıp kapanmasını bekler (eksik ayar testleri için).
export async function runServerUntilExit(env) {
  const child = spawn(process.execPath, ["src/server.js"], { cwd: backendDir, env });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  const timer = setTimeout(() => child.kill(), 15000);
  const [code] = await new Promise((resolve) => child.once("exit", (...args) => resolve(args)));
  clearTimeout(timer);
  return { code, output };
}

// HTTP istemcisi. Bütün yanıt gövdeleri saklanır: hiçbirinde passwordHash olmamalı.
export function createClient(port) {
  const base = `http://127.0.0.1:${port}`;
  const seen = [];
  const json = async (path, options = {}) => {
    const response = await fetch(base + path, options);
    const text = await response.text(); // 204'ün gövdesi yoktur
    seen.push(text);
    return {
      status: response.status,
      type: response.headers.get("content-type"),
      text,
      data: text ? JSON.parse(text) : undefined,
    };
  };
  // token verilirse "Authorization: Bearer <token>" eklenir.
  const send = (method, path, body, token) => json(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body,
  });
  return { base, seen, json, send };
}
