# Éloria — site de location

Site de location de villa avec calendrier de disponibilités et paiement en ligne par **Stripe**, hébergé sur **Vercel** (code sur GitHub).

## Fonctionnement

1. Le visiteur choisit ses dates dans le calendrier. Les dates déjà réservées sont barrées.
2. Le prix est calculé automatiquement : 24 h = 400 €, 48 h = 700 €, 3 nuits et plus = 300 €/nuit (+ ménage et taxe de séjour si vous en fixez).
3. Il clique sur « Réserver et payer » et paie sur la page sécurisée de Stripe.
4. **C'est vous qui bloquez les dates**, sur votre page privée `https://VOTRE-DOMAINE/admin.html` (un paiement ne bloque rien tout seul).
5. Vous voyez chaque réservation dans votre tableau de bord Stripe (nom, téléphone, dates, message).

## Ce qu'il faut personnaliser

| Quoi | Où |
|---|---|
| Dates bloquées | page `/admin.html` (avec votre mot de passe) |
| Prix, ménage, capacité, séjour minimum | `lib/config.js` |
| Textes, équipements, chiffres (chambres, m²…) | `public/index.html` (repères ✏️) |
| Photos | `public/images/` (grandes photos) et `public/images/mini/` (miniatures), listées dans la section « Galerie » de `public/index.html` et `public/en/index.html` |
| E-mail de contact | `public/index.html` et `public/merci.html` |
| Conditions d'annulation et mentions légales | `public/conditions.html` (à compléter) |

## Mise en ligne (≈ 15 minutes)

### 1. Stripe
1. Créez un compte sur https://dashboard.stripe.com et activez-le (coordonnées bancaires, pièce d'identité).
2. **Développeurs → Clés API** : copiez la **clé secrète** (`sk_test_…` pour tester, `sk_live_…` en production).

### 2. GitHub
1. Décompressez le zip sur votre ordinateur.
2. Créez un dépôt sur https://github.com/new (il peut être **privé**).
3. Cliquez sur « uploading an existing file », ouvrez le dossier `maison-nivale` et glissez **tout son contenu**
   (dossiers `api`, `lib`, `public` et fichiers `package.json`, `vercel.json`…) dans la page, puis **Commit changes**.

