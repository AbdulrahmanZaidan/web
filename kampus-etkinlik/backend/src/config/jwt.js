import jwt from "jsonwebtoken";

// Sunucu açılırken çağrılır. Secret koda yazılmaz, yedek değeri de yoktur:
// .env'de JWT_SECRET yoksa sunucu hiç açılmaz, unutulduğu hemen fark edilir.
export function checkJwtConfig() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET tanımlı değil (.env dosyasına ekleyin)");
  }
  // "1h", "30m", 3600 gibi; yanlış yazılmışsa ilk girişte değil şimdi hata verir.
  try {
    jwt.sign({}, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1h" });
  } catch {
    throw new Error(`JWT_EXPIRES_IN geçersiz: "${process.env.JWT_EXPIRES_IN}" (örnek: 1h)`);
  }
}
