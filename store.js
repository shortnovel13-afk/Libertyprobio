/* Couche de données : API Netlify (production) ou localStorage (démo locale, sans API) */
(function () {
  const C = window.LPB_CONFIG, SEED = window.LPB_SEED;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein */ } }
  };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  const isLocalHost = ["localhost", "127.0.0.1", "0.0.0.0", ""].includes(location.hostname);

  const CATS = {
    poulets:   { fr: "Volailles", en: "Poultry",  icon: "🐔", subs: { vivant: ["Vivants", "Live"], nettoye: ["Nettoyés", "Cleaned"], emballe: ["Emballés", "Packed"], fume: ["Fumés", "Smoked"] } },
    poissons:  { fr: "Poissons",  en: "Fish",     icon: "🐟", subs: { vivant: ["Vivants", "Live"], nettoye: ["Nettoyés", "Cleaned"], emballe: ["Emballés", "Packed"] } },
    saucisses: { fr: "Saucisses", en: "Sausages", icon: "🌭", subs: { boeuf: ["Bœuf", "Beef"], porc: ["Porc", "Pork"], mixte: ["Mixte", "Mixed"] } }
  };
  const UNITS = { piece: ["pièce", "piece"], kg: ["kg", "kg"], paquet: ["paquet", "pack"], lot: ["lot", "lot"] };

  /* ---------- Mode : API si disponible, sinon démo (en local uniquement) ---------- */
  let mode = "api";
  const ready = (async () => {
    try {
      const r = await fetch("/api/data", { cache: "no-store" });
      if (r.ok && (r.headers.get("content-type") || "").includes("json")) { LS.set("lpb_cache", await r.json()); return; }
      throw new Error("no api");
    } catch (e) { mode = isLocalHost ? "local" : "api"; }
  })();

  /* ---------- Authentification ---------- */
  const TK = "lpb_token";
  const tok = () => LS.get(TK, null);
  const hdr = () => { const t = tok(); return t ? { Authorization: "Bearer " + t.t } : {}; };
  const auth = {
    isIn() { return mode === "local" ? sessionStorage.getItem("lpb_admin") === "1" : !!(tok() && tok().exp > Date.now()); },
    async login(pw) {
      if (mode === "local") {
        if (pw !== C.LOCAL_ADMIN_PASSWORD) throw new Error("Mot de passe incorrect");
        sessionStorage.setItem("lpb_admin", "1"); return;
      }
      const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Connexion impossible");
      LS.set(TK, { t: j.token, exp: j.exp });
    },
    logout() { localStorage.removeItem(TK); sessionStorage.removeItem("lpb_admin"); }
  };

  /* ---------- Lecture / écriture de l'ensemble des données ---------- */
  function normalize(d) {
    d = d || {};
    return {
      products: Array.isArray(d.products) ? d.products : SEED.products.map(p => Object.assign({ sort: 0, updated_at: "" }, p)),
      news: Array.isArray(d.news) ? d.news : SEED.news,
      settings: d.settings || {}
    };
  }
  async function read(admin) {
    await ready;
    if (mode === "local") return normalize(LS.get("lpb_data", null));
    try {
      const r = await fetch("/api/data" + (admin ? "?admin=1" : ""), { cache: "no-store", headers: admin ? hdr() : {} });
      if (r.status === 401) { auth.logout(); throw new Error("Session expirée : reconnectez-vous."); }
      if (!r.ok) throw new Error("Serveur indisponible");
      const d = await r.json();
      if (!admin) LS.set("lpb_cache", d);
      return normalize(d);
    } catch (e) {
      if (admin) throw e;
      return normalize(LS.get("lpb_cache", null)); /* filet de sécurité : dernière copie connue, ou produits d'origine */
    }
  }
  async function write(d) {
    await ready;
    if (mode === "local") { LS.set("lpb_data", d); return; }
    const r = await fetch("/api/data", { method: "PUT", headers: Object.assign({ "Content-Type": "application/json" }, hdr()), body: JSON.stringify(d) });
    if (r.status === 401) { auth.logout(); throw new Error("Session expirée : reconnectez-vous."); }
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Enregistrement impossible");
  }

  /* ---------- Produits ---------- */
  async function getProducts(admin = false) {
    const d = await read(admin);
    return admin ? d.products : d.products.filter(p => p.status !== "hidden");
  }
  async function saveProduct(p) {
    const d = await read(true); p.updated_at = new Date().toISOString();
    if (p.id) { const i = d.products.findIndex(x => x.id === p.id); if (i >= 0) d.products[i] = p; else d.products.push(p); }
    else { p.id = uid(); d.products.push(p); }
    await write(d);
  }
  async function deleteProduct(id) { const d = await read(true); d.products = d.products.filter(p => p.id !== id); await write(d); }

  /* ---------- Images ---------- */
  function resizeImage(file, max = 1000) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => { URL.revokeObjectURL(u); b ? res(b) : rej(new Error("Image illisible")); }, "image/jpeg", 0.8);
      };
      img.onerror = () => rej(new Error("Image illisible")); img.src = u;
    });
  }
  const blobToDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  async function uploadImage(blob) {
    await ready;
    if (mode === "local") return blobToDataURL(blob);
    const r = await fetch("/api/image", { method: "POST", headers: Object.assign({ "Content-Type": "image/jpeg" }, hdr()), body: blob });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Envoi de la photo impossible");
    return j.url;
  }

  /* ---------- Actualités ---------- */
  async function getNews(admin = false) {
    const d = await read(admin);
    const l = d.news.slice().sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return admin ? l : l.filter(n => n.published);
  }
  async function saveNews(n) {
    const d = await read(true);
    if (n.id) { const i = d.news.findIndex(x => x.id === n.id); if (i >= 0) d.news[i] = n; else d.news.push(n); }
    else { n.id = uid(); n.created_at = new Date().toISOString(); d.news.push(n); }
    await write(d);
  }
  async function deleteNews(id) { const d = await read(true); d.news = d.news.filter(n => n.id !== id); await write(d); }

  /* ---------- Informations de l'entreprise ---------- */
  async function getSettings() { const d = await read(false); return Object.assign({}, C.DEFAULTS, d.settings); }
  async function saveSettings(obj) {
    const d = await read(true);
    Object.keys(obj).forEach(k => { if (obj[k] === C.DEFAULTS[k]) delete d.settings[k]; else d.settings[k] = obj[k]; }); /* les valeurs par défaut (ex. horaires de janvier) restent automatiques */
    await write(d);
  }

  /* ---------- Panier (propre à chaque visiteur) ---------- */
  const cart = {
    get() { return LS.get("lpb_cart", {}); },
    set(id, q) { const c = cart.get(); if (q > 0) c[id] = q; else delete c[id]; LS.set("lpb_cart", c); document.dispatchEvent(new Event("cart")); },
    add(id, q) { cart.set(id, (cart.get()[id] || 0) + q); },
    clear() { LS.set("lpb_cart", {}); document.dispatchEvent(new Event("cart")); },
    count() { return Object.keys(cart.get()).length; }
  };

  /* ---------- Sauvegarde ---------- */
  const backup = {
    async export() { return JSON.stringify(await read(true), null, 1); },
    async import(txt) { await write(normalize(JSON.parse(txt))); },
    reset() { localStorage.removeItem("lpb_data"); }
  };

  window.LPB = { ready, isDemo: () => mode === "local", CATS, UNITS, auth, getProducts, saveProduct, deleteProduct, resizeImage, uploadImage, getNews, saveNews, deleteNews, getSettings, saveSettings, cart, backup, LS };
})();
