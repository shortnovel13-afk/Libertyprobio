/* Tableau de bord — LIBERTY PRO-BIO (interface en français, pensée pour smartphone) */
(function () {
  const S = window.LPB, $ = (s, r = document) => r.querySelector(s), app = $("#app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => n ? new Intl.NumberFormat("fr-FR").format(n) + " FCFA" : "Prix à renseigner";
  const STAT = { available: "Disponible", on_order: "Sur commande", unavailable: "Épuisé / indisponible", hidden: "Masqué" };
  let tab = "dash", products = [], editing = null, pendingBlob = null, removeImg = false;

  /* ---------- Connexion ---------- */
  function loginView(err) {
    app.innerHTML = `<div class="wrap"><form class="form login" id="lf"><h2>🔐 Administration</h2>
      ${S.isDemo() ? `<div class="demo"><b>Test local</b> : les données restent dans ce navigateur. En ligne sur Netlify, tout est enregistré pour de vrai.</div>` : ""}
      <label>Mot de passe</label><input name="pw" type="password" required autocomplete="current-password">
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<p></p><button class="btn big">Se connecter</button></form></div>`;
    $("#lf").onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { await S.auth.login(f.pw.value); start(); } catch (x) { loginView(x.message); }
    };
  }

  /* ---------- Structure ---------- */
  const TABS = [["dash", "🏠", "Accueil"], ["prod", "🛍️", "Produits"], ["news", "📰", "Actualités"], ["info", "🏢", "Entreprise"], ["bak", "💾", "Sauvegarde"]];
  function shell() {
    app.innerHTML = `<div class="top"><div class="wrap"><strong>LIBERTY PRO-BIO · Admin</strong><span><a href="../index.html" target="_blank">Voir le site</a> · <button class="rm" style="color:#fff" id="out">Déconnexion</button></span></div></div>
      <div class="wrap" style="padding-top:18px" id="view"></div>
      <nav class="tabs">${TABS.map(t => `<button data-t="${t[0]}"><span class="i">${t[1]}</span>${t[2]}</button>`).join("")}</nav><dialog id="dlg"></dialog>`;
    $("#out").onclick = () => { S.auth.logout(); loginView(); };
    document.querySelector(".tabs").onclick = e => { const b = e.target.closest("[data-t]"); if (b) { tab = b.dataset.t; render(); } };
  }
  async function render() {
    document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
    const v = $("#view"); v.onclick = null; v.innerHTML = "<p class='empty'>Chargement…</p>";
    try { await ({ dash, prod, news, info, bak }[tab])(v); } catch (e) { v.innerHTML = `<p class="err">Erreur : ${esc(e.message)}</p>`; }
  }

  /* ---------- Tableau de bord ---------- */
  async function dash(v) {
    products = await S.getProducts(true);
    const c = s => products.filter(p => p.status === s).length;
    const last = products.slice().sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || "")).slice(0, 5);
    v.innerHTML = `<h2>Tableau de bord</h2>${S.isDemo() ? `<div class="demo"><b>Test local</b> : vos modifications ne sont visibles que sur cet appareil.</div>` : ""}
      <div class="grid g4"><div class="card stat"><b>${products.length}</b>Produits</div><div class="card stat"><b>${c("available") + c("on_order")}</b>En vente</div><div class="card stat"><b>${c("unavailable")}</b>Épuisés</div><div class="card stat"><b>${c("hidden")}</b>Masqués</div></div>
      <h3 style="margin-top:24px">Dernières modifications</h3><div class="card"><div class="pad">${last.map(p => `<div class="pr" style="border:0;grid-template-columns:1fr"><span><b>${esc(p.name_fr)}</b> — ${money(p.price)} <span class="st ${p.status}">${STAT[p.status]}</span></span></div>`).join("") || "Aucun produit."}</div></div>
      <h3 style="margin-top:24px">Raccourcis</h3><div class="grid g3"><button class="btn big" data-go="prod">➕ Ajouter un produit</button><button class="btn o big" data-go="news">📰 Publier une actualité</button><button class="btn o big" data-go="info">📞 Modifier mes contacts</button></div>`;
    v.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { tab = b.dataset.go; render(); if (tab === "prod") setTimeout(() => openProduct(), 50); });
  }

  /* ---------- Produits ---------- */
  async function prod(v) {
    products = await S.getProducts(true);
    v.innerHTML = `<h2>Produits</h2><button class="btn big" id="addP">➕ Ajouter un produit</button><p></p><input id="fq" type="search" placeholder="Rechercher…"><div id="plist"></div>`;
    $("#addP").onclick = () => openProduct();
    const draw = () => {
      const q = $("#fq").value.toLowerCase();
      $("#plist").innerHTML = products.filter(p => !q || p.name_fr.toLowerCase().includes(q)).map(p => `<div class="pr">
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : `<div class="ph ${esc(p.category)}">${(S.CATS[p.category] || {}).icon || "🌿"}</div>`}
        <div><b>${esc(p.name_fr)}</b><div class="small mut">${money(p.price)}${p.price ? " / " + (S.UNITS[p.unit] || [p.unit])[0] : ""}</div></div>
        <div class="act"><select data-st="${p.id}">${Object.keys(STAT).map(k => `<option value="${k}" ${p.status === k ? "selected" : ""}>${STAT[k]}</option>`).join("")}</select>
        <button class="btn sm" data-ed="${p.id}">✏️ Modifier</button><button class="btn sm danger" data-del="${p.id}">🗑️</button></div></div>`).join("") || "<p class='empty'>Aucun produit.</p>";
    };
    draw(); $("#fq").oninput = draw;
    $("#plist").onchange = async e => { const s = e.target.dataset.st; if (!s) return; const p = products.find(x => x.id === s); p.status = e.target.value; await S.saveProduct(p).catch(x => alert(x.message)); render(); };
    $("#plist").onclick = async e => {
      const ed = e.target.closest("[data-ed]"), dl = e.target.closest("[data-del]");
      if (ed) openProduct(products.find(p => p.id === ed.dataset.ed));
      if (dl) { const p = products.find(x => x.id === dl.dataset.del); if (confirm(`Supprimer « ${p.name_fr} » définitivement ?`)) { await S.deleteProduct(p.id).catch(x => alert(x.message)); render(); } }
    };
  }
  function openProduct(p) {
    editing = p ? Object.assign({}, p) : { category: "poulets", subcategory: "vivant", unit: "piece", status: "available", price: null, image_url: "" };
    pendingBlob = null; removeImg = false;
    const d = $("#dlg");
    const subs = c => Object.entries(S.CATS[c].subs).map(([k, l]) => `<option value="${k}" ${editing.subcategory === k ? "selected" : ""}>${l[0]}</option>`).join("");
    d.innerHTML = `<form id="pf"><h3>${p ? "Modifier" : "Ajouter"} un produit</h3>
      <label>Nom (français) *</label><input name="name_fr" required value="${esc(editing.name_fr)}">
      <label>Nom (anglais)</label><input name="name_en" value="${esc(editing.name_en)}">
      <div class="f2"><div><label>Catégorie</label><select name="category">${Object.keys(S.CATS).map(k => `<option value="${k}" ${editing.category === k ? "selected" : ""}>${S.CATS[k].fr}</option>`).join("")}</select></div>
      <div><label>Sous-catégorie</label><select name="subcategory">${subs(editing.category)}</select></div>
      <div><label>Prix (FCFA)</label><input name="price" type="number" min="0" step="1" inputmode="numeric" value="${editing.price ?? ""}"></div>
      <div><label>Unité de vente</label><select name="unit">${Object.entries(S.UNITS).map(([k, l]) => `<option value="${k}" ${editing.unit === k ? "selected" : ""}>${l[0]}</option>`).join("")}</select></div></div>
      <label>Disponibilité</label><select name="status">${Object.keys(STAT).map(k => `<option value="${k}" ${editing.status === k ? "selected" : ""}>${STAT[k]}</option>`).join("")}</select>
      <label>Description (français)</label><textarea name="desc_fr">${esc(editing.desc_fr)}</textarea>
      <label>Description (anglais)</label><textarea name="desc_en">${esc(editing.desc_en)}</textarea>
      <label>Photographie</label><div class="row" style="align-items:center"><img class="prev" id="prev" ${editing.image_url ? `src="${esc(editing.image_url)}"` : "hidden"} alt=""><div><input type="file" id="file" accept="image/*"><button type="button" class="rm" id="rmimg">Retirer la photo</button></div></div>
      <p id="perr" class="err"></p>
      <div class="row" style="margin-top:14px"><button class="btn big" style="flex:1" id="sv">✔ Enregistrer</button><button type="button" class="btn o big" style="flex:1" id="cx">Annuler</button></div></form>`;
    const f = $("#pf");
    f.category.onchange = () => { editing.subcategory = ""; f.subcategory.innerHTML = subs(f.category.value); };
    $("#file").onchange = async e => { try { pendingBlob = await S.resizeImage(e.target.files[0]); removeImg = false; $("#prev").src = URL.createObjectURL(pendingBlob); $("#prev").hidden = false; } catch (x) { $("#perr").textContent = x.message; } };
    $("#rmimg").onclick = () => { removeImg = true; pendingBlob = null; $("#prev").hidden = true; };
    $("#cx").onclick = () => d.close();
    f.onsubmit = async e => {
      e.preventDefault(); const b = $("#sv"); b.disabled = true; b.textContent = "Enregistrement…";
      try {
        const o = Object.assign(editing, { name_fr: f.name_fr.value.trim(), name_en: f.name_en.value.trim() || f.name_fr.value.trim(), category: f.category.value, subcategory: f.subcategory.value, price: f.price.value === "" ? null : Number(f.price.value), unit: f.unit.value, status: f.status.value, desc_fr: f.desc_fr.value.trim(), desc_en: f.desc_en.value.trim() || f.desc_fr.value.trim() });
        if (pendingBlob) o.image_url = await S.uploadImage(pendingBlob); else if (removeImg) o.image_url = "";
        await S.saveProduct(o); d.close(); render();
      } catch (x) { $("#perr").textContent = "Erreur : " + x.message; b.disabled = false; b.textContent = "✔ Enregistrer"; }
    };
    d.showModal();
  }

  /* ---------- Actualités ---------- */
  async function news(v) {
    const list = await S.getNews(true);
    v.innerHTML = `<h2>Actualités</h2><form class="form" id="nf"><h3>Nouvelle annonce</h3>
      <label>Titre (français) *</label><input name="title_fr" required><label>Titre (anglais)</label><input name="title_en">
      <label>Texte (français) *</label><textarea name="body_fr" required></textarea><label>Texte (anglais)</label><textarea name="body_en"></textarea>
      <p></p><button class="btn big">Publier</button></form><h3 style="margin-top:24px">Annonces publiées</h3>
      ${list.map(n => `<div class="card" style="margin-bottom:10px"><div class="pad"><b>${esc(n.title_fr)}</b><div class="small mut">${new Date(n.created_at).toLocaleDateString("fr-FR")} ${n.published ? "" : "(masquée)"}</div><p>${esc(n.body_fr)}</p><button class="btn sm o" data-tg="${n.id}">${n.published ? "Masquer" : "Republier"}</button> <button class="btn sm danger" data-dn="${n.id}">🗑️ Supprimer</button></div></div>`).join("") || "<p class='empty'>Aucune annonce.</p>"}`;
    $("#nf").onsubmit = async e => { e.preventDefault(); const f = e.target; await S.saveNews({ title_fr: f.title_fr.value, title_en: f.title_en.value || f.title_fr.value, body_fr: f.body_fr.value, body_en: f.body_en.value || f.body_fr.value, published: true }).catch(x => alert(x.message)); render(); };
    v.onclick = async e => {
      const tg = e.target.closest("[data-tg]"), dn = e.target.closest("[data-dn]");
      if (tg) { const n = list.find(x => x.id === tg.dataset.tg); n.published = !n.published; await S.saveNews(n); render(); }
      if (dn && confirm("Supprimer cette annonce ?")) { await S.deleteNews(dn.dataset.dn); render(); }
    };
  }

  /* ---------- Informations de l'entreprise ---------- */
  async function info(v) {
    const s = await S.getSettings();
    const F = [["whatsapp", "Numéro WhatsApp qui reçoit les commandes (ex. 237699706012)"], ["phone", "Téléphone principal"], ["phone2", "Téléphone secondaire"], ["email", "E-mail"], ["address", "Adresse"], ["hours_fr", "Horaires (français)"], ["hours_en", "Horaires (anglais)"], ["fee_y5", "Frais de livraison Yaoundé 5 (FCFA, chiffres seulement)"], ["fee_yaounde", "Frais ailleurs à Yaoundé (ex. 1500 – 2000)"], ["delivery_fr", "Livraison — texte (français)"], ["delivery_en", "Livraison — texte (anglais)"], ["facebook", "Lien Facebook"], ["maps_url", "Lien Google Maps"]];
    v.innerHTML = `<h2>Informations de l'entreprise</h2><form class="form" id="inf">${F.map(f => `<label>${f[1]}</label><input name="${f[0]}" value="${esc(s[f[0]])}">`).join("")}<p id="ok" class="small"></p><button class="btn big">Enregistrer</button></form>`;
    $("#inf").onsubmit = async e => { e.preventDefault(); const o = {}; F.forEach(f => o[f[0]] = e.target[f[0]].value.trim()); try { await S.saveSettings(o); $("#ok").textContent = "✔ Enregistré"; } catch (x) { $("#ok").textContent = "Erreur : " + x.message; } };
  }

  /* ---------- Sauvegarde ---------- */
  async function bak(v) {
    v.innerHTML = `<h2>Sauvegarde</h2><p>Téléchargez de temps en temps une copie de vos produits et informations (par exemple une fois par mois) et gardez-la sur votre téléphone.</p><button class="btn big" id="ex">⬇️ Télécharger une sauvegarde</button><p></p><label>Restaurer une sauvegarde</label><input type="file" id="im" accept=".json">${S.isDemo() ? `<p></p><button class="btn danger big" id="rs">Réinitialiser les données de test</button>` : ""}`;
    $("#ex").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([await S.backup.export()], { type: "application/json" })); a.download = "liberty-pro-bio-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json"; a.click(); };
    $("#im").onchange = async e => { try { await S.backup.import(await e.target.files[0].text()); alert("Sauvegarde restaurée."); render(); } catch (x) { alert("Fichier invalide ou envoi impossible."); } };
    if ($("#rs")) $("#rs").onclick = () => { if (confirm("Effacer toutes les modifications de test ?")) { S.backup.reset(); render(); } };
  }

  function start() { shell(); render(); }
  S.ready.then(() => S.auth.isIn() ? start() : loginView());
})();
