import mongoose from "mongoose";
import { Event } from "../models/event-model.js";
import { todayStart } from "../utils/date.js";

// İstemcinin gönderebileceği alanlar; _id, createdAt gibi alanlar sunucuya aittir.
const ALLOWED_FIELDS = ["title", "category", "capacity", "date", "time", "location", "description"];
// PATCH ile gönderilirse açıkça 400 dönen alanlar. owner da değiştirilemez.
const KORUNAN_ALANLAR = ["_id", "createdAt", "updatedAt", "__v", "owner"];

// Aynı 404 tek yerde: biçimi yanlış ya da olmayan id.
function notFound(res) {
  return res.status(404).json({ error: { message: "Event not found" } });
}

// 403: kim olduğu biliniyor ama etkinlik onun değil.
function forbidden(res) {
  return res.status(403).json({ error: { message: "You can only change your own events" } });
}

// owner bir ObjectId, req.user.id bir metin: === ile doğrudan karşılaştırılamaz.
// Sahibi olmayan eski kayıtlarda owner yoktur; onları kimse değiştiremez.
function isOwner(event, userId) {
  return event.owner != null && event.owner.toString() === userId;
}

function pickAllowed(body) {
  return Object.fromEntries(
    ALLOWED_FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]),
  );
}

export async function getEvents(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};
    // typeof: ?search=a&search=b dizi gelir; metin olmayan değer yok sayılır (500 olmaz).
    if (typeof category === "string" && category) filter.category = category;
    if (typeof search === "string" && search) {
      // ( * ? gibi işaretler aramayı bozmasın
      const guvenli = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: guvenli, $options: "i" };
    }
    const events = await Event.find(filter).sort({ date: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

export async function getUpcomingEvents(req, res, next) {
  try {
    // Bugün ve sonrası, en yakın önce. date gerçek Date olduğu için sıralama takvime göredir.
    const events = await Event.find({ date: { $gte: todayStart() } }).sort({ date: 1, time: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

export async function getEventById(req, res, next) {
  try {
    // Biçimi yanlış id ("yok", "111111") CastError → 500 yerine 404 döner.
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    res.json(event);
  } catch (err) {
    next(err);
  }
}

export async function createEvent(req, res, next) {
  try {
    const body = req.body;
    // Gövde bir JSON nesnesi değilse (boş, null, dizi) kayıt oluşturulmaz.
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: { message: "Request body must be a JSON object" } });
    }
    // Doğrulamayı schema yapar (required, enum, minlength...).
    // owner token'dan gelir ve en sonda yazılır: body'deki sahte owner hiçbir zaman kazanmaz.
    const event = await Event.create({ ...pickAllowed(body), owner: req.user.id });
    res.status(201).json(event);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}

export async function updateEvent(req, res, next) {
  try {
    // Önce bul, sonra sor: bu kimin? Yoksa 404, başkasınınsa 403, sonra güncelle.
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    if (!isOwner(event, req.user.id)) return forbidden(res);

    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: { message: "Request body must be a JSON object" } });
    }
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: { message: "Body is empty" } });
    }
    const korunan = Object.keys(body).filter((k) => KORUNAN_ALANLAR.includes(k));
    if (korunan.length > 0) {
      return res.status(400).json({ error: { message: `${korunan.join(", ")} cannot be changed` } });
    }
    // Yalnızca bilinen alanlar yazılır; {"$set": {"createdAt": ...}} ile koruma aşılamaz.
    const data = pickAllowed(body);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: { message: "No updatable fields in body" } });
    }
    // save() schema kurallarını çalıştırır; biri geçersizse hiçbir alan kaydedilmez.
    event.set(data);
    await event.save();
    res.json(event);
  } catch (err) {
    // Yanlış tip/tarih: ValidationError (içinde CastError).
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    // Bulduktan sonra, kaydetmeden önce silinmiş.
    if (err.name === "DocumentNotFoundError") return notFound(res);
    next(err);
  }
}

export async function deleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res); // ikinci silme de buraya düşer
    if (!isOwner(event, req.user.id)) return forbidden(res);
    await event.deleteOne();
    res.status(204).end(); // 204: gövde yok
  } catch (err) {
    next(err);
  }
}
