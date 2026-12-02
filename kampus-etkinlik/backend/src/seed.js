import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

const SEED_EMAIL = "seed@kampus.edu.tr";

try {
  await connectDatabase();
  // Önce temizle: kaç kez çalışırsa çalışsın 1 kullanıcı ve 6 etkinlik kalır.
  // Kullanıcılar silinmezse ikinci çalıştırmada aynı e-posta unique hatası verir.
  await Event.deleteMany({});
  await User.deleteMany({});
  // Seed kullanıcısının parolasını bilmek gerekmez: rastgele, ve yalnızca hash'i saklanır.
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  const owner = await User.create({ name: "Kampüs Seed", email: SEED_EMAIL, passwordHash });
  const created = await Event.insertMany(seedEvents.map((event) => ({ ...event, owner: owner._id })));
  console.log(`Seed kullanıcısı oluşturuldu: ${owner.email}`);
  console.log(`${created.length} etkinlik eklendi`);
} catch (err) {
  console.error(`Seed başarısız: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
