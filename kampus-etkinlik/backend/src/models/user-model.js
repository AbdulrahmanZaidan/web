import mongoose from "mongoose";

// Parola hiçbir zaman düz metin saklanmaz; alan adı da içindekini söyler: passwordHash.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true, // aynı e-postayla iki hesap olmaz
      lowercase: true, // "Ayse@X.com" ile "ayse@x.com" aynı sayılır
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    id: false,
    // res.json(user) burada JSON'a çevrilir (register, login, /me hepsi).
    // Sözleşmedeki üç alan dışında hiçbir şey çıkmaz: passwordHash ve __v hiçbir yanıta sızmaz,
    // ileride eklenecek yeni bir alan da kendiliğinden gizli kalır.
    toJSON: {
      transform(doc, ret) {
        return { _id: ret._id, name: ret.name, email: ret.email };
      },
    },
  },
);

export const User = mongoose.model("User", userSchema);
