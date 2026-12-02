import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

// Maliyet 10: her tahmin denemesi yavaşlar, parola kırmak zorlaşır.
const SALT_ROUNDS = 10;
const MIN_PASSWORD = 6;
// bcrypt parolanın ilk 72 baytını kullanır; daha uzunu sessizce kesilmesin diye reddedilir.
const MAX_PASSWORD_BYTES = 72;
// Kullanıcı yok ve parola yanlış aynı mesajı alır: kimin kayıtlı olduğu öğrenilemez.
const INVALID_LOGIN = "Invalid email or password";
// Kullanıcı yoksa da bir karşılaştırma yapılır; yanıt süresi kayıtlı e-postayı ele vermez.
const DUMMY_HASH = bcrypt.hashSync("kullanici-yok", SALT_ROUNDS);

function fail(res, status, message) {
  return res.status(status).json({ error: { message } });
}

// Metin olmayan değerler ({"$ne": ""} gibi) sorguya hiç girmez.
const isFilled = (value) => typeof value === "string" && value.trim() !== "";
const isObject = (body) => body && typeof body === "object" && !Array.isArray(body);

export async function register(req, res, next) {
  try {
    const body = isObject(req.body) ? req.body : {};
    const { name, email, password } = body;
    if (!isFilled(name) || !isFilled(email) || typeof password !== "string" || password === "") {
      return fail(res, 400, "name, email and password are required");
    }
    if (password.length < MIN_PASSWORD) {
      return fail(res, 400, `Password must be at least ${MIN_PASSWORD} characters`);
    }
    if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
      return fail(res, 400, `Password must be at most ${MAX_PASSWORD_BYTES} bytes`);
    }
    // Schema'daki lowercase/trim ile aynı biçim: "Ayse@X.com " zaten kayıtlıysa 409.
    if (await User.exists({ email: email.trim().toLowerCase() })) {
      return fail(res, 409, "Email is already registered");
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json(user); // toJSON: passwordHash yok
  } catch (err) {
    // Aynı anda iki kayıt: findOne ikisini de geçirebilir, unique index yakalar.
    if (err.code === 11000) return fail(res, 409, "Email is already registered");
    if (err.name === "ValidationError") return fail(res, 400, err.message);
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const body = isObject(req.body) ? req.body : {};
    const { email, password } = body;
    if (!isFilled(email) || typeof password !== "string" || password === "") {
      return fail(res, 400, "email and password are required");
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) return fail(res, 401, INVALID_LOGIN);

    // Payload herkesçe okunur: içinde yalnızca kullanıcının _id'si (sub) var, parola yok.
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
      algorithm: "HS256",
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    // req.user, auth middleware'inden gelir.
    const user = await User.findById(req.user.id);
    // Token geçerli ama kullanıcı silinmiş: artık kimseyi temsil etmiyor.
    if (!user) return fail(res, 401, "User not found");
    res.json(user);
  } catch (err) {
    next(err);
  }
}
