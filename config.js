/* ============================================================
   CONFIGURATION — LIBERTY PRO-BIO
   Les valeurs ci-dessous sont les valeurs PAR DÉFAUT du site.
   La propriétaire peut les modifier depuis /admin > Entreprise.
   ============================================================ */
(function () {
  // À partir du 1er janvier 2027, les horaires passent automatiquement à 8h–17h.
  const janvier = new Date() >= new Date("2027-01-01T00:00:00+01:00");
  window.LPB_CONFIG = {
    // Mot de passe de l'admin en TEST LOCAL uniquement (sans Netlify). En ligne, c'est la variable ADMIN_PASSWORD de Netlify qui compte.
    LOCAL_ADMIN_PASSWORD: "liberty2026",

    DEFAULTS: {
      whatsapp: "237699706012",            // numéro qui reçoit les commandes (format international, sans +)
      phone: "+237 699 70 60 12",
      phone2: "+237 673 87 18 67",
      email: "",
      address: "Tradex Éleveur, lieu-dit « Maison jaune », près du campus B Saint Augustin, Yaoundé",
      hours_fr: janvier ? "Tous les jours (lundi – dimanche) : 8h – 17h" : "Tous les jours : 8h – 18h",
      hours_en: janvier ? "Every day (Monday – Sunday): 8am – 5pm" : "Every day: 8am – 6pm",
      fee_y5: "1000",
      fee_yaounde: "1500 – 2000",
      delivery_fr: "Livraison à Yaoundé 5 : 1 000 FCFA. Ailleurs à Yaoundé : 1 500 à 2 000 FCFA selon la distance. Hors de Yaoundé : frais à confirmer.",
      delivery_en: "Delivery in Yaoundé 5: 1,000 FCFA. Elsewhere in Yaoundé: 1,500 to 2,000 FCFA depending on distance. Outside Yaoundé: fee to be confirmed.",
      facebook: "",
      maps_url: ""
    }
  };
})();
