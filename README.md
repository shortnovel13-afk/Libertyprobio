# LIBERTY PRO-BIO — site web

Site HTML/CSS/JS sans étape de build + une petite fonction Netlify (`netlify/functions/api.mjs`) qui enregistre les produits, actualités, infos et photos dans Netlify Blobs. Tout est gratuit sur l'offre Netlify Free. Pas de Supabase, pas de base externe.

## Mise en ligne (une seule fois)
1. Créer un dépôt GitHub (au nom de la cliente si possible) et y envoyer tout ce dossier.
2. Netlify > Add new site > Import from Git. Build command : vide. Publish directory : `.` (déjà dans netlify.toml).
3. Netlify > Site configuration > Environment variables, ajouter :
   - `ADMIN_PASSWORD` : le mot de passe de la propriétaire pour /admin (long et simple à retenir).
   - `SESSION_SECRET` : une longue suite de caractères aléatoires (ex. 40 caractères).
   Puis relancer un déploiement (Deploys > Trigger deploy).
4. Ouvrir `https://votre-site.netlify.app/admin`, se connecter. La connexion reste mémorisée 30 jours sur le téléphone.
5. Domaine : Netlify > Domain management. Remplacer ensuite `VOTRE-DOMAINE.com` dans `robots.txt` et `sitemap.xml`.
6. Google Search Console : vérifier le domaine, soumettre `sitemap.xml`. Créer aussi la fiche Google Business Profile.

## Utilisation par la propriétaire (/admin)
- Produits : bouton « Ajouter », « Modifier », « 🗑️ », et la liste déroulante pour passer un produit en Disponible / Sur commande / Épuisé / Masqué.
- Actualités, Entreprise (téléphones, adresse, frais de livraison), Sauvegarde (télécharger une copie chaque mois).
- Les modifications sont visibles par les clients en moins d'une minute, sans redéploiement.

## Limites de l'offre gratuite Netlify (à surveiller)
- 300 crédits/mois ; au-delà, le site est mis en pause jusqu'au mois suivant. Chaque déploiement coûte 15 crédits : ne pas redéployer pour un simple changement de prix (l'admin n'en déclenche jamais). La bande passante coûte 20 crédits/Go : garder des photos légères (l'admin les réduit automatiquement).
- Pas de sauvegarde automatique : utiliser la sauvegarde mensuelle de l'admin.
- Si les visites explosent, la formule Personal (9 $/mois) évite la pause.

## Filet de sécurité
Les produits d'origine sont intégrés dans `js/seed.js`. Si la fonction ne répond pas, le site affiche la dernière copie connue du visiteur, sinon ces produits.

## Test local
`python3 -m http.server 8000` puis http://localhost:8000 . Sans la fonction Netlify, le site passe automatiquement en test local (données dans le navigateur, admin : mot de passe `liberty2026`). Pour tester avec la vraie fonction : `npm i` puis `npx netlify dev`.

## À compléter
Photos réelles, logo, texte « notre histoire » (a-propos.html), e-mail, lien Facebook/Google Maps (dans l'admin > Entreprise).
Horaires : 8h–18h en décembre ; passage automatique à 8h–17h le 1er janvier 2027 (tant qu'ils n'ont pas été modifiés à la main dans l'admin).
