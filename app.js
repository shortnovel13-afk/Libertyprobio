/* Site public : en-tête, pied de page, langues, catalogue, panier, WhatsApp */
(function () {
  const S = window.LPB;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = document.body.dataset.page;
  let lang = localStorage.getItem("lpb_lang") || "fr";
  let settings = {}, products = [];

  const T = {
    fr: { add: "Ajouter au panier", added: "Ajouté au panier ✓", av: "Disponible", un: "Indisponible", poq: "Prix à confirmer", none: "Aucun produit trouvé.", empty: "Votre panier est vide.", total: "Total estimé", tbc: "Total à confirmer par l'entreprise", rm: "Retirer", cat_all: "Tous", av_all: "Toutes disponibilités", search: "Rechercher un produit…", delivery: "Livraison", pickup: "Retrait sur place", hello: "Bonjour LIBERTY PRO-BIO.", want: "Je souhaite passer une commande.", prods: "Produits :", mode: "Mode de réception", name: "Nom", phone: "Téléphone", addr: "Adresse", note: "Remarques", confirm: "Merci de me confirmer la disponibilité et le montant total.", q_hello: "Bonjour LIBERTY PRO-BIO. Je souhaite recevoir un devis.", biz: "Établissement", resp: "Responsable", email: "E-mail", wanted: "Produits recherchés", qty: "Quantités estimées", freq: "Fréquence d'approvisionnement", msg: "Message", c_hello: "Bonjour LIBERTY PRO-BIO.", currency: "FCFA", read: "Lire la suite", ok: "Votre message WhatsApp est prêt : appuyez sur « Envoyer » dans WhatsApp pour finaliser." },
    en: { add: "Add to cart", added: "Added to cart ✓", av: "Available", un: "Unavailable", poq: "Price to be confirmed", none: "No products found.", empty: "Your cart is empty.", total: "Estimated total", tbc: "Total to be confirmed by the company", rm: "Remove", cat_all: "All", av_all: "Any availability", search: "Search a product…", delivery: "Delivery", pickup: "Pick-up", hello: "Hello LIBERTY PRO-BIO.", want: "I would like to place an order.", prods: "Products:", mode: "Receiving method", name: "Name", phone: "Phone", addr: "Address", note: "Notes", confirm: "Please confirm availability and the total amount.", q_hello: "Hello LIBERTY PRO-BIO. I would like to request a quote.", biz: "Business", resp: "Contact person", email: "E-mail", wanted: "Products needed", qty: "Estimated quantities", freq: "Supply frequency", msg: "Message", c_hello: "Hello LIBERTY PRO-BIO.", currency: "FCFA", read: "Read more", ok: "Your WhatsApp message is ready: tap “Send” in WhatsApp to complete." }
  };
  const t = k => (T[lang] || T.fr)[k] || k;
  Object.assign(T.fr, { oo: "Sur commande", zone: "Zone de livraison", z_y5: "Yaoundé 5", z_y: "Autre quartier de Yaoundé", z_h: "Hors de Yaoundé", tbc2: "à confirmer", dist: "selon la distance", weigh: "Le montant final sera confirmé après pesée.", plus_fee: "+ frais de livraison à confirmer", onorder: "sur commande" });
  Object.assign(T.en, { oo: "On order", zone: "Delivery zone", z_y5: "Yaoundé 5", z_y: "Elsewhere in Yaoundé", z_h: "Outside Yaoundé", tbc2: "to be confirmed", dist: "depending on distance", weigh: "The final amount will be confirmed after weighing.", plus_fee: "+ delivery fee to be confirmed", onorder: "on order" });
  const stLabel = s => s === "available" ? t("av") : s === "on_order" ? t("oo") : t("un");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pn = p => p["name_" + lang] || p.name_fr;
  const pd = p => p["desc_" + lang] || p.desc_fr || "";
  const unit = u => (S.UNITS[u] || [u, u])[lang === "fr" ? 0 : 1];
  const money = n => new Intl.NumberFormat("fr-FR").format(n) + " " + t("currency");
  const subLabel = p => { const c = S.CATS[p.category]; const s = c && c.subs[p.subcategory]; return c ? c[lang] + (s ? " · " + s[lang === "fr" ? 0 : 1] : "") : ""; };
  const imgOrPh = p => p.image_url ? `<img class="pi" src="${esc(p.image_url)}" alt="${esc(pn(p))}" loading="lazy">` : `<div class="ph ${esc(p.category)}">${(S.CATS[p.category] || {}).icon || "🌿"}</div>`;

  function toast(m) { const d = document.createElement("div"); d.className = "toast"; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
  const waUrl = msg => "https://wa.me/" + String(settings.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(msg);
  function openWa(msg) { window.open(waUrl(msg), "_blank", "noopener"); toast(t("ok")); }

  /* ---------- Structure commune ---------- */
  const NAV = [["index.html", "Accueil", "Home"], ["produits.html", "Nos produits", "Products"], ["a-propos.html", "À propos", "About"], ["professionnels.html", "Professionnels", "Professionals"], ["contact.html", "Contact", "Contact"]];
  const LEAF = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#1f4d36"/><path d="M9 21c0-7 5-11 14-12-1 8-5 13-12 13-1 0-2 0-2-1z" fill="#8fa98a"/><path d="M10 22c4-5 7-8 12-11" stroke="#e8d49c" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';
  function buildChrome() {
    const cur = location.pathname.split("/").pop() || "index.html";
    const tools = `<a class="ib" href="panier.html" aria-label="Panier">🛒<span class="badge" data-cart>0</span></a><button class="ib" data-lang-btn aria-label="Langue">EN</button>`;
    $("#hdr").outerHTML = `<header class="hdr"><div class="wrap">
      <a class="logo" href="index.html">${LEAF}<span>LIBERTY PRO-BIO<small>De nos élevages à votre table</small></span></a>
      <nav class="nav" id="nav">${NAV.map(n => `<a class="l ${cur === n[0] ? "on" : ""}" href="${n[0]}"><span class="fr">${n[1]}</span><span class="en">${n[2]}</span></a>`).join("")}<span class="tools">${tools}</span></nav>
      <div class="tools m">${tools}<button class="ib burger" id="burger" aria-label="Menu">☰</button></div></div></header>`;
    $("#ftr").outerHTML = `<footer class="ftr"><div class="wrap grid">
      <div><h3>LIBERTY PRO-BIO</h3><p class="small"><span class="fr">De nos élevages à votre table.</span><span class="en">From our farms to your table.</span></p></div>
      <div><h3>Contact</h3><ul><li><a data-tel></a></li><li><a data-tel2></a></li><li><a data-mail></a></li><li data-s="address"></li><li data-s="hours" data-l="1"></li></ul></div>
      <div><h3><span class="fr">Liens</span><span class="en">Links</span></h3><ul><li><a href="produits.html"><span class="fr">Catalogue</span><span class="en">Catalogue</span></a></li><li><a href="commandes.html"><span class="fr">Commandes et livraisons</span><span class="en">Orders &amp; delivery</span></a></li><li><a href="professionnels.html"><span class="fr">Espace professionnels</span><span class="en">Professionals</span></a></li></ul></div>
      </div></footer><a class="fab" data-wa-link target="_blank" rel="noopener">💬 WhatsApp</a>`;
    $("#burger").onclick = () => $("#nav").classList.toggle("open");
    $$("[data-lang-btn]").forEach(b => b.onclick = () => setLang(lang === "fr" ? "en" : "fr"));
    document.addEventListener("cart", refreshCart); refreshCart();
  }
  function refreshCart() { $$("[data-cart]").forEach(e => e.textContent = S.cart.count()); }

  function bindSettings() {
    $$("[data-s]").forEach(el => { const k = el.dataset.s; el.textContent = (el.dataset.l ? settings[k + "_" + lang] : settings[k]) || settings[k] || ""; });
    $$("[data-wa-link]").forEach(a => a.href = waUrl(t("hello")));
    $$("[data-mail]").forEach(a => { a.parentElement.hidden = !settings.email; a.href = "mailto:" + settings.email; a.textContent = settings.email; });
    $$("[data-tel]").forEach(a => { a.href = "tel:" + String(settings.phone).replace(/[^\d+]/g, ""); a.textContent = settings.phone; });
    $$("[data-tel2]").forEach(a => { a.parentElement.hidden = !settings.phone2; a.href = "tel:" + String(settings.phone2).replace(/[^\d+]/g, ""); a.textContent = settings.phone2; });
    $$("[data-maps]").forEach(a => { if (settings.maps_url) { a.href = settings.maps_url; a.hidden = false; } else a.hidden = true; });
    $$("[data-fb]").forEach(a => { if (settings.facebook) { a.href = settings.facebook; a.hidden = false; } else a.hidden = true; });
  }

  function setLang(l) {
    lang = l; localStorage.setItem("lpb_lang", l);
    document.body.dataset.lang = l; document.documentElement.lang = l;
    $$("[data-lang-btn]").forEach(b => b.textContent = l === "fr" ? "EN" : "FR");
    $$("[data-ph-fr]").forEach(e => e.placeholder = e.dataset["ph" + (l === "fr" ? "Fr" : "En")]);
    const ti = document.documentElement.dataset["title" + (l === "fr" ? "Fr" : "En")]; if (ti) document.title = ti;
    bindSettings(); if (window.__render) window.__render();
  }

  /* ---------- Accueil ---------- */
  async function initHome() {
    const news = (await S.getNews()).slice(0, 3), box = $("#news");
    if (!news.length) { $("#newsSec").hidden = true; return; }
    window.__render = () => { box.innerHTML = news.map(n => `<div class="card news"><div class="pad"><div class="d">${new Date(n.created_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB")}</div><h3>${esc(n["title_" + lang] || n.title_fr)}</h3><p class="mut">${esc(n["body_" + lang] || n.body_fr)}</p></div></div>`).join(""); };
  }

  /* ---------- Catalogue ---------- */
  function qtyBox(p) {
    const step = p.unit === "kg" ? 0.5 : 1;
    return `<div class="qty"><button class="q" data-m="-1" aria-label="-">−</button><input type="number" min="${step}" step="${step}" value="1" aria-label="Quantité"><button class="q" data-m="1" aria-label="+">+</button><button class="btn sm" data-add="${p.id}" ${p.status === "unavailable" ? "disabled" : ""}>🛒 ${t("add")}</button></div>`;
  }
  function initProducts() {
    const st = { cat: new URLSearchParams(location.search).get("cat") || "all", q: "", av: "all" };
    const chips = $("#chips"), grid = $("#grid");
    $("#q").oninput = e => { st.q = e.target.value.toLowerCase(); draw(); };
    $("#av").onchange = e => { st.av = e.target.value; draw(); };
    chips.onclick = e => { const c = e.target.closest("[data-c]"); if (c) { st.cat = c.dataset.c; draw(); } };
    grid.onclick = e => {
      const m = e.target.closest("[data-m]"), a = e.target.closest("[data-add]");
      if (m) { const i = m.parentElement.querySelector("input"), step = +i.step || 1; i.value = Math.max(step, (+i.value || 0) + step * +m.dataset.m); }
      if (a) { const q = parseFloat(a.parentElement.querySelector("input").value) || 1; S.cart.add(a.dataset.add, q); toast(t("added")); }
    };
    function draw() {
      chips.innerHTML = [["all", t("cat_all")]].concat(Object.keys(S.CATS).map(k => [k, S.CATS[k].icon + " " + S.CATS[k][lang]])).map(c => `<button class="chip ${st.cat === c[0] ? "on" : ""}" data-c="${c[0]}">${c[1]}</button>`).join("");
      $("#q").placeholder = t("search");
      const sel = $("#av"), v = sel.value; sel.innerHTML = `<option value="all">${t("av_all")}</option><option value="available">${t("av")}</option><option value="on_order">${t("oo")}</option><option value="unavailable">${t("un")}</option>`; sel.value = v || "all";
      const list = products.filter(p => (st.cat === "all" || p.category === st.cat) && (st.av === "all" || p.status === st.av) && (!st.q || (pn(p) + " " + pd(p)).toLowerCase().includes(st.q)));
      grid.innerHTML = list.length ? list.map(p => `<article class="card pcard">${imgOrPh(p)}<div class="pad"><div class="sub">${esc(subLabel(p))}</div><h3>${esc(pn(p))}</h3><p class="mut small">${esc(pd(p))}</p>
        <div class="row" style="justify-content:space-between;align-items:center"><span class="price">${p.price ? money(p.price) + " / " + unit(p.unit) : t("poq")}</span><span class="st ${p.status}">${stLabel(p.status)}</span></div>${qtyBox(p)}</div></article>`).join("") : `<div class="empty" style="grid-column:1/-1">${t("none")}</div>`;
    }
    window.__render = draw; draw();
  }

  /* ---------- Panier ---------- */
  const feeY5 = () => parseInt(String(settings.fee_y5).replace(/\D/g, "")) || 0;
  const zoneTxt = z => z === "y5" ? t("z_y5") + " — " + money(feeY5()) : z === "y" ? t("z_y") + " — " + settings.fee_yaounde + " " + t("currency") + " (" + t("dist") + ")" : t("z_h") + " — " + t("tbc2");
  function initCart() {
    const list = $("#items"), f = $("#orderForm");
    const lines = () => Object.entries(S.cart.get()).map(([id, q]) => ({ p: products.find(x => x.id === id), q })).filter(l => l.p);
    function draw() {
      const L = lines(); $("#cartBox").hidden = !L.length; $("#emptyBox").hidden = !!L.length; if (!L.length) { $("#emptyBox").textContent = t("empty"); return; }
      list.innerHTML = L.map(({ p, q }) => `<div class="ci">${p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : `<div class="ph ${esc(p.category)}">${(S.CATS[p.category] || {}).icon}</div>`}<div><strong>${esc(pn(p))}</strong><div class="small mut">${p.price ? money(p.price) + " / " + unit(p.unit) : t("poq")}</div>
        <div class="qty" style="margin-top:6px"><button class="q" data-id="${p.id}" data-d="-1">−</button><input type="number" step="${p.unit === "kg" ? 0.5 : 1}" min="0" value="${q}" data-id="${p.id}"><button class="q" data-id="${p.id}" data-d="1">+</button> <span class="small mut">${unit(p.unit)}</span></div></div><button class="rm" data-rm="${p.id}">${t("rm")}</button></div>`).join("");
      const priced = L.every(l => l.p.price), sum = L.reduce((s, l) => s + (l.p.price || 0) * l.q, 0);
      const del = f.mode.value === "delivery", zs = f.zone, zv = zs.value || "y5";
      zs.innerHTML = ["y5", "y", "h"].map(z => `<option value="${z}">${zoneTxt(z)}</option>`).join(""); zs.value = zv;
      const fee = del && zv === "y5" ? feeY5() : 0;
      let tx = sum && priced ? t("total") + " : " + money(sum + fee) + (del && zv !== "y5" ? " " + t("plus_fee") : "") : t("tbc");
      if (L.some(l => l.p.unit === "kg")) tx += " — " + t("weigh");
      $("#total").textContent = tx;
      $("#addrBox").hidden = !del; f.addr.required = del;
    }
    list.onclick = e => {
      const r = e.target.closest("[data-rm]"), b = e.target.closest("[data-d]");
      if (r) S.cart.set(r.dataset.rm, 0);
      if (b) { const p = products.find(x => x.id === b.dataset.id), step = p.unit === "kg" ? 0.5 : 1; S.cart.set(p.id, Math.max(0, (S.cart.get()[p.id] || 0) + step * +b.dataset.d)); }
      draw();
    };
    list.onchange = e => { if (e.target.dataset.id) { S.cart.set(e.target.dataset.id, parseFloat(e.target.value) || 0); draw(); } };
    f.onchange = () => draw();
    f.onsubmit = e => {
      e.preventDefault(); const L = lines(); if (!L.length) return;
      const del = f.mode.value === "delivery";
      let m = `${t("hello")}\n${t("want")}\n\n${t("prods")}\n` + L.map(l => `- ${l.q} × ${pn(l.p)} (${unit(l.p.unit)})${l.p.status === "on_order" ? " [" + t("onorder") + "]" : ""}`).join("\n");
      m += `\n\n${t("mode")} : ${del ? t("delivery") : t("pickup")}\n${t("name")} : ${f.cname.value}\n${t("phone")} : ${f.phone.value}`;
      if (del) m += `\n${t("zone")} : ${zoneTxt(f.zone.value)}\n${t("addr")} : ${f.addr.value}`;
      if (f.note.value) m += `\n${t("note")} : ${f.note.value}`;
      m += `\n\n${t("confirm")}`;
      openWa(m);
    };
    window.__render = draw; document.addEventListener("cart", draw); draw();
  }

  /* ---------- Formulaires -> WhatsApp ---------- */
  function initPro() {
    const f = $("#proForm");
    f.onsubmit = e => {
      e.preventDefault();
      const rows = [["biz", "biz"], ["resp", "resp"], ["phone", "phone"], ["email", "email"], ["wanted", "wanted"], ["qty", "qty"], ["freq", "freq"], ["msg", "msg"]];
      openWa(t("q_hello") + "\n\n" + rows.filter(r => f[r[0]].value).map(r => `${t(r[1])} : ${f[r[0]].value}`).join("\n"));
    };
  }
  function initContact() {
    const f = $("#contactForm");
    f.onsubmit = e => { e.preventDefault(); openWa(`${t("c_hello")}\n\n${t("name")} : ${f.cname.value}\n${t("phone")} : ${f.phone.value}\n${t("msg")} : ${f.msg.value}`); };
  }

  /* ---------- Démarrage ---------- */
  (async function () {
    buildChrome();
    try { settings = await S.getSettings(); } catch (e) { settings = window.LPB_CONFIG.DEFAULTS; }
    if (["produits", "panier"].includes(page)) { try { products = await S.getProducts(); } catch (e) { products = []; } }
    if (page === "produits") initProducts();
    if (page === "panier") initCart();
    if (page === "pro") initPro();
    if (page === "contact") initContact();
    if (page === "home") await initHome();
    setLang(lang);
  })();
})();