### 3. Vercel
1. Sur https://vercel.com, connectez-vous avec GitHub.
2. **Add New → Project** → choisissez le dépôt → **Import**.
3. Avant de cliquer sur **Deploy**, ouvrez **Environment Variables** et ajoutez :
   - `STRIPE_SECRET_KEY` = votre clé secrète Stripe
   - `ADMIN_PASSWORD` = le mot de passe de votre page calendrier (choisissez-en un long, que vous n'utilisez nulle part ailleurs)
4. Cliquez sur **Deploy**. Si vous ajoutez ou modifiez la variable plus tard, faites **Redeploy**.

Il n'y a **pas de webhook ni de base de données à configurer** : vos dates bloquées sont rangées dans votre compte Stripe, dans un produit caché « Calendrier du site (ne pas supprimer) ».

### 4. Nom de domaine (IONOS)
1. Vercel → votre projet → **Settings → Domains** → ajoutez votre domaine.
2. IONOS → **Domaines & SSL** → votre domaine → **DNS** : supprimez les anciens enregistrements A / CNAME `www`
   et ajoutez ceux que Vercel affiche (en général A `@` → `76.76.21.21` et CNAME `www` → `cname.vercel-dns.com`).

### 5. Être prévenu de chaque réservation
Le site n'envoie pas d'e-mail lui-même : c'est vous qui contactez le client.
- Stripe → **Paramètres → Notifications** → cochez **Paiements réussis**.
- Installez l'application **Stripe** sur votre téléphone pour recevoir une alerte à chaque réservation.
- Pour que le client reçoive son reçu : Stripe → **Paramètres → E-mails clients** → activez **Paiements réussis**.

Le détail de la réservation (nom, téléphone, dates, nombre de personnes, message) se trouve dans le paiement, rubrique « Métadonnées ».

### 6. Tester
Avec une clé `sk_test_…`, payez avec la carte de test `4242 4242 4242 4242` (date future, CVC quelconque).
Bloquez ensuite ces dates sur `/admin.html` : elles doivent apparaître barrées sur le site. Passez ensuite à la clé `sk_live_…` (Vercel → Settings → Environment Variables, puis Redeploy).

## Caution (groupes de plus de 30 personnes)

La caution de 200 € est encaissée avec la réservation. Pour la rendre après le séjour :
Stripe → Paiements → cliquez sur le paiement → **Rembourser** → remboursement partiel de 200 €.

## Version anglaise

Le site existe en français (`/`) et en anglais (`/en/`), avec un bouton FR / EN en haut de page.
Un client qui réserve sur la version anglaise paie sur une page Stripe en anglais ; dans Stripe, la métadonnée
`langue: en` vous l'indique, pour lui envoyer le contrat en anglais.
⚠️ Si vous modifiez un texte, pensez à le modifier aussi dans `public/en/index.html` (et `public/en/conditions.html`).

## Contrat de location

Page privée : `https://VOTRE-SITE/contrat.html` (absente du menu et de Google).
1. Ouvrez le paiement dans Stripe → « Métadonnées » et recopiez les infos de la réservation.
2. Choisissez la langue du contrat (français ou anglais).
3. « Enregistrer en PDF » → choisissez « Enregistrer au format PDF ».
4. « Préparer l'e-mail au client » ouvre un e-mail prêt à envoyer : joignez le PDF.

## Gérer les réservations

- **Voir une réservation** : Stripe → Paiements → cliquez sur le paiement → section « Métadonnées ».
- **Votre calendrier** : ouvrez `https://VOTRE-DOMAINE/admin.html` et entrez votre mot de passe.
  Cliquez sur un jour pour le bloquer ou le débloquer ; pour une période, cochez « Période » puis cliquez sur le premier et le dernier jour.
  C'est enregistré tout de suite et visible immédiatement sur le site.
- **Après chaque paiement** : bloquez les dates vous-même. La page admin liste les réservations payées et indique « ⚠️ Pas bloqué »
  tant que leurs dates ne le sont pas (bouton « Bloquer ces dates »).
- **Annuler** : remboursez le paiement dans Stripe, puis débloquez les dates sur la page admin.

## Même compte Stripe que Maison Nivale ?

C'est possible : Éloria a son propre calendrier caché dans Stripe (« Calendrier Éloria (ne pas supprimer) »),
et chaque paiement porte la métadonnée `villa: eloria`. La page admin d'Éloria n'affiche donc que les
réservations d'Éloria. Dans Stripe → Paiements, regardez la description (« Réservation Éloria … ») pour savoir
de quelle maison il s'agit.

## À savoir

- Le prix est **recalculé côté serveur** : impossible de payer un autre montant en modifiant la page.
- Comme les paiements ne bloquent pas les dates automatiquement, deux clients peuvent payer les mêmes dates tant que vous ne les avez pas bloquées : il faudra alors rembourser l'un d'eux. Bloquez les dates dès que vous recevez l'alerte Stripe.
- Le calendrier n'est pas synchronisé avec Airbnb / Booking : pensez à bloquer les dates des deux côtés.
- Location meublée de tourisme : vérifiez auprès de la mairie de Saint-Maur-des-Fossés l'obligation de déclaration / numéro d'enregistrement et le montant de la taxe de séjour.

## Tester en local
```bash
npm install
npx vercel dev        # site sur http://localhost:3000
```
Créez un fichier `.env` avec `STRIPE_SECRET_KEY=sk_test_...` et `ADMIN_PASSWORD=...` (ne le mettez jamais sur GitHub).
