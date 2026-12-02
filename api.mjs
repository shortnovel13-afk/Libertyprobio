/* API LIBERTY PRO-BIO — Netlify Function + Netlify Blobs (gratuit, sans base de données externe)
   Variables d'environnement à définir dans Netlify : ADMIN_PASSWORD (obligatoire), SESSION_SECRET (conseillé) */
import { getStore } from "@netlify/blobs";

const enc = new TextEncoder();
const J = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...extra } });
const NOSTORE = { "Cache-Control": "no-store" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "";

/* ---------- Sécurité ---------- */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
async function safeEq(a, b) {
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const A = new Uint8Array(x), B = new Uint8Array(y); let d = 0;
  for (let i = 0; i < A.length; i++) d |= A[i] ^ B[i];
  return d === 0;
}
async function authed(req) {
  if (!secret()) return false;
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  const [exp, sig] = t.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEq(sig, await hmac(exp));
}

/* ---------- Validation des données envoyées par l'admin ---------- */
const CATS = ["poulets", "poissons", "saucisses"], UNITS = ["piece", "kg", "lot", "paquet"], STAT = ["available", "unavailable", "hidden", "on_order"];
const str = (v, n = 500) => String(v ?? "").slice(0, n);
function clean(d) {
  if (!d || !Array.isArray(d.products) || !Array.isArray(d.news) || typeof d.settings !== "object") throw new Error("format");
  const products = d.products.slice(0, 300).map(p => {
    if (!CATS.includes(p.category) || !UNITS.includes(p.unit) || !STAT.includes(p.status)) throw new Error("produit");
    const img = str(p.image_url, 300);
    if (img && !img.startsWith("/api/img/")) throw new Error("image");
    return { id: str(p.id, 60), category: p.category, subcategory: str(p.subcategory, 30), name_fr: str(p.name_fr, 120), name_en: str(p.name_en, 120), desc_fr: str(p.desc_fr, 800), desc_en: str(p.desc_en, 800), price: p.price === null || p.price === "" || p.price === undefined ? null : Math.max(0, Number(p.price) || 0), unit: p.unit, status: p.status, image_url: img, sort: Number(p.sort) || 0, updated_at: str(p.updated_at, 40) };
  });
  const news = d.news.slice(0, 200).map(n => ({ id: str(n.id, 60), title_fr: str(n.title_fr, 150), title_en: str(n.title_en, 150), body_fr: str(n.body_fr, 1500), body_en: str(n.body_en, 1500), published: !!n.published, created_at: str(n.created_at, 40) }));
  const settings = {}; for (const k of Object.keys(d.settings).slice(0, 40)) settings[str(k, 40)] = str(d.settings[k], 500);
  return { products, news, settings };
}
const publicView = d => (d && d.products)
  ? { products: d.products.filter(p => p.status !== "hidden"), news: (d.news || []).filter(n => n.published), settings: d.settings || {} }
  : {};

/* ---------- Routes ---------- */
export default async (req, context) => {
  const url = new URL(req.url), path = url.pathname.replace(/^\/api\/?/, "");
  const store = getStore({ name: "libertyprobio", consistency: "strong" });
  try {
    if (path === "login" && req.method === "POST") {
      if (!process.env.ADMIN_PASSWORD) return J({ error: "Mot de passe administrateur non configuré (variable ADMIN_PASSWORD dans Netlify)." }, 500, NOSTORE);
      const key = "fails/" + String(context?.ip || "x").replace(/[^\w.:-]/g, "_");
      const rec = (await store.get(key, { type: "json" })) || { n: 0, until: 0 };
      if (rec.until > Date.now()) return J({ error: "Trop d'essais. Réessayez dans quelques minutes." }, 429, NOSTORE);
      let body = {}; try { body = await req.json(); } catch { /* vide */ }
      if (await safeEq(String(body.password || ""), process.env.ADMIN_PASSWORD)) {
        await store.delete(key);
        const exp = Date.now() + 30 * 864e5;
        return J({ token: exp + "." + (await hmac(String(exp))), exp }, 200, NOSTORE);
      }
      rec.n++; if (rec.n >= 5) { rec.until = Date.now() + 15 * 60000; rec.n = 0; }
      await store.setJSON(key, rec); await sleep(800);
      return J({ error: "Mot de passe incorrect" }, 401, NOSTORE);
    }

    if (path === "data" && req.method === "GET") {
      const data = (await store.get("data", { type: "json" })) || {};
      if (url.searchParams.get("admin")) {
        if (!(await authed(req))) return J({ error: "Non autorisé" }, 401, NOSTORE);
        return J(data, 200, NOSTORE);
      }
      return J(publicView(data), 200, { "Cache-Control": "public, max-age=15" });
    }

    if (path === "data" && req.method === "PUT") {
      if (!(await authed(req))) return J({ error: "Non autorisé" }, 401, NOSTORE);
      const text = await req.text(); if (text.length > 1e6) return J({ error: "Trop volumineux" }, 413);
      let data; try { data = clean(JSON.parse(text)); } catch { return J({ error: "Données invalides" }, 400); }
      await store.setJSON("data", data);
      return J({ ok: true }, 200, NOSTORE);
    }

    if (path === "image" && req.method === "POST") {
      if (!(await authed(req))) return J({ error: "Non autorisé" }, 401, NOSTORE);
      const buf = await req.arrayBuffer(), u = new Uint8Array(buf);
      if (buf.byteLength > 1.5e6) return J({ error: "Image trop lourde" }, 413);
      if (!(u[0] === 0xff && u[1] === 0xd8)) return J({ error: "Image JPEG attendue" }, 400);
      const id = crypto.randomUUID();
      await store.set("img/" + id, buf);
      return J({ url: "/api/img/" + id }, 200, NOSTORE);
    }

    if (path.startsWith("img/") && req.method === "GET") {
      const id = path.slice(4);
      if (!/^[0-9a-f-]{36}$/.test(id)) return J({ error: "Introuvable" }, 404);
      const b = await store.get("img/" + id, { type: "arrayBuffer" });
      if (!b) return J({ error: "Introuvable" }, 404);
      return new Response(b, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
    }
    return J({ error: "Introuvable" }, 404);
  } catch (e) {
    return J({ error: "Erreur serveur" }, 500, NOSTORE);
  }
};

export const config = { path: "/api/*" };
