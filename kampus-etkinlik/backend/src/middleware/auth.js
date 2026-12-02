import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const PREFIX = "Bearer ";

function unauthorized(res, message) {
  return res.status(401).json({ error: { message } });
}

// Korumalı rotalardan önce çalışır: "Bu isteği gönderen kim?"
// 401: token yok, Bearer öneki yok, bozuk, başka secret'la imzalanmış ya da süresi dolmuş.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !header.startsWith(PREFIX)) {
    return unauthorized(res, "Authorization header must be: Bearer <token>");
  }
  const token = header.slice(PREFIX.length).trim();
  if (!token) return unauthorized(res, "Token is missing");

  let payload;
  try {
    // decode değil verify: imza ve süre kontrol edilir. Algoritma sabit ("none" kabul edilmez).
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return unauthorized(res, "Invalid or expired token");
  }
  if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
    return unauthorized(res, "Invalid or expired token");
  }
  req.user = { id: payload.sub };
  next();
}
