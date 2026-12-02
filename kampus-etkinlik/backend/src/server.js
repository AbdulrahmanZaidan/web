import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { checkJwtConfig } from "./config/jwt.js";

const PORT = Number(process.env.PORT || 3000);

// Önce veritabanı, sonra sunucu.
try {
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error("PORT, 1 ile 65535 arasında bir tam sayı olmalıdır.");
  }
  // Secret yoksa veritabanına bile bağlanmadan durur.
  checkJwtConfig();
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`API: http://localhost:${PORT}`);
  });
} catch (err) {
  console.error(`Sunucu başlatılamadı: ${err.message}`);
  process.exit(1);
}
