# CLAUDE.md — Natty

> Ce fichier couvre deux grands modules développés dans nos échanges :
> 1. **Module "Mon Suivi / Mon alimentation"** — dashboard client, chat, admin nutritionnistes, onboarding, offre (sections rédigées par la session chat/admin).
> 2. **Module "Parcours gamifié" (le « Duolingo de l'alimentaire »)** — `narration.html` et ses mini-jeux (sections marquées `[narration]`, rédigées par la session parcours/jeux). `map.html` et `motion_lab.html` sont référencés dans ce document comme sources/labos mais **n'existent pas dans ce repo** (ni sur `main`, ni dans l'historique git) — voir §3.
> Pour tout ce qui n'est pas documenté ici, écrire « À COMPLÉTER ».
>
> **Mise à jour narration (session parcours/animations — juillet 2026)** : la couche `[narration]` a été entièrement réécrite pour refléter le moteur cinématique « kinetic », la DA noir & blanc, et l'état réel des bugs. Les sections suivi/admin sont conservées telles quelles.
>
> **Mise à jour audit complet (session lecture/état des lieux — juillet 2026)** : renommage `CLAUDE FINAL.md` → `CLAUDE.md`. Documentation de tous les fichiers non couverts jusqu'ici (`accueil.html`, `chat.html`, `challenges.html`, `offre.html`, `questionnaire-alim.html`, `progression.html`, `api/checkout.js`, `api/scan-plat.js`, `api/supabase.js`, `api/webhook.js`). Correction de deux erreurs de statut ("à faire" alors que déjà fait). Ajout d'une section compatibilité Capacitor (§10). Aucun code fonctionnel modifié pendant cette session.
>
> **Mise à jour série du 22 septembre 2026 (session « six chantiers »)** : compteur
> cumulé sur la journée dans le `+`, détection du type de repas, répartition par
> repas dans le bilan avec proposition de rééquilibrage, guide cinématique d'une
> macro (`assets/macro-guide.js`), social (dernières publications + photos de
> profil), chaîne d'autorisations à la première ouverture
> (`assets/permissions.js`). Deux défauts de base corrigés dessous :
> `meals.created_at` lu avec deux heures d'écart, et `meals.meal_type` rempli
> d'un défaut que personne n'écrivait — voir §4 et §7. Un plugin natif ajouté
> (`@capacitor/camera`, §11) : **un nouveau build est nécessaire**.
>
> **Objectif produit à moyen terme** : porter cette app web (HTML/CSS/JS vanilla, déployée sur Vercel, embarquée en iframe Wix) sur l'App Store et le Play Store via **Capacitor** (empaquetage du code web existant, PAS une réécriture native). Chantier séparé et ultérieur — voir §10 pour les points de vigilance à garder en tête dès maintenant.

---

## 1. Vue d'ensemble du projet

**Natty** est une app web de coaching nutritionnel qui connecte des clients avec des nutritionnistes.
Elle permet aux clients de :
- Suivre leur alimentation (logs de repas, photos, ingrédients)
- Voir leurs scores nutritionnels (variété, qualité, pertinence)
- Accéder à leur plan personnalisé (macros, calories, objectifs)
- Chatter en temps réel avec leur nutritionniste
- Choisir leur nutritionniste lors de la souscription
- S'abonner à une formule (3 ou 4 repas/semaine, 9€ le plat)
- Compléter un questionnaire d'onboarding intelligent (7 étapes, formats variés)

**Trois nutritionnistes de démo** sont disponibles au lancement :
- Sophie Martin (`sophie@natty.fr`) — spécialiste Performance / Prise de masse
- Lucas Bernard (`lucas@natty.fr`) — spécialiste Perte de poids / Rééquilibrage
- Emma Rousseau (`emma@natty.fr`) — spécialiste Bien-être / Alimentation intuitive
- Mot de passe commun démo : **retiré de ce document** — l'ancienne colonne `nutritionnistes.mdp_hash` a été supprimée, les nutritionnistes entrent par leur compte Supabase Auth
- Admin, Chef, Logistique : un compte Supabase Auth par personne + une ligne `staff` (`natty_staff.sql`). **Les mots de passe partagés ont été retirés d'`admin.html` le 2026-10-12** ; ceux qui ont circulé sont à considérer comme compromis
- Back-office admin : `natty-suivi.vercel.app/admin.html`

### Modèle commercial
- Formule 3 repas/semaine : **27€/semaine** (3 × 9€)
- Formule 4 repas/semaine : **36€/semaine** (4 × 9€)
- Récurrence **hebdomadaire** via Stripe
- Inclus : repas livrés + kit recettes + suivi nutritionniste + 2 RDV offerts + messagerie illimitée
- Le suivi nutritionniste est **gratuit** pour les abonnés repas

### [narration] Module "Parcours gamifié" — le « Duolingo de l'alimentaire »
Parcours d'apprentissage interactif, **entièrement front** (aucun backend, aucune requête réseau), pensé pour la **démo** puis l'intégration au site. Objectif produit : à l'issue du parcours, l'utilisateur maîtrise les bases de la **cuisine ET de la nutrition** (contenu « comme un expert », UX « vidéo interactive immersive »).
- Structure = une **narration façon vidéo interactive** : ~121 « beats » (plans successifs) répartis en **10 chapitres**, sur 4 « modes » (nutrition/apprentissage, cuisine, jeu, défi).
- Alterne **écrans de savoir** (flash cards), **cinématiques animées** (mini-vidéos de texte + illustrations), **mini-jeux gestuels** et **défis**.
- Contenu **français**, orienté action (IG, satiété, timing, ordre des ingrédients, rôle de chaque aliment…). Données nutritionnelles vérifiées (ex. œuf ~13 g protéines/100 g, poulet ~31 g, saumon cru ~20 g, lentilles cuites ~8-9 g).
- **Statut** : c'est une **feature à intégrer au site Natty existant** (via déploiement Vercel embarqué en iframe Wix), PAS l'app à migrer en natif. La migration Capacitor/App Store est un chantier séparé et ultérieur.

---

## 2. Stack technique & déploiement

| Outil | Usage |
|---|---|
| **Vercel** | Hébergement de tous les fichiers HTML + proxy API |
| **GitHub** (`ansermetpablo-ux/natty-suivi`) | Repo source — push → redéploiement Vercel automatique |
| **Supabase** | Base de données PostgreSQL (meals, ingrédients, scores, messages, nutritionnistes, onboarding, abonnements, commandes, plans_repas, stocks_mp, recettes, ingredients_base) |
| **Wix Studio** | Front marketing + page "Mon Suivi" (iFrame vers Vercel) |
| **Cloudinary** | Stockage photos de repas |
| **Wix Members** | Authentification utilisateurs |
| **Stripe** | Paiements récurrents hebdomadaires (formules 3 et 4 repas) |
| **Resend** | Emails transactionnels (notifications messages nutritionniste) |
| **Claude API** | IA pour conseils nutritionnels hebdomadaires + analyse de plats |

**URL de production** : `https://natty-suivi.vercel.app`
**Repo** : `https://github.com/ansermetpablo-ux/natty-suivi`
**Login Natty (page Wix)** : `https://www.natty-nutrition.com/mon-suivi`

### Workflow de déploiement
```
Modifier fichier HTML sur GitHub → Commit → Vercel redéploie automatiquement (~1 min)
```

> ⚠️ Toujours vérifier dans Vercel → Deployments que le statut est **Ready** avant de tester.

> ⚠️ `vercel.json` contient les crons ET les headers no-cache — ne pas les séparer.

### Credentials connus
- **Supabase URL** : `https://hrsvcelmwdlcswwagxfa.supabase.co`
- **Supabase anon key** : `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhyc3ZjZWxtd2RsY3N3d2FneGZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3MDAwMjgsImV4cCI6MjA5MDI3NjAyOH0._M1B_FOhNcgfUaBQFmr-VMGWETui-R28RSUGG553R1w`
- **Cloudinary cloud** : `dujji1s6g`
- **Cloudinary preset** : `meal_photos` (unsigned)
- **Stripe price IDs** : `price_1TbhMB0TTrkVKRpiPvbGHLyI` (3 repas/sem — 27€), `price_1TbhWk0TTrkVKRpiFNYOOcEJ` (4 repas/sem — 36€)
  > ⚠️⚠️ **CES DEUX PRIX SONT « À PLAT », PAS UNITAIRES** — ce sont 3 et 4 repas
  > DÉJÀ multipliés. Depuis la refonte de l'offre (2026-09-05), l'abonnement se
  > vend **au plat** et Stripe multiplie une quantité : leur passer
  > `quantity: 5` facturerait **135 € au lieu de 45**. Le prix unitaire vit dans
  > **`STRIPE_PRICE_ABO`** (9 €/semaine/plat), et **`STRIPE_PRICE_UNITE`**
  > (10,50 €, paiement unique) pour la commande sans engagement.
  > ✅ **LES DEUX PRIX EXISTENT** — créés dans le Dashboard le 2026-09-06 :
  > `price_1UCgvO0TTrkVKRpir8ZWsZBg` (« Repas Natty — abonnement hebdomadaire »,
  > 9,00 € récurrent hebdomadaire, `prod_VD79IZoHuvtCSQ`) et
  > `price_1UCgwC0TTrkVKRpicY9OHW6D` (« Repas Natty — à l'unité », 10,50 €
  > ponctuel, `prod_VD7AdHTgrU0W7Z`).
  > ⚠️ **Dans le MÊME mode que les deux anciens**, et c'est ce qu'il fallait
  > vérifier avant de les créer : un prix est propre à son mode, un prix de test
  > est invisible en production. La preuve n'est pas le libellé de l'interface
  > mais l'identifiant — la fiche « 3 repas / semaine » de ce Dashboard porte
  > `price_1TbhMB0TTrkVKRpiPvbGHLyI`, exactement celui du code. Le chemin ne
  > contient pas `/test/`, donc c'est le mode réel.
  > 🔄 **Restent à poser en variables Vercel** : tant que `STRIPE_PRICE_ABO`
  > manque côté serveur, `GET /api/checkout` répond `{"unite":false,"abo":false}`,
  > l'écran ne propose que 3 et 4 (via les anciens identifiants) et le serveur
  > refuse tout autre nombre en **503** — dégradation annoncée, pas repli
  > silencieux.
- **Stripe public key** : `pk_test_51TK0Kp0TTrkVKRpi...` (en variable Vercel `STRIPE_PUBLIC_KEY`)
- **Stripe secret key** : en variable Vercel `STRIPE_SECRET_KEY` (ne jamais committer)
- **Resend** : clé dans variable d'environnement Vercel `RESEND_API_KEY`
- **User de test** : `user_id = 7789dd5f-74f8-4f2a-a30f-cea351afb45f`, token hex = `37373839646435662d373466382d346632612d613330662d636561333531616662343566`
- **URL test** : `https://natty-suivi.vercel.app/index.html?token=37373839646435662d373466382d346632612d613330662d636561333531616662343566`

> ⚠️ Le projet Supabase se **suspend automatiquement** après inactivité (plan gratuit).
> Si les requêtes échouent avec `ERR_NAME_NOT_RESOLVED`, aller sur supabase.com → **Resume project**.

> ⚠️ **Realtime Supabase** doit être activé manuellement sur la table `messages` :
> Database → Tables → messages → Enable Realtime

### vercel.json actuel (fusionné — crons + no-cache)
```json
{
  "crons": [
    { "path": "/api/conseils-hebdo", "schedule": "0 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "5 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "10 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "15 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "20 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "25 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "30 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "35 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "40 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "45 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "50 8 * * 1" },
    { "path": "/api/conseils-hebdo", "schedule": "55 8 * * 1" }
  ],
  "headers": [
    {
      "source": "/(.*)\\.html",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" },
        { "key": "Pragma", "value": "no-cache" },
        { "key": "Expires", "value": "0" }
      ]
    },
    {
      "source": "/",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }
      ]
    }
  ]
}
```

### PWA : `manifest.json` / `sw.js` — état incohérent
- `manifest.json` référence `/icon-192.png` et `/icon-512.png` comme icônes. **`/icon-192.png` n'existe pas à la racine** (seul `icon-512.png` existe ; les tailles réelles disponibles sont `natty-icon-{76,120,152,180,192,512,1024}.png`) → icône PWA cassée. `suivi.html` et `onboarding.html` utilisent aussi `/icon-192.png` en `apple-touch-icon` (cassé) alors qu'`index.html` utilise correctement `/natty-icon-180.png` etc.
- `sw.js` est un service worker **auto-désactivant** : à l'install/activate, il vide tous les caches et **se désenregistre lui-même** (`self.registration.unregister()`), puis laisse passer toutes les requêtes réseau sans cache.
- `index.html` désinscrit activement tout SW existant au chargement (`getRegistrations().then(reg => reg.unregister())`) et ne réenregistre jamais `sw.js`. `suivi.html`/`onboarding.html`, eux, appellent encore `navigator.serviceWorker.register('/sw.js')` — sans effet réel puisque `sw.js` s'auto-désinscrit, mais incohérence de code à nettoyer si ces pages sont retouchées.
- ⚠️ **Pertinent pour Capacitor** : un service worker n'a pas le même comportement (ni la même utilité) dans une WebView Capacitor que dans un navigateur — cet état "désactivé partout" est en réalité une base saine pour la migration (pas de cache SW à gérer/désactiver spécifiquement pour la WebView).

### ✅ Fichier `vercel` (sans extension, racine) — supprimé, et il expliquait un vrai bug
Ce n'était pas qu'un artefact inerte. Ce fichier contenait **les headers no-cache**, que
`vercel.json` n'a **jamais** portés dans tout l'historique du dépôt — vérifié
(`git log -p`). Vercel ne lisant que `vercel.json`, les en-têtes
`Cache-Control: no-cache` sur les `.html` **n'ont donc jamais été appliqués**, ce qui explique
le « ancienne version servie malgré un nouveau déploiement » documenté en §7 et le
`?v=Date.now()` de `masterPage.js` qui compensait à la main.
**Corrigé (août 2026)** : les deux règles `headers` sont passées dans `vercel.json`, et le
fichier orphelin a été supprimé.

### masterPage.js (Wix Studio) — état actuel
- Toutes les URLs pointent vers `natty-suivi.vercel.app` (plus Netlify)
- Cache-buster `?v=Date.now()` sur toutes les URLs → version fraîche à chaque chargement
- Guard `hasHtml3` : vérifie que `$w('#html3')` existe ET que `onMessage` est une fonction avant d'appeler — évite le crash sur les pages Wix sans iFrame
- `verifierEtCharger()` vérifie `onboarding?completed=eq.true` → redirige vers onboarding ou suivi
- `chargerSuivi()` charge les macros depuis `onboarding` et les passe en URL params

### [narration] Stack du module parcours
- **Quasi 100 % statique** : `narration.html` reste autonome — **aucun backend, aucune clé, aucun appel Supabase**. Seule dépendance externe : Google Fonts (Inter). ⚠️ **Exception ajoutée juillet 2026** : les 3 défis photo (macros/étiquette/accord) appellent désormais `/api/claude` (vision) pour vérifier que la photo correspond à la consigne — voir `k_verifyDefiPhoto()` en §3. C'est un appel **best-effort, fail-open** : si l'API échoue (pas de réseau, backend down), la photo est acceptée sans bloquer — le fichier reste utilisable hors-ligne pour tout le reste, mais n'est plus *strictement* 100 % front sur ce point précis.
- **Images embarquées en base64** dans le HTML (objet `IMGDATA` → alias `PH`, + `K_CUT` pour les sujets détourés). Conséquence : `narration.html` pèse **~2,4 Mo**. Variable `CLOUD_BASE=''` prévue pour basculer les images sur **Cloudinary** (cloud `dujji1s6g`) en prod → le fichier retomberait à ~60 Ko.
- Déploiement identique au reste : push GitHub → Vercel. Intégration prévue au site via iframe (comme `index.html`).
- ⚠️ **Contrainte agent** : pas d'accès réseau pour récupérer des images sur le web (Unsplash/Pexels → 403). Les vraies photos doivent être **fournies par Pablo**, puis détourées/compressées localement (voir `rembg` ci-dessous).
- **Détourage** : le module `rembg` (Python, installable via pip) retire le fond des photos → PNG transparents. Utilisé pour la canette et le steak (objet `K_CUT.canetteCut`, `K_CUT.steakCut`) afin qu'ils reposent « détourés » sur fond blanc dans le jeu de la jauge.

---

## 3. Structure des fichiers

### `index.html` — version courante du dashboard (voir bug navigation `suivi.html` ci-dessous)
Tableau de bord client principal. Chargé dans un iFrame Wix via `$w('#html3').src = url`.

**Rôle** : afficher score nutritionnel (ring SVG), macros du jour, historique repas, popup conseils hebdo, overlay profil, overlays commande/courses/recettes.

**Fonctions clés** :
- `resolveUserId()` / `sbFetch()` (async obligatoire) : accès Supabase
- `init()` : lance en parallèle `chargerRepas()`, `chargerScores()`
- `conseilsGenererEtSauvegarder(silentRefresh)` : appelle `/api/claude`, sauvegarde via `/api/save-conseils`
- `verifierEtMontrerPopupConseils()` : vérifie `profil_conseils` en base, affiche le popup si conseils manquants ou périmés
- `fetchProfilConseils()` : charge et affiche les conseils dans l'overlay profil
- `afficherOnboardingCTA()` : affiche le CTA "Commencer le suivi" pour les utilisateurs non connectés
- `lockScroll()` / `unlockScroll()` : gestion du scroll (overflow:hidden uniquement — PAS position:fixed qui casse le scroll mobile)
- `openProfilOverlay()` / `closeProfilOverlay()` : overlay profil (style.display flex/none — PAS classList)
- `ouvrirListeCourses()` / `ouvrirRecettes()` : N'appellent PLUS `conseilsGenererEtSauvegarder` — affichent un message si pas de données

**Token et persistance** :
- Token extrait de l'URL `?token=HEX` → décodé en user_id
- Si pas de token dans l'URL → cherche dans `localStorage('natty_token')` et `localStorage('natty_user_id')`
- Au chargement avec token valide → sauvegarde dans localStorage pour les prochains rechargements
- Déconnexion → efface localStorage

**Conseils hebdomadaires** :
- Colonnes existantes dans `profil_conseils` : `conseil_prot`, `conseil_gluc`, `conseil_lip`, `conseil_cal`, `conseil_amelioration`, `conseil_points_forts`, `conseils_json`, `semaine`, `generated_at`, `user_id`
- **Colonnes vérifiées présentes (juillet 2026)** : `liste_courses_json`, `recettes_json` et `conseils_json` **existent bien**. L'ancienne consigne « ne pas les utiliser » était fausse — voir §7.
- Guard localStorage : `natty_conseils_semaine_{userId}` stocke le lundi de la dernière génération → bloque le popup si semaine identique
- Guard sessionStorage : `natty_popup_session_{userId}` → bloque re-affichage dans la même session

**Overlays** — tous présents dans le HTML via injection avant `</body>` :
- `#profilOverlay` : overlay profil avec ring SVG (#psrArc), macros (#pmProt, #pmGluc, #pmLip, #pmCal, #pbProt, #pbGluc, #pbLip, #pbCal), conseils (#profilConseilsCont)
- `#popupConseils` : popup génération conseils (#pcStepsList, #pcActionBtn)
- `#onbPopup` : popup onboarding (#onbTrack, #onbNextBtn, #onbD0-3)
- `#conseilsPopup` : popup conseils du lundi (#conseilsPopupPreview)
- `#ovProchainRepas` : overlay commande (3 étapes : #prStep1, #prStep2, #prStep3)
- `#ovListeCourses` : overlay liste courses (#listeCoursesCont)
- `#ovRecettes` : overlay recettes (#recettesCont)

> ⚠️ Le fichier uploadé par Pablo est souvent **tronqué** (pas de `</body>` ni `</html>`). Toujours vérifier et appendre les overlays + balises fermantes si manquants.

### `accueil.html`
⚠️ **N'est PAS la vraie page d'accueil de l'app** — Pablo confirme que la page d'accueil réelle vit sur **Wix** (hors de ce repo, non inspectable/éditable depuis ici). `accueil.html` est un hub de navigation présent dans le repo mais son statut exact (ancien prototype ? page alternative encore accessible par URL directe ? complètement mort ?) reste **À COMPLÉTER** — à clarifier avec Pablo si besoin d'y retoucher un jour.

Contenu technique pour référence (au cas où) : statique, un seul appel Supabase en lecture (`nutrition_scores`, colonnes `variety_score`/`quality_score`/`relevance_score`/`calculated_at`, fallback `meals`). Fonctions : `naviguer(type,url)` (postMessage si en iframe Wix, sinon `location.href`), `chargerScore()`. Liens sortants : `onboarding.html`, `offre.html`, `challenges.html`, `index.html` (corrigé — pointait vers `suivi.html` avant juillet 2026, voir §7 pour l'historique du bug). Ligne ~285 : image inline en base64 (~350 Ko sur une seule ligne).

**Ne pas prioriser de travail sur ce fichier sans confirmation explicite de Pablo.**

### `suivi.html` — ancienne version du dashboard (legacy, encore accessible)
Prédécesseur d'`index.html` : 87 fonctions vs 142, 11 overlays vs 12. `index.html` est un sur-ensemble quasi complet (+60 fonctions) ; 5 fonctions sans équivalent nommé identique (`calcScoreLive`, `chalSubscribeRT`, `fetchAnalyseIA`, `fetchMacroSuggestions`, `subscribeRT`) probablement renommées/fusionnées dans `index.html`, pas supprimées fonctionnellement.

- **Contient son propre flux de login embarqué** : formulaire email/mot de passe → `POST /auth/v1/token?grant_type=password` (Supabase Auth), ~ligne 1799-1830. Après connexion, redirige lui-même vers `/index.html` (ligne ~1827) ou `/onboarding.html` (ligne ~1829) selon l'état — preuve que ce fichier se considère lui-même comme un point d'entrée obsolète qui bascule vers `index.html`.
- Référencé uniquement depuis `accueil.html`, qui n'est lui-même pas la vraie page d'accueil de l'app (celle-ci vit sur Wix, hors repo — voir §3). Donc `suivi.html` est probablement un **doublon mort ou très peu accédé** en pratique, pas un point d'entrée réel des utilisateurs — à confirmer avec Pablo avant toute décision (suppression, etc.).
- Tables touchées (superset de l'époque "tout-en-un") : `abonnements`, `challenge_entreprise`, `challenges`, `daily_macros`, `meal_ingredients`, `meals`, `messages`, `nutrition_scores`, `onboarding`, `rdv`.
- `manifest`/icônes : utilise `/icon-192.png` en apple-touch-icon — **fichier inexistant** à la racine (seuls `natty-icon-*.png` existent) → icône cassée. `onboarding.html` a le même souci.
- Enregistre activement le service worker (`navigator.serviceWorker.register('/sw.js')`) alors qu'`index.html` le désinscrit systématiquement (voir `sw.js` plus bas) — comportement PWA incohérent entre les deux fichiers.
- **Décision à prendre avec Pablo** : ce fichier est-il à supprimer (et corriger le lien dans `accueil.html`), ou encore nécessaire quelque part ? Ne pas le supprimer sans confirmation explicite.

### `chat.html`
Chat client/nutritionniste, autonome, terminé.

- Table Supabase unique : `messages` (`id`, `user_id`, `expediteur` = `client`/`nutritionniste`, `contenu`, `lu`, `created_at`).
- Fonctions : `resolveUserId`, `sb(path,options)` (helper REST générique), `renderMessages`, `appendMessage`, `escapeHtml`, `subscribeRealtime`, `chargerMessages`, `envoyerMessage` (UI optimiste avec `tempId`), `retourSuivi()` → `/index.html?token=...` (cohérent, pas `suivi.html`).
- `subscribeRealtime` ouvre un `WebSocket` manuel (`wss://.../realtime/v1/websocket?apikey=...&vsn=1.0.0`) avec un `phx_join` minimal (`{topic:'realtime:public:messages:user_id=eq.<id>', payload:{}}`) — **protocole Supabase Realtime pré-`postgres_changes`, probablement obsolète** sur l'instance actuelle (à vérifier en prod).
- ⚠️ Reconnexion infinie sans back-off (`setTimeout(subscribeRealtime, 3000)` sur `onclose`) — à surveiller dans une WebView mobile qui bascule souvent en arrière-plan/réseau (spam de reconnexions).

### `challenges.html`
Défis perso/duo/entreprise. Autonome, aucune dépendance avec `narration.html`.

- Tables : `challenges` (`user_id`, `type`=`personnel`/`duo`, `objectif_type`, `duree_semaines`, `date_debut`, `date_fin`, `statut`=`en_attente`/`actif`/`echoue`, `progression`, `adversaire_id`, `created_at`), `challenge_entreprise` (`user_id`, `entreprise_nom`, `prenom`, `code_groupe`, `progression`, `date_inscription`).
- Fonctions : `chargerPerso`, `startChallenge`, `abandonnerChallenge`, `chargerDuo`, `inviterDuo`/`creerDuo`/`accepterDuo`, `chargerEntreprise`, `chargerClassement`/`afficherClassementDemo` (fallback avec données factices codées en dur si la requête échoue), `subscribeRealtime` (même pattern WebSocket manuel obsolète que `chat.html`, topic `realtime:public:challenges`).
- ⚠️ Onclick inline avec quotes échappées manuellement (lignes ~391/423/514/555/556) — fragile, à migrer vers `data-*` + `addEventListener` (règle #8) si retouché. `navigator.clipboard` (ligne ~587) exige un contexte sécurisé — à tester dans la WebView Capacitor.

### `offre.html` — la commande, en trois étapes (refonte du 13-14/10/2026)
Une seule page de commande pour le site Wix (`/commander`, embarquée par `<natty-app>`) et
l'app (onglet « Offre »). L'ancien tunnel en six étapes (formule, objectif, durée,
nutritionniste, livraison, récap) a disparu : trois de ses réponses n'étaient lues par
personne côté serveur.
1. **Les plats** — « Chaque semaine » (9 €/plat, seule formule), puis +/− par plat, filtres
   par objectif. Source : `data/plats.js` (les 9 plats `coherent` du catalogue de
   l'accueil). ⚠️ Pas encore les 38 fiches de `plats_menu` : à brancher.
   `?plats=a,b` (envoyé par le panier de l'accueil) pré-remplit ; `?mode=unite` est ignoré.
2. **Livraison** — 5 prochains jours ouvrés (triés par DATE, à J+2 minimum comme
   `prochaineDate()` du webhook), adresse ; code postal limité à 75/77/78/91/92/93/94/95.
3. **Paiement** — récap, compte obligatoire (le webhook ne crée rien sans `user_id`) :
   `login.html?suite=offre.html%3Fetape%3D3` ramène ici après connexion (liste blanche
   `SUITE_OK`, gardée en sessionStorage pour l'aller-retour Google/Apple), CGV, Stripe.
- ⛔ **29/11/2026 — L'ABONNEMENT EST LA SEULE FORMULE, À PARTIR DE 4 PLATS** (décision
  d'Anatole, à confirmer à Pablo ; remplace le minimum de 3 du 14/10 et l'unité à 4–20 du
  25/11). `REPAS_MIN = 4`, `REPAS_MAX = 10` dans `api/checkout.js`, relus par le GET
  (carte.html avait déjà 4 en dur). **Unité arrêtée partout** : `GET /api/checkout` répond
  toujours `unite:false` (une app native installée le lit), `POST mode=unite` → **410** même
  si `STRIPE_PRICE_UNITE` est posée ; « Une seule fois » retiré d'`offre.html`, prix 10,50 €
  retiré du catalogue (`scripts/gen-plats.mjs`, `data/plats.*`) et de la carte des plats Wix ;
  l'ancien prix « 3 repas » (27 €) n'est plus accepté. CGV §2 et §2 bis réécrits (à relire).
  Le webhook traite toujours un paiement `unite` (rejeux Stripe, commandes antérieures
  honorées). Reste côté Pablo : retirer `STRIPE_PRICE_UNITE` de Vercel, archiver les prix
  10,50 € et 27 € dans Stripe.
- Le panier vit en `sessionStorage` (`natty_commande`) : il survit à la connexion et à un
  paiement annulé.
- **Stripe ne s'affiche pas dans un cadre** : depuis Wix, `window.top` part au paiement.
  `retour` (liste blanche natty-nutrition.com) fait revenir sur `/commander?statut=ok|annule`
  ; hors Wix, sur `offre.html?statut=…`. En natif : `Browser.open` + deep link, inchangé.
- La barre d'onglets de l'app (`nav.js`) n'est chargée que hors iframe.
- Style : `css/natty.css` (celui du site). ⚠️ `.cmd section{padding:0}` annule les 115 px
  que natty.css donne à toute `<section>`.

### Mode nuit du site et de la commande (30/12/2026)
- Les couleurs jour/nuit sont des jetons de **`css/nuit.css`** (accueil, parcours, preparation,
  suivre, commande, compte, plan). Toute nouvelle couleur passe par un jeton ; restent en dur
  ce qui repose sur une photo et les panneaux d'objectif.
- Sans choix, on suit l'appareil ; le bouton lune/soleil du menu fige (`natty-theme` = dark|light,
  même mémoire qu'entreprises.html). La règle est écrite dans `nouveau.html` ET
  `wix/natty-app.src.js` : les tenir ensemble.
- ⚠️ Les pages Vercel sont dans un cadre : le site leur passe `?theme=`, puis un message
  `{nattyTheme}` à chaque bascule. `assets/theme.js` l'écoute, et dans un cadre c'est lui qui
  l'emporte sur le réglage de l'app.
- ⚠️ Wix peint du blanc derrière le composant (`.wixui-page`, `[id^="bgLayers_"]`) : le script
  pose `data-natty-theme` sur `<html>` et une règle qui l'assombrit, sinon deux bandes blanches
  sur grand écran.
- `plan.html` : pas de `color-mix` (html2canvas ne sait pas le lire), et « PDF blanc » reste blanc.

### Site Wix ↔ dépôt (octobre 2026)
> ✅ **Les pages Wix VIDES du 23/11/2026 — cause trouvée et retirée le jour même.** `/suivi`,
> et toute adresse portant un `?` (`/commander?statut=ok`, `/commander?vue=…`), s'affichaient
> blanches, sans titre. Cause : un **Code personnalisé** Wix (« Pop natty », en-tête, toutes
> les pages) contenait une page HTML entière collée (`<!DOCTYPE html>…`, chart.js, polices
> Barlow/DM Mono, un popup) **coupée à ~4 Ko au milieu d'un `<style>` jamais fermé** : le
> navigateur lisait alors tout le reste du document — dont les scripts de Wix — comme du CSS.
> Les pages déjà en cache chez Wix (rendues avant l'ajout) s'affichaient, d'où « seulement
> certaines adresses ». Extrait **supprimé** avec l'accord d'Anatole ; vérifié : `/suivi` →
> « Mon suivi | Natty » + `<natty-app>`, `/commander?vue=…` s'affiche.
> ⚠️ **Ne jamais coller une page HTML complète dans le Code personnalisé Wix** (Paramètres →
> Code personnalisé) : un extrait d'en-tête mal fermé casse TOUT le site, en silence. Le
> passage par le **fragment** (`#commandes`, `#statut=ok|annule`, relus par `<natty-app>`)
> reste en place : il ne coûte rien et ne dépend plus de ce défaut.
> ⚠️ **Le site passe encore par `/commander`** pour « Mon suivi » (`#suivi`, `#suivi?inscription=1…`
> pour « Créer mon compte ») et « Me connecter » (contournement de Pablo du 23/11). La page
> `/suivi` étant réparée, `lien-suivi` peut revenir à `/suivi` dans `scripts/wix-composants.mjs`
> — pas fait ici, c'est un choix de parcours.
Chaque page Wix porte UN élément personnalisé dont le script est servi par Vercel depuis
`main` (`https://natty-suivi.vercel.app/wix/…`) : accueil → `natty-accueil.js`,
/entreprises → `natty-entreprises.js`, /mentions-legales → `natty-mentions.js`, et
/suivi, /commander, /cgv, /cgu, /confidentialite → `natty-app.js` (menu du site + la page
de l'app en iframe, déduite de l'adresse). Les pages sont GÉNÉRÉES depuis `nouveau.html`,
`entreprises.html`, `mentions-legales.html` par `node scripts/build-wix.mjs`
(`NATTY_DATE=2026-10-12`), vérifiées par `npm test`. Une fusion dans `main` met le site à
jour sans toucher à Wix. Pages Wix d'avant (Ancien accueil, Inscription, Mon suivi, Menu,
Login) : gardées, masquées.
⚠️ Mentions légales : plus de téléphone (pas de ligne pro), les quatre co-fondateurs
(Pablo Ansermet, Anatole Bouhours, Antoine Canivet, Ferreol Weisman-Morel), Pablo
directeur de la publication. Ne pas réintroduire le portable personnel.

#### L'accueil, la DA claire (2026-12-29) — remplace la version noire
`nouveau.html` suit la maquette de Pablo (fond blanc, titres étendus noirs, plaques nacrées).
Ordre : ouverture (bol et sauce) · trois objectifs · Plats / Offre · La nutrition gastronomique ·
Le fonctionnement · Formules · Vous préparez une compétition ? Style : bloc « ACCUEIL » de
`css/natty.css` (`na-`, `obj-`, `fm-`, `ep`). La vidéo, la frappe du titre, Aristote et la lampe
ont quitté l'accueil ; `.ac-cta` / `.brille` restent pour `carte.html`.
- **Les trois objectifs** (`#objectifs`) : chaque panneau couvre toute la section, `clip-path`
  n'en montre que la tranche `[--a, --b]`. Le survol pose `data-on` : bornes, sujet (`--fx`),
  titre (`--tx`) et descriptif (`--dx`) glissent ensemble (1,35 s). ⚠️ Les bornes laissent toujours
  le pointeur dans le panneau qu'il vient d'ouvrir ; les changer sans le vérifier fait osciller les
  panneaux. Sous 1000 px : empilés, premier tap = ouvrir, second = suivre le lien.
- **Liens** : objectif → `preparation.html?but=perdre|prendre|perf&suite=…`, épreuve →
  `?but=perf&discipline=…`. Lu dans `demarrer()`, n'écrase JAMAIS une réponse déjà donnée.
  Classique → carte.html, Made For Me → madeforme.html (la plaque entière est le lien).
  « Commander » → `#tarifs` (accueil) ou carte.html (`menu-site.js`), plus offre.html.
- **Prix Made For Me : 12 €** (Pablo, 29/12/2026 ; 10 € auparavant), fixé par
  `api/checkout.js` (1200 centimes). À changer ensemble : checkout.js, `PRIX.mfm` de carte.html, l'accueil.
- **Plats** : les photos de la maquette ne correspondent à aucun plat de `data/plats.js` ; donc ni
  macros ni « Ajouter », le bouton mène à la carte.
- **Épreuves** : écrites, pas de logos officiels (marques). Boxe : Championnats de France, Les
  Ceintures (Argenteuil), The League (Japy), Glory, mondial de kickboxing, Europe de muay-thaï.
- Police de la maquette : HK Gothic (sous licence). Le site garde Archivo étendu, graisse 400 ajoutée.
- 🔴 Photos de modèles et marques visibles (Nike…) : droits à obtenir.

#### L'accueil, refonte noire et cinématique (2026-11-28) — REMPLACÉE le 29/12/2026
`nouveau.html` suit la maquette de Pablo « Des repas alliant la performance et la gastronomie »
(Téléchargements, 1366 × 5134). Tout est noir pur, titres en **Archivo étendu** (`--expo`,
`font-stretch:125%`, 800-900), texte en Poppins. Cinq blocs : ouverture vidéo · « La nutrition
gastronomique » (buste et citation d'Aristote, mosaïque de trois photos) · « Les formules »
(Classique 9 € et Made For Me 10 €) · « Le fonctionnement » · « Vous préparez un objectif ? ».
L'ancienne carte des plats, le panier, la FAQ et le carrousel ont quitté l'accueil.
- **Intro** : écran noir, le titre se frappe lettre à lettre, puis le noir s'efface sur la vidéo
  et le menu paraît. Les heures des lettres sont fixées d'avance et chaque tour affiche toutes
  celles qui sont dues : dans un onglet caché les minuteurs ne tournent qu'une fois par seconde.
  Filet CSS à 7 s ; `prefers-reduced-motion` affiche l'état final.
- **Vidéo** : découpe → HYROX → le chef → squat → papillote, 13,8 s en boucle, fondus de 0,6 s.
  Deux fichiers : `video/accueil.mp4` (1280 × 720) et `video/accueil-portrait.mp4` (720 × 1280),
  choisis par `<source media="(max-aspect-ratio: 4/5)">` (les plans de sport sont verticaux).
- **Défilement** : `[data-rv]` sort du noir à l'entrée dans l'écran ; la citation s'allume mot
  à mot (`--cp`). Ces valeurs sont lues DANS l'événement `scroll`.
- **L'arrivée sur « Les formules »** (refaite le 28/11 au soir) : la section est noire ; quand
  elle atteint 55 % de l'écran, une **lampe suspendue se balance** au-dessus d'elle — un
  faisceau conique (`.formules-lum::after`, `--ang`, `--faisceau`) en oscillation amortie
  (`A·e^(−t/τ)·cos(2πt/P)`, 3,3 s). Chaque `[data-lum]` s'allume quand le faisceau passe sur
  lui (`--l`, qui ne redescend jamais), les reflets des cartes suivent le faisceau, puis tout
  reste éclairé et seuls les reflets suivent le défilement. Réglé sur `Date.now()`, pas sur
  le nombre d'images, avec un filet `setTimeout` qui pose l'état final.
- **Cartes métal** : le nom puis le prix, **centrés et l'un sous l'autre** dans le haut de la
  carte (maquette), la légende en bas.
- Les espaces noirs entre sections ont été agrandis (~25 %).
- **Cartes métal** (`.metal`) : arête en dégradé masqué, reflet qui glisse avec le défilement
  (`--sx`), tache de la lumière de la section (`--hx/--hy`), inclinaison de 5° au plus vers la
  souris (`--rx/--ry`, pointeur fin seulement). Les CTA `.brille` ont un coup de brillance
  toutes les 4,6 s.
- L'accueil force `data-theme="dark"` et `--bg:#000` sur la racine (l'hôte dans Wix).
- ⚠️ **Le lien Google Fonts était cassé depuis le 25/11** (`Poppins:ital,wght,300…` → 400) :
  Poppins ne se chargeait nulle part. Corrigé, et Archivo ajouté, dans les pages et `POLICES`.
- ⚠️ `menuPourApp` cherche désormais `<header class="nav…` (le menu porte `nav nav-noir`).
- 🔴 **Photos et vidéos de tiers** : les deux clips de sport (HYROX, PureFitHealth) viennent
  d'Instagram, les photos de plats et d'athlètes sont des images trouvées (Under Armour visible,
  filigrane « beyondeverybite » rogné sur la souris d'agneau). Droits à obtenir avant publication.

#### Le test de préparation (`preparation.html` + `assets/preparation.js`, 2026-11-25)
Lien « Tester ma préparation » dans la présentation de l'accueil. Page autonome, sans
réseau ni compte. Les réponses restent en `localStorage` (`natty_prepa_v1`), et l'on reprend
où l'on s'était arrêté.
- **Une scène = une question**, et le parcours se recalcule à chaque pas (`parcours()`).
  - Les questions, dans l'ordre : prénom (texte), taille (règle VERTICALE), poids (roues façon
    minuteur), sexe, âge (règle horizontale), discipline, compétition, objectif.
  - Selon l'objectif : un temps visé (roues h:min) ou un poids visé.
  - Puis la semaine type : 7 jours × matin, journée, soir. Chaque créneau coché ajoute trois
    scènes : le type de séance, les exercices, l'intensité et la durée.
  - Enfin les repas jour par jour, les ingrédients, le calcul et les résultats.
- **Les compétitions sont des badges dessinés**, pas les logos officiels (HYROX, IRONMAN…
  sont des marques). Elles sont filtrées par discipline. Leur `base` est le temps d'un
  finisseur médian, en ordre de grandeur.
- **L'analyse est une ESTIMATION, et l'écran le dit.**
  - Besoins : Mifflin-St Jeor × 1,4, plus les séances, calculées en MET.
  - Glucides cibles : 3 à 10 g/kg selon la charge du jour, plus environ 1 g/kg avant et après
    une séance exigeante.
  - Protéines : 1,6 à 2,2 g/kg, et environ 0,3 g/kg dans le repas qui suit une séance.
  - Cinq critères : répartition, qualité, quantité, glucides et phases, protéines et
    récupération.
  - Le temps probable = base × (1,22 − 0,40 × préparation) × âge × IMC × alimentation, avec
    une fourchette de ± 3,5 %.
  - Les notes sont données par jour, par séance et exercice, par repas et par ingrédient. Les
    conseils sont triés par impact.
- ⚠️ **Note par exercice = moyenne GÉOMÉTRIQUE** (spécificité, carburant du jour,
  récupération). La moyenne arithmétique affichait « Très bien » à un exercice nourri à 27 %.
- ⚠️ **Les règles et les roues lisent leur valeur DANS l'événement `scroll`**, pas dans une
  rAF. Une page qui ne peint pas n'en reçoit aucune : mesuré au banc, la taille restait à 175
  malgré le défilement.
- ⚠️ Un verrou de 450 ms dans `suivant()` : sans lui, un choix qui avance seul et un tap sur
  « Continuer » faisaient sauter une scène.
- Les repas : une journée complète se reporte sur les jours encore vides (« Repris de lundi »).
  On décrit sa semaine type une fois, puis on corrige les jours qui diffèrent.

#### Le parcours de commande unique (`parcours.html`, 2026-12-30)
**Un seul parcours, plusieurs départs.** `carte.html` et `madeforme.html` ne sont plus que
des relais vers lui ; les sections ci-dessous qui les décrivent sont l'historique.

| Bouton de l'accueil | Départ |
|---|---|
| « Commander », les plats, Classique, Made For Me | choix des plats |
| les 3 objectifs, les épreuves, « Commencer » | `preparation.html?parcours=commande` (+ `but=`), puis les plats |
| « Recevoir mon plan gratuit » | `preparation.html?suite=plan.html` : l'analyse notée, INDÉPENDANTE |

Étapes : plats → compte (ou profil à valider si connecté) → semaines + graphique → adresse →
jour et créneau → récap → Made For Me → Stripe. Logique : `assets/parcours.js`.
- **Carte d'un plat** (maquette de Pablo, 30/12/2026) : photo, nom + plaque nacrée inclinée des
  kcal, macros en liste, bouton noir. ⚠️ `.mac` est la liste des cartes ; la grille du profil
  s'appelle `.dosage` (les deux portaient le même nom et la grille cassait les cartes).
- **Il s'ouvre SOUS le menu de l'accueil** (`#parcours`, un cadre) : `data-parcours` sur les
  liens, qui gardent une vraie adresse en repli. Le bouton du menu devient « Retour à l'accueil ».
- ⚠️ **Stripe et Google refusent les cadres** : on sort par `window.top` et on revient sur la
  page Wix `/commander` (`<natty-app>`, qui ouvre maintenant `parcours.html`). `/commander`
  doit être dans les Redirect URLs de Supabase.
- ⚠️ **Wix verrouille `document.createElement`** (non configurable) : le `document` proxy des
  composants plantait dessus, bouton mort sur le vrai site seulement. Sa cible est un objet vide.
  Pour le rejouer en local : verrouiller `createElement` avant de charger le composant.
- ⚠️ `exact: true` dans `scripts/wix-composants.mjs` : seul le lien SANS paramètre devient
  `/commander`, Wix servant une page vide dès qu'il y a un `?`.
- ⚠️ **Commander sans compte** : `api/checkout.js` fabrique `invite:<uuid>` côté serveur et
  ignore celui que le client enverrait. Le profil (allergies comprises) n'est rattaché qu'après
  paiement, action `invite_profil`, qui vérifie la session Stripe.
- **L'invité donne ses informations à la FIN** (`VUES.infos`, après le récap) : prénom, email,
  âge, taille, poids, sexe, objectif ; les macros par plat s'affichent en direct. L'email part
  dans `customer_email` (Stripe le verrouille). Après paiement, `invite_profil` écrit
  `onboarding` (macros dans `preparation.parPlat`), que lit la fiche client du CRM. La clé
  `natty_parcours_paiement` n'est effacée qu'une fois le serveur servi, sinon on réessaie.
- **Il crée son compte sur la page Merci**, et la commande l'y suit : `invite_rattacher`
  (`rattacherInvite`, `api/_commande.js`), appelée par `login.html` et `mes-commandes.html`.
  ⚠️ La preuve est l'EMAIL VÉRIFIÉ du jeton : si on active un jour l'auto-confirmation dans
  Supabase, n'importe qui pourra récupérer la commande d'un autre avec son adresse.
  ⚠️ Elle change aussi `metadata[user_id]` de l'abonnement Stripe, d'où naissent les bons
  suivants, et le fait en premier.
- **« Suivre ma commande »** (`suivre.html`, 30/12/2026) : menu, bas de l'accueil et pied de page
  (`data-parcours="suivi"`), `/commander#suivre` sur Wix. Action `commande_retrouver`
  (`retrouver`, `api/_commande.js`), qui mène à `commande.html` (avancement + modifier).
  La référence = les 8 premiers caractères de l'id du bon, écrite dans l'email de confirmation.
  ⚠️ Référence + email : la commande s'ouvre en entier. Email + code postal : le récap s'affiche
  tout de suite, sans rue, téléphone, code livreur ni référence entière ; la modifier passe par le
  lien envoyé à l'email. Email seul : la réponse est la même qu'une commande existe ou non.
  Le récap (`assets/commande-recap.js`) reprend le dessin de celui d'avant paiement, qui
  s'affiche aussi sur la page Merci (`recapCommande`, `assets/parcours.js`).
  ⚠️ Aucun `import` de module `node:` dans `api/_commande.js` : `api/webhook.js` est en edge et
  Vercel refuserait tout le déploiement (arrivé le 30/12/2026).
  ⚠️ `confirm()` ne s'ouvre pas dans le cadre du site : une annulation se confirme en touchant deux fois.
- 🔄 Un invité qui paie et ferme Stripe sans revenir : l'équipe a sa commande et son email, pas
  son profil. On ne met pas de données de santé chez Stripe.
- ⚠️ `onboarding.allergies` et `aliments_refuses` sont des `text[]` : envoyés en texte, ils
  faisaient refuser TOUTE la ligne du profil (corrigé dans `assets/prepa-compte.js`).
- « Essayer » met une semaine, mais c'est un abonnement renouvelé chaque semaine : l'écran le dit.
- 🔄 Non vérifié : vrai paiement, vraie connexion, vrai téléphone. Les 4 plats de la maquette
  n'ont pas de fiche : on vend les 9 plats publiés du catalogue.

#### La commande « Carte » (`carte.html`, 2026-11-28)
Le bouton « Carte » de la formule Classique mène ici (plus à `offre.html?mode=unite`). Page
noire, cinq étapes, une à l'écran, panier en `sessionStorage` (`natty_carte`) :
1. **La carte** — les 9 plats `coherent` de `data/plats.js` en plaques de métal SANS effets
   (pas de reflet, pas d'inclinaison). **4 plats au moins, 10 au plus** (`REPAS_MAX` serveur).
   ⚠️ Les photos sont sur fond BLANC : un masque rond ne garde que l'assiette.
2. **Les besoins** — sexe, âge, taille, poids, activité, objectif (kg + semaines). Les
   formules sont celles de l'app, LUES dans `assets/core.js` (`ecartObjectif`,
   `baseObjectif`, `macrosJour`, `dureeConseillee`) ; Mifflin-St Jeor × coefficient
   d'activité comme `onboarding.html`. Un plat = **45 %** du besoin du jour (la règle de
   `cibleClient`, production).
3. **Les semaines** — grand chiffre, −/+, raccourcis 1 / 2 / 4 / 8 ; 1 à 12.
4. **La livraison** — adresse obligatoire, code postal **Île-de-France** sinon message
   d'erreur et bouton bloqué ; date à **J+7** au plus tôt (3 semaines de jours ouvrés) ;
   créneau parmi `CRENEAUX` d'`api/_commande.js`.
5. **Récap et paiement** — compte obligatoire (`login.html?suite=carte.html%3Fetape%3D5`,
   `SUITE_OK` accepte désormais `carte.html`), CGV, puis le profil est écrit dans
   `onboarding` (PATCH par `id`, jamais par `user_id`), puis `/api/checkout` en
   **abonnement** (`repas`, `semaines`, `plats`, `dateLivraison`, `creneau`, `adresse`,
   `depuis:'carte'`). Le webhook crée le bon (CRM), Stripe ramène sur `mes-commandes.html`.
   Un paiement annulé revient sur `carte.html` grâce à `depuis` (`api/checkout.js`).
- 🔴 Les prix de la maquette (Classique 9 €, Made For Me 10 €) : la carte vend au prix
  abonnement, **9 €**. « Made For Me 10 € » n'existe pas dans Stripe.
- 🔄 Vérifié en navigateur, paiement sous doublure : la requête part complète. Pas de vrai
  paiement joué.

#### Le plan gratuit d'une semaine (`plan.html` + `assets/plan.js`, 2026-11-28)
Lien « Recevoir mon plan gratuit » de l'accueil et bouton en fin du test de préparation.
Fond blanc, très sobre : le jour en titre de section, le nom de chaque plat dans un
parallélogramme (comme « Les formules »), photo, quantités, macros.
- **Les données** : les réponses du test (`natty_prepa_v1`) et SON analyse —
  `assets/preparation.js` est chargé avec `NATTY_PREPA_SANS_SCENE` et expose
  `window.NattyPrepa` (`analyser`, `etat`, `complet`…). Rien n'est recalculé à part. Sans
  test, la page envoie le faire.
- **Les préférences** (régime, allergies, refus), gardées en `natty_plan_prefs`, filtrent par
  mots-clés les ingrédients ; « lait de coco » ou « beurre de cacahuète » ne comptent pas
  pour du lait ou du beurre (`FAUX_AMIS`).
- **Les cibles** : besoin du jour, glucides `gluCible × poids`, protéines au milieu de
  `protCible`, lipides ≥ 0,8 g/kg. Réparties 25 / 35 / 12 / 28 % ; autour d'une séance, le
  repas d'avant porte plus de glucides, celui d'après plus de protéines.
- **Les repas** : petit-déjeuner et collation = 12 bases dosées (×0,6 à ×1,8) ; déjeuner =
  **plat Natty** pesé sur la cible (220 à 850 g) ; dîner = **recette de l'app**
  (`NattyDecouverte`, onglet Repas), portion recalculée. Ce que les plats ne couvrent pas est
  ÉCRIT (« À compléter : 160 g de glucides… »), jamais caché.
- **Le PDF**, blanc ou noir : html2canvas 1.4.1 + jsPDF 2.5.1 (cdnjs, chargés au clic), une
  couverture + une page A4 par jour. ⚠️ html2canvas ignore `object-fit` (photos en
  `background-image`) et peint une ombre intérieure en aplat (le cadre des recettes est un
  vrai `border`).
- 🔄 Les valeurs des plats Natty ne sont pas validées (`nutrition_validee:false`) et le
  filtrage des allergies n'est que par mots-clés : la page le dit.

#### Le questionnaire, le compte et les deux commandes (2026-11-29)
Demande de Pablo : un seul questionnaire pour le test, le plan et les commandes ; une page
« Mon profil » ; Classique et Made For Me derrière la connexion et le questionnaire.

**Le questionnaire (`assets/preparation.js`)** — `parcours()` dans cet ordre : profil
(prénom, taille, poids, sexe, âge) · **but** (`BUTS` : perdre / prendre / compétition /
forme, qui pose `S.objectif`) · objectif précis (compétition → discipline, épreuve,
objectif, temps ; objectif de poids → poids visé) · **durée** en semaines (rythme par
semaine affiché) · **programme ?** oui → séances ; non → `sansProgramme` (« analyse moins
précise, à compléter dans Mon profil ») · **diète ?** oui → repas jour par jour (avec
« version courte ») ; non → `nbRepas` seul ; passer →
`sansAlim` · **glucides** les plus mangés · `introAnalyse` (l'analyse photo de l'app) ·
régime, allergies (une scène chacun). Repas sautés et aliments refusés ne se demandent plus
(30/12/2026, Pablo) ; `completer()` efface les vieilles réponses `sautes`.
L'écran « Quel est ton objectif ? » reprend les trois panneaux de l'accueil : `css/objectifs.css`,
partagé avec `nouveau.html`. « Être en forme » n'a pas de photo, c'est un bouton dessous.
- **Exercices par discipline** : `TYPES_D` (les types de séance qui existent dans ce sport,
  nommés comme dans ce sport) et `EXOS_D` (les exercices, discipline × type ; le 4ᵉ champ
  marque le travail complémentaire). Un nageur ne voit plus de squat sous « endurance ».
  Discipline `autre` ajoutée (salle, fitness).
- **Version courte** : `repasSemaine()` compose des repas moyens (`syn-*` dans `REPAS`) depuis
  le nombre de repas, les repas sautés et les repas équilibrés. `A.precis` dit ce qui manque,
  l'écran de résultat l'affiche (bandeau « Analyse moins précise »).
- **Objectif de poids** : `ajKcal` = (poids visé − poids) × 7 700 / (semaines × 7), borné à
  −900 / +450 kcal par jour. `JRS[].maint` est la dépense de maintien (le bilan s'y compare).
- `?section=profil|objectif|entrainement|alimentation|preferences|bilan` ouvre à cette
  scène ; `?suite=` (liste blanche) ajoute « Continuer ma commande » au résultat.
- `NattyPrepa.complet()` = profil ET objectif (`sections()`), c'est la porte des commandes.
- Les préférences sont aussi écrites dans `natty_plan_prefs` : le plan ne les redemande pas.
- ⚠️ Une réponse d'avant la refonte se relit (`completer()` en déduit le but, le programme,
  la diète). Les anciens identifiants d'exercice sans discipline sont ignorés.

**Le compte (`assets/prepa-compte.js`)** — chargé APRÈS core.js et AVANT preparation.js sur
preparation, compte, carte, plan. À l'ouverture, `onboarding.preparation` (jsonb, migration
0024) remplace les réponses de l'appareil si elle est plus récente (`maj`) ;
`window.NattyPrepaPret` est attendue au plus 1,5–2,5 s. À chaque réponse, 2 s après, les
réponses repartent avec les colonnes lues ailleurs (poids, taille, âge, sexe, activité
déduite du nombre de séances, bmr, tdee, objectif_type/valeur/semaines, régime, allergies,
aliments refusés, `nutritionniste_id`). PATCH par l'`id` de la ligne la plus renseignée.

**`compte.html` — Mon profil** : objectif en grand (kcal, protéines, note), informations
modifiables sur place (âge, taille, poids, poids visé, durée), étapes de l'inscription
(cercle vide / cercle noir et coche → `preparation.html?section=…&suite=compte.html`),
commandes (`bons_commande`), plan de la semaine, et tout en bas « Voir mon bilan » en noir
si le résultat a été vu (`S.bilan`). Sans session → `login.html?suite=compte.html`.
- ⚠️ **« Me connecter » → « Mon profil » sur le site** : Wix ne peut pas lire la session de
  Vercel (stockage séparé). Les pages du compte renvoient au site avec
  `#natty-connecte=<prénom>` (`#natty-deconnecte` à la déconnexion) ; le site garde cet
  INDICE d'affichage (`natty-connecte` en localStorage) et change le libellé
  (`#lienCompte`, script en fin de `nouveau.html` / `entreprises.html`, et `natty-app`).
  La vraie vérification est faite par compte.html.
- `login.html` : `SUITE_OK` accepte compte, madeforme, preparation, plan ; connecté depuis le
  site, on arrive sur compte.html.
- **« Mon suivi » et « Mon profil » ne font plus qu'un** (30/11/2026, demande de Pablo) : le
  lien « Mon suivi » a quitté le menu de l'accueil, des entreprises et des mentions ; il reste
  « Me connecter », qui mène à compte.html et devient « Mon profil » une fois connecté.
- **Le menu du site sur les pages du compte** (05/12/2026, `assets/menu-site.js`) : compte.html,
  carte.html et plan.html, servies par Vercel hors de Wix, n'avaient qu'un logo. Elles portent
  la barre noire de l'accueil : Accueil, Entreprises, Me connecter / Mon profil, Commander. Classes
  `nms-` ; la barre défile avec la page, car carte et plan ont leur propre barre collée en haut. Rien
  n'est posé dans un cadre (dans Wix, `<natty-app>` montre déjà le menu). Les liens vers le site
  portent `#natty-connecte`. Le questionnaire garde sa barre de progression seule.
- Photo de la carte Made For Me : `img/accueil/madeforme.webp` (fournie par Pablo, fond blanc
  retiré, posée sur du noir), distincte de celle de Classique.

**Les deux commandes (`carte.html`, `madeforme.html` → `carte.html?formule=madeforme`)** :
- **Porte** : connexion puis profil + objectif, sinon un écran qui y envoie avec `suite=`.
- **Besoins** en cinématique, LUS dans `NattyPrepa.analyser()` (jamais recalculés) ; un plat
  = 45 % du jour. Filet `setTimeout` sur le compteur.
- **Classique** : besoins · formule (abonnement 9 €, 4 à 10 plats, récurrence 1 / 2 / 4
  semaines = `semaines`) · carte · livraison · récap. **Pas de vente à l'unité** (décision du
  29/11/2026, confirmée par Pablo le 30/11) : le « Juste tester » prévu a été retiré.
- **Made For Me** : besoins · récurrence · carte · **nutritionniste** (plaques de métal,
  `nutritionnistes?actif=eq.true`, recommandé selon l'objectif ; rangé dans
  `onboarding.nutritionniste_id`) · livraison · récap. `formule: 'madeforme'` →
  `api/checkout.js` facture **12 € le plat** par `price_data` sur le produit de
  `STRIPE_PRICE_ABO` (ou `STRIPE_PRICE_MFM` s'il est posé) ; le webhook écrit
  `abonnements.formule = madeforme_<n>_repas`.
- **Récap animé** ligne à ligne ; le paiement reste bloqué sans adresse IDF, date à J+7 et
  créneau (et CGV). Après paiement : bon → CRM, email de confirmation, mes-commandes.html.
- 🔄 Vérifié en navigateur avec une session factice et des doublures (nutritionnistes) ;
  aucun vrai paiement joué. La photo Made For Me de l'accueil attend celle de Pablo.

#### Typographie du site (2026-11-25) : The Season pour les titres, Poppins pour le texte
`--display: 'The Season', 'Fraunces', …` et `--text: 'Poppins', …` dans `css/natty.css` (et
`wix/natty-carte.src.js`). La police Google des pages et de `POLICES` (page-vers-wix,
natty-app, natty-carte) charge Poppins à la place d'Instrument Sans.
🔴 **The Season est une police sous licence, absente du dépôt et du Mac** : les titres
retombent sur Fraunces. Pour l'activer :
1. déposer `fonts/the-season.woff2` ;
2. la déclarer en `@font-face` au niveau du DOCUMENT : une `@font-face` posée dans un Shadow
   DOM ne charge rien, donc il faut une feuille injectée comme `POLICES` ;
3. ajouter dans `vercel.json` un en-tête `Access-Control-Allow-Origin` sur `/fonts/` :
   natty-nutrition.com charge la police depuis Vercel.
`preparation.html` déclare déjà l'`@font-face` (même origine, pas de CORS).
L'accueil : la présentation est passée sans sur-titre (titre à gauche, texte et bouton à
droite), et Made For Me est centré, son titre en héros, ses promesses en petit avec une
illustration. Le risotto est recadré sur l'assiette.

#### « Ma commande », la semaine N+1, la durée qui multiplie Stripe (2026-09-30)
- **Tunnel en 7 étapes** — Formule · **Repas** (page entière de tuiles-héros, `stepRepas`) · Objectif · Durée · Nutri · Livraison · Récap. `ETAPES_IDS` dit l'ordre : les anciens `step2…step6` sont gardés, jamais renumérotés.
- **Durée en héros** (semaines ou mois = 4 sem., 2 semaines par défaut), synchronisée avec le curseur du graphique. `semaines` part à `api/checkout.js` et **multiplie la quantité Stripe** (repas × semaines) ; la souscription se renouvelle toutes les N semaines via `price_data` (même produit, même montant unitaire lus chez Stripe, `interval_count = N`). Le webhook crée **un bon par semaine** (`stripe_ref`, `#1`, `#2`…).
- **Pas de commande du jour au lendemain** : calendrier sur deux semaines, N grisée, N+1 ouverte (tunnel ET achat à l'unité), plus un créneau. `api/checkout.js` refuse (400) une date avant le lundi suivant (heure de Paris).
- **Adresse en trois blocs** (n°, rue, code postal) recomposée en `n° rue, CP` pour la base.
- **« Ma commande »** (étape 1 et vue « Nos plats ») : date, créneau, suivi Confirmée → En préparation → En cours de livraison, détail (attributions, sinon plats), adresse modifiable par `rpc/modifier_adresse_bon` (la RLS ne donne au client que la lecture), et le **code de réception** à 4 chiffres.
- **CRM → Production → Livraison** : « En préparation », « Partir en livraison », et confirmation par le code (`rpc/confirmer_livraison`, réservée à l'équipe, rend `false` sur un mauvais code). « sans code » reste possible et est tracé dans `livre_par`.
- Base : `supabase/migrations/0021_bons_code_reception_creneau.sql` (appliquée) — `code_reception` (défaut aléatoire), `creneau_livraison`, `livre_at`, `livre_par`, statut `en_livraison`.
- **« Nos plats » (à l'unité)** : carte avec la photo en tête (`plats_menu.photo_url`, repli sur l'assiette si l'image ne charge pas), les **4 macros moyennes par portion** (la portion de la fiche, sans ajustement à un profil) et les **allergènes** (`plats_menu.allergenes`, migration 0022). Ils sont DÉDUITS des ingrédients de la fiche par mots-clés sur les 14 allergènes réglementaires — relancer `select public.recalculer_allergenes_plats();` après toute retouche d'une fiche. `null` (plat sans fiche) s'affiche « nous consulter », jamais « aucun ». ⚠️ `\mlait\M` et non `lait` : « laitue » comptait comme du lait. La liste lit 80 plats (la limite de 30 en cachait 11).

### Confirmation de commande par le client + onglet Clients du CRM (2026-11-23)
- **Règle J+7, partout** : une commande client (abonnement, unité) n'est jamais livrée moins de 7 jours après avoir été passée (commandée un mardi → le mardi suivant au plus tôt). Refaite à trois endroits : `offre.html` (calendrier sur 3 semaines, jours ouverts dès J+7), `api/checkout.js` (400), et **en base** — trigger `bons_commande_j7` (migration `0023`, appliquée), qui ne contrôle que si la date change et ignore les bons `manuel` (blocs B2B, CRM) ; à la **création** il avance la date de semaine en semaine (même jour), à la **modification** il refuse. Le webhook avance de semaine en semaine une date reçue trop tôt (`auPlusTot`) plutôt que de laisser le trigger refuser le bon.
- **Île-de-France seulement** (75, 77, 78, 91–95) : refusé avant paiement quand l'adresse est connue ; une adresse hors zone donnée dans le questionnaire **annule** la commande (`statut annule`, `annulation_motif hors_zone`), pose une notification CRM aux admins et envoie un email au client. ⚠️ Ni remboursement ni résiliation Stripe automatiques : la notification dit de le faire à la main. Un renouvellement d'un abonnement annulé hors zone ne crée plus de bon.
- **L'email de confirmation** (`api/_commande.js`, partagé webhook/checkout — pas de 13e fonction) part au paiement à la place de l'ancien récap client, et se renvoie depuis le CRM. Récap en liste + « Valider / Modifier », ou « Renseigner ma livraison » si date/créneau/adresse manquent.
- **`commande.html`** (publique, jeton `?t=` = `bons_commande.confirmation_token`) : valider, modifier (date ≥ max(commande + 7, aujourd'hui + 2), créneau, adresse en 4 blocs, téléphone, accès). Une commande de N semaines se décale d'un bloc. Actions `commande_lire` / `commande_repondre` / `commande_envoyer` (staff) sur `POST /api/checkout`.
- **CRM** : Commercial → **Clients** (`assets/crm-clients.js`) — inscrits (`membres_admin()`, recréée par 0023), ont commandé, en cours, à confirmer, modif. à notifier, abonnés ; fiche avec récap des commandes, réponses du client, « Envoyer le mail de confirmation », « Modifier dans Production → ». Toute modification d'une commande client (formulaire ou ligne de Commandes) pose l'alerte **Notifier / Ignorer** (`modif_non_notifiee`) ; « Notifier » envoie « Votre commande a été mise à jour » et redemande la validation. Une **annulation** (✕ dans Commandes, ou statut « Annulé » dans le formulaire) pose l'alerte « Prévenir le client / Ignorer », avec un message facultatif : email « Commande annulée » (ou « Livraison annulée » si une seule semaine d'un abonnement l'est, avec les livraisons maintenues) — `raison:'annulation'`, `envoyerAnnulation()`.
- 🔄 Non vérifié contre les vrais Supabase/Resend/Stripe : testé avec le vrai code serveur derrière une doublure en mémoire, et la page en navigateur.

### Une commande payée ne doit JAMAIS dépendre de l'email pour être vue (2026-11-23, issue #14)
Le 23/11, une commande à l'unité (9 plats, sans date ni adresse) n'a été vue que par hasard :
l'email « 🧾 Nouvelle commande » à `contact@` part par Resend avec
`RESEND_FROM || onboarding@resend.dev`, et sans domaine vérifié Resend refuse en silence
(un `console.log` côté Vercel, rien d'autre). Deux filets, indépendants de Resend :
- **`api/webhook.js` → `creerBon()`** écrit une notification CRM (`Commande.notifierEquipe`,
  table `notifications`, popup du CRM) **avant** l'email, une seule par paiement (le 409 d'un
  webhook rejoué n'y arrive pas), avec « ⚠️ À rappeler : date/adresse manquante » quand c'est
  le cas. ⚠️ `notifierEquipe` ne vise que les comptes `staff` de rôle `admin` (repli : tout
  le staff actif s'il n'y a aucun admin).
- **`admin.html` → bandeau `#cmdAlerte`** en tête, pour les rôles qui voient Commandes : relit
  `bons_commande` (hors `manuel`, hors `livre`/`annule`) à la connexion, toutes les 2 min et au
  retour sur l'onglet. « N nouvelles commandes » = créées depuis le dernier clic « Voir »
  (repère `natty_admin_cmd_vu_<user_id>` en localStorage, **par appareil** ; 14 jours au
  premier passage) ; « N à rappeler » = sans date OU sans adresse, affiché tant que le manque
  existe. On compte des COMMANDES (`stripe_ref` sans son `#k`), pas des bons.
- **Variables Vercel pour que l'email reparte** (à poser par l'équipe, pas par le code) :
  `RESEND_API_KEY` présente, et `RESEND_FROM` = une adresse d'un domaine **vérifié** dans
  Resend (`natty-nutrition.com`, enregistrements DNS SPF/DKIM). Vérifier dans les logs
  Vercel de `/api/webhook` qu'il n'y a plus de ligne `récap email équipe —`.

### `questionnaire-alim.html`
Étape **distincte et complémentaire** à `onboarding.html` (pas un doublon) : `onboarding.html` gère objectif/profil (table `onboarding`) ; celui-ci gère les préférences alimentaires détaillées, table **`questionnaire_alim`** (colonnes : `user_id`, `allergies`, `regime`, `aliments_aimes`, `aliments_evites`, `decouverte_cuisines/styles/ingredients/variantes`, `curiosite_libre`, `frequence_cuisine`, `nb_repas`, `snacking`, `repas_sautes`, `ressenti`, `craquage`, `satisfaction_stars`, `commentaire_libre`, `defi_principal`, `completed_at`).

- Déclenché depuis `index.html` (ligne ~3619 : vérifie `questionnaire_alim?user_id=eq...&limit=1`, redirige si absent ; aussi via popup conseils, action `'questionnaire'`).
- Soumission (`#btn7`) : POST `questionnaire_alim` → `postMessage({type:'questionnaireAlimDone'})` → redirection `/index.html?token=...&qalim=1`.
- ⚠️ `alert()` natif en cas d'erreur de sauvegarde (~ligne 680) — à remplacer avant portage Capacitor (comportement variable selon plugin webview).

### `progression.html` — ❌ supprimé (juillet 2026)
Existait comme dashboard "progression nutritionnelle" (suggestions IA, analyse complète), mais **n'était relié depuis aucune autre page de l'app** (page orpheline). Remplacé dans son usage réel par `narration.html` (voir décision Pablo du 2026-07-26, §6 et §8) : l'onglet "Progression" de `index.html` ouvre désormais `narration.html` en plein écran. Fichier supprimé, ainsi que les deux endpoints qui n'existaient que pour lui (`api/suggestions-macros.js`, `api/analyse-nutrition.js`, créés puis supprimés dans la même session).

### `admin.html`
Back-office multi-rôles — accessible à `natty-suivi.vercel.app/admin.html`.

**Authentification** : un compte Supabase Auth par personne, rôle lu dans la table `staff`. Le mode de secours par mots de passe partagés a été **supprimé le 2026-10-12** — un identifiant refusé reste refusé :
- Admin — accès complet
- Chef — onglets Chef et Menu
- Logistique — onglets Stocks et Commandes

**Onglets disponibles** :
- Clients, Repas à programmer, Messages, RDV, Menu, Commandes, Chef, Stocks, Équipe

**`switchNav(tab)`** : gère tous les onglets. Les listeners sont dans DOMContentLoaded — vérifier que `navRepasAProg`, `navChef`, `navStocks` ont bien leurs addEventListener.

**Onglet Menu — saisie des plats** :
- Formulaire avec champ ingrédients : nom → blur → recherche dans `ingredients_base` (colonnes `cal_per_100g`, `prot_per_100g`, `gluc_per_100g`, `lip_per_100g`) → macros calculées automatiquement
- Variable `_platIngredients[]` : liste des ingrédients en cours de saisie
- `renderIngredientsList()` : affiche les ingrédients avec macros readonly (calculées depuis DB)
- `chargerMacrosIngredient(nom, idx)` : recherche exacte → fuzzy → ilike dans `ingredients_base`
- `recalculerMacrosPlat()` : calcule les totaux et remplit les champs #platCal, #platProt, #platGluc, #platLip en vert
- `sauvegarderIngredientsPlat(platId, platNom)` : crée/trouve la recette dans `recettes`, supprime et recrée les `recettes_ingredients`

**Onglet Stocks** :
- `chargerStocks(view)` : charge `plans_repas` + `recettes` + `recettes_ingredients` pour calculer les vrais besoins en ingrédients (PAS par plat_nom)
- Calcul : `plans_repas → recette correspondante (match par nom) → recettes_ingredients → besoins en kg`
- `afficherStockDashboard(el, stocks, needs, nbPlans)` : `needs` est un map `{ingredient_nom_lower → {nom, qty_kg, plats[]}}`
- Alerte : ingrédient dont `qty_kg_needed > quantite_kg_stock`

**Import facture** :
- `afficherResultatsFacture()` : utilise `window._factureProduitsCache[]` + `data-idx` (PAS `data-produit=JSON` qui cassait la syntaxe)
- `importerSelectionStocks()` : lit depuis `window._factureProduitsCache[idx]`

**Règles inline onclick** : TOUS les onclick inline avec `''+var+''` sont interdits — causent `Unexpected string`. Toujours utiliser `data-*` + `addEventListener`.

#### 🔴 La barre d'onglets : « Production » n'était branché sur rien (2026-09-17)
Signalé par Pablo (« quand je clique sur production rien ne se passe »), et c'était exact au
pied de la lettre : `navProduction` était le **seul des onze onglets sans
`addEventListener`**. Les dix autres avaient le leur, écrit à la main, en deux groupes
séparés du fichier ; celui-là a été oublié à la création de l'onglet.

> ⚠️ **Ce que ça coûtait dépendait du rôle**, parce que seul le PREMIER onglet d'un rôle est
> ouvert d'office à la connexion (`switchNav(TAB_DE_NAV[firstTab])`) : **admin** (premier
> onglet Clients) et **logistique** (Commandes) ne pouvaient pas l'atteindre du tout ; le
> **chef** (Production) l'avait à la connexion mais ne pouvait plus y revenir après être
> passé sur Chef ou Stocks.
> ⚠️⚠️ **POURQUOI ÇA N'AVAIT PAS ÉTÉ VU** : `_test-production.html` monte `NattyProd`
> directement dans un hôte, **sans passer par la barre**. Un banc qui court-circuite la
> navigation ne peut pas voir un onglet qui ne s'ouvre pas — tout le module était vérifié,
> et sa porte d'entrée ne l'était pas. Vérifier un module, ce n'est pas vérifier qu'on peut
> y arriver.
> ⚠️ **Le correctif ne rajoute pas la onzième ligne** : `NAV_IDS` / `TAB_IDS` / `TITLES` /
> `ALL_TABS` sont remontés au niveau du module et les écouteurs se posent par une **boucle**
> sur `NAV_IDS`. Un onglet ajouté à la table reçoit le sien. La même liste vivait en TROIS
> exemplaires (dans `switchNav`, dans le filtrage par rôle, dans le `tabMap` de la
> connexion) — trois copies, trois qui divergent, et c'est ce qui est arrivé.
> ⚠️ **Piège de banc, payé ici** : le premier banc cherchait le MOTIF
> `getElementById('navX').addEventListener` dans la source, et a annoncé « 11 onglets sans
> écouteur » sur le fichier CORRIGÉ — une boucle ne ressemble pas au motif. Un banc doit
> **exécuter** la pose des écouteurs et cliquer. Celui qui vérifie la forme du code cesse
> d'être vrai dès qu'on change la forme.

#### L'onglet Clients, et la fiche (2026-09-16)
Quatre défauts, tous trouvés au banc sur les VRAIES fonctions extraites du fichier, aucun
visible à la lecture ni attrapé par un contrôle de syntaxe.

> 🔴 ⚠️⚠️ **`sbFetch` N'EXISTE PAS DANS `admin.html`.** C'est le nom du helper d'`assets/
> core.js` (`Natty.sbFetch`), que ce back-office ne charge pas — et ne doit pas charger, voir
> l'encadré de `ciblesJour` plus bas. Cinq appels, donc cinq `ReferenceError`, donc **TROIS
> panneaux de la fiche client morts** : Alimentation, RDV, Progression. On ouvrait un client,
> on cliquait l'onglet, il restait sur « Chargement… ». Remplacés par `sb()`, qui envoie en
> plus le jeton d'équipe — sans lequel la RLS ne rendrait rien.
> ⚠️ La leçon vaut au-delà : **un nom emprunté à l'app ne prouve rien dans le back-office.**
> Les deux fichiers n'ont aucun helper en commun.

> 🔴 ⚠️ **`appliquerFiltres()` LEVAIT UNE `ReferenceError` À CHAQUE FRAPPE** : elle lisait
> `currentAbonnFilter`, déclaré nulle part (lire une variable non déclarée lève, elle ne vaut
> pas `undefined`). **La recherche client ne marchait donc pas du tout** — on tapait, la liste
> ne bougeait pas, rien ne le disait. Et même sans ça, la fonction ne lisait **jamais**
> `currentFilter` : `setFilter` allumait la pastille et c'était tout, les quatre filtres ne
> filtraient rien.

> 🔴 ⚠️ **LA FICHE PROGRESSION DEMANDAIT TROIS COLONNES QUI N'EXISTENT PAS** —
> `onboarding?select=…,proteines,lipides,glucides` répond `42703`, et PostgREST rejette alors
> **toute** la requête (§7). Le panneau n'aurait rien affiché même une fois `sbFetch` réparé.

**`ciblesJour(onb)` — LA formule des cibles, et pourquoi il y en a une copie ici.**
Elle vit dans `assets/core.js` (`Natty.macrosJour` + `Natty.baseObjectif`). `admin.html` en
porte une copie parce que `core.js` pose au chargement un **intercepteur de clics sur tout le
document** (`brancherLiens`) : l'importer dans un back-office de 4 900 lignes pour deux
formules coûterait plus cher que la copie.
> ⚠️⚠️ **Une copie est exactement ce qui a fait diverger `api/_nutrition.js` de `core.js`.**
> D'où le garde-fou, qui manquait là-bas : **`node scripts/verifier-cibles-admin.mjs`** extrait
> les deux fonctions de leur fichier (jamais une recopie — une copie ne prouverait que la
> copie) et les compare sur **245 profils × 4 valeurs**. À lancer après toute retouche de
> l'une OU de l'autre.
> ⚠️ Ce qui existait ici était l'**ANCIENNE** formule (poids×2, tdee×0,25/9, tdee×0,5/4),
> remplacée dans l'app le 2026-09-03 parce qu'elle ne faisait pas le compte : à 80 kg pour
> 3 200 kcal ses trois macros n'en valaient que 3 041. Le nutritionniste comparait donc les
> moyennes de son client à une cible que le client ne voyait nulle part. Elle vivait en **deux**
> exemplaires (`chargerFicheProg` et `chargerMacrosClient`) ; il n'en reste qu'un.
> ⚠️ Elle passe par `baseObjectif` : la base n'est pas `tdee` mais la dépense **corrigée par
> l'objectif déclaré**. Sans ça, quelqu'un qui veut prendre 5 kg se voit fixer un objectif de
> maintien — et l'app, elle, lui en affiche un autre.

**Ce que la liste montre** — l'union de `membres_admin()` (les COMPTES, §4) et des lignes
`onboarding`, appariée sur `user_id`. Elle lisait `onboarding?completed=eq.true` : seuls les
gens allés au bout du questionnaire.
- Un compte sans questionnaire n'a pas de scores : on affiche son compte (inscrit le, revu le,
  par quel fournisseur) plutôt que trois « 5/10 » de repli qui ressembleraient à des réponses.
- ⚠️ **Les lignes d'onboarding sans compte derrière — héritage Wix — sont GARDÉES et marquées.**
  Un back-office qui cache ce qu'il y a en base ne sert à rien : c'est ce qu'on vient y chercher.
  Le marquage n'est posé que si les comptes ont pu être lus — sinon on ne sait pas qu'il n'y a
  pas de compte, on sait qu'on n'a pas regardé.
- ⚠️ **`onboarding.user_id` n'a aucune contrainte d'unicité** et la table a de vrais doublons
  (§4) : `richesseOnb()` retient la ligne la plus renseignée, pas la première venue — sinon on
  affiche une fiche vide à côté de la vraie.
- Pastilles : Tous · les trois motivations · 🚨 Alertes · ★ Abonnés · ⏳ Questionnaire à finir.
  Et une quatrième tuile, **combien restent à relancer** : c'est le chiffre qu'on vient chercher
  ici, et il ne pouvait pas exister tant que la liste ne contenait que des questionnaires finis.

**La fiche montre enfin le suivi** (2026-09-16) — les cinq tables que
`natty_admin_clients.sql` a ouvertes en lecture à l'équipe. Panneau **Progression** : le bilan
du soir (note, muscle et graisse **estimés**, dix derniers jours avec ressenti / motivation /
difficulté) et les séances (date, groupes, exercices, séries, durée). Panneau
**Alimentation** : le matériel, le garde-manger, la semaine planifiée.
> ⚠️ **NI tonnage, NI kcal, NI stimulus dans les séances** : ils se calculent dans
> `assets/seance.js`, et les recalculer ici en ferait une seconde version qui dériverait au
> premier ajustement du modèle. On montre ce qui a été **saisi**.
> ⚠️ **Le matériel s'affiche par `materiel.resume`**, la phrase composée par le navigateur et
> rangée à côté des clés EXPRÈS pour que personne d'autre n'ait à tenir une copie du catalogue
> des 14 appareils (§3, `assets/materiel.js`). La refaire ici serait la même erreur.
> ⚠️ **« Estimations, pas des mesures » est écrit ici AUSSI.** C'est le mot que le membre voit
> sur son propre écran ; un chiffre qui change de statut en changeant d'écran est un chiffre
> qu'on ne peut plus discuter avec lui.
> ⚠️ **Seules les lignes `portee='jour'`** du bilan sont montrées : la semaine porte la même
> note mais sur sept jours, les mêler ferait une série qui ne compare rien.
> ⚠️ **Plus de sortie anticipée sur un questionnaire vide** dans `chargerFicheAlim` : elle
> rendait la main avant ces trois sections, alors que quelqu'un qui n'a pas rempli le
> questionnaire peut parfaitement avoir un garde-manger — et c'est là qu'on a le plus besoin
> de le voir.
> ⚠️ **Chaque lecture est ISOLÉE** (`lireSuivi`) : une policy manquante coûte sa section et
> l'écran nomme le SQL, au lieu de faire tomber tout le panneau.
> ⚠️ `liste()` : les champs à choix multiples de `questionnaire_alim` (`allergies`, `regime`,
> `snacking`, `ressenti`) arrivent en tableau, mais peuvent arriver en **chaîne** selon la
> version du questionnaire qui a écrit la ligne — `assets/creneaux.js` fait déjà ce test. Sans
> lui, `'bureau'.forEach` emportait tout le panneau Alimentation.

### `login.html`
Page de connexion standalone — `natty-suivi.vercel.app/login.html`

**Fonctions** :
- `doLogin()` : POST sur `/auth/v1/token?grant_type=password` Supabase → user_id → encode hex → redirige vers `index.html?token=HEX`
- `doSignup()` : POST sur `/auth/v1/signup` + sauvegarde prénom dans `onboarding`
- `doReset()` : POST sur `/auth/v1/recover`
- `doNouveauMdp()` : PUT sur `/auth/v1/user` avec le jeton du lien reçu par email — voir
  l'encadré rouge ci-dessous
- `doGoogle()` : redirect vers `SB_URL/auth/v1/authorize?provider=google&redirect_to=https://natty-suivi.vercel.app/login.html?oauth=1`
- Callback OAuth : token dans URL hash → fetch `/auth/v1/user` → redirectToApp

> 🔴 ⚠️ **« MOT DE PASSE OUBLIÉ » NE RÉINITIALISAIT RIEN** (corrigé le 2026-08-16, signalé par
> Pablo). Le lien de récupération revient avec un `access_token` dans le fragment, **exactement
> comme un retour Google** — à ceci près qu'il porte `type=recovery`. `traiterRetourOAuth()` ne
> regardait que le jeton : il annonçait « Connexion réussie ! » et entrait dans l'app. On se
> retrouvait donc connecté **avec l'ancien mot de passe toujours en place**, sans avoir jamais
> vu de formulaire pour en choisir un autre. Le lien « marchait » et ne servait à rien.
> Désormais `type=recovery` ouvre le panneau **« Nouveau mot de passe »** (`#panelNouveauMdp`),
> et l'app n'est atteinte qu'une fois le `PUT /auth/v1/user` accepté.
> - ⚠️ **Aucune session n'est ouverte tant que le mot de passe n'a pas changé.** Les jetons
>   restent dans `RECUPERATION`, en mémoire : ils autorisent le PUT, rien de plus. Écrire la
>   session tout de suite, c'était refaire le bug sous une autre forme — entrer dans l'app.
> - ⚠️ **Le fragment est effacé de l'URL** (`history.replaceState`) : il porte un jeton de
>   session en clair, il resterait dans la barre d'adresse et dans l'historique, et un simple
>   rechargement rejouerait la récupération avec un lien déjà consommé.
> - ⚠️ **`currentTab` passe à `'recuperation'`** : laissé à `'login'`, la touche Entrée
>   soumettait le formulaire de connexion — vide — depuis cet écran. Le même défaut existait
>   sur le panneau de réinitialisation (Entrée y appelait `doLogin()`), corrigé au passage en
>   testant le panneau visible **avant** l'onglet courant.
> - Vérifié au banc : le panneau s'affiche, aucune session n'est écrite, le jeton disparaît de
>   l'URL, les trois refus (champs vides, moins de 8 caractères, confirmation différente), le
>   PUT part avec `Authorization: Bearer <jeton du lien>` et le bon mot de passe — et un vrai
>   retour Google **entre toujours dans l'app** (non-régression), un lien périmé affichant son
>   message français.

> 🔴 ⚠️ **ET « LIEN ENVOYÉ ! » ÉTAIT UN MENSONGE** (corrigé le 2026-08-16, « le bouton n'envoie
> aucun mail »). GoTrue répond **200 dans presque tous les cas**, y compris quand l'adresse n'a
> aucun compte — c'est délibéré, ça empêche de découvrir qui est inscrit en essayant des
> emails. `doReset()` affichait « Lien envoyé ! Vérifiez vos emails » sur ce 200 : il affirmait
> un envoi qu'il n'avait jamais constaté. Et quand l'appel échouait vraiment, le `catch`
> écrasait le message de Supabase par « Erreur — vérifiez votre email », qui envoie chercher
> une faute de frappe là où le problème est côté serveur. **Le défaut était donc invisible des
> deux côtés à la fois.**
> Désormais la réponse est lue, le message de Supabase est affiché **tel quel**, le 429 sort son
> délai réel (« réessayez dans 51 s »), et le succès s'énonce au conditionnel — « si un compte
> existe pour cet email » — ce qui est exactement ce que le 200 permet d'affirmer.
> - ⚠️ **Le code ne peut pas faire arriver un email.** Si rien n'arrive malgré un 200, la cause
>   est dans le tableau de bord Supabase, pas ici : **Authentication → Logs** dit si l'envoi a
>   été tenté et pourquoi il a échoué. Les deux causes habituelles sont le **quota de l'envoi
>   par défaut** (quelques emails par heure, et souvent réservé aux adresses de l'équipe) et
>   l'**absence de SMTP personnalisé** — c'est ce dernier qu'il faut configurer pour de vrais
>   utilisateurs (Authentication → Emails → SMTP Settings).
> - ⚠️ Vérifier aussi que `https://natty-suivi.vercel.app/login.html?oauth=1` est bien dans les
>   **Redirect URLs** : `doReset()` l'envoie en `redirect_to`, et une URL hors liste fait
>   retomber le lien sur le Site URL — réglé sur un scheme d'app, donc une page noire.

> 🔴 ⚠️ **ET LE LIEN ARRIVE SOUS DEUX FORMES** (corrigé le 2026-08-16, « le lien redirige juste
> vers la connexion »). Selon la version des gabarits d'email du projet, GoTrue renvoie soit une
> redirection portant les jetons dans le **fragment** (`#access_token=…&type=recovery`), soit un
> lien qui arrive ici avec **`?token_hash=…&type=recovery`** à vérifier soi-même via
> `POST /auth/v1/verify`. Le code ne connaissait que la première : avec la seconde il ne
> trouvait ni jeton ni erreur, et affichait donc le **formulaire de connexion**, sans un mot.
> - `traiterRetourOAuth()` lit désormais **le fragment ET la query** (`lire()`), prend en charge
>   le `token_hash`, et retire le jeton de l'URL dans les deux cas.
> - ⚠️ **Et surtout, il ne se tait plus.** Arriver sur cet écran avec une URL qui vient
>   manifestement d'un lien email (`type`, `token_hash`, `token` ou `code`) sans avoir su la
>   lire affiche maintenant « Ce lien n'a pas pu être lu (…) ». Un écran de connexion muet ne
>   dit pas où regarder — c'est ce qui a coûté deux allers-retours sur ce défaut.

**Config Supabase Auth requise** :
- Site URL : `https://natty-suivi.vercel.app`
- Redirect URLs : `https://natty-suivi.vercel.app/login.html?oauth=1`
- Google OAuth : Client ID `63216057563-o9he66er7kbsjk6crfed3t1j94m2annb.apps.googleusercontent.com` configuré dans Supabase → Providers → Google

**Flux dans index.html sans token** :
- Timeout 2000ms → si pas de USER_ID → `afficherOnboardingCTA()` → bouton "Commencer →" → redirige vers `login.html`

### `assets/materiel.js` — ce avec quoi il peut cuisiner
Module partagé (`NattyMateriel`), chargé par les **six écrans porteurs de la nav** — partout où
`assets/generation.js` l'est, puisque c'est lui qui pose la question (+ copies `www/`). Dépend
d'`assets/core.js`.

**Le défaut qu'il corrige.** La génération savait tout de ce qu'il MANGE — allergies, régime,
goûts, garde-manger — et rien de ce avec quoi il CUISINE. Elle écrivait donc « enfourne 18 min
à 200 °C » à quelqu'un sans four. Ce n'est pas une recette mal adaptée, c'est une recette
**infaisable** : elle est sautée, la semaine perd un repas, et rien à l'écran ne l'explique.

**Quand la question est posée** : **une seule fois**, à la première génération, **avant** celle
du garde-manger (`assets/generation.js` → `lancer()`). Ensuite plus jamais — un four ne change
pas toutes les semaines — mais le résultat repart **à chaque** génération, dans le corps de la
requête. L'ordre n'est pas indifférent : savoir qu'il reste des pommes de terre ne sert à rien
si on ignore qu'il n'y a pas de four, et commencer par la question la plus longue, c'est finir
sur un abandon.

**Où elle se rattrape** : panneau **« Mon matériel »**, en bas de l'écran Repas
(`#matWrap`, voisin de « Mes préférences »). ⚠️ Ce panneau n'est pas un confort : sans lui, un
« je n'ai pas de four » répondu un jour serait un **verrou à vie**, et déménager ou s'acheter
un mixeur n'aurait aucun effet.

⚠️ **LES CASES SONT PRÉ-COCHÉES** (feux, poêle, casserole, four, micro-ondes, couteau,
congélateur) : on décoche ce qu'on n'a pas. Partir d'une grille vide donnait le pire résultat
possible — une question à moitié remplie devient un profil « il n'a rien », donc des recettes
crues, alors qu'une question à moitié remplie devrait ne rien changer du tout.

⚠️ **CE SONT LES ABSENCES QUI PORTENT L'INFORMATION.** `pourPrompt()` écrit les deux listes,
mais un modèle à qui l'on dit seulement « il a une poêle » n'en déduit pas qu'il n'a pas de
four — il en suppose un, parce que la plupart des recettes en ont un.

⚠️ **`gestesInterdits()` nomme des clés `illu` d'`assets/recette.js`**, pas des appareils. Sans
ça, une étape `enfourner` chez quelqu'un sans four **dessine un four à l'écran** pendant la
cinématique de recette — pire qu'une consigne inadaptée. Règles : pas de four ni d'air fryer →
`enfourner` ; ni mixeur ni robot → `mixer` ; pas (poêle ET feux) → `saisir` ; pas (casserole ET
feux) ni autocuiseur ni cuiseur vapeur → `bouillir`, `mijoter`.

**Persistance** : table `materiel` (`natty_materiel.sql`, §4), repli `localStorage` tant qu'elle
n'existe pas — et le panneau **le dit** (« Gardé sur cet appareil uniquement ») plutôt que de
laisser croire à une synchronisation qui n'a pas lieu. Même contrat que `garde_manger`, `user_id`
en clé primaire comprise (`sauver()` écrit en `merge-duplicates` **sans** `?on_conflict=`).

> ⚠️⚠️ **LA LIGNE PORTE `items` ET `resume`, ET CE N'EST PAS UNE REDONDANCE.** Le catalogue des
> 14 appareils vit dans ce fichier et nulle part ailleurs : le serveur ne peut pas l'importer
> (IIFE navigateur), et en recopier une version côté Node est **exactement** ce qui a fait
> diverger `api/_nutrition.js` de `assets/core.js` pendant des semaines — une divergence payée
> en macros fausses envoyées par notification. Le navigateur compose donc la phrase du prompt,
> la range à côté de la réponse, et le serveur n'a plus qu'à la lire.
> Contrepartie assumée : un appareil ajouté au catalogue ne réécrit pas les `resume` déjà en
> base. Ils resteront justes, mais muets sur le nouvel appareil tant que la personne n'est pas
> repassée par le panneau.

⚠️ **Jetons `--nt-*`, pas ceux d'`assets/style.css`.** Le module s'invite sur `suivi.html`, dont
le jeu de variables est plus ancien et n'a **ni `--card` ni `--ink`** : les jetons de la feuille
partagée auraient été un pari perdu sur au moins un écran. `theme.js` est le seul fichier que
toutes les pages chargent.

**Côté prompt** — section `ÉQUIPEMENT DE CUISINE` + quatre règles, dans `api/_generation.js`
(génération de la semaine, cron compris) **et** `assets/reco.js` (tirages « Découvrir » : un plat
au four y est tout aussi infaisable). L'équipement y est **bloquant comme une allergie**, et la
consigne demande une **variante** (four → poêle, cocotte ou air fryer ; mixeur → écrasé à la
fourchette) annoncée dans le `tip` de l'étape — pas un autre plat, sauf si aucune variante
honnête n'existe.
- ⚠️ **La numérotation des règles est passée à un compteur** (`nr`) dans les deux fichiers :
  elles sont conditionnelles, et une liste qui saute de 5 à 8 se lit comme une liste amputée.
- ⚠️ La règle « pas de balance → donne un repère mesurable sans peser » porte sa condition
  **dans la phrase**, pas dans un `if` : le serveur ne reçoit que le résumé, pas les clés, et
  tester « a-t-il une balance » y demanderait de fouiller une chaîne de texte — cassé au premier
  libellé retouché.
- ✅ **Aucune régression quand rien n'a été répondu** : vérifié en A/B contre `HEAD`, le prompt
  est **identique au caractère près** (16 444 et 16 910 caractères, avec et sans garde-manger).
  Une question sans réponse ne contraint rien.

**Vérifié en navigateur** (375 × 812, thèmes clair ET sombre), avec des doublures de `Natty`,
`NattyGardeManger` et `fetch` : la grille et ses 14 tuiles, les 7 pré-cochées, le bouton
principal atteignable sans défiler, la bascule d'une tuile, l'enregistrement, le panneau qui se
repeint, le repli local (aucun `sbPost`) **et** le chemin table (POST portant bien `resume`), le
cas extrême « je n'ai rien » (les cinq gestes interdits), et surtout l'enchaînement complet :
matériel → garde-manger → envoi portant `materiel`, puis **une seconde génération qui ne
repose pas la question** tout en transmettant la réponse.

🔄 **Non vérifié avec une vraie session ni sur téléphone** : tout a tourné contre des doublures.

### `assets/garde-manger.js` — les ingrédients dont l'utilisateur dispose
Module partagé (`NattyGardeManger`), chargé par `repas.html` et `suivi.html` (+ copies `www/`).
Dépend de `assets/core.js`.

**Remplissage** — quatre entrées, toutes dans le panneau « Mon garde-manger » de `repas.html` :
`🛒 Mes courses` et `🧾 Ticket` ouvrent la caméra, `🖼️ Une photo` ouvre la galerie (prompt en
détection automatique), `✏️ Saisir` accepte une liste libre (`poulet 600 g, riz basmati 1 kg,
6 oeufs`) parsée localement. Les photos passent par `/api/claude` en vision.

**Fiabilité de l'extraction** : le prompt exclut explicitement les produits ménagers, et
`nettoyer()` repasse derrière avec un filtre local `NON_ALIMENTAIRE` — testé sur un ticket de
caisse, l'IA laissait passer « liquide vaisselle ». Un emoji est déduit du nom (`emojiPour`)
quand le scan n'en fournit pas.

> ⚠️ **LE MODULE DOIT ÊTRE CHARGÉ PARTOUT OÙ UNE GÉNÉRATION PEUT ÊTRE LANCÉE**
> (corrigé le 2026-08-05, signalé par Pablo : « je ne vois plus l'option de
> planification en fonction du garde-manger »). `assets/generation.js` pose la
> question « On part de ton garde-manger ? » derrière un
> `if (!opts.discret && window.NattyGardeManger)` — donc **sans le module, la
> question est sautée SANS un mot**. Or `garde-manger.js` n'était chargé que par
> `repas.html`, alors que `generation.js` l'est par **12 écrans** : l'option
> n'existait que depuis l'écran Repas, et nulle part ailleurs. Elle n'avait pas
> été retirée, elle était muette. Vérifié en navigateur, dans les deux sens : avec
> le module, la feuille s'affiche avec le contenu du garde-manger et ses quatre
> façons de le remplir ; sans lui, `question affichée : false`.
> ⚠️ Pour ce contrôle inverse, écraser la variable à `undefined` — **pas
> `delete`** : le module se déclare en `var`, la propriété de `window` n'est donc
> pas configurable et `delete` échoue en silence (le premier essai montrait la
> question qu'il était censé faire disparaître).

**Rapprochement avec les recettes** : `contient(nom)` compare **mot à mot**, jamais en
sous-chaîne — sinon « ail » serait trouvé dans « volaille ». Un ingrédient de recette absent du
garde-manger s'affiche avec une pastille orange `+` et le compteur « N à acheter ».

**✅ Persistance — la table `garde_manger` EXISTE** (`natty_garde_manger.sql`, exécuté par
Pablo le 2026-08-05). Vérifié à la clé anon : elle répond `[]` et non `PGRST205`, ses trois
colonnes `user_id` / `items` / `updated_at` sont présentes (témoin : une colonne inventée répond
bien `42703`, donc le test lit vraiment le schéma), et un INSERT à la seule clé anon est
**refusé en `42501`** — la policy protège. La synchronisation est donc active, sans changement
de code : `estSynchronise()` passe à `true` de lui-même, et le panneau n'affiche plus
« Liste gardée sur cet appareil uniquement ». Le repli `localStorage` reste en place au cas où
la table disparaîtrait.
> Bon à savoir sur ce relevé : l'écriture a échoué sur la **RLS** et non sur `42P10` (« no
> unique constraint matching the ON CONFLICT specification »). La requête a donc été
> **planifiée** avant d'être refusée — ce qui prouve que la cible du `ON CONFLICT` s'est
> résolue, donc que la clé primaire sur `user_id` est bien en place (voir ci-dessous pourquoi
> elle est structurelle).
- ⚠️ **RLS ACTIVÉE, avec une policy « soi seulement ».** Les versions précédentes de ce
  document et l'en-tête du module proposaient `disable row level security` : c'était écrit
  **avant** l'activation générale des RLS (2026-08-04), et ce serait aujourd'hui exposer à la
  clé anon publique ce que chacun a chez lui.
- ⚠️ **`user_id` doit être la CLÉ PRIMAIRE**, et c'est structurel : `sauver()` écrit en
  `resolution=merge-duplicates` **sans** `?on_conflict=`, donc PostgREST résout sur la clé
  primaire. Avec un `id` uuid en clé, chaque enregistrement repartirait en **409** et le
  garde-manger ne se synchroniserait jamais — même piège que `meal_likes` / `membre_amis`.
  La table se comporte alors comme `membre_prefs` : rien à changer côté code.

**Deux endroits pour le remplir, et c'est voulu** (2026-08-05) :
- la **question plein écran** juste avant la génération de la semaine
  (`assets/generation.js`) — au moment où la réponse change quelque chose ;
- le **panneau « Mon garde-manger »**, tout en bas de l'écran **Suivi** (demande de
  Pablo). Il avait quitté `repas.html` au profit de la seule question ; il revient
  en permanent, pour qu'on puisse composer sa liste quand on veut et pas seulement
  quand l'app la réclame. Mêmes quatre entrées, plus le retrait et « Tout vider ».

⚠️ **Le bouton du panneau ne repasse PAS par la question.** Il appelle
`NattyGeneration.lancer({ forcer: true, garde: … })` : `opts.garde` court-circuite
`demanderGardeManger()`, parce que l'utilisateur vient de composer sa liste sous ses
yeux — la lui redemander serait une étape pour rien. Une chaîne vide reste une
réponse valable (« génère sans »), d'où le test sur `undefined` et non sur la
véracité.
⚠️ **L'ancien bouton appelait `NattyReco.genererSemaine()`, qui n'existe plus** : la
génération est côté serveur depuis août 2026. Ressusciter le panneau tel quel
aurait donné un bouton inerte.
⚠️ **Les deux `<input type="file">` vivent HORS du panneau** : `rendreGardeManger()`
réécrit son `innerHTML` à chaque changement, ce qui les détruirait — avec leurs
écouteurs — dès le premier ingrédient ajouté.
⚠️ **Le CSS du panneau est réécrit avec les jetons de `suivi.html`** (`--bg`,
`--text`, `--muted`, `--line`, `--so`, `--si`, `--surface-ink`, `--on-ink`) : la
version d'origine utilisait `--card`/`--ink`/`--nm-in`, qui n'existent pas sur cette
page. Vérifié dans les deux thèmes.

**Effet sur les recettes** : `assets/reco.js` → `chargerProfil()` appelle `NattyGardeManger`
s'il est chargé et remplit `profil.garde` ; `construirePrompt()` ajoute alors la section
« INGRÉDIENTS DISPONIBLES » et deux règles (partir de ce stock, marquer `dispo` sur chaque
ingrédient). Sans le module, le prompt est strictement celui d'avant.

### `assets/unites.js` — g, ml, ou pièce : ce qu'on saisit, et ce qu'on stocke
Chargé par les six écrans porteurs du `+` (+ `www/`), juste avant `assets/ajout.js`, et lu
aussi par l'éditeur de repas de `suivi.html`. **Ne dépend de rien.**

**Pourquoi.** Toute l'app compte en grammes — `meal_ingredients.quantity_g`, la table de
`core.js`, les anneaux, les cibles de créneau — et ça ne change pas. Mais personne ne pense
« 120 g de banane » : on pense « une banane ». Le module fait le pont, et rien d'autre.
- `defaut(nom)` → l'unité et la quantité qui vont de soi : `banane` → 1 banane (120 g),
  `pâtes` → 100 g, `lait` → 200 ml, `whey` → 1 dose (30 g), `œufs` → 1 œuf (55 g).
- `poser/saisir/deviner(ing[,force])` mettent la ligne à jour **en place** ; `grammes`,
  `quantite` et `libelle` font les conversions et l'accord (« 3 œufs », « 2 tranches »).
- Deux tables, et **aucun chiffre dupliqué avec `core.js`** : le POIDS d'une pièce, et la
  DENSITÉ d'un liquide. Ni calories ni macros ici.

> ⚠️ **Les grammes restent la vérité.** `unite`/`qte` ne servent qu'à l'affichage ;
> `quantite_g` est recalculé à chaque frappe et c'est lui qu'on enregistre. Une ligne dont
> l'unité serait perdue reste donc juste — elle se réaffiche en grammes. C'est ce qui permet
> de **ne rien migrer** : les lignes déjà en base n'ont pas d'unité et n'en ont pas besoin.
> ⚠️ **Et l'affichage recale les grammes** (`poser`) : 130 g de banane s'affichent « 1 banane »,
> donc sans ce recalage l'écran annoncerait 1 banane en comptant 130 g dans les anneaux. Deux
> nombres du même écran qui se contredisent — le défaut déjà corrigé ailleurs (le titre du plat
> à « 0 kcal » au-dessus d'anneaux à 680). Le prix est assumé : basculer en pièces arrondit à
> la portion entière, ce qui est ce que veut dire « une banane ».
> ⚠️ **Une quantité qui existe déjà reste en grammes**, sauf `force`. Les lignes venues d'une
> analyse photo portent une **mesure** (« 130 g ») : la convertir en portion type reviendrait à
> jeter l'estimation du modèle. La détection sert à ce que l'utilisateur TAPE.
> ⚠️ **`arbitrer()` départage pièce et liquide, et ce n'est pas un cas de bord** : « huile
> d'olive » était comptée comme **UNE OLIVE de 4 g**. Le libellé le plus précis gagne (« huile
> olive », 2 mots, devant « olive »), et à égalité celui qui ouvre le nom — « jus de pomme »
> est un jus. Testé : la règle « le premier mot gagne » seule transformait « Salade de poulet »
> en salade à 15 kcal, d'où les deux critères et pas un seul.

### `assets/ajout.js` — parcours « Ajouter un plat » (bouton + de la nav)
Module partagé, injecté par-dessus l'écran courant (overlay `#nattyAjout`, tout préfixé `na-`/`na`).
Chargé par `suivi.html`, `repas.html`, `coaching.html`, `profil.html` et `menu.html`
(+ leurs copies `www/`), juste avant `assets/nav.js`. Dépend de `assets/core.js`.

**Pourquoi un overlay et pas une page** : le bouton `+` doit ouvrir la caméra *directement*.
L'appel `input.click()` doit donc rester **synchrone dans le handler du clic** — naviguer
d'abord vers une page ferait perdre le geste utilisateur et iOS/WebKit refuserait d'ouvrir
la caméra. `assets/nav.js` appelle `window.NattyAjout.start()` en premier, et retombe sur
l'ancien `window.NattyOnAdd` puis sur `suivi.html?add=1` si le module n'est pas chargé.

#### La refonte du 2026-09-04 — maquettes de Pablo
Deux écrans redessinés, et **toutes les portes d'entrée mènent enfin ici** (voir
« Ce qui menait encore ailleurs » plus bas).

1. **`naScRepas` — la prise de vue, PLEIN ÉCRAN.** La caméra occupe tout l'écran ;
   la maison en haut à gauche, et en bas une barre de trois gestes : **galerie**,
   **obturateur**, **crayon** (écrire à la main). Rien d'autre.
   > ⚠️ **Les anneaux et le module noir des calories ont QUITTÉ cet écran**, et
   > c'est le point à ne pas « rattraper » : ils y décrivaient un reste **avant la
   > photo**, donc avant qu'il y ait quoi que ce soit à décrire — et la photo
   > allait de toute façon le changer dans la seconde. Ils sont sur le récap, où
   > ils parlent d'un repas qui existe.
   > ⚠️ **La colonne perd son rembourrage sur CET écran seulement** (classe `cam`
   > posée par `montrer()`). Sans ça, l'image garderait 22 px de noir de chaque
   > côté : ce ne serait pas un plein écran, ce serait un cadre sans bordure.
   > ⚠️ **L'obturateur porte l'id `naPrendre` et vit dans la barre**, plus dans le
   > cadre : `camDemarrer()` n'en fabrique donc plus. Le fabriquer en double
   > donnait deux ronds blancs superposés dès l'autorisation caméra accordée.
   > ⚠️⚠️ **ET LA CAPTURE EST RECADRÉE SUR CE QUI EST À L'ÉCRAN.** Le viseur est
   > en `object-fit:cover` : une partie du flux est **hors** du cadre visible.
   > Envoyer l'image entière ferait analyser ce que personne n'a cadré — c'est le
   > défaut déjà payé du temps du cadre 3/4 (« la photo réellement analysée ne
   > ressemblait pas à ce qu'on avait vu »), simplement retourné dans l'autre
   > sens. `camCapturer()` refait donc le calcul de `cover` et ne dessine que la
   > fenêtre visible.

2. **`naScRecap` — le récap.** La **photo en héros** (44 vh, fondue vers le bas),
   le nom modifiable, **« Valeurs nutritionnelles »**, **trois cartes sobres** —
   une par macro — puis les **calories du repas** et la liste des ingrédients.
   En bas, deux pastilles rondes : **enrichir à gauche** (discrète), **valider à
   droite** (coche noire sur rond blanc). Elles remplacent deux boutons pleine
   largeur qui mangeaient le quart de l'écran.
   > **Les anneaux n'ont pas disparu** : ils sont passés en pastille de 22 px dans
   > l'en-tête de chaque carte, à côté de l'emoji, et ce sont **toujours**
   > `naArc<k>` — `majAnneaux()` n'a rien eu à apprendre. La barre du bas de la
   > carte redit la même fraction ; les deux sortent du même calcul, elles ne
   > peuvent pas se contredire. Graisse **300** et non 800 : « plus sérieux et
   > sobre », demandé explicitement.
   > ⚠️ **Le fondu vers le bas remplace le détourage de la maquette.** Le plat
   > « flotte » quel que soit son arrière-plan, sans qu'aucune image n'ait à être
   > détourée — et `contain`, jamais `cover` : on doit revoir **exactement** la
   > photo qui a été analysée.
   > ⚠️⚠️ **AUCUN ENFANT DU RÉCAP NE SE COMPRIME** (`#naScRecap > *{flex:0 0 auto}`).
   > `.na-screen` est une colonne flex, où un enfant vaut `flex-shrink:1` : mesuré
   > au banc sans cette règle, la photo de 44 vh se réduisait à un bandeau montrant
   > le seul bord de l'assiette, et la rangée de vignettes tombait **à 0 px** — sa
   > vignette débordait alors par-dessus le titre « Valeurs nutritionnelles ».
   > Quatrième occurrence de la même famille dans ce dépôt : **une hauteur demandée
   > ne survit pas à une compression flex** (le cadre photo 3/4, les barres de la
   > semaine du bilan).
   > ⚠️⚠️ **LA PHOTO VA D'UN BORD À L'AUTRE, ET UNE MARGE NÉGATIVE NE SUFFIT PAS.**
   > Le rembourrage de 22 px vit sur `.na-col` ; un `margin:0 -22px` fait bien
   > déborder la photo, mais `.na-screen` défile (`overflow-y:auto`, donc
   > `overflow-x` calculé à `auto`) et ces 22 px devenaient un **défilement
   > horizontal** — mesuré, 353 px de contenu pour 331 de large. Le rembourrage est
   > donc déplacé de la colonne vers l'écran lui-même : la boîte de défilement fait
   > 375 px, la photo débordante s'aligne sur ses bords, et `overflow-x:hidden`
   > clôt l'affaire sans rien rogner. La barre du haut reprend le rembourrage à son
   > compte, sinon la maison se colle au bord.
   > ⚠️ **Une seule photo : PAS de vignette.** La rangée affichait la même image en
   > 46 px sous la même image en 357 — on lisait ça comme une seconde prise de vue,
   > pas comme un bouton. Elle revient dès la deuxième photo, quand elle sert
   > vraiment à en retirer une.
   > ⚠️ **`majAnneaux()` ne réécrit plus `naTerminer.className`** : il valait
   > `'na-btn ' + (marge ? 'sombre' : 'primary')` et effaçait donc `na-fab-b`,
   > c'est-à-dire la forme ronde, à chaque rafraîchissement des anneaux.
   > ⚠️ **Et « Enrichir » ne se cache plus quand la marge est épuisée** : il
   > s'atténue (opacité .55). C'était défendable pour un bouton pleine largeur qui
   > disputait la place à « Terminer » ; ce n'est plus qu'une pastille de 52 px
   > dans un coin, et Pablo l'a demandée en bas à gauche — donc en permanence.
   > ⚠️ **L'attente d'enregistrement passe par une CLASSE** (`na-busy`), plus par
   > `textContent` : le bouton est une pastille dont tout le contenu est un SVG, et
   > y écrire « Enregistrement… » aurait effacé la coche pour de bon.
   > ⚠️ **Petit écran** : sous 700 px de haut la photo passe à 34 vh. Mesuré à
   > 375 × 667, à 44 vh la carte des calories passait **entièrement** sous la barre
   > des deux boutons — donc le total du repas, qui est précisément ce que Pablo a
   > demandé d'ajouter, n'était visible qu'en défilant.
   > 🔄 **Cet écran DÉFILE**, contrairement à la prise de vue et à la règle d'avant
   > (« la page est fixe, seule la liste des ingrédients défile ») : avec une photo
   > de 44 vh en tête, un écran fixe n'a plus la place de montrer les macros ET les
   > ingrédients. C'est donc la liste qui perd son défilement propre.

#### Le second passage du 2026-09-04 — la photo, et l'analyse en scènes
Pablo, sur la première version : « l'ATH s'affiche en dessous de la photo et pas
sur la photo ; il faut que la page soit la photo prise en écran complet, avec
l'affichage des macros superposé à la photo, qui s'affiche avec une animation ».

**1. La photo occupe TOUT l'écran, les macros sont dessus.** `.na-rphoto` est en
`position:fixed` : elle ne défile pas, c'est le reste qui remonte par-dessus elle.
Les trois macros sont des **anneaux posés sur la photo** — pastille sombre floutée
sous chacun, arc à la couleur de la macro, apparition échelonnée. Ce sont
**toujours** `naArc<k>` / `naVal<k>`, donc `majAnneaux()` n'a rien eu à apprendre.
> ⚠️ **DEUX COPIES DE LA MÊME IMAGE, et ce n'est pas un gaspillage** : la nette en
> `contain` par-dessus une floue en `cover`. Un simple `cover` aurait rogné une
> photo importée de la galerie sans le dire — le défaut du cadre 4/3 sous une
> autre forme.
> ⚠️ **`cover` seulement quand la photo a DÉJÀ la forme de l'écran** (classe
> `plein`, décidée en JS à ±16 %). C'est le cas de toutes celles prises ici depuis
> que la capture est recadrée sur le viseur : elles remplissent l'écran sans perdre
> un pixel. Une image importée garde `contain`.
> ⚠️ **Chaque enfant de la couche défilante porte `position:relative;z-index:2`.**
> `.na-rphoto` est positionnée avec `z-index:0` : un enfant statique se peindrait
> DERRIÈRE elle.
> ⚠️ **Les anneaux naissent à `opacity:0`** et n'apparaissent que par leur
> animation : sur une page qui ne peint pas, ils seraient invisibles — une photo
> sans ses macros, c'est-à-dire l'écran amputé de ce qu'on vient y chercher. D'où
> le filet posé par `rendreRecap()`.

**⚠️⚠️ 1 bis. ANNEAUX « PLUS SÉRIEUX » ESSAYÉS PUIS RETIRÉS (2026-09-04, dans la
soirée).** Demande : « des graphiques circulaires plus sérieux, UX Apple minimaliste
premium ; le fondu noir plus marqué et la grille visible dessus » — puis, une fois vu
à l'écran : « non, reprends, l'autre design était parfait ». Revenu à l'état
ci-dessus. La note reste, pour ne pas refaire le même essai en croyant l'inventer.

Ce qui avait été tenté, et qui n'a pas été retenu :
- l'**emoji retiré** de chaque anneau, le trait ramené de 7 à 5,5, le chiffre en
  graisse 500, le libellé en capitales espacées et la cible du créneau ajoutée
  dessous (« sur 55 g ») ;
- la **pastille sombre floutée supprimée** sous chaque anneau ;
- le **fondu poussé à ~.88 dès 56 %** au lieu de .42, donc un bas d'écran presque
  noir ;
- une **grille** de deux dégradés à 1 px (pas de 30 px), masquée au-dessus de 40 %
  pour ne jamais courir sur la photo.

> ⚠️ Ce qui rendait l'ensemble discutable, et qu'il faut peser avant d'y revenir :
> l'emoji et la pastille sont ce qui donne à ces trois anneaux leur air d'app et
> non d'instrument de mesure — et un fondu à .88 mange la moitié basse du plat,
> c'est-à-dire une partie de ce qu'on vient regarder. La sobriété se paie ici en
> photo cachée.

**2. Le détail, en dessous ou d'un tap.** « Voir le détail » (icône burger) fait
défiler jusqu'à la feuille ; on y arrive aussi en défilant simplement. La feuille
porte le panneau du bilan (dégradé + arête), les calories du repas, puis les
ingrédients — chacun avec **sa quantité et sa macro dominante en grammes** :
« Poulet · 180 g » et, dessous, « 56 g de protéines » à la couleur de la macro.
> ⚠️ **Dominante au sens des CALORIES apportées, pas des grammes.** 10 g d'huile
> pèsent moins que 20 g de sucre et apportent deux fois plus : sans pondération
> 4/4/9, tout aliment un peu sucré serait « glucides » et le gras n'apparaîtrait
> jamais.
> ⚠️ La ligne se recalcule à chaque frappe — sur le nom ET sur la quantité —, comme
> les anneaux. Une macro dominante qui ne suit pas la correction serait pire que
> pas de macro du tout.
> ⚠️ **La liste ne se replie plus** (`toggleDetail` retiré) : on vient ici pour
> corriger, et une liste repliée par défaut ajoute un geste avant le premier.

**3. L'analyse du plat est CINÉMATIQUE.** Une liste unique faisait défiler trois
sujets d'un coup : on lisait le premier et on faisait défiler le reste. Six plans
maintenant, chacun avec son kicker, son illustration SVG et son grand titre —
verdict (`cible`), **ce qui va** (`coeur`, arête verte), **à surveiller**
(`balance`, arête ambre), **conseils** (`eclair`), **le prochain repas**
(`assiette`), puis le choix de publication (`question`).
> ⚠️ **Les étapes sont CALCULÉES, pas écrites en dur** : une scène « Ce qui va »
> vide — parce que le modèle n'a rien trouvé à dire — serait un titre au-dessus de
> rien, pire qu'une scène absente.
> ⚠️ **`NattyCine.animer()` fait DEUX choses** dans `scB()` : il pose son filet, et
> surtout il **injecte la feuille de `cine.js`**. Sans elle les illustrations sont
> dans le DOM mais sans dimensions ni trait — donc invisibles. C'est ce qui
> manquait au premier essai, et ça ne se voit qu'à l'écran.
> ⚠️ **La barre d'action est FIXE, hors du plan** : un bouton posé dans la scène
> part avec son animation de sortie et disparaît sous le doigt (leçon
> `narration.html`).
> ⚠️ **`#nattyAjout.bilan h1{display:none}`** : le kicker vit dans la scène, le
> titre de page ferait doublon juste au-dessus (« C'est noté ✓ » puis « CE QUI VA »).
> ⚠️ **`profil.html` a reçu `assets/cine.js`** — c'était le seul écran porteur du
> `+` à ne pas le charger, donc le seul où l'analyse serait retombée sur ses emojis
> de repli.

**Ce qui menait encore ailleurs** (corrigé le même jour, `suivi.html` + `www/`) :
trois chemins ouvraient toujours l'**ancien** overlay `ovRepas` — l'arrivée en
`?add=1` (donc le lien de `profil.html` et le repli de la nav), l'action « repas »
du popup conseils, et le bouton caché de la page. Ils tombaient sur un formulaire
alors que le reste de l'app ouvre la caméra plein écran. Tout passe désormais par
`ouvrirAjoutPlat()`, qui appelle `NattyAjout.start()` et ne garde l'ancien overlay
qu'en repli si le module n'est pas chargé.

**Refonte en trois temps (2026-08-05, demande de Pablo) — HISTORIQUE.** L'écran unique
faisait tout — cadre, anneaux, liste, « Terminer » — et c'est ce qui étouffait le cadre
photo. C'est ce découpage qui a donné les trois écrans ci-dessus ; seul le deuxième est
resté tel quel :
2. **`naScOk` — la validation.** Rond puis V vert, reprise de `.vok` d'`assets/planning.js`
   (deux tracés décalés ; un seul tracé continu ne se lit pas comme une validation).
   Enchaîne seule au bout de 1,75 s — c'est une confirmation, pas une étape.
   ⚠️ La caméra est arrêtée **avant** la transition : la laisser tourner garde l'indicateur
   allumé sur des écrans qui ne filment plus. Le minuteur est annulé par `fermer()`, sinon
   un overlay fermé pendant l'animation se rouvrirait tout seul sur un `S` déjà nul.
3. **`naScRecap` — le récap.** Redessiné le 2026-09-04 (ci-dessus). Ce qui n'a pas
   bougé : « Écrire » y mène **sans** la transition verte — rien n'a été reconnu, il n'y
   a rien à confirmer.

Retours : depuis le récap on revient à la prise de vue (c'est là qu'on ajoute une seconde
photo au même repas) ; c'est depuis la prise de vue qu'on abandonne. Retirer la dernière
vignette ramène à la prise de vue, plutôt que d'afficher un récap vide avec « Terminer ».

⚠️ **Il n'y a plus qu'UN jeu d'anneaux**, donc plus de préfixe d'identifiant ni de
`PREFIXES` : le second vivait sur l'écran de prise de vue, qui n'en porte plus (refonte
du 2026-09-04). Les identifiants sont `naArcp` / `naArcl` / `naArcg`, et `naVal<k>` ne
porte plus que le CHIFFRE — le « g » est un élément statique à côté, en plus petit. Y
remettre l'unité afficherait « 61gg ».

**Enchaînement des écrans** (maquettes d'ORIGINE — les écrans 3 et 5 ont depuis été
redessinés, voir la refonte du 2026-09-04 ci-dessus) :
1. `<input capture="environment">` → caméra native.
2. `naScAnalyse` — photo envoyée à `/api/claude` (vision), même prompt que `analyserAvecIA()`
   de `suivi.html`. En cas d'échec : « Reprendre une photo » / « Galerie » / « Saisir à la main »
   (le parcours reste utilisable hors-ligne).
3. `naScRepas` — photo dans un cadre blanc arrondi, **3 anneaux SVG** (protéines / lipides /
   glucides) affichant les **grammes restants pour CE repas**, la ligne « Restants », le détail
   dépliable du repas (ingrédients éditables, quantités, suppression) et les CTA
   « Enrichir ✦ » / « Terminer et enregistrer ». Les anneaux se recalculent à chaque
   modification (`majAnneaux()`), donc ils diminuent au fur et à mesure des ajouts.
4. `naScChoix` — « Réussir votre objectif 🚀 : » → 4 pistes : `resservir`, `ingredients`,
   `plat`, `dessert`.
5. `naScCarou` — carrousel scroll-snap de 5 cartes (titre, emoji, pastille kcal, 3 pastilles
   macro, raison). Un tap ajoute au repas et renvoie à l'écran 3.

#### 🔄 LE COMPTEUR EST CUMULÉ SUR LA JOURNÉE (2026-09-22)
Demande de Pablo : « besoins généraux de 3 000 calories, je prends le repas en
photo, le repas fait 500 calories → le graphique affiche 500/3000 ; au deuxième
repas je vois déjà le 500/3000 et j'ajoute 300, donc 800/3000 — **sans changer
en aucun point la présentation, juste le système** ».

Les anneaux comparaient le repas à la cible de SON créneau. Ils portent
désormais `prisJour()` sur `cibleJour` : le cumul de la journée sur la cible de
la journée. **Rien n'a bougé à l'écran** — mêmes anneaux, même grand chiffre,
même barre, même carte —, c'est le couple numérateur/dénominateur qui change.

⚠️ **« RESTANT » VEUT DIRE DEUX CHOSES, ET LES CONFONDRE SERAIT UN CONTRESENS.**
`restantJour()` est le dénominateur affiché ; `restant()` — le CRÉNEAU — reste ce
que lisent les suggestions d'« Enrichir » et sa marge. Les deux répondent à deux
questions différentes : « où en suis-je dans ma journée ? » pour l'affichage,
« qu'est-ce qui tient encore dans CE repas ? » pour proposer un complément.
Brancher les suggestions sur le jour ferait proposer 2 200 kcal de dessert au
petit déjeuner sous prétexte que la journée n'est pas finie.

⚠️ **Le titre de section dit « Votre journée »**, et non plus « Valeurs
nutritionnelles ». Depuis que les trois cartes portent le cumul, un titre muet se
lit comme les valeurs de l'assiette qu'on vient de photographier — or les
calories de CETTE assiette sont juste en dessous, en tête de la liste des
ingrédients. Deux nombres du même écran doivent chacun dire ce qu'ils comptent.

⚠️ **La cible du jour vient de `NattyCreneaux.cibleJour()`** quand le module est
là : lui seul ajoute le supplément d'entraînement. La formule qui vivait dans
`chargerCibles()` était l'ANCIENNE (poids × 2, tdee × 0,25/9, tdee × 0,5/4),
celle dont les trois macros ne faisaient pas le compte — tolérable en repli,
inacceptable comme dénominateur affiché.

#### `meal_type` est écrit à l'enregistrement (2026-09-22)
Le prompt de l'analyse photo demande désormais `repas` parmi quatre valeurs, avec
l'heure du repas donnée comme **indice** et non comme consigne — sans elle le
modèle classerait une omelette en petit déjeuner à 20 h ; sans l'assiette, un bol
de céréales à 11 h serait un déjeuner.
- `typeRepas()` passe par `NattyCreneaux.normType` — **la seule** table de
  correspondance. En écrire une seconde ici, c'est deux tables qui divergent au
  premier mot nouveau rendu par un modèle.
- `typePourBase(pl)` écrit le **libellé humain** (« Petit déjeuner ») : la colonne
  est lue par `assets/social.js` pour l'afficher tel quel. Repli sur l'heure, et
  `undefined` — donc NULL — si rien n'est connaissable. **Jamais « déjeuner » par
  défaut** : c'est l'erreur qu'on vient de réparer en base.
- `heureIndice()` prend `MOMENT` quand la personne a corrigé « quand l'avez-vous
  mangé ? » : l'heure de la SAISIE serait fausse précisément dans le cas que cet
  écran gère, un dîner noté le lendemain matin.

### `assets/creneaux.js` — combien de repas, lequel maintenant, et combien de macros chacun
Chargé partout où `assets/ajout.js` l'est (les 5 écrans porteurs de la nav + `www/`).
Dépend de `assets/core.js` (`Natty.jour`, `Natty.calcMac`).

#### Les quatre blocs CANONIQUES — `CANON`, `typeDe`, `typeHeure`, `normType`
Ajoutés le 2026-09-22. « Dans l'analyse des plats, il faut détecter s'il s'agit
d'un déjeuner, petit déjeuner, d'un dîner ou d'une collation » (Pablo).

⚠️ **CE VOCABULAIRE EST FIXE, ET INDÉPENDANT DU DÉCOUPAGE DE LA PERSONNE.**
`DECOUPAGES` répond à « comment SA journée est-elle découpée » — 2, 3 ou 4
créneaux ; `CANON` qualifie **une assiette**. Un bol de céréales est un petit
déjeuner même chez quelqu'un qui déclare deux repas par jour, et c'est
précisément ce qui permet au bilan de dire « vous ne prenez pas de collation » :
sans un quatrième bloc qui existe toujours, l'absence n'aurait nulle part pour
s'afficher. Un bloc absent du rythme de la personne est marqué **hors plan** —
montré, sans cible, parce qu'il n'y en a pas.

- `typeDe(m)` — le type d'un repas : `meal_type` si elle est écrite, sinon
  l'HEURE. **C'est le seul point d'entrée** ; ne jamais lire `meal_type` en
  direct (voir l'encadré rouge de §4 sur son ancien défaut).
- `typeHeure(d)` — bornes canoniques, en continu de 3 h à 3 h : matin 3→11,
  midi 11→15, collation 15→18 h 30, soir 18 h 30→27.
- `normType(v)` — ce qu'on peut trouver en base, ramené aux quatre clés, et
  **`null` sur ce qu'on ne reconnaît pas**, jamais un repli sur « déjeuner » :
  c'est exactement la valeur qui a rendu cette colonne inutilisable.
- `CANON[].illu` nomme des clés de `assets/cine.js` (`soleil`, `assiette`,
  `pomme`, `lune`) — les deux premières ont été ajoutées pour ça.

**Deux défauts qu'il corrige**, signalés par Pablo le 2026-08-09 :
- 🔴 **un plat enregistré à 12 h 03 n'était pas compté quand on rouvrait `+` à
  12 h 40.** `restant()` ne soustrayait que `totalSession()` — les plats de la
  session en cours — donc le midi repartait de sa cible PLEINE alors qu'on venait
  de manger. C'est le **créneau** qui porte le compte, pas la session : ce qui est
  déjà en base est relu (`mange(cle)`) et soustrait lui aussi ;
- **diviser la journée par le nombre de repas est faux pour presque tout le
  monde.** Quelqu'un qui saute le petit déjeuner n'a pas un tiers de ses calories
  le matin.

**Le découpage** vient de `questionnaire_alim.nb_repas` — vocabulaire réel
`1_2` / `3` / `3_collations` / `grignotage` (relevé dans `questionnaire-alim.html`,
ne pas en inventer d'autres) → 2, 3 ou 4 créneaux. ⚠️ Les bornes horaires couvrent
la journée **en continu, de 3 h à 3 h** (d'où des heures > 24) : sans continuité,
« dans quel créneau suis-je ? » n'a pas toujours de réponse et un repas de 1 h du
matin tombe dans le vide. Le créneau vient de `created_at`, **jamais** de
`meal_date` — une date sèche n'a pas d'heure (même piège que `planning.js`).

**La répartition** croise deux sources, moitié-moitié :
1. **le déclaratif** — parts de base du découpage, corrigées par `repas_sautes`
   (`petit_dej` → matin ×0,45 ; `dejeuner` → midi ×0,75 ; `souvent_repas` → les
   deux) et `snacking` (`bureau` → collation ×1,4 ; `soir` → soir ×1,12). Ce sont
   les **seuls** champs du questionnaire qui parlent de répartition dans la
   journée ; les autres parlent de goûts, ce qui ne dit rien de l'heure — les
   utiliser ici serait inventer ;
2. **le mesuré** — les repas des 28 derniers jours rangés par créneau, **macro par
   macro**. Une part unique par créneau écraserait justement l'information utile :
   on peut prendre ses glucides le midi et ses protéines le soir. En dessous de
   6 repas journalisés on s'en tient au déclaratif — trois repas ne décrivent pas
   une semaine.

> ⚠️ **Plancher à 8 % par créneau.** Sans lui, quelqu'un qui n'a jamais
> journalisé son petit déjeuner se verrait proposer une cible du matin proche de
> zéro, donc « objectif atteint » avant d'avoir mangé — l'inverse du service
> rendu. Renormalisation par macro après application du plancher.
> ⚠️ **Ne demander à `onboarding` que `poids` et `tdee`**, et prendre la première
> ligne *exploitable* (la table contient de vrais doublons). Et demander les
> quatre colonnes de macros à `meal_ingredients`, sinon `calcMac` retombe en
> silence sur la table locale (§3, `api/_nutrition.js`).

Vérifié en navigateur sur six scénarios : parts qui somment à 100 % par macro,
créneau juste à 8 h / 12 h 40 / 1 h du matin, **le plat de 12 h 03 bien soustrait
à 12 h 40 tandis que le soir reste intact**, dépassement annoncé au lieu d'un
zéro, saut du petit-déjeuner qui redistribue, habitudes qui déforment macro par
macro (protéines 62 % le soir contre 18 % le matin), et les découpages à 2 et
4 créneaux.

**Présentation — « on doit comprendre en un coup d'œil que c'est un reste ».**
- Sur le `+` : une ligne **au-dessus** des anneaux (« Il vous reste pour votre
  déjeuner ») et, en dessous, ce qui est déjà noté (« 1 plat déjà noté · 700 kcal
  comptées ») — sans quoi un reste amputé d'un plat pris une demi-heure plus tôt
  ressemble à une erreur. Au-dessus des anneaux et non dans chacun : à 92 px de
  diamètre, une quatrième ligne de texte ne se lit plus. Le module noir dit
  « kcal restantes », et « +300 kcal de trop » en ambre au-delà de la cible.
- Sur **Suivi** : le grand nombre de chaque anneau est le restant, mais le titre
  de la carte disait « Votre objectif » — on lisait donc « 25 g » comme une cible.
  Il dit maintenant « Il vous reste aujourd'hui », et chaque anneau porte le mot
  (« restant · 34 % de 176 g ») pour se lire seul.

**`repas(cle)` rend les repas du jour de ce créneau, avec leur `id`** (ajouté le 2026-08-13) :
c'est ce qui permet au guide du jour de proposer « Modifier ce repas » sur une étape cochée,
plutôt que de renvoyer chercher le plat dans l'historique. Les deux requêtes du jour demandent
donc `name` en plus de `id` — `nbDeja` n'avait besoin que de les compter, mais un second
chargement ailleurs aurait redemandé les mêmes lignes.

**Cible par repas** : `chargerCibles()` lit `onboarding` (`poids`, `tdee`) et refait le calcul
de `calcMacros()`, puis divise par le nombre de repas par jour issu de
`questionnaire_alim.nb_repas` (libellé → entier via `REPAS_PAR_JOUR`). Fallback 2000 kcal /
30-50-20 si l'onboarding n'est pas exploitable. **Ne jamais demander `nb_repas` ni les macros
à `onboarding` : ces colonnes n'existent pas** (voir §4).

**Les macros sont ÉCRITES, pas redevinées** (août 2026 — c'était le défaut le plus visible :
du saucisson comptait pour **0 protéine et 0 kcal**).
- L'analyse photo ne rend plus un total de plat mais, **par ingrédient, ses valeurs pour 100 g**.
  Trois raisons : un total demandé à part peut contredire la somme de ses parties ; « pour
  100 g » est une donnée de table que le modèle connaît, alors qu'un total dépend en plus d'une
  estimation de quantité ; et surtout **corriger une quantité à la main recalcule tout**.
- `macroDe()` tranche entre trois sources, dans l'ordre : macros d'une suggestion IA →
  `pour100` **si elle est crédible** → table de `core.js`.
- ⚠️ **`credible()` a une tolérance ASYMÉTRIQUE.** La règle 4/4/9 surestime systématiquement les
  aliments riches en fibres (comptées comme glucides, mais ~2 kcal/g). Mesuré sur le vrai
  modèle : un citron rendu à 29 kcal / 1,1 p / 9 g calcule 43 kcal — juste, et pourtant rejeté
  par une tolérance symétrique. On tolère donc largement le dépassement (fibres, alcool) et on
  reste sévère dans l'autre sens, où des kcal plus hautes que ce que les macros expliquent
  signalent une invention. En dessous de 20 kcal/100 g, l'écart relatif ne veut plus rien dire.
- À l'INSERT, `meal_ingredients` reçoit `calories`, `proteins_g`, `carbs_g`, `fats_g`
  (colonnes **vérifiées présentes** en base) — repli sans elles si l'instance ne les a pas.
- Un aliment que ni l'analyse ni la table ne savent chiffrer prend un **liseré ambre et un
  « ? »** : il compte pour zéro, et un total silencieusement faux est pire qu'un manque visible.
  Renommer suffit presque toujours ; les valeurs héritées de l'ancien nom sont alors jetées,
  mais **seulement si le nom a vraiment changé** (comparé sans accent ni casse, pour qu'une
  faute de frappe ne coûte rien).

**Après « Terminer », trois temps, dans cet ordre** : « Repas enregistré » (1,1 s) → analyse
critique → suggestion du prochain repas → **et seulement ensuite** le choix de publication.
> ⚠️ Le choix s'affichait au bout de **900 ms** alors que l'analyse demande une dizaine de
> secondes : on appuyait sur « Garder pour moi », l'écran se fermait, et l'analyse — calculée
> et payée — n'était jamais vue. C'est ce que Pablo a constaté (« il n'y a pas l'analyse
> critique du plat »). Le choix arrive quand même si l'analyse échoue : une panne d'IA ne doit
> pas bloquer la publication.

⚠️ **Le cadre photo n'existe plus** (refonte du 2026-09-04) : le viseur est plein écran en
`object-fit:cover`, et c'est `camCapturer()` qui garantit désormais que la photo analysée est
celle qu'on a cadrée, en recadrant la capture sur la fenêtre visible. La règle, elle, n'a pas
changé — **ce qui est analysé doit être ce qui a été vu** — et les deux encadrés qui suivent
disent pourquoi elle a été payée deux fois. Ils décrivent l'ancien cadre 3/4 :

⚠️ **Le cadre photo était en `object-fit:contain`, en portrait.** En `cover` dans un cadre 4/3, un
cliché de téléphone (3/4) était rogné des deux tiers : on cadrait son assiette sur une vue
tronquée, et la photo réellement analysée ne ressemblait pas à ce qu'on avait vu.

> ⚠️⚠️ **ET IL ÉTAIT DÉCLARÉ 3/4 SANS L'ÊTRE** (corrigé le 2026-08-05, sur photo de Pablo).
> Mesuré à 390×844 : **346 × 207 px, rapport 1,67**. `aspect-ratio:3/4` donnait une hauteur
> préférée de 461 px, le contenu de l'écran dépassait donc la fenêtre, et le cadre étant le
> seul élément vraiment compressible, c'est lui qui absorbait tout le manque
> (`flex-shrink` vaut 1 par défaut). **Un `aspect-ratio` ne survit pas à une compression
> flex** : la largeur restait étirée à 100 %, la hauteur tombait, le rapport partait à
> l'envers. Une photo de téléphone en `contain` s'affichait alors en bande de 152 px entre
> deux bandes noires de 95 px.
> La correction inverse la logique : un conteneur `flex:1` prend la place restante, le cadre
> s'y inscrit en `height:100%` + `aspect-ratio`, donc c'est la **largeur** qui se déduit de la
> hauteur. Mesuré après : **306 × 408 px, rapport 0,75 exact, centré, zéro bande** — quatre
> fois la surface de photo visible. Un `min-height` sert de plancher sur petit écran
> (375×667) : mieux vaut laisser l'écran défiler de quelques pixels que réduire la photo à un
> timbre-poste.
> Le titre est passé à une ligne (25 px au lieu de 38, vérifié du « premier » au « dixième »
> repas) : à deux lignes il mangeait 81 px pris directement sur le cadre.

**Suggestions** : `optionsIA()` interroge `/api/claude` (texte seul) ; `optionsLocales()` les
compose depuis la table nutritionnelle de `core.js`. Une suggestion dont les macros sont nulles
(ingrédient non reconnu) est écartée et remplacée par des options locales, sinon elle ne ferait
bouger ni les anneaux ni le suivi une fois enregistrée. `classer()` trie par adéquation au
restant, en pénalisant ce qui dépasse nettement. « Me resservir » n'appelle pas l'IA : c'est
l'assiette courante en ½ / 1 / 1½ portion.

**Après « Terminer » — le bilan, puis le choix de publier.** Le plat est enregistré, PUIS un
écran de bilan s'ouvre : coche animée, analyse critique du repas (ce qui va / à surveiller /
conseils) et **suggestion du prochain repas de la journée**, calculée sur ce qu'il reste du jour,
les conseils de la semaine et le garde-manger — un seul appel à `/api/claude`, les deux découlant
du même état.
- ⚠️ **`partage: false` à l'INSERT** : avant, tout plat enregistré partait dans le fil sans que
  personne ne l'ait demandé. Le choix se fait à la fin du bilan — « Poster dans le fil » ou
  « Garder pour moi » — et le retour depuis cet écran vaut « garder », l'état déjà écrit.
- L'analyse est rangée sous **la même clé que `suivi.html`** (`natty_analyse_plat_<id>` +
  `meals.analyse_json`) : rouvrir le plat depuis l'historique affiche ce texte-là, sans le
  régénérer ni en produire un autre.
- `natty:repas-ajoute` est émis **dès l'écriture**, pas à la fermeture : l'anneau de Suivi doit
  descendre tout de suite, pas quand l'utilisateur a fini de lire.
- Si `meals.partage` n'existe pas sur l'instance, l'INSERT entier serait refusé : un repli
  réenregistre sans la colonne et on cesse de l'envoyer.

**Enregistrement** : rien n'est écrit avant « Terminer ». Chaque plat de la session devient une
ligne `meals` + ses `meal_ingredients` (la photo Cloudinary va sur le premier). L'échec de
l'upload photo n'empêche pas l'enregistrement. À la fin, l'événement `natty:repas-ajoute` est
émis : `suivi.html` l'écoute pour rafraîchir macros et historique sans recharger la page.

**Chaque ligne d'ingrédient porte son UNITÉ** (2026-08-13, demande de Pablo) : un menu `g / ml /
pièce` remplace le « g » figé, et le défaut se déduit du nom dès qu'on le tape — voir
`assets/unites.js` ci-dessus. Le module est **facultatif** : sans lui, `DISPO` vaut `false` et la
ligne redevient exactement ce qu'elle était, en grammes. (C'est le défaut qu'avait `suivi.html`
avec `assets/reco.js` — une dépendance supposée présente, et une génération impossible pendant
des semaines.)
- ⚠️ La détection ne s'applique que si l'utilisateur n'a pas fixé la quantité lui-même
  (`ing.manuel`) : sans ce drapeau, taper « banane » après avoir saisi 200 g ramenait la ligne à
  une pièce et effaçait sa mesure.
- ⚠️ `qty.step` suit l'unité (`0.5` pour une pièce) **aux deux endroits** qui changent d'unité :
  laissé à `1`, le champ refusait « 1,5 » — donc une demi-portion impossible à saisir alors
  qu'elle se calcule sans problème.

> 🔴 ⚠️ **« + Ajouter un ingrédient » LEVAIT UNE EXCEPTION tant qu'aucune photo n'avait été
> prise** (corrigé le 2026-08-13, trouvé en navigateur). L'overlay s'ouvre sur l'écran du repas
> AVANT toute photo, donc `S.plats` est vide : `S.plats[S.cur]` valait `undefined` et le clic
> mourait sur `pl.ingredients`. Rien ne s'affichait, rien ne le disait — **la saisie à la main
> était donc inaccessible** sauf en passant par le repli « Saisir le plat à la main » d'un
> échec d'analyse. `ajouterLigne()` crée maintenant le plat au premier ingrédient, comme
> `saisieManuelle()`. Invisible à `node --check`, invisible à la lecture.

**L'analyse photo reconnaît les compléments** (même passe) : le prompt nomme whey, isolat,
caséine, gainer, protéine végétale, créatine, BCAA, barres et boissons protéinées, et donne les
doses courantes. Sans cette consigne le modèle rendait « boisson » ou « verre de lait » — donc
8 g de protéines au lieu de 24, et un anneau qui ne bouge pas alors que la personne vient de
prendre l'apport le plus concentré de sa journée. Une dose de whey figure aussi dans les
suggestions locales (`FB.ingredients`) : c'est le chemin le plus court pour combler un reste de
protéines.

### `assets/recette.js` — préparation détaillée et cinématique « Suivre la recette »
Chargé par `repas.html` (+ `www/`). Trois entrées : `fiche(recette)` (HTML des étapes),
`monter(el, recette)`, `suivre(recette)` (cinématique plein écran). Plus `galerie()`, la planche
de contrôle des 16 gestes — utile pour vérifier une animation sans dérouler une recette.

**Une animation par ACTION, l'aliment en slot** (idée de Pablo, 2026-08-04). La bibliothèque est
indexée par geste — `couper`, `saisir`, `bouillir`, `mijoter`, `enfourner`, `melanger`,
`fouetter`, `mixer`, `assaisonner`, `huiler`, `rincer`, `peser`, `refrigerer`, `reposer`,
`attendre`, `dresser` — et chaque scène réserve un emplacement où l'on dépose l'aliment de
l'étape (l'emoji de l'ingrédient, déjà présent dans les recettes). **Conséquence : une
génération de recettes n'a rien à dessiner, elle ne fait que piocher la bonne action.** L'IA ne
renvoie donc jamais de SVG, seulement une clé ; une clé inconnue retombe sur `melanger`, et
`ALIAS` rattrape les synonymes (`poele`→`saisir`, `four`→`enfourner`…).

**Le thermostat n'est jamais demandé à l'IA** : `libTemp()` le calcule (÷ 30) et écrit
« 200 °C · th. 6-7 » quand la valeur tombe entre deux crans — arrondir au plus proche donnait
« th. 7 », soit 210 °C.

**Marche sur l'ANCIEN format de recette.** `normaliser()` déduit action, durée, température, feu
et quantités d'une étape écrite en texte libre (`{em, t, tip}`), parce que les recettes en cache
dans `conseils_json` sont à l'ancien schéma et que la génération n'a lieu qu'une fois par
semaine. Trois pièges rencontrés, tous vérifiés en navigateur :
- ⚠️ **`fill="currentColor"` obligatoire sur l'aliment** : le `<svg>` parent impose
  `fill="none"`, et un glyphe sans remplissage est purement invisible — tous les ustensiles
  s'affichaient, aucun aliment.
- ⚠️ **Jamais de classe de caractères contenant des emojis** : `[🍳🍽️…]` contient des
  demi-surrogates isolés (U+D83C traîne seul) et fait correspondre **tous** les emojis de la
  plage. Le test « est-ce un ustensile ? » se fait par `indexOf` sur une liste.
- ⚠️ **Tous les plans sortent, pas seulement le premier** : avec `querySelector`, deux taps
  rapprochés laissaient un plan orphelin sous le nouveau et désynchronisaient l'étape affichée
  du compteur (4 plans empilés après 3 clics rapides) — le chevauchement déjà connu de
  `narration.html`.

L'aliment **s'hérite** d'une étape à la suivante (« Enfourne 18 min » ne nomme rien, mais c'est
ce qu'on vient de préparer qui part au four), sauf après `huiler` et `assaisonner` : sinon une
olive finissait au four à la place du poulet.

#### La mémoire, la photo et les XP (2026-08-15)
La cinématique a désormais **trois temps** — `phase` vaut `'etapes'`, `'photo'` ou `'bravo'` —,
parce qu'`idx` seul ne suffisait plus à dire ce que le bouton du bas doit faire. D'où
`suivant()` plutôt qu'un `aller(idx+1)` en dur sur le clic.

**On reprend où l'on s'était arrêté.** Une recette se cuisine en vingt minutes, pendant
lesquelles le téléphone se verrouille et sonne. Sans mémoire, revenir voulait dire refaire
défiler huit écrans pour retrouver le poulet déjà au four. L'étape atteinte est écrite **à
chaque `aller()`**, jamais à la fermeture — une app tuée par le système ne passe par aucun
`fermer()`. `suivre()` y reprend, un badge « ↩ Vous vous étiez arrêté ici » le dit (sans lui,
ouvrir à l'étape 4 ressemble à un bug), et le bouton ‹ reste là pour revoir l'avant.
- ⚠️ **La reprise n'a lieu que si `total` correspond.** Une recette régénérée depuis n'a plus
  le même nombre d'étapes : reprendre à l'index 6 d'une recette qui n'en a plus que 4
  afficherait n'importe quoi. `progres()` rend alors `null`.

**RIEN NE VALIDE SANS PHOTO.** Le dernier écran ne dit plus « Bon appétit » : il réclame le
plat en photo. C'est ce qui sépare « j'ai fait défiler les étapes » de « j'ai cuisiné » — un
compteur qu'on peut avancer sans cuisiner ne compte rien. Photo posée → « Valider ma
recette ✓ » → félicitation (coche verte tracée en deux temps, comme `.vok` d'`assets/planning.js`)
et **+50 XP** (`XP_RECETTE`), avec le total courant en dessous.
- ⚠️ **`inpCam.click()` est SYNCHRONE dans le geste**, comme partout ailleurs dans ce dépôt :
  un `await` ou un `setTimeout` avant, et iOS n'ouvre plus la caméra. Les boutons secondaires
  du plan passent par une **délégation** posée sur `.nr-c-stage` — le plan est reconstruit à
  chaque changement, rebrancher à chaque rendu aurait fini par perdre le geste.
- ⚠️ **`i.value = ''` dans le `change` de l'input** : reprendre DEUX fois la même photo
  n'émettrait sinon qu'un seul événement (même fichier, même valeur), et le second tap sur
  « Reprendre la photo » n'aurait aucun effet visible.
- ⚠️ **`poserPhoto()` doit appeler `majBarre()`**, et il ne le faisait pas : le plan se
  repeignait avec la photo pendant que le bouton du bas continuait d'annoncer « 📸 Prendre la
  photo ». Le tap validait quand même — donc un bouton qui mentait sur ce qu'il allait faire.
  Attrapé au banc, invisible à `node --check`.
- ⚠️ **Le compteur d'XP a un filet.** Il monte en `requestAnimationFrame`, mais une page qui ne
  peint pas (app en arrière-plan, onglet caché) n'en reçoit **aucune** : le chiffre restait
  bloqué sur « +0 XP », c'est-à-dire qu'il annonçait le contraire de ce qui venait d'être
  gagné. Un `setTimeout` de 1 s pose la valeur finale quoi qu'il arrive — même précaution que
  la classe `on` de `Natty.confirmer`.
- **Une seule ligne par recette et par semaine** : revalider le lendemain ne double pas les XP,
  mais la même recette refaite la semaine suivante compte à nouveau. Rouverte une fois validée,
  la cinématique se rejoue depuis le début et l'écran de fin dit « Déjà validée ✓ ».

**Où ça vit.** Tout en `localStorage`, **donc par appareil** — ce module n'a aucune dépendance
(ni core.js, ni réseau) et s'invite sur des pages qui ne parlent pas toutes à Supabase.
L'étape d'une cuisson n'a de sens que sur le téléphone posé à côté de la casserole ; la
**validation**, elle, gagnerait à suivre l'utilisateur, et c'est le seul manque de ce chantier
(§8). Clés : `natty_recette_etape_<uid>_<id>` et `natty_recettes_faites_<uid>`.
- ⚠️ **`identifiant(r)` est la clé partagée** avec `assets/planning.js` et `repas.html` : la
  `cle` du catalogue quand elle existe, sinon le nom normalisé — **sans accent NI ligature**,
  parce que `normalize('NFD')` ne décompose pas `œ` (le défaut qui a fait qu'aucun œuf n'était
  reconnu dans toute l'app, §7). Comparer des noms plutôt que cette clé ferait diverger la
  coche de la validation à la première majuscule.
- ⚠️ **Le lundi vient de `NattyPlanning.lundi()` quand il est chargé**, repli local identique
  sinon : deux calculs de semaine qui divergent, c'est une recette validée qui disparaît de la
  carte (le défaut déjà payé entre `suivi.html` et `assets/liste.js`).

#### 🔴 La validation n'est plus la porte d'entrée (2026-08-19)
Signalé par Pablo : « quand je clique sur les recettes il me demande de la valider alors que je
l'ai pas encore réalisée », puis « quand j'entends le refaire c'est pouvoir ressuivre les étapes
1 à 1 ». Deux défauts distincts, et le premier était structurel.

**1. `realiser()` ouvrait sur l'écran photo.** Un repas placé dans la semaine **sans étapes**
arrivait droit sur « Photographiez votre plat pour valider ce repas ». Et ce n'est pas un cas de
bord : la planification place **3 plats macro pour 2 recettes**, et `NattyPlanning.ajouter()`
range `src: r.src || null` — donc **tout plat ajouté à la main depuis « Découvrir » n'a pas
d'étapes non plus**. On ouvrait un repas pour le préparer, l'app demandait de certifier qu'il
l'était.
La cinématique a donc un quatrième temps, **`phase === 'intro'`** : nom du plat, ce qu'il
contient, le nombre d'étapes s'il y en a, et **un bouton qui dit lequel des deux gestes suit** —
« Commencer les étapes → » ou « Je l'ai préparé ✓ ». La validation est désormais **toujours un
second geste**, jamais l'écran d'accueil de quoi que ce soit.
> ⚠️ **`refRecette()` de `repas.html` devait grossir avec.** Elle ne rendait que `{cle, nom}` —
> assez pour IDENTIFIER un plat macro (c'est ce que lit `assets/planning.js` pour cocher sa
> case), pas pour l'AFFICHER. L'écran d'accueil aurait été un titre seul au milieu du vide,
> d'où `em`, `pourquoi` et `ingredients` (traduits de `{em,nm,qt}` vers `{em,nom,qte}`).
> ⚠️ **Sans étape, `aller(0)` tombe sur `idx === etapes.length`, donc sur l'écran photo.** Une
> seule ligne couvre les deux cas dans `suivant()`, plutôt qu'un test qui pourrait diverger du
> libellé du bouton — c'est exactement comme ça qu'un bouton finit par mentir (le défaut
> « 📸 Prendre la photo » de 2026-08-15).

**2. « Refaire » veut dire re-suivre les étapes une à une**, pas revalider. Trois manques :
- l'écran photo et la félicitation étaient des **culs-de-sac** — on ne pouvait plus redérouler
  la recette. Ils portent maintenant **« ↻ Refaire les étapes »** (`data-nr="revoir"` → `aller(0)`),
  masqué quand il n'y a aucune étape : un bouton visible et inerte est pire qu'un bouton absent ;
- revenir de l'étape 8 à la 2 demandait **six taps**, et rien ne disait que c'était possible. Le
  compteur de la barre du haut est devenu un **bouton** qui ouvre **le sommaire** : toutes les
  étapes, celle du moment mise en avant, les faites cochées, « ↻ Recommencer » et « Valider avec
  une photo ». Un seul geste vers n'importe quel point de la recette — on cuisine en levant les
  yeux de la casserole ;
- `suivre(r, {recommencer:true})` repart de l'étape 1 en oubliant la reprise.
> ⚠️ **LA REPRISE PASSE AVANT « REFAIRE » DANS `libelleCta()`, ET CE N'EST PAS COSMÉTIQUE.**
> Testée après, une recette validée puis relancée et quittée en route annonçait « Refaire la
> recette » — donc « on repart de l'étape 1 » — pendant que `suivre()` reprenait à l'étape 6.
> Vérifié au banc sur les quatre états : Démarrer · Revoir les étapes · Refaire la recette ·
> **Reprendre · étape 3/4**.
> ⚠️ Le sommaire est posé sur **`#nrCine`**, pas dans `.nr-c-stage` : il doit couvrir AUSSI la
> barre du bas, sinon on tape « Étape suivante » derrière lui. Et `aller()` le referme lui-même
> — trois chemins y mènent, un seul endroit doit le fermer.
> ⚠️ **Piège de banc** : mesurer `.nr-t` juste après un changement de plan lit le plan
> **sortant** (360 ms d'animation) — et le panneau paraît translucide si la capture tombe
> pendant `nrSumUp`. Lire le **dernier** `.nr-plan`, et recapturer.

**`realiser(repas)` — valider sans avoir d'étapes à suivre** (2026-08-15). Seconde entrée de la
cinématique, qui ouvrait **directement** l'écran photo (voir l'encadré ci-dessus : elle ouvre
maintenant l'intro).
> ⚠️ **Sans elle, trois repas de la semaine sur cinq étaient hors d'atteinte.** La
> planification place 3 plats macro pour 2 recettes, et un plat macro n'a pas d'étapes :
> `suivre()` rend `false` et rend la main. On pouvait donc les regarder, pas les faire — ni
> les valider, ni gagner d'XP, ni les cocher dans le calendrier.
> Le contrat est le **même** : rien ne compte sans photo. Ce qui change tient en trois
> détails, et chacun corrige un contresens : le titre dit « Vous l'avez préparé ? » et non
> « C'est prêt 🎉 » (on ne vient de suivre aucune étape), le bouton dit « Valider ce repas »
> et non « ma recette », et **`‹` est masqué** — il n'y a rien derrière lui, et un bouton
> visible et inerte est pire qu'un bouton absent.

**La photo n'est pas envoyée**, et c'est assumé : elle sert de preuve à soi-même et
d'illustration. Le bouton **« Noter ce repas dans mon suivi »** de l'écran de félicitation la
repasse à `assets/ajout.js` — qui accepte désormais `start({file, nom})` et saute la prise de
vue. Sans ce chemin, le pont aurait redemandé de photographier une assiette déjà
photographiée, donc personne ne l'aurait emprunté. L'événement `natty:recette-validee` porte
`{recette, id, xp, xpTotal, nb, photo}`.

### `assets/prechauffe.js` — l'attente entre le guide et la première étape
Écran plein (`#npchauffe`, tout préfixé `npc-`) chargé **en synchrone dans le `<head>`** de
`repas.html` (+ `www/`), comme `theme.js` et `zoom.js`. `ouvrir({sous})` / `fermer()` /
`ouverte()`. **Aucune dépendance** : ni core.js, ni réseau, ni image.

**Ce qu'il corrige.** « Suivre la recette » du guide du jour envoie sur
`repas.html?plat=…&preparer=1`. Entre les deux il y a une **navigation** : la cinématique du
guide se termine, l'écran Repas se compose d'un coup avec ses recettes, son calendrier et ses
panneaux, puis la préparation s'ouvre par-dessus. Trois images sans rapport en moins d'une
seconde — « pas fluide, voire pas du tout » (Pablo, 2026-08-16).

**Cinq scènes SVG qui alternent** (~1,2 s chacune, en boucle) : préchauffage du four, aiguisage
des couteaux, les ingrédients sortent, la poêle chauffe, réglage du minuteur. Un rond qui tourne
dit « attends » et rien d'autre ; celles-ci disent ce qu'on est en train de faire, donc l'attente
appartient à la recette au lieu de s'y ajouter. Même vocabulaire graphique
qu'`assets/recette.js` (boîte de 64, trait `currentColor` de 2,4, bouts arrondis) — les deux se
suivent à l'écran, ils doivent se ressembler. Les seize gestes de `recette.js` ne sont **pas**
réutilisés : ils dessinent une action sur un aliment, pas une cuisine qui se prépare.

> ⚠️⚠️ **Z-INDEX 12500, AU-DESSUS DE LA CINÉMATIQUE** (`#nrCine`, 12000) — c'est tout le
> mécanisme. La préparation se monte **dessous** pendant que l'écran de chargement est encore
> là, puis celui-ci s'efface et découvre l'étape 1 déjà en place. À 11500 — la première valeur
> essayée — c'était l'inverse : la cinématique surgissait par-dessus l'écran de chargement,
> exactement l'à-coup qu'on venait supprimer. **Mesuré au banc**, invisible à la lecture.
> Reste sous les plein écran de `planning.js` (99990) et de sa fiche (100000).

- ⚠️ **Il s'ouvre en tête de `<body>`**, avant la première ligne de l'écran Repas : c'est ce qui
  fait qu'on ne voit jamais le hero, le calendrier et les panneaux se composer.
- ⚠️ **Un minimum de 1,5 s** : en dessous il clignote au lieu d'informer. Et un **filet de 9 s**,
  parce que rien ne doit pouvoir laisser un plein écran définitif — `preparerSiDemande()` ferme
  dans un `finally`, et le `finally` du chargement de la page ferme aussi (le chemin `?id=` rend
  la main plus haut, et le `catch` ne passe jamais par `preparerSiDemande`).
- ⚠️ **Aucune donnée ne se lit ici et rien ne dépend d'une animation pour son état final** : sur
  une page qui ne peint pas, une animation CSS reste à sa première image (§7). Les scènes sont
  donc **complètes à l'arrêt** — ce qui bouge s'ajoute à un dessin déjà lisible — et la fermeture
  est pilotée par un minuteur, jamais par la fin d'une animation. Même précaution que
  `Natty.confirmer` pour la classe `on` (rAF **et** `setTimeout`).
- Couleurs par les jetons `--nt-*` d'`assets/theme.js`. Vérifié dans les deux thèmes : fond
  `#0e0e11` / trait `#f4f4f7` en sombre, `#fff` / `#101014` en clair.

### `assets/liste.js` — liste de courses : cocher, masquer, copier
Chargé par `coaching.html` (+ `www/`). `monter(el, items, opts)` où `opts.cle` est la clé
localStorage — **fournie par l'appelant** parce que `coaching.html` avait déjà sa clé
hebdomadaire remplie de cases cochées.

Deux gestes qui manquaient : **masquer les articles déjà pris** (une liste de 20 lignes dont 15
barrées ne se lit plus) et **copier**. Les deux se tiennent : le bouton copie ce qui est
**affiché**, donc masquer puis copier donne « ce qu'il reste à acheter » sans troisième réglage —
et le libellé du bouton l'annonce (« Copier les 3 restants »).

`navigator.clipboard` exige un contexte sécurisé ; le repli `textarea` + `execCommand` couvre le
reste. ⚠️ **Un clic simulé en JS ne copie rien** (pas d'activation utilisateur) : tester la copie
avec un vrai clic souris, sinon on conclut à tort à un bug.

> **Envoi par email abandonné (2026-08-04, décision de Pablo).** Ces deux modules remplacent le
> projet d'envoyer courses et recettes par mail : ça dépendait d'une clé Resend et d'un domaine
> vérifié, pour un résultat que l'utilisateur ne contrôlait pas. Le type
> `courses_et_recettes` d'`api/send-email.js` n'est **appelé par aucun écran** — code mort à
> retirer un jour ; les autres types (récap admin, notification de message) servent toujours.

**Les aliments ajoutés à la main** (août 2026) : `extras(userId)`, `contientExtra`,
`basculerExtra` — les « aliments à privilégier » d'une macro qu'on touche pour les mettre dans
ses courses. Ils vivent **à côté** de la liste calculée, en `localStorage` et par semaine :
`liste_courses_json` est DÉRIVÉE des recettes côté serveur, donc y réinjecter des ajouts
manuels les ferait écraser à la génération suivante, et personne ne comprendrait pourquoi sa
liste a maigri.
- ⚠️ **La clé est partagée avec `suivi.html`**, au caractère près
  (`natty_courses_extra_<uid>_<lundi>`, éléments `{nom, emoji}`). C'est tout l'intérêt : on
  touche un aliment dans le détail d'une macro, on le retrouve dans sa liste de courses. Deux
  clés auraient donné deux listes, et le geste n'aurait mené nulle part.
- ⚠️ **Et les deux écrans ne calculent pas le même lundi.** `getLundiSemaine()` de `suivi.html`
  finit par `toISOString()`, donc en **UTC** : un lundi entre 00 h et 02 h à Paris, il rend le
  **dimanche** — même piège que `semaine` côté serveur. Non corrigeable là-bas (session
  parallèle), alors `liste.js` lit l'**union** des deux clés possibles et réécrit dans la locale
  en effaçant l'autre : la divergence se répare au premier geste, au lieu de faire disparaître
  un aliment ajouté la nuit du dimanche au lundi.

### `coaching.html` — les séances, les aliments à privilégier, et où ils mènent
**Panneau « Mes séances »** (`#seaWrap`, section « Entraînement », juste après le calendrier
des rendez-vous) : la semaine d'entraînement en sept cases, et l'entrée du calendrier complet.
Le rendu appartient à `assets/seance.js` ; cet écran ne fournit que l'hôte.
> ⚠️ **Sa place ici n'est pas décorative.** Sans lui, la seule porte d'entrée du journal
> serait le bilan du soir — donc rien avant 21 h, alors qu'on note une séance en sortant de la
> salle. `suivi.html` aurait été plus naturel encore, mais une session parallèle y travaillait
> (voir la note de commit) : à rediscuter avec Pablo si Coaching se révèle trop loin.
- Monté **sans `await`** et hors du `Promise.all` de l'init : il lit d'abord le `localStorage`,
  donc il se peint tout de suite, et sa requête n'a aucune raison de retarder le rendez-vous
  ou la liste de courses.

#### Les aliments à privilégier, et où ils mènent
Rangée qui défile au-dessus de la liste de courses, alimentée par
`NattyReco.alimentsSemaine()` → `conseils_json.plats_macro[].aliments` : **la même génération**
que les conseils, donc aucun appel IA de plus. Un tap l'ajoute à la liste juste en dessous
(`NattyListe.basculerExtra`), et `peindreCourses()` remonte la liste **sans requête** — recharger
la base pour un geste local ferait clignoter la liste et perdrait les cases cochées.
- Une rangée horizontale, pas une grille : ils sont 12 à 18, et empilés ils repousseraient la
  liste de courses — le seul contenu qu'on vient vraiment chercher ici — hors de vue. Vérifié à
  375 px : rangée de 66 px, 1383 px de contenu qui défile **en interne**, la page elle-même ne
  défile pas horizontalement.
- **Une seule liste, pas deux** : on fait ses courses une fois. Un ajout déjà présent dans une
  recette n'est pas répété, et un aliment servant deux macros n'apparaît qu'une fois.
- ⚠️ **Plus de sortie anticipée quand la semaine n'a pas de recettes.** `loadCourses()` affichait
  l'invitation à générer et rendait la main : les ajouts manuels n'étaient alors visibles nulle
  part et le « + » ne menait à rien. `peindreCourses()` tranche sur la liste **réelle** —
  recettes plus ajouts — et ne montre l'invitation que si les deux sont vides. Même correctif que
  dans l'overlay de `suivi.html`.
- Section entière masquée (titre compris) s'il n'y a aucun aliment : un en-tête au-dessus du vide
  laisse croire qu'un contenu n'a pas chargé.

### `assets/planning.js` — la planification de la semaine
Séquence plein écran **noire**, une fois par semaine, à la première ouverture de l'app :
« Bonjour Prénom » → « Planifions ensemble votre semaine » → deux questions → placement →
calendrier → proposition de livraison → validation. Ensuite le calendrier vit dans
« Ma semaine », en haut de `repas.html`. Chargé par `menu.html`/`www/index.html` (le
déclencheur) et par `repas.html` (le panneau). Dépend d'`assets/core.js` ; utilise
`assets/generation.js` s'il est là.

**Un module, pas une page** — la proposition arrive **cinq secondes** après l'arrivée dans
l'app, par-dessus l'écran courant. Une page aurait volé la navigation à quelqu'un qui venait
faire autre chose. Même parti pris qu'`assets/ajout.js` et `assets/generation.js`.

**Le déclencheur ne s'arme que sur l'écran d'arrivée** (`menu.html`) : c'est le seul endroit où
« à la première ouverture de la semaine » veut dire quelque chose. Il se tait tout seul si la
semaine est déjà planifiée, si elle a été ignorée (`natty_plan_vu_<uid>` = le lundi courant),
si une génération occupe déjà le plein écran, ou si un plat est en cours d'ajout — deux plein
écran l'un sur l'autre ne se discutent pas.

**Ce qui est calculé ici, et ce qui ne l'est pas.**
- Le **placement** est déterministe et local : les repas des 28 derniers jours sont rangés en
  21 cases (7 jours × 3 créneaux), chaque case comparée à la cible du créneau. Le repas
  « protéines » va là où il manque le plus de protéines. Aucune IA, donc aucune latence et un
  résultat explicable ligne à ligne.
  - ⚠️ Le créneau vient de `created_at` (horodaté), **jamais** de `meal_date` (une date sèche
    n'a pas d'heure, donc pas de créneau, et tout le calcul tombe).
  - ⚠️ Une case **jamais renseignée** n'est pas une case sans manque, c'est une case sans
    information. La compter 0 exclurait d'office les créneaux que l'utilisateur ne journalise
    pas — souvent ceux qu'il expédie. Elle vaut `0,55`.
  - Une case porte la **moyenne** par repas, pas le cumul : quatre lundis midis enregistrés ne
    doivent pas passer pour un excédent.
- **Ce module n'appelle plus l'IA du tout** (août 2026, demande de Pablo : « la génération
  doit être unique »). Les **3 plats macro** ET les **2 recettes** sortent de la génération de
  la semaine, lues dans `profil_conseils.conseils_json` (`plats_macro` et `recettes`). Un trio
  de repli local reste, pour les lignes générées avant ce changement.
  > ⚠️ Avant, la planification faisait un **second** appel à `/api/claude` : deux factures pour
  > une semaine, ~10 s d'attente de plus, et deux avis qui pouvaient se contredire — les
  > conseils disant une chose, les plats placés en illustrant une autre. Ils sont désormais
  > demandés dans le MÊME appel, ce qui est aussi la seule façon qu'un plat « protéines »
  > découle vraiment du conseil protéines écrit le même jour.

**Total : 5 repas sur 21**, et c'est ce que dit le compteur.

⚠️ **Dépendance, et ORDRE.** Sans la génération de la semaine il n'y a ni recettes ni plats à
placer. Si elle manque : on la fait faire d'abord (`NattyGeneration.lancer()`, son propre plein
écran ~85 s), on la stocke, et **seulement ensuite** l'animation de planification commence.
Avant, elle était lancée *pendant* cette animation, qu'il fallait masquer puis rallumer — deux
attentes empilées dont une qui mentait sur ce qui se passait. Si la génération n'aboutit pas, la
séquence le dit (`scEchecGeneration`) plutôt que de placer trois plats de repli en les faisant
passer pour personnalisés.

**La mise en scène de la planification dure 3,6 s**, plus les quelques centaines de
millisecondes du calcul. Elle durait 15 s quand il y avait un appel à l'IA ici : garder ce
compte à rebours maintenant serait une attente inventée, et ça se voit.

**Persistance** : table `planning_semaine` (`natty_planning.sql`, §4). Tant qu'elle n'existe
pas le plan vit dans le `localStorage` de l'appareil — et l'écran **le dit** plutôt que de
laisser croire à une synchronisation qui n'a pas lieu. Le plan est enregistré **avant**
d'afficher le calendrier : « Commander » quitte l'app, et un plan composé puis perdu dans ce
trajet serait le pire des deux mondes.

**Pièges retenus de `narration.html`, et deux trouvés ici** (tout vérifié en navigateur) :
- Bouton d'action **toujours** dans la barre fixe `#nplCta`, jamais dans le plan animé : dans
  le plan, l'animation de sortie l'emporte et il disparaît sous le doigt.
- Auto-avance sur les scènes **sans** bouton ; une scène à bouton attend le clic.
- ⚠️ **`animation` est une propriété unique.** La règle `.respire` (plus tardive) écrasait
  `.trace` au lieu de s'y ajouter : le trait restait à `stroke-dashoffset:520`, donc
  **invisible**. Le disque du soleil, le bord de l'assiette et la vapeur de la cloche n'ont
  jamais été dessinés jusqu'à ce qu'on les déclare ensemble.
- ⚠️ **Pas d'`aspect-ratio:1/1` sur une case de calendrier.** Une case carrée fait ici ~124 px
  de large : sept rangées poussaient « 5 repas planifiés sur 21 » — la phrase qui donne son
  sens à l'écran — à deux écrans de défilement. Hauteur fixe (55 px dans la séquence, 54 px
  dans le panneau clair), mesurée à l'écran.
- Une photo qui n'arrive pas laisse l'icône cassée du navigateur **au milieu du calendrier** :
  `vignette()`/`brancherVignettes()` reposent l'emoji à la place. Le test `complete &&
  !naturalWidth` couvre l'échec survenu **avant** qu'on écoute l'événement `error`.

**Deux chemins pour régler la semaine**, tous deux dessinés par Pablo : les trois
interrupteurs globaux (« Valider »), ou **jour par jour** (`scJours`) — chevron de retour, sept
traits de progression, carte du jour avec ses trois segments « Je prépare / J'achète », et
« Tout voir d'un coup » qui bascule sur la grille 7 × 3 (`scGrille`). Les trois vues écrivent
le même tableau `etat.prepare`.
> ⚠️ **UNE scène pour les sept jours, pas sept scènes.** Repasser par `scene()` à chaque jour
> rejouerait aussi l'entrée de la barre d'action : « Valider » clignoterait sept fois pour un
> bouton qui, lui, ne bouge pas. Seule la carte est repeinte, et la sortante passe en
> `position:absolute` le temps de croiser l'entrante — sinon la hauteur du bloc saute.

**La semaine se coche toute seule.** Un créneau planifié qui a reçu son repas passe au vert
(anneau + pastille) dans les deux calendriers, et l'en-tête du panneau dit « 3 repas sur 5 déjà
faits ». Un repas enregistré **hors** du plan laisse un point discret : il a eu lieu, mais il ne
valide rien de prévu — sans lui, une semaine bien suivie hors plan aurait l'air d'une semaine
vide.
> ⚠️ **Aucun drapeau `fait` n'est stocké.** Un drapeau se pose depuis un écran, à un instant :
> il rate ce qui est enregistré ailleurs (ancien parcours de `suivi.html`, autre appareil,
> admin) et il dérive dès qu'un repas est supprimé. `realises()` relit `meals` depuis le lundi
> et range par (jour × créneau) — la question a déjà sa réponse en base, et cette réponse ne
> ment pas. Le module écoute `natty:repas-ajoute` (émis sur **`window`**, contrairement à
> `natty:conseils-prets` / `natty:planning-pret` qui passent par `document`) et se recalcule ;
> l'écran hôte n'a rien à faire.

**Une recette CUISINÉE coche sa case, elle aussi** (2026-08-15) — `cuisinees()` lit les
validations d'`assets/recette.js` et `monterFiche` les fusionne avec `realises()`.
> ⚠️ **C'est la seule exception à l'encadré ci-dessus, et elle est délibérée.** « Ce créneau
> a-t-il reçu un repas ? » a sa réponse en base ; « ai-je cuisiné CETTE recette-là ? » n'existe
> nulle part ailleurs — on peut très bien cuisiner sans noter le repas. Sans cette lecture,
> valider une recette photo à l'appui ne changerait rien au calendrier, et le geste n'aurait
> servi à rien.
> ⚠️ **Deux vérités, deux mots** : l'infobulle dit « (recette cuisinée ✓) » et non « (déjà
> mangé) ». Le vert est le même — c'est le même repas, prouvé autrement — mais confondre les
> deux ferait passer une lecture en base pour une déclaration, et l'inverse.
> ⚠️ L'appariement passe par `NattyRecette.identifiant()`, jamais par une comparaison de noms.
> Le module est **facultatif** (`menu.html` charge planning.js sans recette.js) : sans lui,
> `cuisinees()` rend `{}` et la carte est exactement celle d'avant. Le module écoute
> `natty:recette-validee` (sur **`document`**) et se repeint seul.

**`selectionner({jour, creneau})` — la case dont le repas est en héros** (2026-08-15). Anneau
blanc, distinct du vert « fait », et les deux se voient quand la case est les deux à la fois.
Sans ce lien, on tape une case, quelque chose change plus bas, et rien ne dit que les deux
vont ensemble.
- ⚠️ **Elle ne repeint PAS** : elle bascule la classe sur le panneau déjà monté. Repasser par
  `monterFiche()` à chaque tap relancerait `realises()`, donc **une requête réseau pour un
  anneau blanc**.
- ⚠️ **`monterFiche(el, cb, sel)` ne remet pas la sélection à zéro quand `sel` est omis.** Ses
  propres rafraîchissements (un plat ajouté, une recette validée) l'appellent à **deux**
  arguments : la remettre à `null` effacerait l'anneau sous les yeux de l'utilisateur, au
  moment précis où il vient d'agir. D'où le test sur `undefined`, et non sur la véracité.
- ⚠️ Coût mesuré : **0 px**. L'anneau est en `inset`, la case reste à 30 px et le panneau à
  212 px — vérifié classe posée puis retirée.

**`repasDuMoment(plan)` — ce que la semaine prévoit MAINTENANT** (2026-08-15). Rend l'entrée du
créneau courant, et à défaut la **prochaine à venir** dans la semaine : la question « qu'est-ce
que je cuisine ? » a toujours une réponse tant qu'il reste un repas placé. L'entrée porte
`.exact` — vrai si c'est bien maintenant —, et c'est ce qui permet à `repas.html` de dire
« Aujourd'hui · Midi » sans mentir quand il montre un dîner de jeudi. `maintenant()` rend
`{jour, creneau}` à partir des mêmes `jourIndex`/`creneauIndex` que le reste du module.

**La carte « Ma semaine » est NOIRE et petite** (`--metal-black`, comme le panneau qui existait
déjà dans `repas.html`). ⚠️ **Les jours sont en COLONNES, les créneaux en lignes** : la première
version faisait l'inverse, sept rangées, une carte plus haute que le repas du jour lui-même —
alors qu'on ne vient pas sur cet écran pour lire un planning. Trois lignes suffisent, la semaine
tient en ~115 px, et c'est la grammaire d'un calendrier Apple : petit, dense, muet tant qu'on ne
le touche pas. La fiche `detail()` est noire elle aussi : tout ce qui touche à la planification
l'est.

**Dans `repas.html`** : `#planWrap` vit **hors** de `#content`, que `render()` remplace en
entier — à l'intérieur, le calendrier disparaîtrait au premier tap sur une vignette. Taper une
case pleine ouvre la recette dans le hero si c'en est une, sinon la fiche `detail()` du module
(un plat macro n'existe nulle part ailleurs dans l'app, il est né de la planification). Le
panneau qui listait les recettes s'appelle désormais **« Recettes conseillées »** : deux titres
« Ma semaine » pour deux contenus différents faisaient passer l'un pour l'autre.

### `repas.html` — le héros est le repas du moment
Demande de Pablo (2026-08-15) : « si lundi 12 h 30 dans sa semaine c'est un buddha bowl, alors
héros = buddha bowl, même s'il ne l'a pas validé ». L'écran s'ouvrait sur `PLATS[0]` — la
première recette générée, sans aucun rapport avec l'heure qu'il est. `choisirHero()` lit le plan
(`NattyPlanning.repasDuMoment`) et met en avant ce qui est prévu maintenant.

⚠️ **Les plats MACRO comptent, et c'est ce qui rend la chose non triviale.** La planification
place 3 plats macro pour 2 recettes : ignorer les macro, c'était rater le héros **trois fois sur
cinq**. Or ils n'existent nulle part ailleurs dans l'app — d'où `depuisPlanRepas()`, qui en fait
un plat affichable. Il porte `plan`, et ce drapeau commande tout le reste :
- il est **exclu de la rangée « Recettes conseillées »** (compteur compris) : cette rangée ne
  parle que de recettes. Le filtre garde l'**index réel**, celui que porte `data-i` ;
- son bouton dit **« Réaliser ce repas »** et appelle `NattyRecette.realiser()` : il n'a pas
  d'étapes, mais il a tout à valider.

🔴 ⚠️ **`depuisPlanRepas()` JETAIT LES ÉTAPES DE LA RECETTE** (corrigé le 2026-08-16, signalé
par Pablo : « quand je clique sur les autres repas de mon calendrier, je ne peux pas lancer la
recette »). `placer()` range la recette entière sous `plan.repas[].src`, et cette fonction
écrivait `steps: []` en dur. Conséquence : une recette **placée dans la semaine mais absente de
la liste courante** — parce que la génération a été refaite depuis la planification, ou parce
qu'elle dépasse `NB_MAX` — arrivait au héros sans étapes. `libelleCta()` la prenait alors pour
un plat macro, affichait « Réaliser ce repas » et menait droit à la photo : **la recette était
inlançable**. Elle récupère désormais ses `steps`, son `temps_min` et, à défaut, ses
`ingredients` depuis `src`.

**LE HÉROS SE FAIT DÉFILER AU DOIGT** (2026-08-16, demande de Pablo : « fais le héros
swippable, sans devoir cliquer, comme ça on peut choisir le repas qu'on veut faire peu importe
quand »). Le geste parcourt `PLATS` en boucle — les recettes conseillées **et** les repas
placés dans la semaine — avec une entrée par la gauche ou par la droite selon le sens.
- ⚠️ **`choisirHero()` fait entrer TOUS les repas du plan dans `PLATS`**, plus seulement celui
  du moment. Sans ça, glisser n'atteignait que les recettes conseillées et les quatre autres
  repas de la semaine restaient derrière un tap sur la bonne case du calendrier. Ils arrivent
  dans l'ordre du plan (jour puis créneau, déjà trié par `placer()`) : glisser, c'est parcourir
  sa semaine.
- ⚠️ **Détection d'un geste, PAS un suivi de pointeur.** On ne lit que le départ et l'arrivée
  (`touchstart`/`touchend`), comme l'arc d'`assets/journee.js` — `narration.html` a coûté une
  session entière à `setPointerCapture` et ses gestes inachevés (§7). Seuil de 42 px, et
  **l'axe le plus marqué gagne**, sinon un défilement vertical un peu de travers change de plat.
  `touchcancel` désarme : sans lui, le geste suivant repartirait d'un point de départ périmé.
- **Les points sous la carte sont l'affordance** : un carrousel sans repère de position ne se
  devine pas. Zone tactile de 22 px pour un point de 6 — viser 6 px au doigt est une promesse
  qu'on ne tient pas. Plus un indice « ← Glissez pour changer de repas → » montré **une fois**
  (`natty_repas_geste_<uid>`), effacé au premier geste, comme le « Glissez → » de
  `assets/decouverte.js`.
- ⚠️ **Rien ne dépend de l'animation d'entrée pour son état final.** Sur une page qui ne peint
  pas, elle est « running » avec une horloge à **0** : mesuré au banc, le héros tient sa
  première image (opacité 0, décalé de 28 px, 28 px de débordement horizontal), et un
  `finish()` forcé rend aussitôt `transform:none` / `opacity:1` / `scrollWidth:375`. C'est donc
  l'état naturel qui doit être le bon — d'où l'absence de `fill-mode`. Même famille que le
  compteur d'XP d'`assets/recette.js`.

**TOUTE case pleine du calendrier mène au héros** (2026-08-15, demande de Pablo : « pouvoir
cliquer sur la semaine et voir les repas en héros, et réaliser celui qu'on veut »). Avant, une
recette y menait mais un plat macro ouvrait une **feuille du bas** (`NattyPlanning.detail`) :
on pouvait le lire, pas le faire. Il n'y a aucune raison qu'un repas de la semaine soit
consultable et un autre réalisable — et la feuille ne montrait rien que le héros ne montre
déjà (macros, « pourquoi », ingrédients dans « Détails »). `NattyPlanning.detail()` n'est donc
plus appelé par cet écran que comme **repli** si `NattyRecette` manque.
- `accueillirPlanRepas(r)` fait entrer le repas dans `PLATS` s'il n'y est pas, et rend sa
  place — donc taper deux fois la même case ne le duplique pas.
- ⚠️ **`poserActif(i)` est le SEUL chemin pour changer de plat affiché** : il pose l'index, la
  case du calendrier qui va avec (`caseDe`), le rendu, et l'anneau. Trois endroits faisaient
  les deux premiers à leur façon — c'est comme ça qu'un anneau finit par désigner un plat qui
  n'est plus à l'écran.
- ⚠️ **`rendreSemaine()` doit passer par lui aussi**, et ne le faisait pas : le repas du moment
  était bien en héros, mais sa case n'était marquée qu'au **premier tap** — donc jamais au
  moment où l'anneau sert à quelque chose. `monterMaSemaine()` tournant sans `await`,
  `selectionner()` retient la sélection avant même que le calendrier soit monté, et `fiche()`
  l'applique en arrivant.

⚠️ **L'appariement fait la `cle` d'abord, le nom ensuite** (`normNom`, sans accent ni ligature) :
deux plats peuvent porter des noms voisins, jamais la même clé. Même règle dans le callback de
`monterFiche` — sans quoi taper une case du calendrier et taper le héros ne menaient pas au même
plat.

**Les pastilles au-dessus du titre** disent QUAND (`📅 Aujourd'hui · Midi`, verte quand c'est le
créneau courant, sourde quand c'est le prochain à venir) et si c'est déjà fait (`✓ Cuisinée`).
Sans la première, un dîner de jeudi affiché un lundi matin ressemble à un tirage au sort.
⚠️ Elle ne s'affiche que sur `idxMoment`, pas sur n'importe quelle carte tapée ensuite — et
`idxMoment` est **décalé** quand `NattyOnRecetteSuivie` fait un `unshift` dans `PLATS`, sinon la
pastille se retrouve sur le plat voisin de celui qu'elle décrit.


⚠️ **DEUX FAÇONS DE CHOISIR LE PLAT AFFICHÉ, ET ELLES COHABITENT** (fusion du 15 août 2026,
avec une session parallèle). `choisirHero()` passe **toujours en premier** — c'est lui qui
arme la pastille « quand » et qui fait entrer un plat macro dans `PLATS` —, mais une demande
EXPLICITE l'emporte : `?plat=<nom>` vient du guide du jour, et quelqu'un qui a tapé « Suivre
la recette » sur son dîner ne doit pas atterrir sur le déjeuner parce qu'il est midi.
`?preparer=1` ouvre la cinématique dans la foulée — et depuis l'étape mémorisée, les deux
mécanismes se composant sans rien savoir l'un de l'autre.
> ⚠️ **`indexDemande()` rend -1, et non 0, quand il n'y a rien à demander.** `0` est un index
> valide : les confondre rendait `?plat=` **inopérant sur la première recette**, et empêchait le
> repas du moment de prendre la main quand le nom demandé est introuvable. Défaut de la version
> d'origine, corrigé à la fusion et vérifié au banc dans les deux sens.

**Le bouton dit où l'on en est** : « Démarrer », « Reprendre · étape 3/4 », « Revoir les
étapes », « Voir le détail ». Et la coche `.week-card.faite` remplace l'ancienne
`.week-card.on` — la coche disait « carte sélectionnée », ce qui n'apprenait rien (la carte
active est déjà soulevée) ; elle dit maintenant « cuisinée et validée », la seule chose qu'on
ne peut pas deviner.

> 🔴 ⚠️ **`.hero-foot` DOIT pouvoir passer à la ligne** (`flex-wrap:wrap` + `margin-left:auto`
> sur `.hero-act`). Mesuré à 375 px : la ligne « 430 Kcal + ♡ + ✓ + bouton » débordait la
> fenêtre de **45 px** dès que le bouton disait « Revoir les étapes », et la page partait en
> défilement **horizontal**. Le défaut **préexistait** ; les libellés qui disent où l'on en est
> (202 px pour « Reprendre · étape 3/4 ») le rendaient systématique. Les deux parties sont en
> `flex-shrink:0` et doivent le rester — un nombre de calories tronqué ou un bouton coupé
> seraient pires —, donc c'est la ligne qui cède. Vérifié sur les quatre libellés.

### `assets/journee.js` — « Ma journée », le guide cinématique des étapes du jour
Plein écran noir qui s'invite à la **première ouverture de la journée**, puis à chaque
**moment clé** (un repas qui commence, le palier du soir). Il montre la journée en **arc de
jalons** — l'heure et l'étape — qui **défile de droite à gauche** : ce qui vient arrive par la
droite, passe au sommet quand c'est son heure, sort par la gauche une fois fait. Chargé par
`menu.html`/`www/index.html` (version longue) et par `suivi.html` et `repas.html` (version
courte). Dépend d'`assets/core.js` ; utilise `creneaux.js`, `planning.js`, `ajout.js` et
`nav.js` s'ils sont là.

**Composition, reprise d'une maquette fournie par Pablo** (arc de pastilles, gros titre) et
**traduite dans la DA Natty** : le dégradé rose de la maquette devient une **lueur** derrière
l'arc — même composition, où la lumière remplace la couleur.

⚠️ **IL SUIT LE THÈME**, contrairement aux autres cinématiques de l'app (§5) — demandé
explicitement le 9 août 2026. Toutes les couleurs passent par des jetons **`--j-*`** déclarés
sur `#njour`, et le clair ne redéfinit **que les jetons** : il n'y a qu'un seul jeu de règles.
Sans ça, chaque retouche serait à faire deux fois et l'un des deux thèmes finirait par diverger
sans que personne ne s'en aperçoive — exactement ce qui est arrivé aux ombres neumorphiques de
`suivi.html` (§7). Les jetons `--nt-*` d'`assets/theme.js` ne suffisent pas ici : cet écran a
des besoins qui n'existent nulle part ailleurs (une lueur, un creux sur fond noir, un relief de
pastille).

🔴 ⚠️ **ET UN TROISIÈME ÉTAGE MANQUAIT ENCORE** (corrigé le 2026-08-16, « je ne vois toujours
pas la photo du plat dans la cinématique du guide »). `photo` et `illu` sont un **instantané**
pris au moment de la planification : ils valent ce que `visuelRecette()` savait rendre ce
jour-là. Deux cas très ordinaires les laissent vides alors que le plat a bel et bien une image —
une semaine planifiée **avant** que la génération n'ancre ses recettes au catalogue, et un repas
posé autrement que par `placer()` (à la main, par l'admin, par SQL). Le guide retombait alors
sur l'icône du créneau, celle qu'il affiche quand **rien** n'est prévu : « il y a un dîner » à
la place de « il y a CE dîner » — le défaut même que `figure()` était censé corriger.
`visuelPrevu()` résout donc la **`cle` du catalogue** en dernier recours. Elle, elle ne périme
pas. Les quatre pages qui montrent le guide chargent déjà `assets/decouverte.js` (vérifié :
menu, suivi, repas, `www/index`), et sans le module on retombe exactement sur le comportement
d'avant. Vignette (400 px) et non image pleine : la bulle fait 62 px, le plat du titre 156.
⚠️ `figure()` est exporté depuis cette date — c'est la seule façon de vérifier les trois étages
sans jouer la séquence entière.

**Ce qu'il y a DANS les bulles** (9 août 2026) — la **photo détourée du plat prévu** à ce
créneau quand la planification en a un, l'illustration au trait sinon. Chaque bulle porte celle
de SON étape, y compris celles à venir : le « + » de la maquette d'origine ne disait rien de ce
qui vient, alors qu'on regarde cet écran pour voir sa journée, pas une file d'attente.
⚠️ `object-fit:contain`, jamais `cover` : le sujet est détouré, et un plat rogné aux bords dans
une pastille de 62 px ne se reconnaît plus.
⚠️ **La photo d'un repas MANQUÉ passe en niveaux de gris.** Les jetons de couleur ne l'atteignent
pas : le jalon passait en contour éteint pendant que le plat gardait ses couleurs pleines, donc
le repas le plus appétissant de l'arc était justement celui qu'on n'avait pas noté. Une photo qui n'arrive pas repose son illustration
(`brancherPhoto`), sinon l'icône cassée du navigateur atterrit au milieu de l'arc — à l'endroit
exact que l'écran désigne.

**⚠️ QUATRE SCÈNES, ET UNE SEULE PORTE DU TEXTE** (refonte du 9 août 2026, demande de Pablo :
« beaucoup trop d'éléments et d'information »). La première version montrait tout en même
temps ; la séquence est maintenant :

| # | Scène | Ce qu'il y a dessus |
|---|---|---|
| 1 | `scBonjour` | « Bonjour Prénom ». **Rien d'autre** — pas de date, pas d'arc. 2,2 s |
| 2 | `scArc` | **L'arc seul, aucun texte.** Les jalons faits se cochent en vert, l'arc tourne, le barillet se cale sur l'étape en cours. 3,3 s |
| 3 | `scEtape` | jour + date · l'étape · **le plat en grand** · **un** bouton. C'est la seule scène qui attend |
| 4 | `envol()` | la pastille blanche s'ouvre et prend l'écran → la fonction associée |

Ce qui a été **retiré** de la scène finale et ne doit pas revenir : le libellé d'heure en
kicker, « Étape 2 sur 5 », la phrase explicative, les trois pastilles de macros, le filet, la
devise, et le récapitulatif écrit de la journée. Neuf blocs pour une décision qui en demande
une. Les macros se lisent sur l'écran **Suivi**, qui est fait pour ça.

**Le plat sous le titre** (`.hero`, ajouté le 9 août 2026 à la demande de Pablo) — la **photo
détourée** du repas prévu, ou l'illustration au trait de l'étape quand il n'y en a pas, en
156 px sous le nom du créneau. C'est la même `figure()` que dans la bulle de l'arc : la bulle
dit **quand**, celle-ci dit **quoi** — dans 62 px on devine un plat, à 156 px on le reconnaît.
Le titre remonte en conséquence (`.zone` : marge de 22 → 12 px), l'arc étant ce qu'il commente.
- ⚠️ **La lueur est le `background` de `.hero`, pas un `::before`.** Un pseudo-élément positionné
  se peint **au-dessus** du contenu non positionné, donc par-dessus la photo ; et le renvoyer
  derrière par `z-index:-1` le fait passer sous le fond de l'écran (`#njour` est en
  `position:fixed`, donc contexte d'empilement), où il ne se voit plus du tout.
- ⚠️ **Le trait s'affine quand l'illustration grandit** : la boîte SVG fait 24 unités, donc à
  156 px un `stroke-width:1` se peint en **6,5 px** — un gros feutre, là où l'arc trace des
  filets de 2 px. `0.5` rend ~3 px.

**Le barillet** (`.rou`) — deux illustrations empilées dans une fenêtre qui les rogne,
l'ancienne puis la sienne, avec un léger dépassement avant de revenir : c'est ce « cran » de
sélecteur iOS qui montre le passage à l'étape suivante. Un simple fondu ne le donne pas.
⚠️ La fenêtre est un élément **interne** (`.ic`) : rogner sur `.jal` emporterait l'anneau de
pulsation, qui déborde volontairement.
⚠️ **LE SENS EST CONTRE-INTUITIF, ET IL A ÉTÉ ÉCRIT À L'ENVERS.** `.rou` fait 200 % de haut,
ses deux cases 50 % chacune : à `translateY(0)` c'est la case du HAUT — l'étape **précédente** —
qu'on voit. Le barillet part donc de `0` et roule vers `−50 %`. L'inverse était en place, et le
résultat se voit sur la capture qu'a envoyée Pablo : la bulle du dîner affichait la **coche du
déjeuner**. Vérifié après correction : transform final `translateY(−62px)`.

**Le V vert** (`.vok`) — anneau puis coche, deux tracés décalés, `#34c759`. Même recette que
`.vok` d'`assets/planning.js`, en petit.
⚠️ **Le contenu d'un jalon n'est réécrit que si son rôle change** (`data-role`). `peindreArc()`
tourne à chaque scène ; réécrire à chaque fois relançait le tracé du V et le cran du barillet —
une validation qui se rejoue en boucle ne valide plus rien.

**L'envol, et le piège de la caméra.** ⚠️ `sync` n'est pas un détail : `NattyAjout.start()`
ouvre la caméra, et iOS ne l'accepte que si l'appel part du geste de l'utilisateur, **dans la
même pile**. Retarder de 380 ms pour faire joli, c'est une caméra qui ne s'ouvre plus. Les
étapes qui appellent `NattyAjout` portent donc `sync: true` et partent tout de suite,
l'animation se jouant par-dessus ; celles qui ne font que naviguer attendent la fin du
mouvement. Vérifié au banc : appel à **< 20 ms** pour « Ajouter mon plat », navigation
**différée** pour « Suivre la recette ».

**L'en-tête de `menu.html` — LE MÊME ÉCRAN, EN PLUS PETIT** (refonte du 9 août 2026 : « garder
exactement la même présentation, il ne doit pas y avoir de différence de style »).
`monterBandeau(hote)` pose en tête de `.wrap` la composition de la scène 3 — arc et jalons, jour
et date, nom de l'étape, plat en dessous — réduite d'un coup par **une seule mise à l'échelle**
(`--njb-k`, 0,58). Un tap ouvre le guide en version courte.
- ⚠️ **C'est une échelle, PAS des tailles refaites.** La version précédente redessinait tout en
  petit — arc plat de 78 px, points de 19 à 34 px, date à gauche et compteur à droite, titre en
  15,5 px — donc deux présentations à tenir à jour, et deux qui divergent. Le bandeau porte
  maintenant la classe **`njsk`**, celle qui définit le style du guide : toucher au guide
  retouche le bandeau, forcément. C'est aussi pourquoi `css()` (la feuille du guide) est appelée
  par `monterBandeau` — sans elle, un en-tête sans arc, sans jalons et sans typographie.
- ⚠️ **`njsk` porte aussi les jetons `--j-*`**, qui ont déjà leur pendant clair
  (`:root[data-theme="light"] .njsk`) : l'en-tête suit donc le thème de la page sans rien faire
  de particulier. Les `--nt-*` d'`assets/theme.js` ne sont plus utilisés ici.
- ⚠️ **Le bloc mis à l'échelle est en `position:absolute`, et la hauteur du bouton est MESURÉE**
  (`offsetHeight × k`, qui ignore les transformations). Une mise à l'échelle ne libère pas de
  place dans le flux — même piège que l'arc du guide sur petit écran : laissé en flux, il
  occuperait sa hauteur pleine et l'accueil commencerait ~200 px trop bas.
- ⚠️ **Journée bouclée = aucun jalon « en cours ».** `courante()` rend la dernière étape faute de
  mieux ; sans ce test, le bandeau posait une pastille pleine « c'est maintenant » sur une étape
  déjà cochée. D'où le 4ᵉ argument `sansActif` de `peindreArcDans()`.

**Il n'invente aucune donnée**, et c'est ce qui le rend utilisable :

| Ce qu'il affiche | D'où ça vient |
|---|---|
| les créneaux, leurs heures, ce qu'il RESTE à manger | `NattyCreneaux` |
| la semaine planifiée, le repas prévu aujourd'hui | `NattyPlanning.lire()` |
| défi / suivi déjà ouverts aujourd'hui | `NattyNav.vuAujourdhui()` |

⚠️ **Aucun drapeau « étape faite » n'est stocké** — même raison que `realises()` de
`planning.js` : un drapeau posé depuis un écran rate ce qui se passe ailleurs et dérive dès
qu'un repas est supprimé. La question a déjà sa réponse en base.

**Le déroulé** : `[Planifier ma semaine]` → les créneaux de repas → `Le palier du jour` (20 h 30)
→ `Le point du soir` (21 h 30). Le palier avant le bilan : on apprend quelque chose, **puis** on
regarde sa journée — l'inverse ferait du bilan une étape de passage avant un jeu.
- **L'action de chaque repas s'adapte** : une recette prévue au plan se **prépare**
  (« Suivre la recette ») ; sinon on **note** (`NattyAjout.start()`). **Un seul bouton d'action**,
  plus « Plus tard » en discret : le « J'ai mangé autre chose » de la première version faisait un
  troisième choix à trancher pour un cas de bord, alors que le `+` de la nav est toujours là.
- **Les heures annoncées ne sont pas les bornes des créneaux** (`HEURE_TYPE`) : le midi s'ouvre
  à 11 h pour *ranger* un repas, mais annoncer « 11 h · Déjeuner » ferait passer le guide pour un
  réveil mal réglé.
- ⚠️ **L'étape « Planifier » n'a pas d'heure** (`libelle: 'D'abord'`). Placée à 8 h comme le
  petit déjeuner, elle donnait **deux jalons marqués « 8 h » côte à côte** dans l'arc.
- ⚠️ **Elle n'apparaît QUE si `planning.js` est chargé.** Sans lui, `plan` vaut `null` parce
  qu'on n'a pas regardé, pas parce que la semaine n'est pas planifiée — d'où le chargement de
  `planning.js` dans `suivi.html`, **pour être lu et non pour se déclencher**.
- Une étape passée de plus de 2 h 30 n'est plus « celle du moment » (proposer de noter son petit
  déjeuner à 15 h, c'est parler d'autre chose), mais elle **reste visible, non cochée** : un
  manque montré vaut mieux qu'un manque effacé.

**Deux versions, et c'est la décision d'UX centrale.** La longue (les scènes 1 → 2 → 3) une
fois par jour ; la **courte** (l'arc déjà calé, directement la scène 3) aux moments clés —
quelqu'un qui arrive à 12 h 40 pour noter son déjeuner n'a pas à regarder trois plans avant de
pouvoir le faire.
Mémoire : `natty_journee_vu_<uid>` (le jour) et `natty_journee_etape_<uid>` (`jour|étape`).

**L'ARC SE PARCOURT** (§7 bis du fichier, 2026-08-13 : « pouvoir roll les étapes pour y revenir
et les modifier, et pouvoir revoir le récap »). Il racontait la journée sans s'explorer : seule
l'étape du moment était atteignable, et une étape passée n'était plus qu'un point vert.
- Trois entrées, parce qu'aucune ne se devine seule : **toucher un jalon**, **glisser l'arc**
  (seuil 28 px, l'axe le plus marqué gagne — sinon un défilement vertical changeait d'étape en
  travers), et les **flèches du clavier** (le guide s'ouvre aussi sur ordinateur).
- ⚠️ **`etat.cur` et `etat.vue` sont deux choses.** `cur` est l'étape du MOMENT et ne bouge
  plus ; `vue` est celle qu'on regarde. Les confondre ferait perdre le chemin du retour, d'où le
  bouton « ↩ Revenir à maintenant » qui remplace « Plus tard » dès qu'on s'éloigne.
- **Une étape faite propose de la CORRIGER, pas de la refaire** : `revoir` prend la tête des
  boutons (« Modifier ce repas » → `suivi.html?repas=<id>`, « Revoir le récap » →
  `NattyBilan.ouvrirJour()`), et l'action d'origine reste en second — un deuxième plat sur le
  même créneau est légitime. L'identifiant vient de `NattyCreneaux.repas(cle)`.
- ⚠️ **Sélectionné n'est pas « à faire ».** Le jalon mis en avant peut être une étape déjà
  cochée : le barillet lui retirait sa coche verte pour son illustration, donc annonçait « c'est
  maintenant » sur quelque chose de terminé. La pastille pleine dit la sélection, la coche dit
  l'état. Et `data-role` porte désormais l'état `fait` — deux contenus pour un même rôle, donc le
  rôle seul ne suffisait plus à décider s'il faut repeindre.
- La scène « Journée complète » reste parcourable et porte « Revoir le récap », en lisant
  l'action de l'étape du soir plutôt qu'en en écrivant une seconde.

⚠️ **Le déclencheur attend 6,5 s, contre 5 s pour `planning.js`** : si la semaine n'est pas
planifiée, c'est SA séquence qui doit s'ouvrir. Le module regarde l'écran avant de s'y poser
(`#nplan`, `#nattyAjout`, `NattyGeneration.enCours()`) — deux plein écran l'un sur l'autre ne se
discutent pas.

**⚠️ LES QUATRE FAUX RACCORDS DE LA SÉQUENCE** (corrigés en août 2026, demande de Pablo :
« les animations du guide ne sont pas fluides, les éléments doivent être au même endroit lors de
l'animation et lors du visuel »). Aucun n'était visible à la lecture du code ; tous se mesurent
en comparant la position d'un élément d'une scène à l'autre.

| Ce qui sautait | Pourquoi | Ce qui le remplace |
|---|---|---|
| **L'arc, à chaque scène** — 105 px d'écart entre la 1ʳᵉ et la 3ᵉ, mesuré à 375 × 812 | `.col` était en `justify-content:center` : le groupe arc + texte se recentrait, or le bloc de texte n'a pas la même hauteur d'une scène à l'autre (rien, puis rien du tout, puis ~260 px) | `justify-content:flex-start` et une marge haute FIXE sur `.arc`. C'est le vide qui descend en bas, plus l'arc qui remonte |
| **Le bloc sortant** | Il passait en `bottom:0` + `justify-content:center` : son contenu bondissait au milieu de la zone à l'instant où la sortie commençait | Épinglé en `top:0`, il reste où il était et se contente de partir |
| **Toute la composition, encore** | `col.style.paddingBottom` était réécrit à chaque scène et RETOMBAIT à 14 px sur celles sans bouton | La réserve ne redescend jamais : on ne l'augmente que si les boutons l'exigent |
| **Les jalons, au montage** | Sans position inline, ils naissent empilés au coin haut-gauche : la première `peindreArc()` les faisait voler depuis ce coin | `monterArc(hote, cur)` les pose sous `.pose` (transitions coupées), force le calcul, puis rend les transitions |

Deux détails de la même famille : le **voile du bas** (`#njCta`) grandissait d'un coup à
l'arrivée des boutons — il a maintenant une `min-height` constante, égale à la réserve de
`.col` ; et le **tracé de l'orbite** se jouait pendant la scène « bonjour », où l'arc est encore
à `opacity:0` — il n'est armé que sous `.arcvu` (et directement dans le bandeau).

**⚠️ L'ÉCHELLE DU BANDEAU S'ADAPTE À LA PLACE QUI RESTE** (`ajusterBandeau`), au lieu d'être
figée à 0,58. Demande de Pablo : « pour le menu, tous les éléments doivent être accessibles sans
scroll ». À 0,58 le bandeau faisait 284 px et l'accueil débordait de 63 px sous la barre
d'onglets à 375 × 812 — et d'une centaine de plus sur un téléphone à encoche, dont les zones
sûres mangent le haut ET le bas. Aucune constante ne pouvait tenir sur tous les gabarits.
- On MESURE : la position du bandeau (donc l'encoche), la hauteur des blocs qui le suivent
  **marges comprises** (`getBoundingClientRect()` ne les inclut pas — il manquait 24 px, et
  l'accueil dépassait encore de 14 px), et la barre d'onglets si elle est là.
- En dessous de **0,34**, on cesse de tout rapetisser et on **retire le plat en grand** : il fait
  le tiers de la composition, et à cette échelle il ne dépasse plus la bulle du moment, qui le
  montre déjà. Sans lui, l'arc et le titre restent lisibles là où les trois ne l'étaient plus.
- ⚠️ **La mesure repart TOUJOURS de la composition complète.** Sans remettre le plat avant de
  mesurer, `H` valait encore la hauteur réduite de la fois d'avant : en passant d'un petit écran
  à un grand, le bandeau se retrouvait coupé d'une centaine de pixels. Attrapé en
  redimensionnant, pas en lisant le code.
- Mesuré : 375 × 812 → 0,448 ; 390 × 844 → 0,483 ; 430 × 932 → 0,58 (le maximum, rien à
  rogner) ; 375 × 667 → 0,26 sans le plat. Dans les quatre cas le bas de l'accueil passe
  au-dessus de la barre d'onglets.

**⚠️⚠️ +30 % ESSAYÉ PUIS RETIRÉ (13 août 2026, dans la journée).** « Agrandis de 30 % », puis
« oublie le grossissement » une fois vu à l'écran. La note reste, parce qu'elle explique
pourquoi la demande n'était pas tenable et évitera de la reprendre à l'identique.
- **Monter `K_MAX` de 0,58 à 0,75 ne suffisait PAS**, et c'est le point à comprendre avant d'y
  retoucher : l'échelle réelle vaut `min(K_MAX, place mesurée / hauteur du contenu)`, et sur un
  téléphone c'est la PLACE qui commande. Mesuré à 375 × 812 : contenu 489 px, place 208 px, donc
  k = 0,43 — très en dessous du plafond. Relever le seul plafond n'aurait rien changé à l'écran.
  Le facteur `K_BOOST = 1.3` s'applique donc à la place mesurée.
- Mesuré alors : **375 × 812 → 282 px** contre 217 px, soit +30 % exactement — mais le bas des
  deux cartes de l'accueil passait **sous la barre d'onglets**, avec 27 à 90 px de défilement
  selon le gabarit. C'était incompatible avec la règle du 9 août (« tous les éléments
  accessibles sans scroll »), et c'est cette règle qui a été conservée.
- État actuel, remesuré après retrait : **375 × 812 → k 0,435, 213 px**, et le bas de
  l'accueil (713 px) repasse au-dessus de la barre d'onglets (727 px).
- ⚠️ **Piège de banc** : `resize_window` du navigateur piloté **ne déclenche pas** l'événement
  `resize` dans la page. Le `k` semblait donc figé à 0,577 sur les trois gabarits, et le code
  paraissait cassé. Il faut envoyer `new Event('resize')` à la main avant de mesurer.

**Pièges de mise en page, tous trouvés à l'écran et aucun par `node --check` :**
- ⚠️ **Le sommet de l'arc est à −90°, pas −98.** Décalée de 8°, la pastille du moment tombait à
  41 % de la largeur : tout l'écran — date, titre, bouton — est centré, elle seule ne l'était
  pas, et ça se voit. Rayon resserré (230 → 186) et pas ouvert (17 → 21) pour que l'arc se lise
  comme un morceau de **cercle** et non comme une ligne à peine courbée.
- ⚠️ **`justify-content:center` sur la colonne.** Le contenu tient en quatre lignes ; aligné en
  haut, il laissait l'arc collé au bord supérieur avec la moitié de l'écran vide en dessous.
- ⚠️ **La lueur est centrée sur l'ARC** (≈ 37 % de la hauteur). À `top:-22%` son foyer tombait à
  27 %, donc au-dessus des jalons : on voyait une tache lumineuse, et plus bas un arc éteint.
- ⚠️ **Le texte se pose SOUS l'arc, il ne se centre pas dans ce qui reste.** Avec `flex:1`, la
  zone absorbait toute la hauteur libre et le titre partait au milieu de l'écran, à 300 px de
  l'arc : deux blocs qui ne se parlaient plus. Une fois le contenu réduit à quatre lignes, c'est
  le **vide** qui descend en bas, pas le texte.
- ⚠️ **L'arc n'est PAS remplacé d'une scène à l'autre** — contrairement à `planning.js`, il est
  le fil de la séquence. Seul le bloc de texte sous lui est échangé, et le **bloc sortant passe
  en `position:absolute`** le temps de croiser l'entrant, sinon la page fait un bond.
- ⚠️ **`transform:scale()` ne libère pas de place dans le flux.** L'arc réduit à `.92` sur petit
  écran continuait d'occuper ses 224 px pour n'en montrer que 206 : ces 18 px poussaient la
  dernière ligne du texte **sous le bouton**. La marge négative rend exactement ce que l'échelle
  a libéré.
- ⚠️ **La place réservée en bas se MESURE**, elle ne se devine pas : figée à 146 px elle suffit à
  deux boutons, pas à trois (~195 px). Et on ne dégage que le **premier bouton**, pas la barre
  entière — son tiers haut est un dégradé transparent.
- ⚠️ **Le trait de l'orbite s'éteint par un masque**, il n'est pas coupé : le cercle qui porte
  les jalons a un rayon de 230 px, ses extrémités descendaient barrer le grand titre. Un
  `overflow:hidden` l'aurait tranché net, ce qui se voit encore plus.

### `suivi.html` — corriger un repas déjà enregistré
Overlay `#ovMealEdit` + `ouvrirEditionRepas(meal)`, ouvert par le bouton « ✏️ Modifier ce
repas » en tête de la feuille d'analyse d'un plat (donc **avant** l'analyse critique : qui
vient corriger « 150 g » n'a pas à attendre dix secondes d'IA pour voir comment faire).

**Pourquoi.** Un plat écrit en base était définitif : les trois points de la carte ne
proposaient que la suppression. Corriger une quantité demandait donc de supprimer le repas et
de le refaire — photo comprise. On y règle le nom, les quantités (avec l'unité de
`assets/unites.js`), et on ajoute ou retire des ingrédients.

Ce qui est écrit, dans cet ordre : `meals.name` ; les `meal_ingredients` **effacés puis
réécrits** (pas de rapprochement ligne à ligne — elles n'ont pas d'identité stable côté
écran, et un diff serait du code fragile pour économiser une requête sur un repas de cinq
lignes) ; puis les quatre colonnes de macros, comme `assets/ajout.js`.
- ⚠️ **Les macros sont OBLIGATOIREMENT réécrites** : `Natty.calcMac` les préfère à la table,
  donc les laisser en place ferait décrire les nouvelles quantités par les anciennes valeurs.
  Repli sans ces colonnes si l'instance ne les a pas, comme à l'enregistrement.
- ⚠️ **L'ANALYSE CRITIQUE EST JETÉE** (`oublierAnalysePlat`). Elle décrit une composition ;
  changer la composition sans l'effacer laisse un texte qui parle d'un plat qui n'existe
  plus, et le cache à deux étages l'aurait resservi indéfiniment sans jamais la régénérer. Le
  `localStorage` ET la colonne `meals.analyse_json` sont vidés — sans le second, la prochaine
  ouverture sur un autre appareil la ressusciterait.
- ⚠️ `Natty.entetes()` et pas des en-têtes à la main sur ce PATCH : sans le JWT, la RLS refuse,
  et le refus serait silencieux.
- Un ingrédient que la table ne sait pas chiffrer est **gardé, compté 0, et annoncé** en ambre
  avant d'enregistrer (`calcMac(...).inconnus`) : même règle que le liseré du `+` et que
  `api/recalc-macros.js`.
- Après écriture : `loadMeals()`, `afficherMacros()`, `chargerDiagnostics()`,
  `NattyCreneaux.rafraichirJour()` (le `+` lit ce total pour dire ce qu'il reste) et
  `natty:repas-ajoute`.

**`?repas=<id>` ouvre directement la correction**, et c'est ce qui permet au guide du jour de
proposer « Modifier ce repas » sur une étape cochée. ⚠️ Le paramètre est **retiré de l'URL**
après usage (les autres, dont `token`, sont conservés) : sans ça, un rechargement ou un retour
arrière rouvrirait l'éditeur indéfiniment.

### `suivi.html` — l'objectif : l'ajouter, et le modifier
Feuille `#ovObjectif` + `ouvrirObjectif()`, ouverte depuis **deux** endroits : le bloc
`#objVide` (« Enregistrez votre objectif », quand l'onboarding n'a rien d'exploitable) et le
bouton **« ✎ Objectif »** posé sur la carte des anneaux.

**Ce qui manquait, et les deux défauts trouvés au passage.**
- « Commencer » renvoyait sur **`onboarding.html`** — le questionnaire d'inscription
  **complet**, sept étapes dont la motivation, les scores et l'offre — pour obtenir cinq
  chiffres. La feuille demande poids, taille, âge, sexe et activité, et rien d'autre.
- 🔴 ⚠️ **La modification existante ÉCRIVAIT AVEC LA CLÉ ANON.** `profilSaveInfo()`, enfoui
  dans l'overlay profil, envoyait `Authorization: Bearer SB_KEY` : depuis l'activation des RLS
  (2026-08-04) ce PATCH est refusé en `42501`. Et la réponse n'était pas lue — l'écran
  affichait **« Informations mises à jour ✓ » sur une écriture qui n'avait pas eu lieu**. Tout
  passe désormais par `enregistrerObjectif()`, avec la session.
- 🔴 ⚠️ **Et le `tdee` était FIGÉ** : `profilSaveInfo` recalculait les macros avec
  `profilInfoCache.tdee || poids * 30`. Changer son poids ou son activité ne changeait donc
  pas la dépense, donc pas l'objectif. On recalcule BMR puis TDEE avec la **même formule que
  `onboarding.html`** (Mifflin-St Jeor puis le coefficient d'activité) — deux formules
  donneraient deux objectifs pour la même personne selon la porte d'entrée.

> ⚠️⚠️ **ON PATCH LA LIGNE PAR SON `id`, JAMAIS PAR `user_id`.** `onboarding.user_id` n'a
> aucune contrainte d'unicité et la table contient de **vrais doublons** (§4) : un upsert
> répondrait `42P10`, et un PATCH par `user_id` réécrirait plusieurs lignes. `id` est donc
> demandé au chargement, et c'est un INSERT s'il n'y a aucune ligne (`completed` reste à
> `false` — cette feuille ne remplace pas le questionnaire d'inscription).
> 🔴 ⚠️ **LES TROIS CHAMPS CHIFFRÉS ÉTAIENT MUETS**, et ça cassait deux choses à la fois —
> trouvé au banc, invisible à la lecture. `peindreObjRes()` lit `OBJ`, qui n'était rempli
> qu'à l'enregistrement : taper son poids ne faisait pas bouger l'aperçu (toute la promesse
> « en direct »), **et le bouton restait DÉSACTIVÉ** puisqu'il ne s'active que si la dépense
> est calculable. Sur une **création** — le cas où les trois champs partent vides — la feuille
> était un cul-de-sac : on remplissait tout, rien ne réagissait, « Enregistrer » ignorait les
> taps. On écoute `input` et non `change` : `change` n'arrive qu'à la perte de focus.
> ⚠️ **L'aperçu est EN HAUT et il y reste** (`position:sticky`). En bas de feuille il passait
> derrière la barre d'action collante — or c'est LUI qu'on regarde en basculant l'activité.
> ⚠️ **Les boutons sont collés au bas de la feuille** : mesuré, le contenu dépasse les 92 vh,
> donc « Enregistrer » tombait sous le pli et il fallait deviner qu'on pouvait défiler.
> ⚠️ **z-index 560, au-dessus de `#nattyNav` (500)** : à 340, le bouton passait DERRIÈRE la
> barre d'onglets — le seul geste qui compte était inatteignable.
> ⚠️ **Le sexe est HORS de la grille à deux colonnes** : deux pastilles dans une case de
> grille étiraient la case voisine (« Âge ») à leur hauteur.
> ⚠️ **La feuille dit que l'objectif du JOUR peut être plus haut.** Sinon on enregistre 3 200
> et on voit 3 350 sur Suivi deux secondes plus tard, sans savoir lequel est le vrai.

**Après enregistrement** : `macObj` recalculé, `majEtatObjectif()` (le bloc `#objVide`
disparaît), `afficherMacros()`, puis `appliquerBesoinDuJour()` — le supplément d'entraînement
se recalcule sur la NOUVELLE dépense, sinon l'écran garderait l'ancien objectif du jour
pendant que la base porte le nouveau.

**L'objectif du jour, à l'écran** : `#besoinNote`, sous les calories, dit d'où vient le
supplément et **comment il se répartit** (« +23 g de glucides, +9 g de protéines, +2 g de
lipides »). Masqué les jours sans supplément — répéter « objectif de base » chaque jour de
repos serait du bruit.
> ⚠️ **`.hero` a dû passer en `flex-wrap`** : c'est une RANGÉE (libellé à gauche, valeur à
> droite) et la note y entrait comme un troisième élément — mesuré à l'écran, elle se posait
> **par-dessus le « 0 / 3350 Kcal »**.

#### Le panneau des calories : l'objectif y habite, et il a sa jauge (2026-09-04)
Demande de Pablo : « reprends le chantier de l'objectif dans le panneau calorie
de Suivi ».

**1. La jauge des calories.** C'était la seule cible de l'écran sans repère
visuel : les trois macros ont leur anneau, les calories n'avaient que deux
nombres l'un à côté de l'autre. « 1 320 / 3 350 » demande un calcul mental pour
dire où on en est, là où une barre le dit d'un coup d'œil. Elle se **remplit**
comme les anneaux (le consommé) — même grammaire depuis le 2026-08-10.
> ⚠️ **Plafonnée à 100 %, et l'ambre dit le dépassement.** Sans plafond la barre
> sortirait de sa piste ; sans la couleur, 3 800 sur 3 350 se lirait comme un
> objectif atteint pile.

**2. `✎ Objectif` a quitté la carte des anneaux.** Il y était posé au-dessus de
trois grands nombres qui sont des **consommés** : le mot « objectif » n'y
désignait rien de visible, et on pouvait le lire comme « voici votre objectif » —
exactement le contresens déjà payé par le titre de cette carte. C'est maintenant
**le chiffre lui-même qu'on touche** : `/ 3 350 Kcal ✎` est un bouton, collé au
seul objectif écrit en toutes lettres de tout l'écran. Une seule porte, donc —
deux endroits qui font la même chose finissent par diverger.
> ⚠️ **La zone tactile est agrandie par le rembourrage et REPRISE par une marge
> négative.** Sans elle le bouton faisait 21 px de haut — viser 21 px au doigt
> est une promesse qu'on ne tient pas — et l'agrandir sans compenser aurait
> décalé la jauge de 14 px vers le bas. Mesuré : 38 px de haut, jauge inchangée.
> ⚠️ **`.hero` passe en `align-items:flex-start`**, et la règle `:has(.besoin-note
> …)` disparaît avec : la jauge étant toujours là, la rangée passe toujours à la
> ligne, et une règle conditionnelle qui vaut désormais dans tous les cas est un
> piège pour la prochaine retouche.

**L'annonce se rejoue à chaque arrivée, et une seule fois (2026-09-04, second
passage).** Demande de Pablo : « pas de récurrence — quand on arrive sur Suivi, au
bout de 2 secondes animation, puis fige tant qu'on est sur la page Suivi ;
recommence à chaque arrivée sur Suivi ». Le garde « une fois par jour » a donc
sauté, mais rien n'est reprogrammé après le passage : l'écran se fige sur son
compteur jusqu'à la visite suivante. Mesuré : **une seule apparition, à 2 000 ms**,
et rien sur les neuf secondes qui suivent.
> ⚠️⚠️ **UNE BOUCLE A ÉTÉ ESSAYÉE PUIS RETIRÉE LE MÊME JOUR.** Première consigne :
> « la première fois après 1 seconde, sinon toutes les secondes » — implémenté en
> relançant une seconde après la fin de la précédente, soit un cycle de 4,3 s.
> Vu à l'écran, retiré aussitôt : le compteur de calories était recouvert trois
> secondes sur quatre, ce qui était précisément le motif du garde d'origine. La
> note reste pour ne pas refaire le même essai en croyant l'inventer.
> ⚠️ **UN SEUL MINUTEUR**, annulé avant d'être reposé : deux `armerAnnonce()`
> rapprochés — le chargement puis un retour d'onglet — poseraient deux attentes,
> donc deux nappes qui se croisent. Vérifié.
> ⚠️ **« ARRIVER SUR SUIVI » = TROIS ÉVÉNEMENTS**, pas un : le chargement
> (`init` → `appliquerBesoinDuJour`), `visibilitychange` (app remise au premier
> plan, onglet réactivé) et `pageshow` (retour arrière depuis une autre page, où
> la page sort du cache sans repasser par `init()`). Sans le troisième, revenir de
> Repas ne rejouerait rien.
> ⚠️ Rien ne s'arme quand la page est cachée : une animation qui se joue dans un
> onglet caché ne rappelle rien à personne.

**Vérifié en navigateur** (375 × 812 et 360 × 740) sur un banc composé du **vrai
balisage et des vraies règles** extraits de `suivi.html` — une copie à la main ne
prouve que la copie : les trois états (39 %, 63 %, dépassement en ambre), la note
de l'objectif du jour, aucun débordement horizontal, et la jauge qui ne bouge pas
quand la zone tactile grandit.
> ⚠️ Piège de banc, encore : la jauge a une transition de 1,1 s. Deux mesures
> prises trop tôt l'ont montrée à 91 % et en ambre alors que `style.width` valait
> déjà `63%` et le fond `#fff`. Lire `style`, pas seulement le calculé — ou
> attendre la fin.
> ⚠️⚠️ **DEUX AUTRES PIÈGES DE BANC, trouvés en vérifiant la boucle.**
> 1. **`document.hidden` vaut `true` dans le volet du navigateur piloté** — la
>    page n'y est pas l'onglet au premier plan. Tout ce qui se garde derrière
>    `document.hidden` ne s'y joue donc JAMAIS, et on conclut à un code mort
>    alors qu'il est correct. Le rythme a été mesuré en **Node**, sur la fonction
>    extraite du fichier, avec un `document` doublé.
> 2. **Extraire des règles CSS à `[^}]*\}` coupe un `@keyframes` en deux** : il
>    contient des blocs imbriqués, la capture s'arrête au premier `}` et laisse
>    une règle malformée qui casse **silencieusement toute la suite de la
>    feuille** — le banc rendait `.hero` en `display:block`. Il faut équilibrer
>    les accolades.
🔄 **Non vérifié sur la page réelle** : `suivi.html` exige une session, le banc
n'en a pas. Le câblage (`objCalBtn` → `ouvrirObjectif`, `cp` → `#jaugeCal`) n'a
été contrôlé qu'à la lecture et par `node --check` sur les cinq blocs inline.

### `assets/seance.js` — le journal d'entraînement, et ce qu'il change au bilan
Plein écran **noir** (`#nsea`, tout préfixé `ns-`/`ns`) : calendrier, puis saisie en trois
temps. Plus un **panneau** « Mes séances » sur l'écran Coaching. Chargé par les écrans qui
portent le bilan (`suivi`, `repas`, `menu`/`www/index`) et par `coaching.html` (+ copies
`www/`). Dépend d'`assets/core.js`, et de rien d'autre.

**Ce qu'il corrige.** Demande de Pablo (2026-09-02) : « pouvoir ajouter sa séance avant le
bilan pour voir exactement combien de grammes de muscle on a gagné et combien de graisse
brûlée au gramme près ». Le bilan du soir estimait les deux depuis
`onboarding.activite` — une case cochée **une fois pour toutes à l'inscription**. La même
valeur un jour de repos et un jour de squat : deux chiffres qui ne pouvaient pas bouger avec
ce que la personne avait réellement fait.

**Le parcours, exactement celui que Pablo a décrit** : calendrier (un `+` dans **chaque**
case) → groupe (Dos, Pectoraux, Bras… + « Détailler » pour en cumuler) → **modules de
machines** → séries **puis** reps → récap → validation. Plus une entrée « ✏️ Écrire à la
main » qui produit *la même structure* (`analyserTexte`) : « Développé couché 4x10, tirage
vertical 3 séries de 12 » se range comme trois taps.
- ⚠️ **Les jours À VENIR n'ont pas de `+` et ne répondent pas au tap.** Une séance est
  quelque chose qui a eu lieu ; laisser noter celle de jeudi prochain, c'est laisser le bilan
  compter du muscle construit dans le futur.
- ⚠️ **Séries et reps sur le MÊME écran, dans cet ordre** : les pastilles 1-8 posent les
  séries, les lignes de reps apparaissent ensuite. Deux écrans par exercice auraient doublé
  le nombre de plans pour une séance de six mouvements.
- ⚠️ **Toutes les pastilles JUSQU'À celle qu'on touche s'allument** : on choisit « quatre
  séries », pas « la quatrième ». Une seule pastille allumée se lisait comme un numéro d'ordre.
- ⚠️ **Changer le nombre de séries NE JETTE PAS les reps déjà saisies** (`poserNbSeries`) :
  la première version reconstruisait le tableau, donc passer de 4 à 5 effaçait les quatre
  valeurs réglées une par une juste avant. Les séries ajoutées reprennent la dernière valeur.
- ⚠️ **Trois séries d'office à la sélection d'une machine.** Une liste qui arrive à zéro
  série demanderait trois taps par exercice avant de pouvoir seulement enregistrer.
#### 📈 La PROGRESSION, mouvement par mouvement (2026-09-02)
« Une courbe de progression par exercice. » Le tonnage se comparait déjà d'une séance à la
suivante ; nulle part on ne voyait la SUITE — or c'est la seule chose qu'on vient chercher
dans un carnet d'entraînement.

`historiqueExo(cle, poids, n)` rend les séances où un mouvement a été fait ;
`mouvements(poids, n)` les résume par mouvement (séances, valeurs, record, charge la plus
lourde, écart premier→dernier). Deux écrans : la LISTE (une ligne par mouvement, sa
micro-courbe et son écart en %) et le DÉTAIL (grand graphique, dernière séance, record,
charge maxi, et toutes les séances datées).

> ⚠️⚠️ **UN POINT = UNE SÉANCE, PAS UN JOUR**, et c'est ce qui distingue ce graphique de
> celui du bilan. Là-bas, un jour non noté est un trou qu'il faut relier sans prétendre
> l'avoir mesuré (`relier()`). Ici il n'y a rien à combler : **chaque point est une mesure**.
> ⚠️ **L'axe des X est le TEMPS, pas le rang de la séance.** À rang égal, une reprise après
> trois semaines ressemblerait à une séance de plus — la courbe raconterait une régularité
> qui n'a pas eu lieu.
> ⚠️ **SANS CHARGE, ON NE TRACE PAS UN TONNAGE NUL** : on trace le nombre de répétitions, et
> l'écran le dit, mouvement par mouvement. Une courbe à zéro se lirait comme un effondrement
> alors qu'elle ne dit que « les kilos n'ont pas été renseignés ».
> ⚠️ **L'échelle ne part pas de zéro** — entre 2,8 t et 3,1 t la courbe serait plate alors
> que c'est +11 % — donc **le min et le max sont ÉCRITS** sous le graphique. Une courbe dont
> on ignore les bornes peut faire passer 3 % pour un envol.
> ⚠️ **Une seule séance ne trace PAS de ligne** (un point, et `pc` vaut `null`, pas 0 : zéro
> voudrait dire « stable », ce qui serait faux).
> ⚠️ **La liste des séances affiche les séries BRUTES** (`resumeReps`) : elle montrait
> « 4×9 » sur un 10-10-8-8, c'est-à-dire une moyenne arrondie présentée comme la valeur.
> ⚠️ **`MOIS_C` est écrit à la main**, pas tronqué : « septembre ».slice(0,4) donne « sept »
> sans point et `toLocaleString` rend « aou » — le défaut corrigé dans `coaching.html`.

Entrée : bouton **« 📈 Ma progression »** sur le calendrier, **masqué** tant qu'il n'y a rien
à tracer (un bouton qui mène à un écran vide est pire qu'un bouton absent).

#### 🗓 LE PROGRAMME DE LA SEMAINE, et l'OBJECTIF QUI S'ADAPTE (2026-09-02)
Demande de Pablo : « que ça adapte mon objectif calorique de mon J+1 et du même jour de la
prochaine semaine — si le lundi j'enregistre souvent des séances pecs et que mes besoins sont
de 3200 kcal, mettre par défaut 3500 le lundi », puis « demander également la programmation de
la semaine des séances le lundi », puis **« pas que les calories mais toutes les macros
s'adaptent »**.

**Ce qui manquait.** L'objectif valait `onboarding.tdee`, une constante posée à l'inscription :
le même chiffre le lundi de la salle et le dimanche du canapé. Les jours d'entraînement, on
« dépassait » un objectif qu'on avait justement raison de dépasser.

**`besoin(jour, poids, base)` — trois sources, dans cet ordre, jamais mélangées :**

| Source | Ce que c'est | Nature |
|---|---|---|
| `notee` | la séance **enregistrée** ce jour-là | **mesure** — ses kcal réelles |
| `programmee` | les groupes **programmés** ce jour-là | estimation, calibrée sur SES séances passées de ce type |
| `habitude` | ce qu'elle fait d'habitude **ce jour de semaine** | mesure, moyenne sur 8 semaines |
| `repos` / `irreguliere` | repos programmé, ou pas d'habitude établie | rien n'est ajouté, **et c'est dit** |

Plus le **lendemain** : un tiers des kcal de la séance de la VEILLE.

> ⚠️⚠️ **L'ÉCRAN DIT LAQUELLE DES TROIS PARLE** (`phraseBesoin`). Confondre « vous avez
> dépensé » et « vous dépenserez probablement » serait exactement l'invention que ce module
> s'interdit partout ailleurs. Et un objectif qui change tout seul d'un jour à l'autre, sans
> phrase, **se lit comme un bug**.
> ⚠️⚠️ **L'HABITUDE N'EST APPLIQUÉE QUE SI C'EN EST UNE** (`SEUIL_HABITUDE`, 60 % des 8
> derniers mêmes jours de semaine). En dessous on ne met RIEN plutôt qu'une fraction :
> « +140 kcal parce que vous vous entraînez un lundi sur trois » est un chiffre que personne
> ne peut vérifier, et il gonfle l'objectif deux fois sur trois — les jours où l'on n'y va pas.
> ⚠️ **Le lendemain n'est PAS de la dépense**, et il ne faut pas le présenter comme telle :
> l'après-séance (EPOC) est DÉJÀ dans les kcal de la veille. Ce qui reste à J+1, c'est la
> reconstruction. Sans cette distinction, on compterait deux fois la même séance.
> ⚠️ **Le jour courant est exclu du comptage de l'habitude** : il n'est pas fini, et une
> séance pas encore notée ferait chuter la fréquence de son propre jour.
> ⚠️ **L'objectif est arrondi à 50 kcal** : 3 520 se lit 3 500 — l'exemple de Pablo tombe
> juste, mesuré au banc sur une vraie séance pecs (43 min, 297 kcal → 3 200 + 300 = **3 500**).

**LE PROGRAMME** (`scProgramme`) — sept jours, des groupes ou « repos », **pré-remplis par
l'habitude** de chaque jour de semaine, et l'objectif du jour affiché à droite de chaque
ligne. Proposé **le lundi**, une fois par semaine, à **11 s** — après la planification des
repas (5 s), le guide du jour (6,5 s) et le bilan (9 s), et il renonce en voyant l'un d'eux
(`Natty.ecranOccupe`).
> ⚠️ **Une grille vide se valide telle quelle**, donc « repos toute la semaine » — le pire
> résultat possible. D'où le pré-remplissage : ce que la personne fait d'habitude est la
> meilleure proposition, et elle se corrige d'un tap.
> ⚠️ **On ne demande QUE LES GROUPES**, pas les machines : une semaine à l'avance, on ne sait
> pas encore quoi faire, et un formulaire complet ne serait jamais rempli.
> ⚠️ **L'objectif de chaque jour est affiché dans la liste** : c'est la raison d'être de
> l'écran. Sans lui, on remplit un agenda sans savoir pourquoi.
> 🔄 **Le programme vit en `localStorage`** (`natty_prog_<uid>`), comme les séances tant que
> `natty_seances.sql` n'est pas exécuté — et l'écran le dit.

#### ⚠️⚠️ `Natty.macrosJour` — LA formule, et elle vivait en QUATRE copies
« Pas que les calories mais toutes les macros s'adaptent. » La formule des cibles
(`prot = poids × 2`, `lip = 25 %`, `gluc = 50 %`) était recopiée **à l'identique** dans
`suivi.html` (`calcMacros` **et** `loadOnboarding`), `assets/creneaux.js` et
`assets/bilan.js`, chacune avec un commentaire « même formule que… ». Quatre copies d'une
formule figée, ça tenait ; quatre copies d'une formule qui gagne un supplément
d'entraînement, non — c'est la divergence payée entre `api/_nutrition.js` et `core.js`.

Elle vit maintenant dans **`assets/core.js`**, et le supplément s'y répartit :

| glucides | 60 % | le carburant de la séance, et ce qui recharge après |
|---|---|---|
| **protéines** | **25 %** | la reconstruction — **plafonnée à 2,4 g/kg** |
| **lipides** | **15 %** | le reste, sans en faire le véhicule des calories |

> ⚠️ **0,60 + 0,25 + 0,15 = 1** : le supplément se retrouve EXACTEMENT dans les trois macros
> (vérifié au banc, ±1 kcal). Une répartition qui ne somme pas à 1 afficherait des macros qui
> ne font pas le total annoncé juste au-dessus.
> ⚠️ **Le plafond de protéines déborde EN GLUCIDES**, il n'est pas jeté : sinon les macros
> cesseraient de faire le compte des calories. Au-delà de 2,4 g/kg rien ne montre de bénéfice,
> et un gros supplément aurait affiché un objectif qu'on n'atteint qu'en poudre.
> 🔄 ⚠️ **LA BASE, ELLE, NE SOMME PAS À 100 %** — 25 % + 50 % + 2 g/kg ≈ 95 % des calories.
> C'est **préexistant**, partagé par les quatre copies, et **non corrigé** : rééquilibrer la
> base changerait l'objectif de tous les comptes du jour au lendemain. À trancher avec Pablo.

**Deux cibles dans `assets/bilan.js`, et les confondre serait un contresens** :
- **`cible`** = la **dépense** de maintien. C'est elle que `corpsDuJour` lit pour le déficit,
  et une dépense ne monte pas parce qu'on a l'INTENTION de s'entraîner — elle monte parce
  qu'on s'est entraîné, et ces kcal sont ajoutées à part (`kcalSeance`).
- **`cibleDu(jour)`** = l'**objectif** de ce jour-là, supplément compris. C'est à lui qu'on
  compare ce qui a été mangé — sinon un jour de salle serait noté « trop mangé » pour avoir
  mangé ce qu'il fallait.
> ⚠️ `analyserJour(e, profil, jour)` reçoit le jour **explicitement** : sur une journée sans
> repas, `e` est `undefined` et la date serait perdue, donc l'objectif d'un lundi de salle non
> journalisé retomberait sur celui d'un dimanche.

**Mesuré au banc, à 80 kg / 3 200 kcal de base**, +300 kcal de séance :
`160 → 179 g` de protéines · `400 → 445 g` de glucides · `89 → 94 g` de lipides ·
`3 200 → 3 500 kcal`. **Sans séance ni `assets/seance.js`, tout est identique au chiffre
près** — personne ne voit son objectif changer pour avoir installé une mise à jour.

#### ⚠️⚠️ LA CHARGE (2026-09-02, troisième passage — « oui »)
Elle avait été écartée deux fois, et le motif tenait : « un champ de plus par série ferait
abandonner la saisie ». Ce qui la rend tenable, c'est qu'elle n'est PAS un champ par série —
**UNE valeur par exercice, PRÉ-REMPLIE avec la dernière fois sur ce mouvement**, et un
dépliant « charge différente par série » pour ceux qui pyramident. À la deuxième séance, on
ne la retape pas : on la corrige quand elle a bougé, et la surcharge progressive devient
visible sans y penser.

| Lecture | Nature | Modèle |
|---|---|---|
| `chargeDe(e, i)` | **saisi** | `charges[i]` s'il y en a, sinon `charge` |
| `chargeReelle(e, i, poids)` | mesuré | la charge saisie **plus** `pdc × poids` sur les mouvements au poids du corps |
| `tonnage(s, poids)` | **MESURE** | Σ charge réelle × reps — la seule grandeur non estimée de tout le module |
| `intensiteRelative(e, poids, sauf)` | mesuré | charge du jour ÷ meilleure charge des 8 dernières semaines sur CE mouvement |
| `metEffectif` / `facteurCharge` | estimé | le MET et le volume, multipliés par l'intensité **bornée** ([0,80 ; 1,20] et [0,80 ; 1,10]) |
| `derniereCharge(cle, sauf)` | mesuré | ce qui pré-remplit le champ |
| `progressionExo(e, poids, sauf)` | **MESURE** | tonnage du jour contre la dernière séance où ce mouvement a été fait |

> ⚠️⚠️ **ELLE RESTE FACULTATIVE, ET C'EST STRUCTUREL.** Une charge à `null` n'est pas une
> charge à zéro : sans elle, tout retombe **exactement** sur le modèle d'avant — vérifié en
> A/B au banc (même volume, mêmes kcal, au chiffre près). Sans cette règle, ajouter le champ
> aurait cassé toutes les lignes déjà en base et puni ceux qui ne le remplissent pas.
>
> 🔴 ⚠️⚠️ **`sauf` EXCLUT LE JOUR ÉVALUÉ DE SA PROPRE RÉFÉRENCE, et c'était un défaut trouvé
> au banc.** Une séance enregistrée entre dans le maximum des huit semaines : un RECORD se
> comparait donc à lui-même et rendait **exactement 100 %**. Le facteur d'intensité ne pouvait
> alors *jamais* dépasser 1 — une séance lourde n'était pas récompensée, une séance légère
> était pénalisée. C'est le plafond à 1 du facteur séance (règle 45) sous un autre nom.
> Toutes les fonctions de séance passent donc `s.jour`, et `derniereCharge` fait de même :
> sans lui, une séance rouverte pour correction annonçait « Comme la dernière fois (80 kg) »
> en regardant les 80 kg qu'on avait sous les yeux.
> Vérifié après correction : un record du jour rend **120 %**, et son volume dépasse celui
> d'une séance neutre.
>
> 🔴 ⚠️ **`pdc` N'EST PORTÉ QUE PAR LES MOUVEMENTS OÙ LE CORPS *EST* LA CHARGE** — traction,
> pompes, dips, abdos, fentes. Le **squat** l'a porté un moment : sans charge saisie, une
> séance de 7 × 5 squats annonçait « **2,8 t soulevées** » alors que RIEN n'avait été
> renseigné. La barre est la charge d'un squat, et une barre qu'on ne nous a pas dite ne se
> devine pas — un tonnage inventé est exactement ce que ce module s'interdit. Sur une
> traction, au contraire, le poids du corps n'est pas une supposition : c'est la charge, et
> on la connaît (3 × 8 à 80 kg = 1 920 kg, +20 kg de lest = 2 400).
>
> 🔴 ⚠️ **`demarrer()` JETAIT LES CHARGES D'UNE SÉANCE QU'ON ROUVRAIT.** Sa liste de champs
> est écrite à la main et s'arrêtait à `series` : rouvrir une séance pour corriger UNE
> répétition effaçait toutes les charges, et l'enregistrement qui suit les perdait pour de
> bon. Même famille que « changer le nombre de séries ne jette pas les reps déjà saisies ».
>
> ⚠️ **Le « kg » est POSÉ À CÔTÉ du champ par série, pas seulement en indication de saisie** :
> rempli, un champ ne montre plus son indication, et la ligne se lisait « 3 · 75 · 8 reps » —
> deux nombres nus dont un sans unité.
> ⚠️ **Une chaîne vide remet à `null`, PAS à zéro.** « Je ne sais pas » et « je n'ai rien
> chargé » ne sont pas la même chose : la première laisse le modèle neutre, la seconde
> annoncerait un tonnage nul. Même règle sur une série non renseignée d'une pyramide : elle
> est ignorée, pas comptée 0.
> ⚠️ **Le pas du ± suit le matériel** : 5 kg sur une barre ou une machine lourde, 2,5 kg sur
> des haltères et des poulies. Un pas unique de 2,5 kg demande quatre taps pour un
> changement de disque.
> ⚠️ **La borne porte sur le MET, donc l'effet net sur les kcal est de 1,24 et non 1,20** :
> on retire 1 MET (le repos, déjà compté par `tdee`). Mesuré, et sans conséquence — ce qu'on
> voulait empêcher, c'est qu'une charge dix fois trop haute double la journée.

**Ce que la charge fait au bilan**, mesuré à alimentation identique (80 kg, 4 séries) :

| Séance | Muscle estimé |
|---|---|
| sans charge saisie | 46 g |
| charge = son habituel | **46 g** (strictement neutre) |
| charge = un record | **49 g** |

> ⚠️ **Et l'inverse arrive, volontairement** : sur une séance longue (stimulus déjà saturé)
> avec un apport juste, charger plus fait **baisser** le muscle estimé (27 → 25 g) — une
> séance plus lourde creuse le déficit. C'est la physiologie, et c'est déjà la phrase que
> `assets/bilan.js` met **en premier** quand le facteur énergie est bas (« manger un peu plus
> les jours de salle fait monter les deux chiffres à la fois »).

🔴 ⚠️ **« Vélo 20 min » VALAIT 3 × 15 MIN** — défaut PRÉEXISTANT de `analyserTexte`, trouvé
en écrivant les essais de la charge : sans motif « n × n », la ligne retombait sur le forfait
« 3 séries de la valeur type », donc 45 minutes de vélo pour 20 annoncées, soit plus du
double de calories. Un exercice qui se compte en minutes ou en secondes et qui porte un
nombre suivi de son unité vaut désormais UNE série de cette durée.
⚠️ **La saisie libre lit aussi la charge** (« Développé couché 4x10 à 80 kg », « @25 »), et
**l'unité est EXIGÉE** : sans elle, « 4x10 » offrirait deux nombres à confondre avec un
poids et « 20 min » deviendrait 20 kg. Le morceau reconnu est retiré du nom, sinon « 80kg »
resterait dans le libellé de l'exercice.

#### ⚠️⚠️ TOUT EST CALCULÉ EXERCICE PAR EXERCICE (2026-09-02, second passage)
Demande de Pablo : « ça ne doit pas être uniquement 48 g, ça doit être des vrais calculs en
fonction de ce qu'il a dépensé pendant sa séance grâce à la saisie de ses exercices ; ça doit
vraiment être personnalisé en fonction de la qualité d'entraînement ET de nutrition ».

**Ce que faisait la première version, et pourquoi ça ne pouvait pas tenir.** Elle comptait
`séries × 2,2 min` et rien d'autre. Deux séances de 7 séries coûtaient donc **rigoureusement
la même chose**, qu'il s'agisse de 7 × 20 reps au leg extension ou de 7 × 5 reps de soulevé de
terre : ni les reps saisies, ni le mouvement choisi n'entraient dans le résultat. La moitié de
ce que la personne venait de taper ne servait à rien — d'où un chiffre qui ressemblait à une
constante, parce que c'en était presque une.

**Chaque exercice porte maintenant SON temps et SON coût** :

| Lecture | Nature | Modèle |
|---|---|---|
| `series()` / `reps()` | **saisi** | — |
| `dureeExo(e)` | déduit | reps × `SEC_PAR_REP` (3,5 s en poly, 3 s en guidé) + séries × `REPOS_S` (150 / 90 / 45 s) |
| `kcalExo(e, poids)` | **estimé** | `(MET − 1) × poids × durée de CET exercice` |
| `kcal(s, poids)` | **estimé** | somme des exercices × (1 + `epocCoef`) |
| `epocCoef(s)` | **estimé** | 5 → 13 % selon la part de polyarticulaire de la séance |
| `poidsSerie(r)` | modèle | 1 entre 5 et 25 reps, déclin progressif au-delà et en deçà |
| `volumePondere(s)` | modèle | Σ `poidsSerie(reps) × STIM[type]` (poly 1,15 · guidé 1 · statique 0,55 · cardio 0,15) |
| `stimulus(auj, hier)` | **estimé** | `(volume du jour + volume de la veille / 2) / VOLUME_PLEIN`, borné à 1 |
| `qualiteEntrainement(j, h)` | **estimé** | `stimulus × fFreq`, où `fFreq` = 0,85 → 1,00 selon les passages du groupe dans la semaine |

**Mesuré au banc, à 80 kg** — c'est ce qui prouve que la saisie sert :

| Séance | Durée | kcal | Volume pondéré | Stimulus |
|---|---|---|---|---|
| squat + soulevé, 7 × 5 | 20 min | 147 | 8,0 | 81 % |
| machines, 7 × 20 | 18 min | 93 | 7,0 | 70 % |
| pecs mixte, 7 séries | 18 min | 125 | 7,6 | 76 % |
| vélo, 45 min | 45 min | 378 | 0,1 | 1 % |
| gainage, 4 × 45 s | 6 min | 21 | 1,7 | 17 % |

> ⚠️⚠️ **ON RETIRE 1 MET, ET CE N'EST PAS UN DÉTAIL.** Un MET vaut le métabolisme de repos, et
> `onboarding.tdee` le compte **déjà** pour les 24 h de la journée, séance comprise. Le MET
> brut compterait une heure de repos deux fois — ~70 kcal offertes par heure de salle, donc
> ~9 g de graisse par séance qui n'ont pas été puisés. Le genre de cadeau qui rend un bilan
> flatteur et faux.
> ⚠️⚠️ **LA PLAGE DE REPS PLEINE EST LARGE (5 à 25), ET ELLE ÉTAIT FAUSSE.** Réglée d'abord sur
> 6-20, elle punissait les séries lourdes : mesuré, sept séries de squat à 5 reps rendaient un
> volume de **2,8** contre **7,0** pour sept séries de leg extension à 20. Le modèle annonçait
> qu'une séance lourde construit deux fois moins — à l'envers de ce que montrent Schoenfeld et
> ses répliques (de ~30 à ~85 % du maximum, l'hypertrophie est comparable dès lors que la série
> est menée près de l'échec, soit environ 5 à 30 reps).
> ⚠️ **`VOLUME_PLEIN` vaut 10 séries PONDÉRÉES**, pas 10 séries brutes. Et ce n'était pas 6 :
> une séance ordinaire de 7 séries saturait le facteur à 100 %, donc une séance légère et une
> séance lourde donnaient le même stimulus.
> ⚠️ **La VEILLE compte pour moitié** : la synthèse protéique reste élevée ~48 h. Sans ce
> report, un jour de repos entre deux séances afficherait « 0 g de muscle » — or c'est
> précisément le jour où il se construit.
> ⚠️ **LA FRÉQUENCE HEBDOMADAIRE ENTRE DANS LE CALCUL** (`frequenceGroupes`). À volume égal, un
> muscle travaillé deux fois dans la semaine construit davantage qu'en une seule grosse séance.
> C'est l'un des points les plus consensuels de la littérature, et il est **invisible** pour un
> modèle qui ne regarde que la journée — donc invisible dans la première version. Il MODULE
> (0,85 → 1,00) et ne commande pas : sinon le chiffre du jour dépendrait des six jours
> précédents plus que de la séance elle-même.
> ⚠️ **`t: 'poly'` n'est PAS stocké en base** : `normaliser()` ne le copie pas, et `typeDe()` le
> retrouve depuis le catalogue par la `cle`. Une ligne ancienne, ou un exercice tapé à la main
> sans clé, retombe sur `'guide'` — le comportement le plus neutre, jamais une exception ni un
> zéro.

**Persistance** : table `seances` (`natty_seances.sql`, §4), repli `localStorage` tant qu'elle
n'existe pas — et les deux écrans **le disent** (« gardées sur cet appareil uniquement »)
plutôt que de laisser croire à une synchronisation qui n'a pas lieu. Même contrat que
`materiel` et `garde_manger`, **clé primaire `(user_id, jour)`** comprise : `enregistrer()`
écrit en `merge-duplicates` **sans** `?on_conflict=`, donc PostgREST résout sur la clé
primaire. Une ligne par JOUR, et c'est un choix de produit : le calendrier montre un jour, pas
une liste ; deux entraînements le même jour sont deux blocs dans le même `exos`.

⚠️ **`exos` ne porte RIEN de calculé** — ni le nombre de séries, ni les reps totales, ni les
kcal. Les trois se déduisent, et les stocker en ferait une seconde vérité qui dériverait au
premier ajustement du modèle : c'est exactement ce qui est arrivé entre `api/_nutrition.js` et
`assets/core.js`, et cette divergence-là s'est payée en macros fausses envoyées par
notification.

⚠️ **Le texte brut de la saisie libre est CONSERVÉ** (`libre`) même quand l'analyse a réussi.
Elle peut se tromper ; jeter ce que la personne a écrit rendrait l'erreur irréparable.

⚠️ **`nsea` est dans `PLEIN_ECRAN` d'`assets/core.js`.** Une saisie de six exercices prend
plusieurs minutes : sans cette entrée, le guide du jour et le bilan du soir viendraient se
poser par-dessus au bout de leurs 6,5 et 9 secondes, en plein réglage des séries.

⚠️ **`#nsea:not(.on){pointer-events:none}`** — règle 41. Le nœud survit à son fondu : invisible
et cliquable, il avalerait les taps une demi-seconde après la fermeture.

**Vérifié en navigateur** (375 × 812, thèmes clair ET sombre, doublures de `fetch`) : le
calendrier et ses `+`, la navigation de mois (le mois suivant désactivé quand il est à venir),
les jours à venir inertes, le parcours complet Dos → 2 machines → séries/reps → récap →
enregistrement → félicitation (+40 XP), la persistance relue par le module ET dans le
`localStorage` brut, l'événement `natty:seance-ajoutee` qui repeint le panneau tout seul, la
saisie libre (4x10 et « 3 séries de 12 » reconnus, un exercice inconnu gardé tel quel), les
interactions de reps (« 12 partout », ±, plancher à 1, troncature sans effacement), et
l'aller-retour depuis le bilan avec **recalcul effectif** des deux chiffres.

**Vérifié aussi pour la charge** (même banc, plus 30 contrôles de modèle en Node) : le champ
pré-rempli à 80 kg après avoir rouvert la séance (le défaut de `demarrer()`), le ± au pas de
5 kg sur une barre, le dépliant par série et son retour, le tonnage qui suit la frappe
(85-85-75-70 → 2,9 t), la persistance de `charge` ET de `charges` en `localStorage`, la
tuile « de tonnage soulevé » et la pyramide « 20-22,5-25 kg » dans le récap comme dans la
séance relue, la ligne « 5 t soulevées » de la décomposition du bilan, « ~18 min · 5 t » dans
le résumé, **aucun débordement horizontal** sur les quatre écrans (375 = 375), et le module
toujours noir dans les deux thèmes pendant que son panneau suit le thème.

🔄 **Non vérifié sur téléphone ni avec une vraie session** : tout a tourné contre des doublures
(les 401 de la clé anon sur un jeton factice). Restent à juger sur un iPhone : la vibration de
chaque tap (`navigator.vibrate`), le rythme des transitions, et la zone sûre du bas.
✅ **`natty_seances.sql` EST exécuté** — vérifié à la clé anon le 2026-09-16 (§4). Les séances suivent donc la personne d'un appareil à l'autre.
🔄 **Les XP des séances ne parlent ni à ceux des recettes ni à ceux de `narration.html`** —
trois compteurs, comme déjà noté en §8. Les réunir est une décision produit.

### `assets/cine.js` — la couche cinématique partagée
Chargée par les six écrans porteurs de la nav, **avant** `seance.js` et `bilan.js` (+ copies
`www/`). Ne dépend de rien, et les deux modules savent s'en passer.

**Pourquoi elle existe.** Demande de Pablo (2026-09-03) : « rends le bilan ainsi que la saisie
des séances plus cinématique, avec plus de transitions d'animations et d'illustrations SVG ».
Les deux écrans sont noirs, plein écran, et racontent une séquence — ils veulent exactement le
même vocabulaire. Le recopier dans les deux fichiers, c'est deux vocabulaires qui divergent à
la première retouche : `api/_nutrition.js`, les ombres de `suivi.html`, le « Découvrir » de
Repas (règle 44).

| Ce qu'elle donne | |
|---|---|
| `illu(nom, {taille, halo})` | **19 illustrations** au trait, boîte de 64, `currentColor` |
| `[data-c="1..8"]` | entrées échelonnées ; `data-ce` varie la forme (`ample`, `cote`, `volet`) |
| `compteur(el, v, o)` | un nombre qui monte, **avec son filet** |
| `vok(taille)` | la coche verte, anneau puis coche |
| `animer(hote, ms)` | arme la scène **et pose LE FILET** |

> ⚠️⚠️ **LE FILET EST LA PIÈCE MAÎTRESSE, PAS UNE PRÉCAUTION.** Une page qui ne PEINT PAS ne
> reçoit aucune `requestAnimationFrame` et ne joue **aucune** animation CSS : app en
> arrière-plan, onglet caché, écran verrouillé. Tout ce qui part d'`opacity:0` y RESTE — c'est
> ainsi que le compteur du bilan annonçait « 0 g » sur 250, que le « +0 XP » des recettes est
> arrivé, et que le trait de `planning.js` n'a jamais été dessiné. `animer()` pose donc, **par
> `setTimeout`**, une classe `nc-pret` qui force tout à son état final. On peut dès lors animer
> librement : le pire cas devient un écran qui apparaît d'un coup, jamais un écran vide.
> **Mesuré au banc** : animation neutralisée, un `[data-c]` calcule `opacity: 0` sans le filet
> et `1` avec.
> ⚠️ **Les boucles en sont exclues** (`.b`, `.m`, `.r`, le halo) : les figer les arrêterait sur
> une image quelconque, et leur état final ne porte aucune information.
> ⚠️ **`animation` EST UNE PROPRIÉTÉ UNIQUE.** Une seconde règle qui la redéclare écrase la
> première — c'est ce qui a laissé les illustrations de `planning.js` invisibles. Ici chaque
> élément n'a qu'UNE déclaration.
> ⚠️ **Les tracés sont en `forwards`, JAMAIS `both`.** Avec `both`, l'état `from` (donc
> `stroke-dashoffset` plein, donc invisible) s'applique pendant le délai — et une page qui ne
> peint pas y reste. Sans délai, l'animation démarre tout de suite et il n'y a rien à voir
> avant.
> ⚠️ **Le module ne fixe AUCUNE couleur.** Tout est en `currentColor`, halo compris : c'est
> l'hôte qui décide, et un seul dessin sert les deux thèmes (règle 33). `seance.js` et
> `bilan.js` posent leur `color` sur le conteneur.
> ⚠️ **Les illustrations sont DÉCORATIVES**, et c'est ce qui les autorise à partir d'une
> opacité nulle. Les chiffres, eux, passent par `compteur()` — qui a son propre filet.

**Ce que ça change à l'écran** — chaque scène de la saisie et du bilan porte désormais son
illustration et ses entrées échelonnées : calendrier, muscle, machine, poids/chrono, courbe,
semaine, haltère côté séances ; lune, assiette, question, cible, cœur/flamme, courbe, trophée
côté bilan. La fin d'une séance devient une vraie célébration — trophée en fond, coche verte
tracée par-dessus, XP et trois chiffres qui montent.
> ⚠️ **L'illustration du corps suit le RÉSULTAT** : la flamme quand le corps a puisé, le cœur
> quand il a construit. Une seule image pour les deux ferait passer un jour de déficit pour un
> jour de gain.
> ⚠️ **Le programme de la semaine ne rejoue PAS son entrée à chaque tap** (`PE.peint`).
> `peindreProgramme` rappelle `scene()` à chaque geste : sans ce drapeau, le titre et
> l'illustration repartiraient de zéro à chaque case touchée, et l'écran clignoterait sous le
> doigt. Même famille que le « contenu réécrit seulement si son rôle change » de `journee.js`.
> ⚠️ **Le trophée de la fête est en `position:absolute`** : laissé dans le flux, il pousserait
> la coche de 100 px et la composition sauterait entre l'arrivée et la fin.
> ⚠️ **L'écran des séries reste NU, et c'est un choix.** C'est celui où l'on tape le plus —
> charge, pastilles, ± des reps — et 78 px de dessin pousseraient les pastilles sous le pli sur
> un petit téléphone. L'icône de la machine y entre par le CÔTÉ (`data-ce="cote"`) : le
> mouvement suffit à marquer le passage.

#### Le glissement latéral, et les quatre modules qui ont adopté le filet (2026-09-03)
Second passage, sur les trois pistes que Pablo a reprises telles quelles.

**1. Le passage d'une scène à l'autre GLISSE au lieu de fondre.** `NattyCine.passage(sens)`
nomme les quatre classes ; le fondu vertical d'origine reste comme repli quand `cine.js`
manque. Adopté par `assets/seance.js` (avec un SENS : `‹` et les boutons de retour repartent
vers la droite) et par `assets/bilan.js` (séquence sans retour, donc toujours vers l'avant).

> ⚠️⚠️ **LE `:not(…)` SUR LA RÈGLE DE REPLI EST INDISPENSABLE, ET C'EST *LE* PIÈGE DE CE
> DÉPÔT.** `animation` est une propriété UNIQUE : `#nsea .sc` (1,1,0) et `#nbil .bloc.sort`
> (1,2,0) écrasent `.nc-e-av` (0,1,0) quoi qu'il arrive dans l'ordre des feuilles. Sans
> `#nsea .sc:not(.nc-e-av):not(.nc-e-ar)`, le glissement ne se serait **jamais** joué — et
> rien ne l'aurait signalé, exactement comme `.respire` écrasant `.trace` dans `planning.js`.
> Vérifié en mesurant `animationName` : `ncEavIn` en avant, `ncEarIn` en arrière.
> ⚠️ **`overflow-x:hidden` sur les colonnes défilantes.** Un bloc pleine largeur translaté de
> 34 px élargit le document d'autant : la page part en défilement HORIZONTAL pendant un tiers
> de seconde. Mesuré pendant la transition — `scrollWidth` reste à 375.
> ⚠️ **Le sens est une variable de MODULE**, remise à « on avance » après chaque scène. Le
> porter dans `E` le perdrait à la fermeture ; le passer en argument aux vingt `sc*()`
> laisserait ceux qu'on oublie repartir dans le mauvais sens.

**2. `planning.js`, `journee.js` et `recette.js` ont adopté LE FILET** — une ligne chacun, à
l'endroit où le plan est ajouté au DOM. C'est la seule chose qu'ils empruntent : **leurs
illustrations restent les leurs** (l'arc de `journee.js`, les 16 gestes de `recette.js`, les
SVG de `planning.js` sont leur identité, les remplacer serait une régression). Ces trois
modules avaient chacun payé le même défaut séparément — le trait jamais dessiné, le compteur
d'XP bloqué à zéro, les animations gelées au banc ; ils sont maintenant couverts en entier.
`social.html` charge donc `cine.js` lui aussi, puisqu'il porte `recette.js` et `planning.js`.

**3. Les écrans nus ont reçu leur illustration** : la saisie libre (bulle de question), le
détail d'un mouvement (poids ou séries selon qu'une charge est connue), l'état vide de la
progression (courbe), et la question « Vous avez bougé ? » du bilan (haltère).

### `assets/bilan.js` — le récap du soir, et celui du samedi
Plein écran qui raconte la journée qui vient de se passer : ce qui a été mangé, ce que la
personne en pense (trois questions), ce que les chiffres en disent (quatre critères), ce que
son corps en a fait, et où elle en est depuis un mois. **Le samedi soir, la même séquence
porte sur les sept jours.** Chargé par les écrans porteurs de la nav (`suivi`, `repas`,
`menu`/`www/index`) + copies `www/`. Dépend d'`assets/core.js` ; utilise `creneaux.js` s'il
est là et sait s'en passer.

**LA SÉANCE ENTRE DANS LES DEUX CHIFFRES** (2026-09-02, voir `assets/seance.js` ci-dessus).
Une scène **`scSeance`** s'intercale entre l'analyse et le corps : « Vous avez bougé
aujourd'hui ? », ou le récap de la séance déjà notée.
- ⚠️ **SA PLACE DANS LA SÉQUENCE EST TOUT L'INTÉRÊT.** Posée après l'écran du corps, la
  question aurait été une formalité : on aurait déjà lu ses deux chiffres, et les corriger
  après coup revient à dire que le premier affichage était faux.
- ⚠️ **`ouvrirSaisieSeance()` RECALCULE au retour** — `S.corps`, `S.serie30` et `S.sem`.
  Reprendre `S.corps` tel quel afficherait les chiffres d'AVANT : on aurait ajouté dix séries
  pour voir le même « 12 g ».
- ⚠️ **La scène est sautée SANS UN MOT si `assets/seance.js` n'est pas chargé.** Un écran qui
  demande d'ajouter une séance sans rien pour la recevoir est pire qu'un écran absent — c'est
  le défaut du bouton « Continuer avec Apple » (§11).
- **Graisse** : `dépense = tdee + kcal de la séance`, celle-ci calculée **exercice par
  exercice** (voir le tableau d'`assets/seance.js`). Le déficit cesse d'ignorer une heure de
  salle, et deux séances de même nombre de séries ne rendent pas le même chiffre.
- **Muscle** : `plafond biologique × qualité nutritionnelle × facteur séance`, où
  `séance = 0,30 + 1,30 × qualiteEntrainement`.

#### ⚠️⚠️ LA QUALITÉ NUTRITIONNELLE, ET POURQUOI CE N'EST PLUS UN RATIO (2026-09-02)
Même demande de Pablo : « personnalisé en fonction de la qualité d'entraînement ET de
nutrition ». La version précédente avait deux facteurs, et les deux étaient faibles :
`min(1, protéines / (poids × 2))` comparait à une cible **arbitraire** — 2 g/kg est le HAUT de
la fourchette utile, donc quelqu'un à 1,8 g/kg (un apport excellent) plafonnait à 90 % pour
rien — et la rampe d'énergie partait de 85 %, un seuil sans justification mesurable. Surtout,
aucun des deux ne regardait la **répartition**, alors que la base la connaît repas par repas.

`qualiteNutrition(a, profil, depense)` rend trois termes, chacun tiré d'une mesure :

| Terme | Mesure | Rampe |
|---|---|---|
| `fProt` | protéines en **g/kg de poids de corps** | 0 sous 0,8 · 1 à 1,8 · plateau au-delà |
| `fEnergie` | apport / dépense **réelle du jour** (séance comprise) | 0 sous 0,80 · 1 à 1,00 |
| `fRepart` | repas ayant porté ≥ 0,25 g/kg de protéines | 0 → 1 sur 3 doses |

`note = fProt × fEnergie × (0,85 + 0,15 × fRepart)`.

> ⚠️ **Les deux premiers se MULTIPLIENT parce qu'ils sont tous deux LIMITANTS** : des protéines
> sans énergie ne construisent rien, et l'inverse non plus. C'est la loi du minimum, pas une
> moyenne — une moyenne laisserait un excellent apport protéique compenser un jeûne.
> ⚠️ **La répartition MODULE, elle ne commande pas** (0,85 → 1,00). La synthèse protéique
> répond à des doses et retombe entre deux : 160 g pris en un seul repas ne valent pas 160 g
> sur quatre. Mais un apport total excellent mal réparti reste un bon apport.
> ⚠️ **`analyserJour` DOIT transmettre `protRepas`.** Il ne le faisait pas : le champ arrivait
> `undefined`, donc « aucun repas n'a porté une dose utile » s'affichait juste sous « 1,7 g par
> kilo » — deux lignes du même écran qui se contredisaient. Trouvé à l'écran.
> ⚠️ **Ce modèle change les chiffres de TOUT LE MONDE**, y compris de qui ne journalise pas ses
> séances (leur facteur séance reste à 1, mais leur nutrition passe par la nouvelle échelle).
> C'est assumé : g/kg est la grandeur que la littérature utilise, et l'ancienne cible à 2 g/kg
> pénalisait des apports excellents.

**Mesuré au banc, à 80 kg, séance lourde identique (156 kcal)** — chaque saisie déplace le
résultat, ce qui était tout l'enjeu :

| Nutrition | Muscle | Graisse |
|---|---|---|
| 1,9 g/kg · 2 900 kcal · 4 repas | 43 g | 7 g |
| 1,9 g/kg · 2 900 kcal · **1 repas** | 39 g | 7 g |
| **0,9 g/kg** · 2 900 kcal · 4 repas | 4 g | 7 g |
| 1,9 g/kg · **2 300 kcal** · 4 repas | 0 g | 85 g |
| 1,9 g/kg · **3 300 kcal** · 4 repas | 48 g | 0 g |
| **2,6 g/kg** · 2 900 kcal · 4 repas | 43 g (plateau) | 7 g |

Et à nutrition identique, séances différentes : **27 g** (7 séries lourdes) · **28 g**
(7 séries machines) · **36 g** (les mêmes, groupe vu deux fois dans la semaine) · **24 g**
(repos, mais séance la veille) · **10 g** (aucune séance).

**LA DÉCOMPOSITION EST À L'ÉCRAN** (`decompositionHTML`). Un total seul est un nombre qu'on
croit ou pas ; posé à côté de ses facteurs — chacun avec la mesure dont il sort — il devient
vérifiable, et on voit **lequel** retient le résultat. C'est aussi ce qui rend le conseil
évident : le facteur le plus bas est ce qu'il y a à corriger demain.
- ⚠️ On affiche **la mesure, pas seulement le pourcentage** : « Protéines 100 % » ne dit rien
  de vérifiable, « 1,9 g par kilo » se recompte.
- ⚠️ La ligne **Entraînement est absente** quand la personne ne journalise pas : elle vaudrait
  100 % sans rien mesurer, donc elle mentirait par omission.
- ⚠️ Classes **`.dcp`/`.dc`**, pas `.crs`/`.cr` — ces deux-là appartiennent déjà aux quatre
  critères, avec un `display:flex` en rangée et des enfants `.e .b .n .d .j .p`. Les réutiliser
  posait les trois lignes côte à côte.
- ⚠️ **La réserve du bas réserve désormais la barre ENTIÈRE** (`cta.offsetHeight + 14`).
  L'ancien calcul retirait `b1.offsetTop` au motif que le tiers haut de la barre est un dégradé
  transparent — vrai, mais un texte posé là est ATTÉNUÉ, pas lisible. Mesuré depuis que cet
  écran porte la décomposition : la mention « Estimations, pas des mesures » finissait 34 px
  sous le haut de la barre, à demi effacée. C'est la ligne qui ne doit jamais l'être.

> ⚠️⚠️ **LE PLAFOND DOIT ÊTRE > 1, ET C'EST UN DÉFAUT TROUVÉ AU BANC.** Il valait d'abord 1 —
> exactement la valeur de quelqu'un qui ne journalise pas. Journaliser ne pouvait donc
> **jamais** augmenter l'estimation : au mieux elle restait égale, et la séance faisait en plus
> monter la dépense, donc baisser le facteur énergie. Mesuré : **21 g de muscle sans séance
> contre 13 g avec, à alimentation identique**. L'écran répondait « vous avez construit
> MOINS » à quelqu'un qui venait de déclarer sa séance — l'inverse exact de ce que la
> fonctionnalité promet. Le couple 0,30 / 1,60 **redistribue** la semaine sans la gonfler :
> quatre jours pleins et trois de repos donnent (4 × 1,6 + 3 × 0,3) / 7 ≈ 1,04. On ne dit pas
> « vous construisez plus qu'avant », on dit « voilà QUAND vous construisez ». Remesuré après
> correction, en mangeant à hauteur d'une journée d'entraînement : **48 g** un jour de salle
> contre **12 g** un jour de repos, et **40 g** pour qui ne journalise pas.
>
> ⚠️⚠️ **ET RIEN DE TOUT ÇA NE S'APPLIQUE À QUI NE JOURNALISE PAS** (`journalise()`, 21 jours).
> `facteurSeance` vaut alors 1 et le calcul est celui d'avant, au gramme près. Sans ce
> garde-fou, la mise à jour aurait divisé par trois les estimations de tous les comptes
> existants du jour au lendemain — un changement de modèle qui ressemble à une régression de
> forme physique.
> ⚠️ **`journalise` est calculé UNE FOIS pour toute la série**, pas jour par jour : sinon les
> jours de repos basculeraient sur l'ancien modèle et les jours de salle sur le nouveau, donc
> deux échelles dans le même graphique.
> ⚠️ **Le cas contre-intuitif est NOMMÉ à l'écran.** Une séance fait monter la dépense : à
> apport égal, le muscle construit baisse. C'est la physiologie, mais sans explication ça se
> lit comme un bug. La phrase passe donc en premier quand `facteurEnergie < 0,5` — et ce qui
> manque est une assiette, pas une série.

#### La note en DEUX TEMPS, et une seule DA pour tout le bilan (2026-09-04)
Demande de Pablo : « il faut qu'il y ait seulement d'abord la barre de progression
en héros avec son animation et le pourcentage, sans rien d'autre ; après elle se
déplace pour laisser apparaître les autres stats », et « tout le bilan doit avoir
exactement la DA de cette page de progression, avec les couleurs adaptées ».

**1. L'écran de la note s'ouvre sur la jauge SEULE.** `ecranNote()` sert le bilan
du jour comme celui de la semaine — deux présentations de la même note finiraient
par diverger, et on ne saurait plus si « 62 » veut dire la même chose d'un écran à
l'autre. La jauge naît dans une bande de `min(50vh,400px)`, agrandie de 16 %, seule
au milieu de l'écran ; à 2,1 s la bande se referme, la jauge reprend sa taille, et
ce qui l'explique paraît en dessous.
> ⚠️ **UN SEUL BLOC, PAS DEUX SCÈNES.** `bloc()` fait GLISSER le plan sortant : la
> jauge partirait par la gauche et reviendrait par la droite — elle serait
> REMPLACÉE, pas déplacée. C'est le même élément qui se réduit, et c'est ce
> mouvement continu qui relie les deux temps.
> ⚠️ **Le passage est piloté par un `setTimeout`, jamais par `transitionend`** :
> sur une page qui ne peint pas, aucune transition ne se joue et l'événement
> n'arrive JAMAIS — l'écran resterait sur sa jauge, sans ses critères, et rien ne
> le dirait (règle 43).
> ⚠️ **Le contenu du second temps est INJECTÉ au moment où il paraît**, il n'est
> pas posé puis découvert : ses `[data-in]` sont des animations à délai, elles se
> seraient jouées — donc terminées — pendant que le bloc était caché, et tout
> serait apparu d'un coup. Le filet de `cine.js` est réarmé après l'injection,
> sinon les nouveaux `[data-in]` naîtraient figés à leur état final.
> ⚠️⚠️ **L'AGRANDISSEMENT EST SUR `.jhero`, JAMAIS SUR `.jw`** — défaut trouvé au
> banc. `.jw` porte `data-in`, et `.nc-pret [data-in]{transform:none!important}`
> ANNULAIT le `scale(1.16)` à 1,1 s, une demi-seconde avant la révélation : la
> jauge se réduisait en deux temps au lieu d'un. Même famille que `.respire`
> écrasant `.trace` dans `planning.js`.
> ⚠️ **`minuteurNote` est distinct de `minuteur`** (qui appartient aux scènes à
> enchaînement automatique) et il est annulé par `bloc()` comme par `fermer()`.

**1 bis. La jauge, redressée (2026-09-04, second passage).** Le pourcentage est
**au-dessus** de la barre et tout est centré : côte à côte, l'ensemble n'avait pas
d'axe — la barre tombait à gauche du centre et le nombre à droite, donc le premier
temps, qui promet « la jauge SEULE au milieu de l'écran », ne tenait pas. Et le
format est un **pourcentage** (`64 %`) et non une fraction : « 64/100 » se lit comme
une note d'école, alors que la ligne juste en dessous dit « de votre objectif du
jour ».

**1 ter. Le graphique se découvre de GAUCHE à DROITE.** `nbVolet` poussait le bord
gauche (`inset(0 0 0 100%)`), donc le tracé avançait à contresens de son axe. Il
pousse maintenant le bord droit. Une ligne de temps se lit dans le sens du temps.

#### `scJournee` — le fil de la journée, macro par macro (2026-09-04)
Demande de Pablo : « une séquence pour montrer le déroulement de la journée pour
chaque macro — l'évolution en cumulé sur la journée, en comparaison avec les
besoins », avec « les couleurs des modules, des graphiques et des stats corrélées
avec la couleur de la macro ».

Trois cartes, une par macro : le cumul de la journée en **escalier**, la cible en
pointillé, et le pourcentage atteint. Puis deux tuiles : **l'heure qui a couvert le
plus de vos besoins**, et celle qui en a couvert le moins. La scène s'intercale
entre la note et la séance (« Le fil de ma journée » → « Et mon corps ? »).
> ⚠️ **Le CUMUL, pas les repas un par un.** La question qu'on se pose devant cet
> écran est « où en étais-je à 15 h ? », pas « qu'ai-je mangé à 15 h ? ». C'est le
> cumul qui rend visible le rattrapage du soir — ou son absence.
> ⚠️⚠️ **UNE COURBE, PLUS UN ESCALIER** (2026-09-04, demande de Pablo : « faire une
> courbe, pas un graphique en escalier »). La première version marchait par
> paliers, au motif que rien ne s'accumule entre deux repas — une diagonale de 8 h
> à 13 h dessine un apport continu qui n'a pas eu lieu. C'est vrai, et c'est le
> prix assumé : les paliers donnaient trois créneaux dentelés là où on vient
> chercher une tendance. Les **points restent posés sur chaque repas** : ce sont
> les seuls instants mesurés, et ils disent où la courbe est vraie.
> ⚠️ **L'interpolation est MONOTONE (Fritsch-Carlson), jamais un Catmull-Rom.** Un
> cumul ne peut pas redescendre : une spline ordinaire creuse entre deux paliers
> d'écart inégal, et la courbe annoncerait qu'on a « dé-mangé » des protéines en
> milieu d'après-midi. Vérifié en Node sur 5 tracés (dont deux repas à quatre
> minutes d'écart et un écart de 1 à 20) : **remontée maximale 0,0000**.
> ⚠️ **L'échelle tient la CIBLE dans le cadre**, même très loin d'être atteinte :
> sans elle, une journée à 30 % remplirait le cadre et ressemblerait à une journée
> réussie.
> ⚠️ **`--m` / `--mr` / `--mg` sont posées EN LIGNE** sur chaque carte (couleur
> pleine, arête, lueur) : c'est le seul moyen d'avoir trois panneaux de la même
> famille et de trois teintes différentes sans écrire trois fois la recette.
> ⚠️ **La part des besoins d'un repas est la MOYENNE des trois macros**, plafonnée
> à 1,4 chacune : sans plafond, un repas très gras ferait 250 % sur les lipides et
> écraserait tout le reste. Et avec un seul repas, « le plus » et « le moins »
> désignent la même chose — la seconde tuile disparaît.
> ⚠️ **`chargerJours` range désormais chaque repas AVEC ses trois macros**
> (`e.repas`), pas seulement ses protéines : le total du jour ne dit pas QUAND il
> s'est constitué, et c'est exactement la question de cet écran.
> ⚠️ **`.mc .vol` part à `inset(0 100% 0 0)`** : sans animation, les trois courbes
> ne sont pas figées, elles sont **invisibles**. D'où un filet propre à la scène.

**2. Une seule peau pour tous les panneaux.** Les critères (`.cr`), la
décomposition (`.dc`), les deux chiffres du corps (`.cp`), le module des calories
(`.kmod`) et les boutons du questionnaire (`.chx button`) portent désormais le
MÊME panneau que les graphiques (`.carte`) et les tuiles (`.st`) : dégradé
`--b-c1`→`--b-c2` et arête lumineuse en dégradé masqué. Un seul groupe de
sélecteurs — écrire six fois la même recette, c'est six recettes qui divergent à
la première retouche (règle 44).
> ⚠️ **`.kmod` a quitté le noir métallisé.** Il recopiait `--metal-black` de
> `suivi.html` : un module noir au milieu de panneaux gris se lisait comme un objet
> venu d'un autre écran, et sur le thème CLAIR c'était une dalle noire au milieu
> d'une page blanche. Ses couleurs de texte étaient d'ailleurs écrites en dur
> (`#fff`, `rgba(255,255,255,.45)`) — donc illisibles dès que le fond cessait
> d'être noir.
> ⚠️ **Un bouton retenu (`.chx button.pris`) éteint son arête** : sur un aplat
> clair elle ne dessine plus un relief, elle laisse un liseré sale.

> 🔴 ⚠️⚠️ **ET `--b-ombre` ÉTAIT DÉCLARÉ DEUX FOIS PAR THÈME** — une fois comme
> box-shadow complet, une fois comme simple couleur, la seconde l'emportant. Donc
> `box-shadow:var(--b-ombre)` sur `.carte`, `.st` et la bulle des graphiques était
> une déclaration **invalide**, silencieusement jetée : **les cartes et les tuiles
> n'avaient aucune ombre**, et la bulle perdait avec elle son liseré interne. La
> valeur box-shadow s'appelle maintenant `--b-ombre-c` ; `--b-ombre` reste la
> couleur, utilisée par les boutons.

> 🔴 ⚠️ **ET LE FILET DE LA JAUGE NE SUFFISAIT PAS À L'ARRÊTER.** Il posait la
> valeur finale à 1,75 s, puis une image tardive de la boucle `requestAnimationFrame`
> la RÉÉCRASAIT par sa valeur intermédiaire — mesuré au banc, la jauge repassait de
> 57 à 9. Ce n'est pas un cas de banc : c'est exactement ce que fait une app remise
> au premier plan au milieu de l'animation, où les images reprennent après un long
> silence. Le filet lève désormais un drapeau `fini` qui **arrête** la boucle, au
> lieu de seulement la devancer.

**⚠️ IL N'INVENTE AUCUN CHIFFRE, et c'est ce qui a dessiné l'écran.** Un bilan est l'endroit
de l'app où il serait le plus facile — et le plus grave — d'inventer : « vous avez brûlé
400 g de graisse » est une phrase que personne ne peut vérifier. Deux règles :
- ce qui est **mesuré** vient de `meals` + `meal_ingredients` via `Natty.calcMac`, qui préfère
  les macros écrites à la table (règle 12) ;
- ce qui est **estimé** — muscle, graisse — est annoncé comme tel, à l'écran, avec son modèle
  en une ligne. D'où des **grammes et pas des kilos** : le gain de muscle plafonne vers 0,5 %
  du poids par **semaine**, donc quelques dizaines de grammes par jour. « 0,03 kg » aurait été
  techniquement juste et pratiquement illisible.
- ⚠️ **Un jour non noté n'est pas un jour à zéro.** Il casse la courbe au lieu de la faire
  plonger, et il est compté à part dans les moyennes (« moyenne sur 5 jours notés »). Le
  compter 0 ferait passer une semaine mal journalisée pour une semaine de jeûne.

**Les quatre critères** (`QUATRE`) — régularité, intensité, variété, équilibre. Chacun compare
le jour à ce qui est attendu de LUI (créneaux prévus, cible du jour, aliments distincts,
répartition des macros), jamais à une norme extérieure. `noteRatio()` pénalise un dépassement
plus qu'un manque, comme le score du fil social.

**Le déclencheur** (`proposerSiNecessaire`) attend **9 s**, contre 6,5 pour `journee.js` et 5
pour `planning.js` : quand plusieurs sont dus, le guide du jour passe devant, et le bilan
renonce en voyant son écran (`#nplan`, `#njour`, `#nattyAjout`, `#ndec`, génération en cours).
Le bilan du **jour** à partir de 21 h, une fois par jour (`natty_bilan_vu_<uid>`) ; celui de la
**semaine** le samedi, une fois par semaine (`natty_bilan_vusem_<uid>`).
> ⚠️ **Le bilan de la semaine marque AUSSI la journée comme faite.** Sans ça, le samedi soir :
> la semaine s'ouvre (elle passe avant), `vusem` est écrit, `vu` ne l'est pas — et à la
> réouverture suivante, le même soir, le bilan du JOUR s'invitait dans la foulée. Ce que ça
> coûte, et c'est assumé : les trois questions ne sont pas posées le samedi.

**⚠️ LE PARE-FEU CSS, et pourquoi il existe.** Ce module s'invite sur des pages qui ont leur
propre feuille, et ses classes internes sont volontairement courtes — `.st`, `.v`, `.n`,
`.bar`, `.d`, `.j`… soit des noms que n'importe quelle page peut avoir déjà pris. Relevé sur
les écrans porteurs : `suivi.html` a `.em`, `repas.html` `.v` et `.em`, `social.html` `.st`,
`.n`, `.v`. **Aucun ne nous atteint** — tous sont des sélecteurs de *descendance*
(`.pf-stats .st`) dont l'ancêtre n'existe pas ici. Mais ça ne tient que par chance : le jour
où quelqu'un écrit `.st{}` nu, le bilan se déforme sur cette page-là et rien ne le signale.
D'où `#nbil *{margin:0;padding:0;border:0}` — (1,0,0) bat toute classe nue (0,1,0), pendant
que les règles du module, au moins (1,1,0), le battent lui. Vérifié : le module ne pose aucune
balise à marge native (ni `p`, ni titre, ni liste), la remise à zéro ne lui coûte rien.

**⚠️⚠️ LA COURBE EST CONTINUE, ET LES TROUS SONT EN POINTILLÉ** (2026-09-02, demande de
Pablo : « le graphique n'est pas continu, il y a des trous, il faut absolument qu'il soit
plein même quand on n'entre pas de données → lier »).

La version précédente coupait le tracé à chaque jour non noté. Le motif était bon — une
courbe qui plonge à zéro **affirme** « il n'a rien mangé », alors que l'app sait seulement
qu'elle n'a rien enregistré — mais le résultat était un graphique en miettes : sur un mois
ordinaire, quatre ou cinq segments détachés qui se lisent comme un rendu cassé, pas comme une
tendance. Les deux exigences se tiennent, et c'est ce que fait **`relier()`** :
- le trait va d'un bout à l'autre, sans interruption — donc « plein » ;
- les segments qui traversent un jour sans donnée sont **tracés à part** (`.pont`, `#nbPont`),
  en pointillé clair et fin, et ne portent **aucun point**. Le trait passe par ces jours, il
  ne les mesure pas — et ça se voit sans lire la légende.

- ⚠️ **Avant le premier jour noté et après le dernier, on TIENT la valeur à plat.** Prolonger
  la pente aurait été plus joli et franchement faux : sur quelqu'un qui commence à journaliser
  au milieu du mois, une extrapolation de deux semaines vers l'arrière dessinerait une
  progression jamais observée.
- ⚠️ **Le pont ne se TRACE pas, il se RÉVÈLE** (`nbFonduPont`). Son `stroke-dasharray` porte
  le motif du pointillé : le réécrire pour l'animer comme le trait plein en ferait une ligne
  continue, donc effacerait précisément ce qui distingue un jour relié d'un jour mesuré.
- ⚠️ **Le pont est posé AVANT le trait mesuré** : là où les deux se touchent, c'est le trait
  plein qui doit couvrir la jointure.
- ⚠️ **La légende passe à la ligne** (règle 39) : elle porte trois entrées depuis que les
  trous sont annoncés (« ┈ 6 jours sans donnée, reliés »), et sans `flex-wrap` la rangée
  déborde la colonne à 375 px — la page part en défilement HORIZONTAL.
- **Le graphique de la SEMAINE est relié par la MÊME fonction.** Un jour non noté portait
  `min-height:3px`, donc un trait au ras du sol : dans une semaine à trois jours notés, on
  lisait quatre journées de jeûne. Il reçoit maintenant la hauteur interpolée, **en creux et
  en hachures**, et la ligne du dessous le dit (« les jours hachurés sont reliés, pas
  mesurés »). Deux interpolations pour les deux graphiques du même écran, ce serait deux qui
  finiraient par ne plus raconter la même semaine.

**Quatre défauts trouvés à l'écran, aucun par `node --check` :**
- ⚠️⚠️ **`compter()` LAISSAIT « 0 g » SUR UNE PAGE QUI NE PEINT PAS.** Le compteur monte en
  `requestAnimationFrame`, et une page en arrière-plan n'en reçoit **aucune** : mesuré au banc,
  l'écran du corps annonçait « 0 g » là où il y avait **250 g** de graisse puisée — sur les
  deux seuls chiffres qu'on vient y chercher. C'est la situation réelle de quelqu'un qui ouvre
  son bilan et verrouille son téléphone le temps que la séquence défile. Un `setTimeout` pose
  la valeur finale quoi qu'il arrive (règle 40, même famille que l'XP d'`assets/recette.js`).
- ⚠️⚠️ **Les barres de la semaine étaient COMPRIMÉES.** Élément flex dans une piste de hauteur
  fixe (`.sem{height:132px}`), elles cédaient la place aux étiquettes du haut et du bas :
  mesuré, des hauteurs calculées à **115, 116, 117 et 118 px se peignaient toutes à 96**. Six
  jours rigoureusement identiques, dans le seul écran qui sert à les comparer. Il faut les
  **deux** correctifs — `height:auto` (+ `min-height`) sur la piste et `flex:0 0 auto` sur la
  barre. Même famille que le cadre photo d'`ajout.js` : **une hauteur demandée ne survit pas à
  une compression flex.**
- ⚠️ **Le « trait de dépense » était annoncé sans être dessiné.** La phrase du bas disait
  « trait de dépense à 2800 kcal » sous un graphique où aucun trait n'existait — on cherchait
  à l'écran une référence promise par le texte. Il est maintenant tracé, **position mesurée**
  (le bas réel des barres) et non déduite : elle dépend de la hauteur de la lettre du jour,
  donc des métriques de la police et pas d'une constante. En pointillé, **derrière** les
  barres, pour qu'une journée qui le dépasse se lise comme telle.
- ⚠️ Le plan sortant porte `pointer-events:none` (`#nbil .bloc.sort`) : sans lui, un tap rapide
  pendant le fondu atteint un bouton déjà périmé — le chevauchement connu de `narration.html`.

**Persistance** : table `bilan_jour` (`natty_bilan.sql`, §4). Tant qu'elle n'existe pas les
réponses vivent dans le `localStorage` de l'appareil, et le dernier écran **le dit** plutôt que
de laisser croire à une synchronisation qui n'a pas lieu (même parti pris qu'`assets/planning.js`).

**Le guide du jour y mène** : l'étape « Le point du soir » d'`assets/journee.js` ouvre le bilan
au lieu de renvoyer sur Suivi — l'étape faisait le point en le laissant à faire. Repli sur
`suivi.html` si le module n'est pas chargé, et `fait` relit la clé qu'écrit le bilan, pas
l'onglet Suivi (ouvrir Suivi ne fait pas le point du soir).

⚠️ **Banc à horloge pilotée obligatoire.** Un lundi, la semaine en cours ne contient qu'un
jour : l'écran à sept est alors **intestable**, et on conclut à tort que le graphique est
cassé. Le banc remplace `Date` lui-même, avant tout le reste, pour que la doublure des repas,
`core.js` et `bilan.js` lisent la même heure.

#### `scRepartition` et `scPlanRepas` — repas par repas, et ce qu'on déplace (2026-09-22)
Demande de Pablo : « ajouter l'analyse par repas du nombre de macros atteints —
si je mange 120/200 g de glucides dans mon premier plat, le montrer par des
diagrammes en barre avec animation, la répartition actuelle sur les 3 repas et la
collation, puis montrer la nouvelle proposition de répartition : si les macros
sont insuffisantes le midi et le dîner, booster le petit déjeuner s'il a plus de
facilité à absorber ses quantités le matin ; s'il ne mange pas de collation, lui
en proposer une ».

Deux scènes, entre le fil de la journée et le corps, **et deux questions qu'il ne
faut pas mélanger** :
- **« Repas par repas »** décrit AUJOURD'HUI. C'est une mesure. Quatre blocs,
  trois barres chacun, la fraction écrite en clair (« 145 / 168 g »), l'état dit
  en mots autant qu'en couleur.
- **« Ce qu'on peut déplacer »** PROPOSE, et se fonde sur l'HABITUDE des jours
  journalisés. Déduire « vous absorbez mal le midi » d'un seul déjeuner léger
  serait une affirmation que rien ne soutient. En dessous de 5 jours notés
  (`MIN_JOURS_HABITUDE`), l'écran refuse de conclure et **le dit**.

⚠️⚠️ **`couv` ET `aisance` SONT DEUX MESURES, ET IL FAUT LES DEUX.** `couv`
compare l'apport d'un bloc à sa cible — il dit ce qui MANQUE. `aisance` compare
la part observée à la part prévue — il dit OÙ ÇA PASSE. Mesuré au banc sur un
profil à 1 600 kcal pour 3 000 : aucun bloc n'atteignait sa cible, donc aucun
n'était « tenu », donc l'écran constatait le manque et ne proposait **rien**.
Vrai, et inutile. Or « il a plus de facilité à absorber ses quantités le matin »
ne parle pas de grammes mais de RÉPARTITION : un petit déjeuner qui reçoit 44 %
des apports pour 22 % de prévu est le repas sur lequel la personne s'appuie, même
sous sa cible. D'où `appui: 'tenu' | 'aisance'`, et **deux phrases distinctes** :
« vous tenez X » n'est employé que quand c'est vrai.

⚠️ **La collation proposée SORT des blocs courts.** Défaut trouvé au banc : une
collation prévue mais jamais prise a une couverture nulle, elle entrait donc dans
`courts` et ses 390 kcal partaient se faire redistribuer vers le matin — pendant
que l'écran proposait, deux cartes plus bas, d'AJOUTER une collation de 390 kcal.
Les deux propositions se contredisaient, et le manque annoncé valait 1 440 kcal
au lieu des 1 050 réellement déplaçables.

⚠️ **La moyenne de l'habitude se divise par TOUS les jours notés**, pas par les
jours où le bloc a reçu quelque chose. Un petit déjeuner pris un jour sur cinq
doit ressortir non tenu — c'est justement l'information qu'on vient chercher.

⚠️ **Plafond à +50 % de la cible d'un bloc.** Sans lui, deux blocs courts sur
trois feraient doubler le troisième : « mettez 1 400 kcal à votre petit
déjeuner » est un conseil que personne ne suit, et qui décrédibilise les autres.
Ce qui ne rentre pas est annoncé comme non replacé.

⚠️ **`animerBarres()` pose TOUT ce qui porte `[data-pc]`**, et pas seulement
`.rpt i`. Défaut trouvé au banc : les quatre barres de « ce que vous faites
d'habitude » restaient à `width:0` juste à côté des « 72 % », « 51 % », « 49 % »
qui les expliquent — deux nombres de la même ligne qui se contredisent.

⚠️ **Sans `NattyCreneaux`, les deux scènes se sautent SANS UN MOT**, comme
`scSeance` sans `NattySeance`. Un écran qui annoncerait une répartition sans rien
pour la calculer serait pire qu'un écran absent.

Les trois panneaux (`.rpb`, `.rpp`, `.rph2`) rejoignent **LA** liste de sélecteurs
de la peau commune (règle 44) plutôt que d'avoir leur propre recette.
🔴 Deux jetons non déclarés corrigés au passage : `--b-piste` (mon invention) et
`--b-acc` (préexistant — la lueur de la barre la plus haute du graphique de la
semaine n'avait **jamais** été peinte, un `var()` non résolu rendant la
déclaration invalide et silencieusement jetée).

### `assets/macro-guide.js` — le guide d'une macro, en cinématique
Chargé par `suivi.html` seulement (+ `www/`), **après** `creneaux.js`,
`decouverte.js` et `cine.js` — il les utilise tous les trois. Dépend de
`assets/core.js`.

Demande de Pablo (2026-09-22) : « pour les conseils de nutrition, il faudrait le
faire en cinétique aussi — quand on clique sur la macro, choix entre quatre blocs
posés en quadrillage, petit déjeuner / déjeuner / collation / dîner, avec
illustrations. Lorsqu'on clique, un carrousel de propositions de plats dans le
style d'“enrichir”. En dessous, une liste des ingrédients qui détiennent le plus
gros apport pour la macro, avec une note (bon, excellent, très bien, moyen,
mauvais) et un code couleur. Illustration de l'aliment + nom + macros + note. »

**Deux scènes** : la grille des quatre blocs canoniques, chacun avec son
illustration et sa fraction (« 22 / 35 g ») ; puis le repas choisi — six plats du
catalogue en carrousel à crans, et douze ingrédients notés.

⚠️ **IL NE REMPLACE PAS `#ovMacro` DE `suivi.html`, IL LE PRÉCÈDE.** L'overlay
porte le conseil de la semaine, le plat généré et les aliments à privilégier —
tout cela vient de la génération hebdomadaire et n'a **aucun** équivalent ici. Son
dernier bouton y mène (« Voir le conseil de la semaine »). Détruire l'existant
pour le refaire en cinématique aurait perdu du contenu que personne n'a demandé
de perdre. `ouvrirMacro(type)` de `suivi.html` essaie le guide et **retombe sur
l'overlay** quand `ouvrir()` rend `false` (pas de `NattyCreneaux`) : quatre blocs
sans cible seraient pires qu'un écran absent.

⚠️ **AUCUN CHIFFRE INVENTÉ.** Les valeurs des aliments viennent de
`Natty.getNutri` — LA table qui compte les repas ; celles des plats de
`NattyDecouverte.recette()`, calculées depuis leurs grammages. Les listes du
module ne portent que des **NOMS** : y recopier une valeur créerait la seconde
table qui a fait diverger `api/_nutrition.js`.

⚠️ **Le carrousel vient du CATALOGUE, pas de l'IA**, et pour trois raisons : les
plats sont déjà là (pas d'attente, pas de facture, ça marche hors ligne), leurs
macros sont **recomptables** là où un plat inventé annonce des chiffres que
personne ne peut vérifier, et ils portent une recette — donc le plat proposé se
cuisine. Un carrousel qui ne mène à rien n'aurait servi qu'à décorer.

#### ⚠️⚠️ LA NOTE, ET POURQUOI ELLE A BESOIN D'UNE COUCHE ÉDITORIALE
Elle part de deux mesures : la **densité** (g de la macro pour 100 g) et le
**coût** (kcal à avaler par gramme de la macro, rapporté au minimum théorique de
4/4/9). Mais le coût mesure la **pureté** — donc il **récompense le raffinement**.

Le banc l'a mis à nu : le SUCRE BLANC (100 g de glucides pour 400 kcal) et la
MAYONNAISE (78 g de lipides pour 700 kcal) atteignent le coût **parfait de 1,0**,
et ressortaient « Très bien ». `NT` ne porte que quatre chiffres : ni fibres, ni
type de gras, ni degré de transformation. Une note calculée sur les seuls chiffres
affiche donc du sucre blanc en vert.

Trois listes de familles (`QUALITE`) corrigent ce que les quatre chiffres ne
peuvent pas voir, et **l'écran affiche la raison retenue** — « sucres rapides, peu
de fibres », « gras insaturés » — pour que la note se discute au lieu d'être à
croire. Même parti pris que les `REPERES` par geste d'`assets/admin-savoir.js` :
un savoir général, annoncé comme tel.
- un **bonus** décale d'un cran ;
- un **malus PLAFONNE à « Moyen »** au lieu de décaler. Ce n'est pas une nuance
  mais un jugement : une charcuterie n'est jamais une BONNE source de protéines,
  quelle qu'en soit la teneur ;
- **« Mauvais » est réservé aux calories vides**, ce qui est MESURABLE : un
  aliment de la famille pénalisée qui apporte moins de 2 g des deux autres macros
  pour 100 g. Sucre, miel, confiture, mayonnaise, beurre en sont ; un biscuit,
  qui apporte au moins du gras, reste « Moyen ». Sans ce second critère, la note
  la plus basse que Pablo a demandée n'aurait jamais servi.

⚠️ **La liste est classée PAR APPORT, jamais par note.** C'est la demande au mot
(« les ingrédients qui détiennent le plus gros apport »). Triée par note — ce
qu'a fait la première version —, les douze premiers étaient tous « Excellent » :
la note n'apprenait rien, elle confirmait un tri qu'on venait d'appliquer. Classée
par apport, le saucisson (24 g/100 g) apparaît près du poulet (31 g), et c'est LÀ
que son « Moyen » dit quelque chose.

⚠️ **Les noms de `SOURCES` sont une liste, pas la table entière.** `NT` compte
326 clés, dont des alias et des fautes de frappe volontaires (`steack`,
`amendes`, `pouivron`) ajoutés pour que l'analyse photo les rattrape. Utiles là
où elles sont, elles auraient l'air d'un bug dans une liste de « meilleures
sources ». On choisit quoi PROPOSER, jamais combien ça vaut — et le banc vérifie
que chaque nom est résolu par la table, un nom orphelin s'affichant sinon à 0 g.

⚠️ **Toutes les classes sont préfixées `nmg-`** — voir le piège de §7 : `.hero`
de `suivi.html` posait un bandeau noir derrière l'illustration du titre.
⚠️ Un **emoji** et non un SVG pour l'illustration d'un aliment : dessiner 70
aliments reconnaissables au trait de 2,4 px dans une boîte de 64 est un autre
métier, et un dessin approximatif est moins lisible qu'un emoji juste. Le reste
de l'app fait déjà ce choix.

### `assets/permissions.js` — les trois accès, demandés à la chaîne
Chargé par `menu.html` / `www/index.html` / `www/menu.html`, **après**
`notifs.js`. Plein écran (`#nperm`, tout préfixé `np-`), armé à **1,2 s** sur
l'écran d'arrivée.

Demande de Pablo (2026-09-22) : « dès que la personne vient de s'inscrire ou de se
connecter pour la première fois, Natty demande directement l'accès à la caméra et
à la galerie et à activer les notifications, tout d'un coup à la chaîne. »

⚠️⚠️ **IL A FALLU INSTALLER `@capacitor/camera`, ET C'ÉTAIT LE VRAI OBSTACLE.**
L'app n'ouvre la caméra que par `<input type="file" capture>` : iOS ne présente
alors sa demande qu'au moment où l'appareil photo s'ouvre **vraiment**, et il
n'existe AUCUNE façon de la poser à l'avance depuis une WebView. Le plugin ne
sert qu'à `requestPermissions()` ; le parcours d'ajout d'un plat continue de
passer par l'`input`, qui marche et qu'on ne touche pas.

⚠️⚠️ **CHAQUE DEMANDE EST PRÉCÉDÉE DE SON MOTIF, ÉCRAN PAR ÉCRAN.** La guideline
5.1.1(ii) d'Apple veut qu'une app demande l'accès aux photos « au moment où elle
en a besoin » : trois dialogues système enchaînés à l'inscription, sans un mot,
est un motif de refus classique en revue. La séquence dit donc ce que Natty fera
de chaque accès, avec un exemple — une permission se comprend par ce qu'elle
permet, pas par son nom. **Un refus ne bloque rien**, « Passer » saute sans
demander, et l'écran final nomme ce qui n'a pas été accordé et où le changer,
sans insister ni féliciter à vide.

⚠️ **Elle ne monte rien quand il n'y a rien à demander** : `ouvrir()` lit l'état
réel des trois permissions. Redemander une autorisation refusée est précisément
ce qu'iOS interdit — le dialogue ne s'affiche plus, donc le bouton ne ferait rien.
⚠️ **`limited`** (l'accès partiel aux photos d'iOS 14+) est traité comme un **OUI**.
Le prendre pour un refus ferait redemander indéfiniment un accès déjà accordé.
⚠️ **`nperm` est dans `PLEIN_ECRAN`** : la planification attend 5 s, le guide du
jour 6,5 s, le bilan 9 s, le programme des séances 11 s — tous les quatre voient
la chaîne et se taisent. Sans cette entrée, un guide plein écran viendrait se
poser par-dessus un dialogue système.
⚠️ **La demande de notification passe par `NattyNotifs.activer()`**, pas par le
plugin en direct : c'est elle qui planifie aussi les sept rappels et enchaîne sur
le jeton push. L'appeler autrement obtiendrait l'autorisation sans rien programmer.
⚠️ Son `titre()` découpe sur le **MOTIF** et non sur les espaces, donc plusieurs
mots peuvent être surlignés — contrairement à celui de `bilan.js` (voir §7).

### `assets/zoom.js` — aucun zoom, nulle part
Chargé **en synchrone dans le `<head>`** de tous les écrans de l'app (34 pages, racine +
`www/`), juste après le `<meta name="viewport">` — il corrige cette balise, donc il doit la
trouver déjà analysée. N'expose rien, ne dépend de rien.

> ⚠️⚠️ **`user-scalable=no` NE SUFFIT PAS, ET C'EST TOUT LE SUJET.** iOS l'ignore
> délibérément depuis la version 10 — Safari comme WKWebView, donc l'app Capacitor aussi.
> Les `maximum-scale=1.0, user-scalable=no` étaient pourtant **déjà présents sur presque
> toutes les pages** : ils n'ont jamais rien empêché sur iPhone. Le commentaire
> d'`assets/style.css` affirmait même l'inverse (« suffit à la pincée »), ce qui explique que
> le zoom ait survécu à une première passe. Corrigé sur place — ne pas le réécrire.

Trois verrous, et ce que chacun arrête :
1. **`touch-action:pan-x pan-y` sur `html` et `body`** → la pincée ET le double-tap. Toute
   valeur autre que `auto`/`manipulation` désarme le double-tap ; `pan-x pan-y` retire en plus
   la pincée, là où `manipulation` (ce qu'il y avait) la laissait passer. Le défilement reste
   intact, c'est précisément ce que `pan-x`/`pan-y` autorisent.
2. **`gesturestart` / `gesturechange` / `gestureend`** en `preventDefault` → la pincée WebKit,
   qui passe par ces événements propriétaires. `{passive:false}` est obligatoire, sinon
   `preventDefault()` n'a aucun effet.
3. **`-webkit-text-size-adjust:100%`** → l'autre zoom, celui que WebKit applique tout seul au
   texte.

- ⚠️ **`!important` sur `html,body`, et c'est délibéré.** Le module s'injecte depuis le
  `<head>`, donc AVANT les `<link rel="stylesheet">` qui suivent : sans lui, le
  `body{touch-action:manipulation}` d'`assets/style.css` (même spécificité, déclaré plus tard)
  l'emporterait et la pincée reviendrait. Il ne porte que sur ces deux éléments.
- ⚠️ **Les glissements des jeux ne sont PAS touchés** : `.tl-item`, `.sw-card`, `.dial`,
  `.paint-stage` (narration.html), les pièces d'`assets/minijeux.js` et les jalons
  d'`assets/journee.js` déclarent leur propre `touch-action` sur des sélecteurs plus
  spécifiques. Vérifié : un `.tl-item` inséré dans un document en `pan-x pan-y` calcule bien
  `none`.
- ⚠️ **Il ne crée jamais une seconde balise viewport.** S'il tourne avant qu'elle soit
  analysée, il ne la trouve pas ; en ajouter une donnerait DEUX `meta[name=viewport]`, et
  c'est la dernière qui gagne — donc celle qu'on voulait corriger. Il corrige ce qui est là,
  puis repasse au `DOMContentLoaded` pour le reste.
- **`admin.html` est volontairement exclu** : back-office de bureau, où la pincée sur un
  tableau sert à quelque chose et où il n'y a pas d'app à protéger.
- **Ce qui n'est pas bloqué** : le zoom du NAVIGATEUR (Ctrl +/−, Ctrl + molette) sur le web.
  Ce n'est pas un geste dans la page mais un réglage de l'utilisateur ; le retirer casserait
  l'accessibilité sur ordinateur sans rien apporter à l'app.

⚠️ **`www/index.html` — le point d'entrée du bundle natif — était l'UNE DES RARES PAGES à ne
pas porter `maximum-scale`/`user-scalable`.** L'app native était donc le seul endroit où même
le garde-fou d'Android manquait. Aligné, et c'est justement pour ça que la normalisation vit
dans le module et non page par page.

### `assets/theme.js` — le thème clair / sombre
Chargé **dans le `<head>`, de façon synchrone**, par tous les écrans de l'app
(les six porteurs de la nav, plus `login`, `onboarding`, `questionnaire-alim`,
`chat`, `offre` et les trois pages légales). C'est la seule chose qui compte
ici : `assets/core.js` est en fin de `<body>`, donc trop tard — un thème posé
après le premier rendu donne un **éclair blanc à chaque changement d'écran**,
et sur une app plein écran ça se lit comme un flash, pas comme une transition.
L'attribut est posé sur `<html>` (`data-theme="dark"|"light"`), jamais sur
`<body>` : `<html>` est peint avant que `<body>` n'existe.

**Trois états, pas deux** : `auto` (défaut — suit le téléphone, et le suit
**en direct** via `matchMedia`, donc la bascule au coucher du soleil se voit
sans relancer l'app), `clair`, `sombre`. **L'interrupteur des réglages n'en
montre que deux, et c'est voulu** : il affiche ce qui est *à l'écran
maintenant*, et le premier geste fige le choix. Le sous-titre dit laquelle des
deux situations on lit — « Suit le réglage de votre téléphone (actuellement
sombre) » ou « Fond sombre sur tous les écrans ».

La préférence vit en `localStorage`, **donc par appareil**, et c'est le bon
endroit : un thème est un réglage d'affichage. Le stocker en base le ferait
voyager d'un téléphone à l'autre alors que l'écran, la luminosité de la pièce
et l'heure d'usage, eux, ne voyagent pas.

**API** — `NattyTheme.preference()` (ce qui est enregistré), `.actuel()` /
`.sombre()` (ce qui est affiché), `.definir(p)`, `.basculer()`. L'événement
`natty:theme` est émis sur `document` à chaque changement : `profil.html`
s'en sert pour que son interrupteur ne mente pas quand le téléphone bascule
pendant que la feuille est ouverte.

**Deux choses de plus, faciles à oublier :**
- `<meta name="theme-color">` est réécrit. Sans ça l'app passe en sombre et
  **garde un bandeau blanc en haut** — c'est la première chose qu'on voit.
- `documentElement.style.colorScheme` est posé, ce qui fait basculer les
  contrôles **natifs** (champs, `<select>`, barres de défilement). Sans lui,
  le sélecteur d'heure des rappels reste blanc au milieu d'un écran sombre.

**Jetons `--nt-*`** — `theme.js` injecte aussi une petite feuille définissant
`--nt-bg`, `--nt-card`, `--nt-ink`, `--nt-on-ink`, `--nt-muted`, `--nt-line`,
`--nt-ombre`, `--nt-voile`. C'est pour les **modules injectés** (`nav.js`,
`core.js`/`Natty.confirmer`, `generation.js`) : ils s'invitent aussi bien sur
`assets/style.css` que sur `suivi.html`, qui a son propre jeu de variables
plus ancien où `--bg` ne vaut pas la même chose. Il leur faut donc des jetons
à eux, valables partout, sans collision. `theme.js` est le seul fichier que
**toutes** les pages chargent — d'où la feuille écrite en JS et non en `.css`.

**Modules déjà sombres par construction** — `ajout.js`, `planning.js`,
`macros-cal.js` n'ont rien eu à changer : leurs écrans sont noirs dans les
deux thèmes, par choix de mise en scène. Ne pas « corriger » leurs `#fff`.

### ⚠️ « Quel jour sommes-nous » — `Natty.jour()`, jamais `toISOString()`
Corrigé le 2026-08-05, signalé par Pablo (« les macros de suivi doivent se
réinitialiser à 00 h »). `new Date().toISOString().split('T')[0]` convertit en
**UTC** : entre 00 h et 02 h à Paris, il rend **la veille**. Conséquences mesurées :
- les macros du jour basculaient à **02 h** (1 h en hiver), pas à minuit ;
- un repas ajouté à 00 h 30 était **compté sur la journée précédente** — son
  `meal_date` était écrit en UTC, et `estDuJour()` comparait `created_at` en
  préfixe de chaîne, donc en UTC lui aussi ;
- le lundi de la semaine partait au dimanche, d'où la divergence de clé avec
  `assets/liste.js` (qui doit encore lire l'union des deux).

Le piège vivait dans **neuf** endroits de `suivi.html` et dans `assets/ajout.js`.
D'où un point de vérité unique : **`Natty.jour(d)`** (date locale) et
**`Natty.aMinuit(fn)`** dans `assets/core.js`.

⚠️ **Un contrôle au chargement ne suffit pas** : l'app reste ouverte, et
`resetIfNewDay()` ne tournait qu'à l'`init()`. On pouvait donc lire « 1 800 kcal »
à 00 h 05 sur une journée vide. `Natty.aMinuit()` arme un minuteur sur le prochain
minuit **local**, à 00:00:02 (à la seconde pile, `jour()` peut encore rendre la
veille selon l'arrondi de l'horloge).
⚠️ **Et le minuteur seul ne suffit pas non plus** : un téléphone en veille ne
l'exécute pas à l'heure. On réarme donc aussi sur `visibilitychange` — la bascule
se voit au plus tard en rouvrant l'app. `nouvelleJournee()` est **idempotente**
(`resetIfNewDay()` compare la date enregistrée à celle du jour), donc les trois
déclencheurs — minuit, retour à l'écran, rechargement — ne peuvent pas archiver
deux fois la même journée dans `daily_macros`. Vérifié.

### `assets/notifs.js` — le rappel quotidien (notifications **locales**)
Chargé par les cinq écrans porteurs de la nav (`suivi`, `repas`, `menu`/`www/index`, `social`,
`coaching`, `profil`) juste avant `assets/nav.js`. Hors application native, le module se charge
et ne fait rien : `dispo()` renvoie `false`, toutes les actions sont des no-op.

**Locales, pas push** — tout est planifié sur l'appareil : aucune clé Apple, aucun serveur,
aucune table de tokens. La contrepartie est que le texte est figé au moment de la planification.
« Il te reste 40 g de protéines » ou « un ami a ajouté un plat » exigent un calcul à l'envoi ou
un déclencheur venu d'un autre appareil : **ceux-là relèvent du push serveur**, chantier séparé.

**TROIS rendez-vous par jour** (le troisième ajouté le 2026-09-02, demande de Pablo :
« brancher le bilan sur les notifications, pour qu'il réclame la séance le soir sans qu'on
ouvre l'app ») :
- **21 h 15**, ids 4301..4307 — « Votre bilan du soir », vers `suivi.html?bilan=1`. C'était
  le manque le plus visible du bilan : il ne s'ouvre QUE si l'on ouvre l'app après 21 h, or
  c'est justement l'heure où on ne l'ouvre pas.
  > ⚠️ **Heure FIXE, et 21 h 15 précisément** : c'est à partir de 21 h que `assets/bilan.js`
  > accepte de s'ouvrir (`H_BILAN`). Un rappel plus tôt mènerait à un écran qui refuse de se
  > montrer.
  > ⚠️ **Le créneau du jour saute si le bilan est déjà fait**, via `natty_bilan_vu_<uid>` —
  > la clé qu'écrit `bilan.js`, au caractère près. Recopiée de travers, elle n'échouerait
  > pas : elle enverrait un rappel de trop, tous les soirs, pour quelque chose de déjà fait.
  > ⚠️ **La destination passe par `ACTIONS`, pas par une route à rallonge** : `extra` porte
  > `action:'bilan'`, et c'est NOUS qui composons `?bilan=1`. Une notification est une entrée
  > externe — on ne concatène jamais ce qu'elle dicte.
  > ⚠️ **Sur la BONNE page, on n'ignore pas le tap** : `ecouterOuverture` ne rechargeait pas
  > quand on était déjà sur `suivi.html`, donc taper le rappel du soir depuis Suivi ne faisait
  > **rien** — précisément le cas où l'app est déjà ouverte au bon endroit. Il appelle
  > maintenant `NattyBilan.ouvrirJour()`.
  > ⚠️ `suivi.html` lit **`?bilan=1`** et **retire le paramètre de l'URL** (comme `?repas=`) :
  > sans ça, un rechargement rouvrirait le bilan indéfiniment.

Les deux autres (le second ajouté le 2026-08-05, demande de Pablo) :
- **midi**, ids 4201..4207 — « Vos performances / Ajoutez votre premier plat de la
  journée », mène à `suivi.html` où vit le bouton `+`. Heure **fixe** : midi est le
  moment où l'on a déjeuné sans forcément l'avoir noté, ce n'est pas un réglage de
  plus à ajouter aux réglages ;
- **le soir** (19 h par défaut, réglable), ids 4101..4107 — le palier du parcours.
> ⚠️ **TROIS séries d'ids, et `annuler()` doit couvrir les trois.** N'en annuler que
> certaines laisserait les rappels de la planification précédente s'empiler avec les
> nouveaux — le « tout annuler puis tout replanifier » ne protège que ce qu'il connaît.
> ⚠️ **Le créneau du jour saute si un repas est déjà noté**, via le marqueur
> `natty_dernier_repas_<uid>` qu'écrit `assets/ajout.js` à l'enregistrement : une
> notification locale porte un texte figé dès la planification, elle ne peut rien
> vérifier à l'envoi — c'est donc au moment de l'écriture que l'information existe.
> ⚠️ **Les deux fichiers doivent dériver la clé de la même façon**, repli `'anon'`
> compris. Attrapé au banc : `ajout.js` écrivait sous `…_null` quand `USER_ID` était
> absent, pendant que `notifs.js` lisait `…_anon` — le saut n'aurait jamais eu lieu.
> Et l'invitation à activer annonce bien **les deux** rappels : promettre « rien
> d'autre » puis en envoyer deux serait un mensonge, et c'est la seule occasion de
> demander la permission sur iOS.

**Sept notifications, pas une répétition.** Une planification `on:{hour,minute}` ne porterait
qu'un seul texte, à vie. Le module planifie donc **les 7 prochains jours** un par un (ids fixes
4101..4107, texte différent chacun) et **replanifie à chaque chargement de page** — d'où le
« tout annuler puis tout replanifier », qui empêche d'empiler deux rappels pour le même jour.

**Le rappel du jour saute si le parcours a déjà été ouvert.** `assets/nav.js` expose désormais
`window.NattyNav.vuAujourdhui('defis')` — exactement la clé de la pastille rouge quotidienne, pas
une copie. C'est ce qui relie les deux : la pastille dit « tu n'as pas ouvert », la notification
le rappelle, et aucune des deux ne se déclenche sur quelque chose de déjà fait.

**Demande d'autorisation** : jamais au lancement. Une invitation maison (feuille « Un rappel par
jour ? ») s'affiche **une seule fois**, à partir du **2ᵉ jour d'utilisation** (compté par date
distincte, pas par page affichée), et seulement si la permission est encore en `prompt`. Sur iOS
un refus est définitif — l'app ne peut plus jamais reposer la question, d'où la prudence.

**Réglage** : interrupteur « Rappel quotidien » + heure (6 h → 22 h, 19 h par défaut) dans les
réglages de `profil.html`. Volontairement en `localStorage` : une notification locale est
planifiée sur CET appareil, la stocker en base laisserait croire qu'elle suit l'utilisateur d'un
téléphone à l'autre.

**Tap sur la notification** → `narration.html`, via `extra.route` comparé à une **liste blanche**
(`ROUTES`) : une notification est une entrée externe, on ne suit jamais une destination qu'elle
dicterait.

**Android** : le plugin déclare lui-même `POST_NOTIFICATIONS`, rien à ajouter au manifeste.
`SCHEDULE_EXACT_ALARM` n'est **volontairement pas** demandé (une alarme exacte se justifie pour
un réveil, pas pour un rappel de parcours, et Google la scrute en review) : le plugin retombe
seul sur une alarme approchée.

### `assets/push.js` + `api/_apns.js` — les notifications **push** (serveur)
Ce que `assets/notifs.js` ne peut pas faire. Une notification locale est figée au moment où on
la planifie : « il te reste 40 g de protéines » suppose un calcul à l'instant de l'envoi, et
« un ami a ajouté un plat » est déclenché depuis **un autre appareil**. D'où un envoi serveur.

**Côté appareil** — `assets/push.js` (chargé partout où `notifs.js` l'est, juste après) ne fait
qu'une chose : obtenir le jeton APNs et le déposer dans `appareils`. Il **ne demande jamais
d'autorisation** : sur iOS, push et notifications locales partagent la même, donc si
`notifs.js` l'a obtenue `register()` passe sans redemander — vérifié sur simulateur
(`permission push: granted` sans 2ᵉ dialogue). Le tap suit la même liste blanche de routes que
`notifs.js` : un push est une entrée distante, sa destination ne doit jamais pouvoir sortir de
nos écrans.

**Côté serveur** — `api/_apns.js` (module partagé ; Vercel ignore les fichiers d'`api/`
préfixés `_`) :
- **`http2`, pas `fetch`** : l'API provider d'Apple n'accepte que HTTP/2, qu'undici ne parle pas
  par défaut. Donc **runtime Node obligatoire, jamais edge**, dans tous les endpoints push.
- JWT **ES256** signé avec la clé `.p8`, mis en cache ~50 min (Apple refuse un jeton régénéré
  trop souvent, et un jeton de plus d'une heure). Signature via
  `crypto.sign(…, { dsaEncoding: 'ieee-p1363' })` : **sans ce réglage** Node produit du DER et
  Apple répond un laconique **403**. Vérifié : signature de 64 octets, r|s brut.
- Un `410 Unregistered` / `400 BadDeviceToken` **désactive le jeton en base** — sinon on le
  repaie à chaque envoi.

**Deux endpoints**, tous derrière `CRON_SECRET` (même garde qu'`api/conseils-hebdo`) :
- **`api/rappel-macros.js`** — le rappel du soir. `?dry=1` calcule sans envoyer.
- **`api/push-amis.js`** — **déclenché par la base** (choix de Pablo, 2026-08-03) : un
  `after insert` sur `meals` appelle l'endpoint via `pg_net` avec l'id du repas, donc la
  notification part dans la foulée au lieu d'attendre un cron. Le mode « relevé depuis le
  dernier passage » (`push_etat`) reste comme filet et pour les tests. Un appel ciblé
  **n'avance pas le curseur** du relevé — sinon le déclencheur ferait sauter au filet
  exactement ce qu'il est censé rattraper. **Respecte `membre_prefs.fil_public` et
  `meals.partage`** : un membre sorti du fil ne déclenche pas plus de notification qu'il
  n'apparaît dans le fil, sinon le réglage mentirait. Un abonné reçoit **une** notification par
  passage, même si trois personnes qu'il suit ont publié.
  > ⚠️ **`api/push-test.js` a été fusionné ICI le 2026-09-25** (derrière
  > `?diag=1`) : `api/` comptait 14 fonctions serverless, au-dessus de la
  > limite Vercel, et push-test n'était qu'un outil de diagnostic manuel —
  > jamais appelé par la base ni par un cron — donc le candidat naturel à
  > absorber. Le premier endroit où regarder quand « les push ne marchent
  > pas » reste donc accessible, juste à une autre adresse :
  > `GET /api/push-amis?secret=…&diag=1` (config), `&diag=1&user_id=…`
  > (tous les appareils), `&diag=1&token=…` (un jeton précis). Comportement
  > identique, rien perdu — voir l'en-tête du fichier.
  > ⚠️⚠️ **CETTE FUSION SEULE NE SUFFISAIT PAS.** Le message d'erreur réel
  > de Vercel (vu dans le tableau de bord, pas deviné) : **« No more than 12
  > Serverless Functions can be added to a Deployment on the Hobby plan »**
  > — 12, pas 13. Un second doublon a suivi le jour même :
  > `api/reserver-cuisine.js` (le CRM, action « Réserver la cuisine »,
  > §4.2 de `docs/crm-spec.md`) fusionné dans `api/notifications.js`
  > derrière `{action:'reserver_cuisine'}` dans le corps de la requête.
  > `api/` compte **12 fonctions** depuis — vérifié en comptant les fichiers
  > non préfixés `_`, jamais en supposant qu'une seule fusion suffirait.
  > ✅ **Ramené à 9 le 2026-10-12** (demande de Pablo) : `rappel-macros` et
  > `recalc-macros` vivent dans `api/push-amis.js`, `save-conseils` dans
  > `api/generer-conseils.js`. Leur code est inchangé, dans `_rappel-macros.js`,
  > `_recalc-macros.js` et `_save-conseils.js`, et **leurs anciennes adresses
  > marchent toujours** : `vercel.json` (`rewrites`) les réécrit vers la
  > fonction hôte avec `?op=…`, que lit `api/_operation.js`. Le cron, le bouton
  > de l'admin et l'ancien `index.html` n'ont rien eu à changer. Ne pas fusionner
  > `send-email` (ESM, public) dans `notifications` (CommonJS, réservé à
  > l'équipe) sans réécrire l'un des deux : les formats ne se mélangent pas.
  passage, même si trois personnes qu'il suit ont publié.

> ⚠️ **Le secret d'un cron Vercel ne voyage pas là où on croit.** Une entrée `crons` de
> `vercel.json` ne porte ni `?secret=` ni `x-cron-secret` : Vercel envoie
> `Authorization: Bearer $CRON_SECRET` tout seul. `autorise()` lit donc les **trois** formes.
> C'est ce qui manquait à `api/conseils-hebdo` (corrigé) : dès que `CRON_SECRET` est
> configurée, ses 12 crons du lundi repartaient en 401 — invisible, puisque la génération se
> déclenche aussi à l'ouverture de `suivi.html`.

**`api/_nutrition.js` — copie assumée de la table `NT` d'`assets/core.js`.** Le serveur ne peut
pas importer core.js (IIFE navigateur). `daily_macros` ne peut pas servir non plus —
`suivi.html` (`resetIfNewDay`) n'y écrit **que la veille**, au premier lancement du lendemain ;
les totaux du jour ne vivent que dans le localStorage de l'appareil. L'arrondi est fait **par
ingrédient**, comme core.js : sommer puis arrondir une fois serait plus juste mais donnerait un
gramme d'écart avec l'écran. Commande de régénération dans l'en-tête du fichier.

> ⚠️ **CETTE COPIE AVAIT DIVERGÉ, ET C'ÉTAIT UN BUG EN PRODUCTION** (corrigé août 2026). Elle
> portait encore la table de ~60 aliments **et** l'ancien appariement par sous-chaîne
> premier-déclaré-gagnant, alors que `core.js` était passé à 230 aliments et au rapprochement
> mot à mot plus-long-libellé-gagnant. Conséquence : « pomme de terre » tombait sur « pomme »
> (52 kcal au lieu de 77, zéro féculent), « huile olive » sur « huile », « ail » se trouvait
> dans « volaille », et le saucisson n'existait pas. **Le rappel du soir annonçait donc d'autres
> grammes que l'écran** — et c'est l'app qui avait l'air d'avoir tort. Réaligné et vérifié en
> A/B sur 17 cas (dont les quatre pièges ci-dessus) : **0 écart** avec `Natty.getNutri`.
> La leçon est dans l'en-tête du fichier : une copie mécanique ne se signale jamais elle-même
> quand la source bouge.

> ⚠️ **`calcMac` PRÉFÈRE LES MACROS ÉCRITES**, comme côté app, et il faut donc les **demander**.
> `rappel-macros` ne sélectionnait que `name,quantity_g` : une colonne non demandée arrive
> `undefined`, donc « rien d'écrit », donc il retombait en silence sur le filet pour des lignes
> qui portaient la vraie mesure de l'analyse photo. Tout appelant doit sélectionner
> `calories,proteins_g,carbs_g,fats_g`.

> ⚠️ **`onboarding` contient des doublons** (constaté : deux lignes pour le même `user_id`, dont
> une sans `poids` ni `tdee`). Un `limit=1` en attrape une au hasard : `rappel-macros` prend
> donc la première ligne réellement exploitable. À garder en tête partout ailleurs.

### `api/recalc-macros.js` — remplir les macros de l'historique, une fois
Les ~227 premières lignes de `meal_ingredients` ont leurs quatre colonnes de macros à **0** :
chaque écran redevinait avec la table de 60 aliments de `core.js`, d'où « saucisson = 0 kcal ».
La table est élargie et `assets/ajout.js` écrit ces colonnes depuis août 2026, mais
**l'historique ne se corrige pas tout seul** — ses totaux, ses graphiques et les scores du fil
social continuent de sous-compter. Cette route le relit, l'apparie à la table élargie et écrit.

**Côté serveur, et c'était obligé** : depuis l'activation de la RLS, la clé anon ne voit plus une
seule ligne de `meal_ingredients`. Sans `SUPABASE_SERVICE_KEY` la route répondrait « 0 ligne à
corriger » **en ayant l'air d'avoir réussi** — elle refuse donc de tourner si la clé manque.

**DEUX FAÇONS D'AUTORISER L'APPEL**, et la seconde existe parce que **Pablo n'a pas accès à
`CRON_SECRET`** (dit le 2026-08-05) :
1. le secret, via `autorise()` d'`_apns.js` — les trois formes, voir l'encadré des crons ;
2. un **JWT d'équipe de rôle `admin`** dans l'en-tête `x-staff-jwt`, celui que `admin.html`
   détient déjà après connexion Supabase Auth. C'est la voie du bouton, et la seule praticable
   sans le secret.

> ⚠️ **Le rôle est relu dans `staff` AVEC LA CLÉ SERVICE**, pas avec le jeton de l'appelant.
> GoTrue (`/auth/v1/user`) dit *qui* présente le jeton et qu'il n'est pas périmé — il ne dit
> rien du rôle. Lire `staff` avec le jeton de l'appelant laisserait la policy décider de ce
> qu'il voit de sa propre ligne, donc l'appelant décider de son rôle. Réservé à `admin` :
> le recalcul touche les repas de **tous** les membres, ni le chef ni la logistique n'y touchent.

```
GET /api/recalc-macros?secret=<CRON_SECRET>&dry=1      relevé, AUCUNE écriture
GET /api/recalc-macros?secret=<CRON_SECRET>            écrit
GET /api/recalc-macros?secret=<CRON_SECRET>&user_id=…  un seul membre, pour un essai
en-tête x-staff-jwt: <access_token d'un admin>         même chose, sans le secret
```

**Le bouton — `admin.html`, onglet Équipe → « Maintenance › Macros de l'historique ».** Deux
boutons et un rapport lisible (bilan, aliments non reconnus, exemples de ce qui serait écrit).
- **« Écrire » reste verrouillé jusqu'à ce qu'un relevé ait été lu.** La règle « dry-run
  d'abord » ne sert à rien dans un commentaire : le relevé est le seul endroit où l'on voit les
  aliments que la table ne sait pas chiffrer, donc la seule occasion de compléter la table
  **avant** d'écrire des lignes qu'on croirait ensuite traitées. Après écriture il se
  reverrouille — il n'y a plus rien à écrire.
- ⚠️ `appelRecalc()` **lève** au lieu de renvoyer `null` quand la session manque. Un `return
  null` faisait appeler `peindreRecalc(null)`, qui explosait sur `d.bilan` : l'écran affichait
  « Cannot read properties of null » là où le problème était une session expirée. Défaut
  attrapé en navigateur, pas par `node --check`.
- L'onglet Équipe est le seul réservé au rôle admin : c'est pourquoi la carte est là.

**Trois garde-fous, et ce sont eux qui la rendent rejouable** :
1. une ligne qui porte **déjà** une valeur n'est jamais touchée — les mesures venues de
   l'analyse photo valent mieux que la table ;
2. une ligne que la table ne sait pas chiffrer est laissée telle quelle et **remontée** dans
   `non_reconnus`. Écrire des zéros « pour finir le travail » rendrait un manque indiscernable
   d'une mesure à zéro ;
3. une ligne sans grammes est comptée à part : sans quantité, il n'y a rien à calculer.

⚠️ **Faire le `dry=1` d'abord et lire `non_reconnus`.** C'est le seul moyen de connaître la
couverture réelle : la clé anon ne pouvant plus lire la table, les noms réellement présents en
base ne sont **pas connaissables autrement**. Ce qui manque se rajoute dans `assets/core.js`, on
régénère `api/_nutrition.js`, on relance.

Vérifié contre une fausse base, un cas par garde-fou : le chorizo déjà mesuré reste intact, la
« tarte flambée » inconnue reste à zéro et ressort dans `non_reconnus`, la ligne sans grammes est
ignorée, et un **second passage envoie 0 PATCH**.

#### Le premier relevé réel (2026-08-05) — 256 lignes, 65 % de couverture
Pablo a lancé le relevé. **0 ligne déjà chiffrée** (donc tout l'historique sous-comptait),
167 chiffrables, **89 non reconnues** sur 77 noms distincts. Ces 77 noms ont dicté la passe
suivante sur `assets/core.js` — ce ne sont pas des aliments choisis en imaginant ce que les gens
saisissent, ce sont ceux qu'ils ont réellement saisis. Trois causes, dans cet ordre d'importance :

1. ⚠️ **LES LIGATURES `œ` / `æ` NE SONT PAS DES ACCENTS.** `normalize('NFD')` ne les décompose
   pas (ce sont des lettres à part entière en Unicode), donc `[^a-z0-9]` les remplaçait par une
   espace : « bœuf » devenait `b uf`, « Œufs » devenait `ufs`. **Aucun œuf et aucun bœuf n'avait
   donc jamais été reconnu, dans toute l'app** — 7 lignes ici, mais le défaut vivait dans
   `getNutri` depuis le début. Corrigé en traduisant `œ`→`oe` **avant** de retirer la ponctuation.
2. **Singulier / pluriel** : la table dit « courgette », la base dit « Courgettes » ; la table dit
   « epinards », la base dit « Epinard ». 43 des 77 noms.
3. **Aliments réellement absents** : herbes et aromates (persil, basilic, coriandre, ciboulette,
   aneth, gingembre, curry, épices, sel, poivre), légumes manquants, sauces et plats nommés
   (bolognaise, teriyaki, sauce soja, bouillon, potage, nouilles, crêpe, crumble, glace, crème
   pâtissière), et des libellés **volontairement génériques**.

> ⚠️ **DEUX PASSES DANS `getNutri`, ET L'ORDRE EST TOUT L'INTÉRÊT.** La première est l'ancienne,
> mot à mot exact : rien de ce qui correspondait avant ne peut changer de valeur. La seconde ne
> tourne que si la première n'a rien trouvé, et collapse les pluriels des **deux** côtés.
> Collapser en UNE passe aurait été une régression : « pates » et « pate » (le pâté, 320 kcal)
> se réduisent au même mot, et le plus long libellé gagnant, **un pâté de campagne aurait été
> compté comme des pâtes à 131 kcal**. Vérifié en navigateur : « Pate de campagne » → `pate`,
> « Pates » → `pates`.

> **Les libellés génériques sont un choix, pas une négligence.** « Fromage », « Légumes »,
> « Viande », « Sauce », « 1 fruit » reçoivent une moyenne. Une moyenne est critiquable — mais
> l'alternative n'est pas « mieux », c'est **zéro**, qui est faux à coup sûr. Un libellé plus
> précis gagne toujours, la correspondance prenant le plus long : « fromage blanc » passe avant
> « fromage », « viande blanche » avant « viande ».
> Les **fautes de frappe** relevées en base (`steack`, `amendes`, `basilique`, `pouivron`,
> `petits poids`, `poids chiche`, `teriaki`) sont ajoutées comme alias : chacune est
> phonétiquement sans ambiguïté. Les noms vraiment indéchiffrables — **« Marcos en boîte »** et
> **« a »** — restent NON reconnus, et c'est voulu : un manque visible vaut mieux qu'un chiffre
> inventé.

**Mesuré** : 230 aliments (185 avant), **74/77 noms réparés**, et surtout **0 régression** sur
les 30 cas qui fonctionnaient déjà (les 25 exemples du relevé plus les pièges connus). A/B
`core.js` vs `api/_nutrition.js` sur 83 cas × 2 quantités : **0 écart**. Vérifié aussi en
navigateur, `core.js` chargé pour de vrai.
🔄 **Le relevé est donc à relancer** : la couverture doit passer de 65 % à ~97 %.

### `social.html` + `assets/social.js` — le fil social
Onglet « Social » de la nav, **à la place de Coaching** (qui n'est pas supprimé : `coaching.html`
reste accessible par sa carte dans `menu.html`). `social.js` porte les données, `social.html`
le rendu — même découpage que `reco.js` / `repas.html`.

**En haut de l'écran, avant le fil : « Découvrir »** (août 2026) — trois rangées servies par
`assets/decouverte.js` (cuisines du monde, envies, sélection du jour). Elles vivent **hors de
`#fil`** et se rendent **avant** que la moindre requête ne parte : le catalogue est embarqué
dans l'app, le faire patienter derrière le fil c'était cinq secondes d'écran vide sur un
contenu déjà prêt — et il disparaissait complètement quand personne n'avait rien publié,
c'est-à-dire au moment où l'écran avait le plus besoin de quelque chose à montrer. La recherche
fouille les deux : chercher « tofu » et ne rien trouver alors que six plats du monde en
contiennent ferait passer la barre pour cassée.

**Le détail d'un plat — une PHOTO, pas une fiche** (août 2026, demande de Pablo). Taper un
plat n'ouvre plus une page de champs empilés : la photo prend tout l'écran, le nom est posé sur
un **rectangle arrondi noir**, les macros sur **quatre bulles de verre**, et une ligne dit ce que
la base sait du plat sans rien inventer (« Déjeuner de Hélène · 12 août · 6 ingrédients »).
Le reste — la note de score, les ingrédients, les actions — vit dans un **tiroir** qui monte à la
demande (« Voir le détail »), et les pastilles d'ingrédients s'ajoutent aux courses par la même
clé que « Découvrir » et `coaching.html`. Le retour referme d'abord le tiroir : on remonte d'un
cran, on ne saute pas de la fiche au fil d'un seul geste.
- ⚠️ **Le verre des bulles est SOMBRE**, teinté noir sous un liseré clair. Même leçon que la
  visionneuse « Découvrir » : un voile blanc sous du texte blanc n'a de contraste que par
  accident, selon la photo. Le rectangle du titre, lui, est franchement opaque — c'est ce qui
  garantit que le nom se lit sur n'importe laquelle des photos du fil.
- ⚠️ Cette page est **noire dans les deux thèmes**, comme la visionneuse et `assets/ajout.js`.
- Sans ingrédient saisi, le bouton « Tout ajouter » s'éteint et dit « Rien à ajouter » : un
  bouton cliquable qui ne fait rien est pire qu'un bouton éteint.

**Illustrations** — un jeu de tracés (`ILLU`, dans la page) posé sur les titres de section par
`poserIcones()`, plus une grande assiette-globe pour l'état vide et une assiette sous l'emoji
des plats sans photo. Du trait sur `currentColor`, jamais d'aplat : le même dessin sert dans
les deux thèmes, sans pendant à maintenir (règle 33).
> ⚠️ L'assiette de l'état vide porte un couteau et une fourchette, et ce n'est pas décoratif :
> sans eux, le cercle et ses méridiens se lisaient comme un globe surmonté d'ondes wifi
> (constaté à l'écran sur la première version).

**Modération — signaler, masquer** (2026-08-13, guideline 1.2 ; tables en §4).
`MOTIFS`, `estBloque`, `basculerBloque`, `signaler`, `dejaSignale`, `moderationOk`.
**Deux gestes distincts et c'est voulu** : masquer est une tranquillité, immédiate et muette
pour l'autre ; signaler est une alerte adressée à l'équipe. Les fondre en un bouton ferait
hésiter à faire l'un des deux.
- ⚠️ **Le filtre des membres masqués est posé JUSTE AVANT `PLATS = meals.map(…)`**, et pas
  plus haut. C'est le seul point qui couvre les cinq sections d'un coup — elles en dérivent
  toutes — et plus haut on perdrait leur prénom, `AUTEURS` et `nbPlats` étant déjà calculés.
  Sans ce prénom, l'annuaire ne pourrait plus proposer « Réafficher », et **un masquage sans
  retour serait un piège, pas une protection**. D'où aussi le `|| BLOQUES[u]` de `membres()` :
  un membre masqué reste listé même sans plat visible.
- ⚠️ **Le repli du signalement n'est PAS un stockage local, c'est un email.** Un signalement
  qui reste sur l'appareil de celui qui signale ne signale rien. Tant que
  `natty_moderation.sql` n'est pas exécuté, `signaler()` rend un `mailto:` prérempli (plat,
  auteur, motif, commentaire) et l'écran le dit. Le masquage, lui, se replie en `localStorage`
  comme les abonnements — il n'a besoin de personne.
- La feuille de motifs de `social.html` est en **z-index 950**, au-dessus de la visionneuse
  (`#nvue` est à 880) d'où part le geste, et **retirée du DOM** à la fermeture : posée en
  permanence, elle intercepterait les taps même invisible (le défaut `.map-screen` de
  `narration.html`).
- Côté équipe : onglet **🚩 Signalements** d'`admin.html`, réservé au rôle admin comme
  « Équipe » — un signalement nomme deux membres. ⚠️ Il exige une **session d'équipe** : la
  policy passe par `est_staff()`, donc avec le repli clé anon de `jetonStaff()` la requête rend
  zéro ligne **en HTTP 200** — un écran d'apparence normale, vide de bout en bout. D'où trois
  messages explicites (pas de session / table absente / rien à traiter) plutôt qu'une liste
  vide.

**Source du fil** : la table `meals` elle-même, `user_id=neq.<moi>`, 150 dernières lignes.
Aucune table de posts : un plat enregistré depuis le bouton `+` est *déjà* un post. Les macros
sont recalculées côté client par `Natty.calcMac` (les colonnes `calories`/`proteins_g`/… de
`meal_ingredients` existent mais sont **à 0 sur les 227 lignes en base** — ne pas s'y fier).
Auteurs lus dans `onboarding` (prénom, `poids`, `tdee`) et `questionnaire_alim` (`nb_repas`),
tout par lots de 50 ids (`?col=in.(…)`) pour ne pas dépasser la longueur d'URL.

**LES DERNIÈRES PUBLICATIONS, EN PREMIER** (2026-09-22, demande de Pablo :
« mettre en avant les dernières publications »). Le fil ouvrait sur
« Tendances », c'est-à-dire sur les plats les plus **vus** — donc les plus
anciens, un plat gagnant ses vues avec le temps. Ce qui venait d'être publié
n'apparaissait nulle part en haut de l'écran, et quelqu'un qui revenait deux fois
par jour voyait deux fois la même chose. `vues().nouveautes` rend les 10 plus
récents, et `#secNouv` est la première section de `social.html`.
> ⚠️ **AUCUN PLAFOND PAR MEMBRE ICI**, contrairement à « La communauté ». Cette
> section répond à « qu'est-ce qui vient d'arriver » : écarter le deuxième plat
> d'un membre parce qu'il en a déjà un répondrait à une autre question. Le
> plafond de 2 garde tout son sens plus bas, où il s'agit de découvrir des gens.

**LES PHOTOS DE PROFIL SE VOIENT** (même date). Détail du défaut et du schéma en
§4 (`membre_prefs`). Côté rendu :
> ⚠️ **UN SEUL RENDU D'AVATAR — `avatarHTML(prenom, photo, cls)`.** L'initiale
> était dessinée à **QUATRE** endroits, chacun à sa façon : l'en-tête d'un plat,
> la barre du héros, une ligne de l'annuaire, la fiche de profil. Ajouter la
> photo à trois et oublier le quatrième est exactement ce qui est arrivé partout
> ailleurs dans ce dépôt (les ombres de `suivi.html`, `api/_nutrition.js`,
> `www/menu.html`).
> ⚠️ **L'initiale reste DANS la pastille, sous l'image** : une URL morte
> (`onerror="this.remove()"`) la découvre au lieu de laisser l'icône cassée du
> navigateur — même précaution que `brancherVignettes()` d'`assets/planning.js`.
> ⚠️ `object-fit:cover` : un avatar rond doit être rempli, et une photo de profil
> est cadrée sur un visage — la rogner est ce qu'on attend, la déformer non.
> ⚠️ Chaque plat porte `photoAuteur`, posé au moment où `PLATS` est construit :
> `carte()` n'a alors rien à aller chercher.

**Cinq sections** :
1. **Tendances** — tri par `likes × 5 + vues`, à égalité le plus récent. Le premier passe en
   carte vedette « Top 1 🔥 », les suivants dans un rail horizontal.
2. **Vos amis** — les plats des membres suivis, du plus récent au plus ancien, sans plafond
   par membre. Si on ne suit personne (ou si les membres suivis n'ont rien publié récemment),
   la section affiche à la place une liste de membres à suivre, triée par proximité de profil.
   Le lien « Gérer » ouvre l'annuaire complet (`NattySocial.membres()`).
3. **La communauté** — les derniers plats publiés, **2 par membre au maximum** : sans ce
   plafond, le membre le plus assidu occupe tout le fil.
4. **Dans le mille** — meilleur score nutritionnel. Le score compare les macros du plat à la
   cible **par repas de celui qui l'a posté** (donc pas aux besoins du lecteur) : `100 −
   moyenne(|ratio−1|)`, un dépassement pesant 1,25× un manque. Un plat dont les ingrédients ne
   sont pas dans la table de `core.js` a des macros nulles → pas de score, écarté d'office.
5. **Profils comme le vôtre** — membres dont le besoin quotidien (kcal **et** protéines) est à
   ~15 % du sien. Vide si l'utilisateur n'a pas d'onboarding exploitable. 2 plats par membre.

Plus une recherche (nom de plat, membre, ingrédient) et une bottom sheet de détail
(photo, macros, ingrédients, j'aime, suivre, vues).

**Amis = abonnement à sens unique**, sans demande ni acceptation : l'app n'a aucun canal de
notification pour porter une file de demandes en attente, et le fil doit se remplir tout de
suite. Une amitié réciproque, c'est deux lignes dans `membre_amis`. Les 150 plats du fil
général ne contiennent pas forcément ceux des membres suivis : `charger()` va les chercher
explicitement (`user_id=in.(…)`, 60 par lot) et fusionne, sinon « Vos amis » resterait vide.

**Persistance** : `meal_likes`, `meal_vues`, `membre_amis`, `membre_prefs` et `meals.partage`
**existent en base depuis le 2026-08-03** (`natty_social.sql` exécuté par Pablo, vérifié :
RLS désactivée, contraintes d'unicité et `check (user_id <> ami_id)` actives).
`NattySocial.estSynchronise()` renvoie `true`. Le repli `localStorage` reste en place au cas
où une table disparaîtrait, mais n'est plus le chemin normal.

> ⚠️ **Piège PostgREST — `resolution=ignore-duplicates` ne suffit pas seul.** PostgREST résout
> le conflit sur la **clé primaire**, qui vaut ici un `id` uuid toujours neuf : la contrainte
> d'unicité `(meal_id, user_id)` repartait donc en **409** au lieu d'être ignorée, et le
> `.catch()` optimiste annulait le like/abonnement à l'écran. Il faut nommer la contrainte
> visée dans l'URL : `?on_conflict=meal_id,user_id` (et `?on_conflict=user_id,ami_id` pour
> `membre_amis`). Mesuré en base : sans lui **409**, avec lui **201** et toujours une seule
> ligne. `membre_prefs` y échappe, sa clé primaire *étant* `user_id`.

**Vie privée** — deux niveaux, tous deux optionnels côté base :
- **Global** : `membre_prefs.fil_public`, piloté par l'interrupteur « Mes plats dans le fil »
  des réglages de `profil.html` (via `NattySocial.lireMaPref()` / `ecrireMaPref()`). Un membre
  à `false` disparaît entièrement du fil des autres. **Volontairement sans repli
  localStorage** : un réglage de confidentialité qui n'agirait que sur l'appareil de son auteur
  serait un mensonge. Sans la table, l'interrupteur reste désactivé et l'explique.
- **Par plat** : colonne `meals.partage`, détectée seule par `social.js`
  (`or=(partage.is.null,partage.eq.true)`, avec repli sur une requête sans le filtre si la
  colonne est absente — une colonne inexistante ferait échouer toute la requête, cf. §7).
  **Rien dans l'app n'écrit encore cette colonne** : elle se règle à la main ou depuis l'admin.

⚠️ Tant que `membre_prefs` n'existe pas, **tous** les repas enregistrés sont visibles par les
autres membres.

### `assets/visionneuse.js` — la page plein écran d'un plat
**UNE** page pour tous les plats de l'app, d'où qu'ils viennent : un plat du monde de
« Découvrir » ou le repas qu'un membre a publié dans le fil. Demande de Pablo (août 2026) : les
deux doivent se comporter exactement pareil. Chargée par `social.html` (+ `www/`), **avant**
`decouverte.js`, qui lui délègue son affichage.

> ⚠️ **C'est pour ça qu'il y a UN module et pas deux.** Chaque fois que ce dépôt a laissé deux
> écrans raconter la même chose, ils ont divergé — les ombres de `suivi.html` (§7), l'en-tête
> de `menu.html` (§3), `www/menu.html` (§11). L'appelant fournit des **données**, jamais une
> mise en page : `{items, index, titre, courses, actions, aimer, surVue, surMembre}`.

**La composition**, de haut en bas : la jauge en segments et la barre de retour ; le **HÉROS** —
la photo dans une carte neumorphique arrondie qui occupe **56 % de la hauteur** (70 % jusqu'au
2026-08-13) et sur laquelle
**rien** n'est posé ; puis, SOUS la carte, la bulle **noire** du titre (nom + description) et
les bulles **sombres** des macros (emoji + valeur) ; enfin « Voir les détails », en **texte
gris**, qui fait monter les ingrédients, les étiquettes, la note et les actions.

> ⚠️ **LA PHOTO EST LIBRE, ET C'EST LA RÈGLE QUI COMMANDE TOUT LE RESTE.** Demande de Pablo :
> « le titre et les macros ne doivent pas être au même endroit, la photo du plat doit être
> parfaitement libre ». Ni bulle, ni voile, ni dégradé ne se posent dessus — on voit le plat
> entier, cadré comme le photographe l'a cadré. C'est le prix des 70 % : à 80 %, il n'y avait
> pas la place de descendre le titre et les macros sous la carte.

> ⚠️⚠️ **PUIS −20 % (2026-08-13) : 56 %, ET LE TITRE À 26 PX.** Demande de Pablo :
> « diminuer les photos des héros de 20 % et rendre le titre parfaitement perceptible ». Les
> deux moitiés sont la MÊME chose — la hauteur rendue par la carte va au bloc du bas, et c'est
> elle qui permet au titre de passer de 20,5 à 26 px sans être poussé hors de l'écran.
> Rétrécir la photo sans grossir le titre n'aurait laissé qu'un trou. La description passe à
> 3 lignes (12,5 px) pour la même raison. Mesuré à 375 × 812 : **56,0 % exactement**, titre sur
> 3 lignes pour un nom long, aucun chevauchement, et rien d'autre que l'image dans le héros.

- ⚠️ **LE FOND SUIT LE THÈME**, contrairement à la version précédente qui était noire dans les
  deux modes. Tout passe par les jetons `--nt-*` d'`assets/theme.js` — le seul fichier que
  toutes les pages chargent, donc le seul endroit d'où un module injecté peut tirer des
  couleurs valables partout.
- ⚠️ **Les bulles, elles, restent sombres dans les deux thèmes.** Elles reposent SUR une photo,
  pas sur l'interface : le contraste d'un voile clair sous du texte blanc ne tient que par
  accident selon l'image. Leçon déjà payée deux fois (la pastille « Vietnam » du phở
  s'affichait vide).
- ⚠️ **Le relief neumorphique ne s'inverse pas en sombre** : un reflet blanc à .9 sur fond noir
  n'est plus un relief, c'est un halo. Il tombe à .04, et c'est l'ombre portée qui creuse
  (`--v-so` / `--v-si`, même règle qu'au §5).
- ⚠️ **`height` fermement, pas `flex:1`.** Le pourcentage est une promesse ; une carte qui se
  compresserait au gré de la longueur du texte ne la tiendrait pas.
- ⚠️ **La diapositive n'a AUCUNE marge verticale**, et c'est ce qui permet d'annoncer 70 %
  honnêtement : un pourcentage se résout sur la boîte de contenu du parent, donc avec 10 px en
  haut et en bas, `height:70%` valait 70 % de 792 px — **68,2 % de l'écran**. Les retraits de
  zone sûre vivent sur les enfants (la jauge en haut, le bouton en bas). Mesuré après :
  **70,0 % exactement** à 375 × 812.
- ⚠️ **Le liseré de la bulle noire n'est pas décoratif** : sur le fond sombre de l'app
  (`#0e0e11`), une bulle noire ne se distingue plus du tout — le bloc du titre se dissolvait
  dans la page.
- ⚠️ **Sous 700 px de haut**, mesuré à 375 × 667, le bloc du bas n'avait que 88 px pour un
  contenu de 113 : la bulle du titre chevauchait les macros. Deux choses cèdent, dans cet
  ordre — la **description** disparaît (elle reste entière dans le tiroir, c'est la ligne dont
  on peut le plus se passer), puis la carte lâche quatre points. Rogner la photo
  d'abord aurait été trahir la promesse pour du texte lisible ailleurs.
- ⚠️⚠️ **ET CETTE VALEUR SUIT LA HAUTEUR DE BASE, SINON ELLE L'INVERSE.** Quand la carte est
  passée de 70 à 56 %, le 66 % de cette règle média est resté : mesuré à 375 × 667, la photo
  occupait **66 % sur un petit écran contre 56 % sur un grand** — plus grande là où il y a
  moins de place, et la réduction demandée annulée précisément sur les téléphones qui en
  avaient le plus besoin. Le rapport d'origine est conservé : 66/70 de 56, soit **53 %**
  (mesuré). Attrapé en redimensionnant, invisible à la lecture.
- **Le tap sur la photo avance d'un plat** (« swippable par un simple click »), en plus du
  geste latéral. ⚠️ Il est testé **en dernier** dans le gestionnaire, après tous les boutons :
  posé avant, il avalerait le clic sur « Voir les détails ». Et il relit la position **réelle**
  de la piste plutôt que `INDEX` — celui-ci n'est mis à jour que par l'écouteur de défilement,
  amorti par une rAF, donc un tap qui suit de près un glissement partirait d'une valeur périmée.
- Le geste latéral reste un `scroll-snap-type:x mandatory`, jamais un suivi de pointeur maison
  (voir l'encadré « Tier list » de §7).

**Ce que chaque appelant traduit** — `assets/decouverte.js` transforme un plat du catalogue
(pays en kicker, étiquettes, note, ingrédients, **aucune macro**) ; `social.html` transforme un
plat du fil (auteur en chapeau, description calculée, macros de `Natty.calcMac`, note de score,
j'aime, « Suivre », lien vers le profil, et la **liste de la section d'où l'on vient** pour que
le geste latéral parcoure ce qu'on avait sous les yeux).

### `assets/decouverte.js` — « Découvrir » : 93 plats du monde
Trois rangées **en haut de `social.html`**, plus l'écran qui s'ouvre quand on tape un plat.
Chargé par `social.html` (+ `www/`), avec `assets/liste.js` juste derrière. Dépend
d'`assets/core.js`.

**Le catalogue** — 19 cuisines (Brésil, Chine, Corée, Éthiopie, Géorgie, Grèce, Inde, Iran,
Italie, Japon, Liban, Maroc, Mexique, Pérou, Philippines, Sénégal, Thaïlande, Turquie,
Vietnam), 93 plats, chacun avec sa photo, une description, ses
étiquettes, 5 à 6 **ingrédients clés** et une **note « côté nutrition »**. Les photos viennent
de `design/images menu/` (fournies par Pablo, août 2026), recompressées dans
`assets/img/decouverte/` en deux tailles : `<slug>.jpg` (860 px, q70) pour le plein écran et
`<slug>-t.jpg` (400 px) pour les vignettes — **10,3 Mo au total**, contre 18 Mo de sources.
⚠️ **L'ordre de `CUISINES` est alphabétique par nom de pays français**, et la rangée du haut
de `social.html` le rend tel quel : une cuisine ajoutée à la fin donnerait une rangée triée
« sauf les dernières », ce qui se lit comme un bug.
- ⚠️ **Trois fichiers source sont volontairement écartés**, et il ne faut pas les « rattraper » :
  `ind tandoorie agneau couleur inspi.jpg` (variante colorimétrique du tandoori),
  `thai curry rouge.jpg` (fichier **strictement identique** à `thai curry rouge legume.jpg`) et
  `peru ceviche.jpg` (capture d'une fiche recette, avec le texte incrusté dans l'image).
- ⚠️ **`bre Feijoada.html` et son dossier `bre Feijoada_files/` sont ignorés par git** : c'est
  la sauvegarde complète d'une page web (28 Mo de JS et de CSS d'un site tiers), pas une
  source de design. Seule la photo qu'elle contenait a été extraite, sous le nom
  `bre feijoada.jpg`, et c'est elle qui est versionnée.
  La liste de correspondance nom de fichier → slug vit dans le message du commit
  d'intégration ; les slugs, eux, sont dans `CUISINES`.

> ⚠️ **AUCUNE MACRO N'EST ANNONCÉE TANT QU'IL N'Y A PAS DE GRAMMAGES.** Écrire « 620 kcal »
> sous un pad thaï supposerait une recette et des quantités que personne n'a pesées : ce serait
> un chiffre inventé, exactement ce que le reste de l'app refuse (règle 12, et le « un manque
> visible vaut mieux qu'un total silencieusement faux » d'`assets/ajout.js`).
> ✅ **LES 114 PLATS ONT DÉSORMAIS LEURS GRAMMAGES** (2026-09-03) — la règle n'est pas levée,
> elle est SATISFAITE. Les macros affichées sont calculées à partir des quantités écrites juste
> au-dessus, avec la table de `assets/core.js`, celle-là même qui compte les repas de l'app.
> « Macros non estimées » ne s'affiche plus nulle part, et c'est parce qu'il n'y a plus rien
> qui ne soit estimable — pas parce qu'on a cessé de vérifier.

#### `rec` — un plat du catalogue qui se cuisine vraiment (2026-08-19)
Demande de Pablo : « ajoute les étapes de ce plat que je puisse la réaliser dans
l'application ». « Découvrir » montrait 114 plats appétissants dont **pas un seul** ne pouvait
être cuisiné : on copiait leurs ingrédients dans ses courses, et c'était tout.

Un plat peut désormais porter un champ **`rec`** — facultatif — au **schéma exact de la
génération de la semaine** (`api/_generation.js`) : `{temps_min, portions, macros:{p,g,l,kcal},
ingredients:[{em,nom,qte}], steps:[{illu,t,detail,qte,duree_min,tip}]}`. `NattyDecouverte.recette(cle)`
le traduit, et **`assets/recette.js` comme `assets/planning.js` n'ont RIEN eu à apprendre** :
une recette du catalogue et une recette générée sont le même objet. En inventer un format ici
aurait demandé un traducteur, donc un second endroit où les deux peuvent diverger — le défaut
d'`api/_nutrition.js`, encore.

Deux boutons apparaissent alors dans le tiroir de la visionneuse, chacun **conditionné à la
présence de son module** (un bouton qui ne peut rien faire est pire qu'un bouton absent) :
- **« 👨‍🍳 Cuisiner ce plat »** → `NattyRecette.suivre()`, donc les étapes une par une, la photo
  obligatoire, les 50 XP et la coche de la semaine. Il **ferme la visionneuse d'abord** : la
  cinématique est en z-index 12000 et passerait par-dessus, mais `#nvue` resterait monté
  dessous, avec son `overflow:hidden` sur le body et sa piste de photos en mémoire.
- **« 📅 Dans ma semaine »** → `NattyPlanning.ajouter()`, au prochain créneau libre.
  ⚠️ **La recette entière part sous `src`**, et c'est le point : c'est de là que
  `depuisPlanRepas()` (`repas.html`) récupère les étapes. Sans elle, le plat arriverait au héros
  de la semaine sans rien à dérouler — le défaut du 2026-08-16.

⚠️ **`memeIngredient()` n'exige pas l'égalité stricte** entre le nom court du catalogue
(« Piment ») et celui de la recette (« Piment rouge ») : sans ça, cinq pastilles portaient leur
quantité et la sixième non, ce qui se lit comme une donnée manquante. Mais **pas une
sous-chaîne non plus** — « ail » se trouve dans « volaille » (§7) : on n'accepte qu'un préfixe
terminé par une espace, donc un mot entier.

✅ **LES 114 PLATS EN PORTENT UNE** (2026-09-03) — 623 étapes, 862 ingrédients. Chaque étape a
son geste, son détail et son conseil ; chaque ingrédient son grammage.

#### `scripts/injecter-recettes.mjs` — pourquoi les recettes ne s'écrivent pas à la main
Les recettes sont AUTHORÉES dans `scripts/recettes-catalogue.json` (grammages compris) et
INJECTÉES dans `assets/decouverte.js` par une commande. Ce qui compte, c'est ce que le script
fait au passage :
- **il CALCULE les macros par portion** avec la table de `assets/core.js`. Un chiffre tapé à la
  main dériverait de ses ingrédients à la première retouche sans que rien ne le signale — le
  défaut d'`api/_nutrition.js`, et il était trop facile à reproduire ici ;
- **il refuse les gestes que `assets/recette.js` ne sait pas dessiner.** Une clé `illu`
  inconnue ne plante pas : elle retombe en silence sur `melanger`, donc on dessinerait un
  saladier pour une cuisson au four. Sur 623 étapes, ça ne se voit qu'en les déroulant toutes ;
- **il liste les ingrédients que la table ne sait pas chiffrer.** C'est ce relevé qui a fait
  ajouter une trentaine d'aliments — gochujang, kimchi, manioc, teff, berbéré, kashk, mélasse
  de grenade, açaí, pak choï, ciboule, céleri, cumin, origan… — tous rencontrés en écrivant,
  aucun imaginé.

> ⚠️⚠️ **LE CHAMP `g` EST LE POIDS QUE LA TABLE ATTEND, ET POUR LES FÉCULENTS C'EST LE POIDS
> **CUIT**. `riz`, `pates`, `lentilles`, `quinoa`, `boulgour` y valent leurs valeurs APRÈS
> cuisson (riz 130 kcal/100 g, pâtes 131). Écrire `g:400` pour « 400 g de pâtes sèches »
> comptait 524 kcal au lieu de 1 400 — un plat pour quatre sous-compté de moitié, et personne
> pour le signaler. Le `qte` AFFICHÉ dit le poids cru (c'est ce qu'on pèse) et mentionne le
> cuit entre parenthèses ; `g` porte le cuit. Facteurs dans l'en-tête du script.
> ⚠️ `getNutri(nom, grammes)` **applique déjà la quantité** — appelé sans son second argument il
> rend des zéros SANS LE DIRE (l'objet est là, tous ses champs à 0), et les 114 recettes
> sortaient à « 0 kcal ». Vu au banc, pas à la lecture.
> 🔄 **`assets/decouverte.js` pèse maintenant 419 Ko** (95 avant). Chargé par `social.html` et
> `repas.html` ; local dans le bundle natif, ~80 Ko gzippés sur le web. Si le poids devient un
> sujet, le champ `rec` peut partir dans un fichier compagnon — mais `recette()` est appelée de
> façon SYNCHRONE par la visionneuse pour décider d'afficher « Cuisiner ce plat », donc un
> chargement paresseux demanderait de rendre ce chemin asynchrone.
> ✅ **`api/_catalogue.js` est INCHANGÉ** : le générateur ne copie que `cle`, `n`, `pays`, `i` et
> `t`. Les recettes ne gonflent donc pas le prompt de la génération — vérifié, 17 482 octets
> avant comme après.
> ⚠️ `scripts/gen-catalogue.mjs` a eu besoin d'une doublure de `document` : depuis que le module
> pose sa propre délégation de clic (2026-09-02), le script mourait — et c'est le seul endroit
> d'où `api/_catalogue.js` peut être régénéré.

> 🔴 ⚠️ **ET LA RANGÉE D'ACTIONS DE LA VISIONNEUSE DÉBORDAIT — DÉFAUT PRÉEXISTANT.**
> `.nv-acts` était en `flex` sans `wrap`, boutons en `flex:none` : au-delà d'UNE action
> secondaire elle sortait de l'écran. Mesuré à 375 px sur le cas réel de `social.html`
> (4 actions), **720 px demandés pour 335 disponibles** — « Signaler » à x=456 et « Masquer ce
> membre » à x=562, donc **les deux gestes de la guideline 1.2** hors champ, atteignables
> seulement par un défilement HORIZONTAL dans un tiroir vertical que rien n'annonce. Et le
> bouton principal écrasé à **86 × 96 px**, un rond où « Tout ajouter à mes courses » tenait sur
> quatre lignes. Corrigé (`flex-wrap:wrap`, principal en `1 1 100%`, secondaires en `0 1 auto`) :
> remesuré, **335 = 335, zéro débordement** à 2 comme à 4 actions. Même leçon que `.hero-foot`
> (règle 39) — un débordement horizontal ne se lit pas dans le code, il se mesure.

#### Les trois rangées vivent ICI, plus dans les pages (2026-09-02)
Demande de Pablo : « il faut que Découvrir de Social vienne remplacer celui de Repas ».
L'écran Repas avait son propre « Découvrir » — trois cartes vers les mini-jeux
(`assets/minijeux.js`) — qui n'avait de commun avec celui du fil que le titre.

`NattyDecouverte.monter(hote, opts)` rend les trois rangées (les cuisines, les envies, la
sélection du jour) et branche leurs clics ; `NattyDecouverte.carte(p)` rend une vignette.
`social.html` et `repas.html` ne fournissent plus qu'un **hôte**.
> ⚠️ **Recopier le rendu dans les deux pages, c'était deux rendus qui divergent.** C'est le
> défaut payé sur `api/_nutrition.js` (macros fausses en notification), sur `www/menu.html`
> (un accueil fossile servi par le bundle) et sur les ombres de `suivi.html`.
- ⚠️ **Le style est dans le module et ne s'appuie que sur ses propres règles.** La version
  d'origine héritait de `.rail` et `.dishes`, définis dans le `<style>` de `social.html` :
  importées telles quelles dans Repas, les rangées y auraient perdu leur défilement
  horizontal et leur grille sans que rien ne le signale. Seuls les JETONS d'`assets/style.css`
  sont supposés présents, plus `.sec-title` / `.sec-sub` — les titres gardent donc l'allure de
  la page qui les accueille, ce qui est voulu.
- ⚠️ **Tout est scellé sous `.ndx`**, posé sur l'hôte par le module. Les noms de classes sont
  courts (`.dish`, `.pays`, `.envie`) parce qu'ils étaient déjà ceux de `social.html`.
- ⚠️⚠️ **LES DEUX SÉLECTEURS SONT NÉCESSAIRES** (`.ndx .dishes,.ndx.dishes`), et le second a
  été trouvé **en mesurant**. `social.html` pose `.ndx` et `.dishes` sur le MÊME élément pour
  sa grille de résultats de recherche : le sélecteur de descendance seul ne l'atteignait pas,
  et ses sept vignettes s'empilaient sur une colonne, sans cadrage —
  `gridTemplateColumns` relevé à `none`.
- ⚠️ **UN SEUL écouteur, délégué sur `document` et filtré par `.ndx`.** `social.html` n'écoute
  plus aucun de ces clics : deux écouteurs pour le même geste ouvraient la visionneuse deux
  fois. Et le filtre d'ancêtre est nécessaire — `[data-plat]` est un attribut court.
- ⚠️ **Les ids `ttDecouv` / `ttEnvies` / `ttSel` sont CONSERVÉS** : `poserIcones()` de
  `social.html` leur pose ses illustrations au trait après coup. Les changer aurait laissé cet
  écran sans ses trois dessins, en silence.
- ⚠️ **Dans `repas.html`, l'hôte `#decouvWrap` vit HORS de `#content`**, que `render()`
  remplace en entier — à l'intérieur, les rangées disparaîtraient au premier tap sur une
  vignette. Et `monterDecouvrir()` ne monte **qu'une fois** (`data-pose`) : remonter à chaque
  `render()` rechargerait les vignettes et ferait sauter la position de défilement des deux
  rails. Vérifié : trois `render()` de suite, même nœud, même `scrollLeft`, un seul titre.
- ⚠️ **`$('btnMonde')` a dû être DÉBRANCHÉ de `social.html`** : le bouton « Tout voir »
  appartient au module (`data-nd="tout"`), donc `$('btnMonde')` rendait `null` — et un
  `addEventListener` sur `null` fait tomber TOUT le script de la page, donc le fil, la
  recherche et l'annuaire avec.
- ⚠️ **`assets/minijeux.js` n'est plus chargé par `repas.html`.** Le fichier reste au dépôt et
  `window.NattyOnRecetteSuivie` aussi : le relier de nouveau ne tient qu'à une ligne.

**Vérifié en navigateur** (375 × 812) sur les deux écrans : 20 cuisines, 6 envies, 8 plats du
jour, la grille à deux colonnes, les rails qui défilent, aucun débordement horizontal, les
trois titres avec leurs icônes sur Social, et les quatre entrées de la visionneuse — un pays
(6 diapos, enchaînement armé), un plat (8 diapos, **la liste affichée** et non le catalogue),
une envie (37), « Tout voir » (94) — plus la recherche croisée fil + catalogue.

**La visionneuse a quitté ce fichier** (août 2026) : elle vit dans `assets/visionneuse.js`,
partagée avec le fil social. `ouvrir({plats, index, titre})` ne fait plus que traduire un plat
du catalogue en item de visionneuse. Les pièges qui suivent valent toujours — ils ont juste
déménagé avec elle.
- ⚠️ **Le geste est un `scroll-snap-type:x mandatory`, pas un suivi de pointeur maison.** Le jeu
  « Tier list » de `narration.html` a coûté une session entière à `setPointerCapture` et ses
  gestes inachevés (§7) : ici le navigateur fait tout — inertie, arrêt sur une diapositive,
  clavier — et il n'y a aucun état à tenir. La position est relue dans un `scroll` amorti par
  `requestAnimationFrame`.
- ⚠️ **Le positionnement initial se fait APRÈS `classList.add('on')`**, sans animation : tant
  que `#ndec` est en `display:none`, `clientWidth` vaut 0, et un `scrollTo` calculé là-dessus
  ramène à la première diapositive quel que soit le plat sur lequel on a tapé.
- ⚠️ **`max-height:58%` sur `.nd-body`, ET C'EST LE RÉGLAGE CENTRAL.** La fiche complète fait
  deux fois la hauteur d'un iPhone : affichée d'un bloc, elle recouvrait la photo entière —
  donc la seule raison d'être d'un plein écran. Au-delà, le bloc défile sur lui-même.
- ⚠️⚠️ **LE VERRE DÉPOLI EST NOIR, PAS BLANC.** Première version en
  `rgba(255,255,255,.16)` + texte blanc : impeccable sur une photo sombre,
  **littéralement invisible** sur une photo claire — la pastille « 🇻🇳 Vietnam » du phở
  s'affichait vide, un rectangle flou sans texte (vu à l'écran, pas par `node --check`).
  Un voile clair sous du texte blanc n'a de contraste que par accident, selon le plat
  photographié. Le noir fonctionne sur les 93.
- ⚠️ **La visionneuse est NOIRE dans les deux thèmes**, comme `assets/ajout.js` et
  `assets/planning.js` : le fond n'est pas une surface d'interface, c'est le bord de l'image.
  Ne pas « corriger » ses `#fff`. Sur écran large, la colonne reste bornée à `--col` — les
  photos sont en portrait, les étirer les rognerait aux deux tiers.
- L'indice « Glissez → » n'apparaît qu'une fois (`natty_decouverte_geste`) et s'efface au
  premier glissement. Il est dans le **tiers haut** : centré, il tombait pile sur le nom du
  plat, puisque la fiche occupe le bas de l'écran.

**Ajouter un plat au catalogue** (2026-08-16, « Pita au saumon et feta ») : une entrée dans
`CUISINES`, puis **`node scripts/gen-catalogue.mjs`** — `api/_catalogue.js` est régénéré, jamais
édité (c'est la leçon d'`api/_nutrition.js`, §3). Un plat porte **soit `svg:` soit une photo**,
jamais les deux : sans photo, il faut `assets/img/decouverte/<cle>.jpg` **et** `<cle>-t.jpg`,
sinon `img()` rend un chemin qui n'existe pas. Les plats du groupe `quo` (« Le quotidien »)
portent tous un `svg` — personne ne les a photographiés, et on ne va pas en chercher sur le web
(règle §9 #24).
> ⚠️ **Une `cle` au catalogue, c'est aussi ce qui donne son image à un repas PLACÉ.**
> `visuelRecette()` de `repas.html` et `placer()` d'`assets/planning.js` passent tous deux par
> `platParCle()` : sans clé, le plat retombe sur les deux photos de démonstration, c'est-à-dire
> sur l'assiette d'un **autre** plat.

**Le seul geste qui écrit quelque chose** : les pastilles d'ingrédients et « Tout ajouter à mes
courses » passent par `NattyListe.basculerExtra` — **la même clé localStorage** que les aliments
à privilégier de `coaching.html`, donc une seule liste de courses. Sans `assets/liste.js`, les
pastilles sont désactivées et le bouton disparaît, plutôt que de promettre un geste sans effet.

**`selection(n)`** tire les plats du jour avec une graine issue de `Natty.jour()` (jamais
`toISOString()`, §3) : la sélection change chaque jour mais **ne bouge pas** d'un rendu à
l'autre — sinon les cartes sauteraient à chaque retour sur l'écran et on ne pourrait jamais
retrouver le plat qu'on venait de voir. Un plat par cuisine au maximum, sans quoi le tirage
sort trois currys thaïs et la « sélection du monde » n'en est plus une.

### `assets/admin-production.js` — l'onglet « 🏭 Production » d'`admin.html` (2026-09-16)
Module `NattyProd` (tout préfixé `np-`), chargé par `admin.html` seulement, monté dans
`#npHost` à l'ouverture de l'onglet ; visible pour les rôles **admin, chef, logistique**.
Demande de Pablo : regrouper les bons de commande, leur attribuer des recettes et des
quantités par personne, voir un calendrier « plat × n » toutes commandes confondues avec les
bons non attribués **en rouge**, puis un onglet production qui répartit les étapes des
fiches techniques entre les cuisiniers présents, et passe à l'assemblage portion par
portion avec les grammes de TOUS les ingrédients sur la balance.

**Quatre vues, dans l'ordre du travail** :
1. **Bons de commande** — filtres En cours / 🔴 À traiter / Attribués / Livrés. Un bon sans
   attribution complète OU sans date de livraison est en rouge. Date de livraison modifiable
   sur la carte. « Générer depuis les abonnements actifs » crée un bon par abonné pour la
   semaine PROCHAINE s'il n'en a pas (rattrape les abonnements d'avant septembre 2026, sans
   métadonnées) ; « + Bon manuel » pour le reste.
2. **Attribution** (depuis un bon) — la **cible calorique par repas** de CE client, calculée et
   expliquée (voir ci-dessous), modifiable ; puis les recettes avec un compteur de portions,
   et pour chacune ce que pèsera la portion de ce client (« 564 g pour ce client, ×1,71 »).
   Le compteur doit atteindre `nb_repas`. Écrit `bons_attributions` (DELETE puis POST) et le
   statut du bon.
3. **Calendrier** — grille mensuelle, chaque jour « Recette × n » agrégé, bons à attribuer en
   rouge dans la case, bons sans date dans un bandeau rouge au-dessus. En dessous, la table
   des commandes détaillées **triée par recette puis par date**. Un tap sur un jour ouvre sa
   production.
4. **Production** (un jour) — nombre de cuisiniers, heure de début → **Gantt** par cuisinier
   et liste « qui fait quoi, quand » ; puis **Assemblage** : par recette, chaque portion de
   chaque client avec les grammes de chaque ingrédient, case à cocher (localStorage).

**La cible calorique d'un repas (`cibleClient`) — RÈGLE FIXE : 45 % DU BESOIN JOURNALIER**
(décision de Pablo, 2026-09-25). `cible = besoin du jour × 0,45`, arrondie à 10 kcal, où le
besoin est la dépense corrigée par l'objectif et sa durée (`ciblesJour`). Plus de part
déduite du questionnaire ni des habitudes notées — les deux versions précédentes (« la
journée moins les autres repas », puis une part bornée à [20 ; 50] %) sont retirées. Sans
tdee : 650 kcal, et c'est dit. Les macros cibles du plat sont 45 % des macros du jour.
> ⚠️ `ciblesJour()` vit désormais dans **`assets/cibles-jour.js`**, chargé par admin.html ET
> crm.html. `scripts/verifier-cibles-admin.mjs` l'extrait de ce fichier.

**La quantité se corrige après attribution** (admin.html → Attribution, et le formulaire de
commande de crm.html) : un champ « grammes par portion » par recette, kcal et P/G/L
recalculés en direct. Le stockage ne change pas de schéma :
- `bons_attributions.kcal_portion` garde la **cible** (45 %) ;
- `bons_attributions.facteur` porte la **quantité réelle** (× la portion de fiche).
Une attribution est « ajustée à la main » quand son facteur s'écarte de plus de 2 % de celui
que donne sa cible (`estManuel`). `portionAttrib()` en tient compte partout — lots de
production, assemblage, liste de courses du CRM — et `recalculerClient()` **ne touche
pas** une quantité ajustée à la main quand la fiche client change.
> ⚠️ Contrepartie : une quantité ajustée à la main ne suit plus les retouches de la fiche
> technique (elle est en grammes, pas en kcal). « ↺ revenir à la cible » la remet en
> automatique.
> ⚠️ crm.html ne recopie aucun calcul : il charge `assets/admin-production.js` et appelle
> `NattyProd.cibleClient` / `portionPour` / `portionFacteur` / `portionAttrib`.

**LA BASE D'UNE RECETTE : RATIOS + TAGS** (2026-09-25, Pablo — choix tranchés : ratios = % des kcal
par macro ; ils sont le POINT DE DÉPART, les macros du client ajustent ensuite dans des limites).
- `recettes.ratios` (jsonb `{p,g,l}` en % des kcal, ex. 50/25/25) et `recettes_ingredients.tag`
  (`proteine` | `feculent` | `lipide` | `legume` | `aromate`) — 🔄 **`supabase/migrations/
  0010_recettes_ratios_tags.sql` à exécuter**. Sans elles : ratios DÉDUITS de la fiche (sa répartition
  actuelle sur notre base), tag déduit de la macro dominante de l'aliment (`tagAuto`).
- `baseRecette(r, kcal)` : chaque famille taguée est dosée pour sa macro (protéine → P, féculent → G,
  lipide → L) ; dans une famille, les aliments gardent les proportions de la fiche ; légumes et
  aromates suivent la fiche à l'échelle des kcal. Trois inconnues, moindres carrés bornés.
- `portionOptimale` part de cette base et s'y rappelle (`RAPPEL` 0,2), coefficients bornés
  [0,5 ; 2] × base, vers les macros du client. Sans profil client, la base est la portion.
  Mesuré : ratios 50/25/25, 1 260 kcal → 481 g poulet, 188 g riz, 262 g carottes, 17 g huile
  (48/24/24 réels : légumes et sel comptent un peu).
- Réglage : attribution → « ⚙ base de la recette » — ratios, tag par ingrédient, macros pour 100 g,
  grammes de la base et pour ce client ; aperçu immédiat, « Enregistrer la base » (vaut pour TOUS
  les clients de la recette), refusé tant que le total ≠ 100 %. « ↺ » repasse en déduit (null).
- ⚠️ Les ratios saisis sont gardés BRUTS (`ratiosBruts`) : les renormaliser à chaque frappe
  déformait les deux autres champs (50/25/25 saisi → 48/26/26 enregistré, attrapé au banc).

**CE QUI SORT VRAIMENT DE LA CUISINE — `assets/crm-produits.js`** (2026-09-28, Pablo). Inventaire de
fin de session (le compté réécrit `stocks_mp`, lots les plus proches de la péremption consommés
d'abord), portions réellement réalisées dans Opérationnel (complètes / à compléter, même règle de
l'aliment principal que « Réorganiser »), Financement → **Produits** (plats en plus des commandes)
et assignation à une commande : chaque plat reçoit un code (`curry266`, table `crm_plats`), en
pastille violette dans Commandes et dans la session qui produit la commande ; il décrémente
`bons_attributions`, donc le plan, les fiches et les courses. 🔄 **`supabase/migrations/
0021_inventaire_production_reelle_produits.sql` à exécuter.** Détail et règles : `docs/crm-journal.md`
(entrée du 28/09).

**PRODUCTION → MENU (`assets/crm-menu.js`) ET PRODUITS → MARGES PAR PRODUIT (`assets/crm-marges.js`)**
(2026-09-28). Le menu = `plats_menu` d'admin, en natif ; il garde les colonnes de production
d'une fiche (unité, étiquette) et ne renomme jamais une recette. Marges : sessions passées,
une ligne par produit, puis chaque sortie avec ses matières (prix payé vs moyenne pondérée,
produit, acheté, surplus, inventaire). Coût par plat = coûts ÷ portions produites (complètes +
à compléter). Détail : `docs/crm-journal.md`.

**LA PRODUCTION DU CRM EST NATIVE** (2026-09-25, Pablo : « tu as juste intégré admin, je veux que tu
reprennes nativement les fonctionnalités »). `assets/crm-production.js`, chargé après le script de
crm.html : les ÉCRANS dans le style du CRM ; le CALCUL reste `NattyProd` (admin-production.js :
`planSession`, `pdfSession`, portions, base de recette) — jamais recopié.
- **Commandes** (`vCommandesNatif`) : filtres En cours / À traiter / Attribués / Livrés avec compteurs,
  recherche, nombre de repas et date modifiables sur la carte, Livré ✓, annuler, « Générer depuis les
  abonnements actifs », « + Nouvelle commande ». Le formulaire (`ouvrirFormBon`) gagne « ▸ par
  ingrédient » (grammes modifiables, tag, P/G/L/kcal, base) et « ⚙ base de la recette » (ratios + tags,
  `ouvrirBaseRecette`).
- **Calendrier** : jours cochés → « Planifier une session de production » : choix des recettes parmi
  celles des commandes de ces jours, jour de production (J-2 par défaut), arrivée, nb de cuisiniers.
- **Production** (`vProdSessionsNatif`) : les sessions ; une session = jour, arrivée, cuisiniers
  (modifiables à tout moment), recettes (ajout / retrait en un tap), et sept onglets : Planning (Gantt
  par cuisinier, voies pour les étapes simultanées), Postes & PDF, Assemblage, Équipe & RH, Réservation
  cuisine, Liste de courses, Itinéraire de livraison.
- **Lien RH** : l'équipe cochée remplace « Cuisinier N » dans le plan et les PDF ; disponibilité
  (`estIndisponible`) et réunions en conflit affichées ; « Mettre au calendrier RH » crée une RÉUNION
  « Session de production » + invitations (même mécanique de confirmation et de manquements, §4.4),
  mise à jour avec `ics_sequence + 1`.
- **Cuisine** (§4.1-4.2) : créneau = durée du plan + 30 min, arrondi à l'heure pleine, × 30 €/h ;
  message éditable → email (`/api/notifications`, `reserver_cuisine`), SMS (`sms:`), copier ;
  statuts à réserver / envoyée / confirmée. Changer l'horaire d'une session confirmée la repasse à
  réserver.
- **Courses** : les totaux réels des lots (`l.ingTot`) — ce que la cuisine pèsera.
- **Tournée** : arrêts = commandes des jours de livraison ; « Calculer l'ordre » géocode via la Base
  Adresse Nationale (api-adresse.data.gouv.fr, AU CLIC seulement — ce sont des adresses de clients) puis
  plus proche voisin + 2-opt à vol d'oiseau depuis la cuisine ; ↑↓ pour corriger ; Google Maps par
  tronçons de 9 étapes ; PDF de tournée.
- Stockage : `crm_sessions` + 🔄 **`supabase/migrations/0011_sessions_production.sql` à exécuter**
  (recettes, jours_livraison, equipe, reunion_id, itineraire, adresse_depart). Sans elle, ces champs
  restent sur l'appareil (`natty_session_<id>`) et un bandeau le dit.
- Vérifié au banc : création depuis le calendrier, 2 → 3 cuisiniers, équipe → noms dans le plan,
  réunion + 2 invitations, réservation confirmée, courses, tournée ordonnée (géocodage réel), PDF de
  tournée et de production. 🔄 Non vérifié avec une vraie session ni l'envoi email réel.

> ⚠️ Remplace ce qui suit (le module d'admin monté dans un îlot clair) pour Commandes et Production.

**LE CRM MONTE LE MODULE DE PRODUCTION D'ADMIN** (2026-09-25, Pablo : « la page commande doit être
comme le deuxième écran d'admin et avoir les mêmes fonctions, pareil pour la page production »).
- crm.html → Production → **Commandes** = la vue « Bons de commande » d'`assets/admin-production.js`,
  **Production** = sa vue Production (postes, planning, PERT, par geste, assemblage, PDF), suivie des
  Menus & sessions du CRM. **Calendrier** garde la grille 4 semaines du CRM (liste de courses, formulaire).
  C'est le MÊME module qu'admin.html, jamais une copie : `NattyProd.monter(hôte, { vue, filtre,
  onglets: false })` — la barre latérale du CRM remplace ses onglets internes.
- ⚠️ Il s'affiche dans un **îlot clair** (`.np-hote`) : dessiné pour admin (neumorphisme, texte blanc
  sur `--black`, couleurs en dur), il ne basculerait pas en sombre. Les jetons qu'il attend sont posés
  sur l'îlot, pas sur la page.
- ⚠️ `moi()` lit l'identité des deux pages : `currentNutri` + `STAFF_SESSION.user.id` (admin),
  `STAFF_NOM` + `STAFF_SESSION.user_id` (CRM) — sans ça, « Je prends » un poste n'aurait pas reconnu
  le cuisinier connecté.
- **Les indicateurs sont cliquables** (tableau de bord et calendrier) : chacun ouvre Commandes déjà
  filtrée (En cours / À traiter / Attribués / Livrés) ; le bandeau « sans date » aussi. Quatre tuiles
  de plus mènent au Calendrier, à la Production, aux Stocks et à la Livraison.
- Sans jour choisi, la Production s'ouvre sur le **prochain jour qui a des livraisons**.

**LES PORTIONS SE CALCULENT ALIMENT PAR ALIMENT, SUR LES MACROS DU CLIENT** (2026-09-25, Pablo :
« les quantités ne doivent pas se baser sur les fiches, mais sur l'équilibre des macros par aliment
de notre base ; les coefficients entre les aliments doivent changer pour chaque personne »).
- **La base, c'est celle de l'app** : la table `NT` d'`assets/core.js` (~230 aliments). Elle n'est
  PAS recopiée : `chargerBaseNatty()` lit `/assets/core.js` en texte et l'exécute dans un bac à
  sable (faux `window`/`document`) pour n'en garder que `getNutri` — core.js ne peut pas être chargé
  tel quel (intercepteur de clics). `ingredients_base` ne sert plus que de repli.
- **La cible** (`cibleMacros(uid, kcal)`) : les macros du jour du client (`besoinJour`) ramenées aux
  kcal retenues (45 %). Sans profil (commande libre du CRM) : 25 / 45 / 30 % des kcal, signalé.
- **Le calcul** (`portionOptimale`) : départ = la fiche mise à l'échelle des kcal (k0, l'ancien
  calcul) ; on minimise l'écart relatif aux 4 cibles (P ×3, G ×2, L ×2, kcal ×2) + un rappel doux
  vers k0 par aliment (sinon on quitte le plat), chaque coefficient borné à [0,3 ; 3] × k0. Sel,
  épices (< 3 g/portion) et aliments inconnus restent à k0. Descente de gradient projetée, en cache.
- Mesuré au banc, même recette : Hugo (85 kg, 2 800 kcal) → poulet ×0,54 / riz ×1,84 de la fiche à
  l'échelle, écart P +1 g ; Léa (55 kg, 1 800 kcal) → autres grammes, écart P +1 g. L'ancien calcul
  donnait à tous les mêmes proportions (et 105 g de protéines à Hugo pour une cible de 77).
- **Écart à la cible affiché** à l'attribution et à l'assemblage : c'est une estimation.
- Le champ « quantité par portion » agrandit / réduit la portion optimisée d'un bloc (ses
  proportions restent celles du client) ; les grammages par ingrédient se posent par-dessus.
- ⚠️ `estManuel()` reconnaît aussi l'ANCIEN facteur uniforme : sans ça, toutes les attributions
  écrites avant ce changement seraient passées pour « ajustées à la main » et auraient gardé leurs
  vieux grammages.

**Le grammage de chaque ingrédient, par client** (2026-09-25, demande de Pablo). À l'attribution
(« ▸ grammage par ingrédient » sous la quantité d'une recette) ET à l'assemblage (chaque portion a
un champ par ingrédient), les kcal et P/G/L se recalculent aussitôt.
- Stocké dans `bons_attributions.grammes` (jsonb `{ nom ingrédient : g par portion }`, seuls les
  ingrédients corrigés) — 🔄 **`supabase/migrations/0009_attributions_grammes.sql` à exécuter**.
  Sans la colonne, l'attribution s'enregistre quand même, sans les grammages, et l'écran le dit.
- Calcul (`portionAvecGrammes`) : on part de la portion d'origine (cible 45 % ou quantité ajustée)
  et on ajoute l'écart de chaque ingrédient changé, chiffré par `ingredients_base`. Un ingrédient
  absent de la base prend la densité moyenne de la portion, et le total s'affiche « ≈ ».
- `portionAttrib()` l'applique partout : lots, étapes de production (`ingredientsEtape` reçoit les
  totaux réels du lot, `l.ingTot`), assemblage, PDF, liste de courses du CRM. `recalculerClient()`
  ne touche pas une ligne qui a des grammages.
- À l'assemblage, corriger un ingrédient change **toutes les portions de ce client pour cette
  recette** (c'est une attribution), enregistré tout de suite ; « ↺ grammages de la portion » annule.
- Le formulaire de commande du CRM **conserve** ces grammages quand il réécrit les attributions
  (il lit en `select=*` : une colonne nommée absente ferait échouer la lecture, et un formulaire qui
  croit la commande vide la réécrirait à vide). Changer la recette ou la quantité totale les retire.

**Les PDF d'un poste — fiche technique + PERT** (2026-09-25, demande de Pablo). Section Postes
de la Production : un bouton « 📄 PDF » sur chaque carte de poste, et « 📄 PDF de mon poste » à côté de
« ▶ Mon service, écran par écran ». Un clic télécharge :
- pour **chaque recette** du poste : sa fiche technique du jour (ingrédients fiche / à produire,
  étapes avec geste, durée, °C, découpe, créneau du plan, quantités ; assemblage client par client
  avec g/portion, kcal, P/G/L) **puis son PERT** (page paysage) ;
- **si le poste a 2 recettes ou plus** : un 3ᵉ document, fiches **mélangées** (ingrédients cumulés
  par recette + total, étapes dans l'ordre du plan avec « ensemble avec… ») et **PERT mélangé**
  (couleur par recette, ateliers partagés reliés en pointillé orange).
Tout vient du plan affiché (`S.plan`, `S.lots`) : mêmes grammes, mêmes horaires, mêmes dépendances.
Chemin critique en trait épais, étapes passives en pointillé.
> ⚠️ jsPDF est chargé **à la demande** depuis cdnjs au premier clic. Ses polices standard ne
> connaissent que le Latin-1 : `pt()` remplace flèches, guillemets courbes, puces et emojis —
> sinon jsPDF écrit des caractères illisibles sans lever d'erreur.
> ⚠️ Ces postes n'existent que dans l'onglet Production d'**admin.html** (`NattyProd.monter`) :
> crm.html charge le script mais ne monte pas cette vue.

**La fiche technique, lue comme elle est écrite (`fiche`, `portionPour`)** :
- `recettes.nb_portions` dit pour combien de portions les grammages sont écrits (⚠️ le
  libellé de l'onglet Chef disait « pour 1 portion » — corrigé, il affiche le champ Portions,
  c'est ce que lisent Stocks et Production).
- `calories_portion` si renseignée ; sinon **déduite** des ingrédients via `ingredients_base`
  (kcal/100 g, rapprochement mot à mot, jamais en sous-chaîne). Sans portions : la portion
  se déduit du besoin (`cible ÷ kcal/100 g`). Sans rien de chiffré : facteur 1 et ⚠ à l'écran.
- `facteur = cible / kcal de la portion fiche` ; grammes par ingrédient =
  `quantite_g ÷ nb_portions × facteur`. Le facteur est **recalculé** à l'affichage depuis
  `kcal_portion` (la colonne `facteur` n'est qu'un instantané).

**L'algorithme de répartition (`dispatcher`)** — ordonnancement de liste sur le **graphe**
du jour (`grapheDuJour`, ci-dessous) : une tâche est prête quand toutes ses dépendances sont
finies ; entre chaînes indépendantes tout est parallèle — **y compris dans une recette**.
À chaque instant, la tâche prête qui a le plus long chemin restant passe en premier, sur le
premier cuisinier libre de son poste. Une étape **passive** (`recettes_etapes.passif` :
four, repos, marinade) démarre dès que ses dépendances finissent et **ne prend personne** —
le cuisinier enchaîne ailleurs. Durée d'une étape active = `duree_min × √(nombre de fiches à
produire)` (une estimation, annoncée) ; sans `duree_min`, 10 min par défaut, et le plan le dit.
> ~~⚠️ L'ordre des étapes de la fiche EST l'ordre de dépendance.~~ **Plus depuis le
> 2026-09-18** : la fiche est écrite dans l'ordre où le chef y pense, et « Cuire le riz »
> écrit après « Couper les carottes » n'attend plus les carottes. Voir ci-dessous.

#### La vue Production, refaite le 2026-09-18 : tuiles héros, dépendances, ateliers, PERT
Demande de Pablo : plus rien « en vrac » ; la causalité entre étapes (« on ne cuit pas les
légumes pendant qu'on les coupe ») ; un **atelier** quand deux recettes taillent le même
aliment, avec les quantités par découpe et « Spécifier » en rouge quand la découpe n'est pas
dite ; et un diagramme de PERT à côté du planning, dans le neumorphisme de l'admin.

**Cinq tuiles héros** (`tuilesHero`, `SECTIONS`) — Postes · Planning · Dépendances · Par
geste · Assemblage. Chacune porte son chiffre (postes pris, fin estimée, étapes faites /
prêtes, aliments, portions) et son alerte rouge s'il y a lieu (« 6 sans poste », « 1 à
spécifier »). **Une seule section ouverte à la fois** (`S.section`), la même tuile la
referme. Le Gantt (`gantt`) et la liste « qui fait quoi, quand » vivent sous Planning — le
« mapping des tâches » est conservé tel quel.

**Les dépendances d'une recette (`dependances`)** — lues étape par étape, dans cet ordre :
1. `recettes_etapes.depend_de` (numéros, colonne facultative de
   `natty_production_ateliers.sql`) : le chef a tranché. Seules des étapes **précédentes**
   sont retenues — une boucle est impossible par construction.
2. Sinon l'**aliment**, mot à mot (`motsAliment` : normalisé, singularisé) : chaque mot est
   cherché dans les étapes précédentes, **la plus proche** qui le porte est une dépendance.
   « Cuire les légumes » (carottes, oignons) attend « Couper les carottes » ET « Émincer les
   oignons ».
3. Sinon le **geste** : un geste de départ (`GESTES_DEPART` : couper, rincer, peser, saisir,
   bouillir) sur un aliment jamais vu ouvre une chaîne neuve — rien à attendre. Tout autre
   geste (mijoter, enfourner, mélanger, dresser…) **réunit** : il attend toutes les étapes en
   cours qui n'ont pas encore de suite (la « frontière »).
> ⚠️ **C'est une lecture, pas une vérité**, et le PERT l'affiche pour qu'elle soit corrigée
> dans la fiche : l'aliment d'abord (c'est lui qui relie), « dépend de » si ça ne suffit pas.
> Le choix 3 est délibérément **prudent dans un sens** : « Mijoter » sans aliment reconnu
> attend tout — un plan qui fait mijoter avant d'avoir saisi la viande est une erreur de
> cuisine, un plan qui attend le riz pour rien n'est qu'une minute de perdue.
> ⚠️ Un `depend_de` qui, via un atelier, boucle sur lui-même (deux recettes qui se font
> attendre l'une l'autre) est **coupé** par `dispatcher` à la tâche la moins attendue, et
> le plan le dit en rouge (`plan.cycle`).

**Les ateliers (`grapheDuJour`)** — un geste de `GESTES_ATELIER` (aujourd'hui : `couper`)
sur le même aliment (clé = mots triés) dans **≥ 2 recettes** devient UN nœud `atelier`, de
durée Σ des parts, au poste Taille & légumes, dont les dépendances sont l'union de celles
des parts ; les suites de chaque recette pointent sur lui. Les parts gardent leur recette,
leurs grammes du jour (`quantitesEtape`) et leur **découpe** (`decoupeDe`) :
`recettes_etapes.decoupe` si remplie, sinon lue dans titre + consigne (`DECOUPES` :
julienne, brunoise, dés, lamelles, émincé…, par préfixe de mot), sinon **null → bouton rouge
« Spécifier »**, qui écrit la colonne (`enregistrerDecoupe`, PATCH). Sans la colonne,
PostgREST répond `PGRST204` et l'écran nomme le SQL.
> ⚠️ **Un atelier est FAIT quand toutes ses parts le sont** (`estFait`) ; le cocher coche
> chaque part en base (`basculerFait`), donc l'écran du cuisinier d'à côté le voit. Le
> service écran par écran affiche l'atelier en un seul écran, part par part.
> ⚠️ **La clé d'atelier est l'aliment ENTIER**, pas chacun de ses mots : « carottes, oignons »
> et « carottes » ne fusionnent pas. Fusionner par mot mettrait une étape dans deux ateliers.
> La vue « Par geste + aliment », elle, éclate bien par mot — c'est son rôle.

**Les cumuls (`grapheDuJour`, après les ateliers)** — dans une recette, au même poste, les
étapes actives **prêtes au même moment** reçoivent une même clé `cumul` ; rien n'est
fusionné, `dispatcher` les pose ensemble sur le même cuisinier (**`max`** aux feux et au
four, **`somme`** ailleurs, `POSTES[].cumul`), et la carte les met côte à côte.

> 🔴 ⚠️ **AUCUN NŒUD COMPOSÉ, NULLE PART** (2026-09-18, dernier retour de Pablo : « 1 bloc =
> 1 étape — je ne vois que deux étapes dans le Natty wrap alors qu'il faut préparer et cuire
> le poulet »). L'atelier n'est plus un pill à cheval sur les colonnes qui remplaçait les
> étapes des recettes : c'est un **marquage** (`marquer`, `ensemble: 'atelier'`, même clé
> `cumul`), exactement comme le cumul. Chaque étape garde son pill dans sa colonne, sa coche,
> sa scène, sa quantité. Ce qui se fait ensemble se voit par un **pont** (`np-pont`) entre les
> pills que le même cuisinier fait en une session — en même temps (feux) ou à la suite
> (taille) —, avec un **pied** vers celles qui viennent après, et par « Ensemble avec » dans la
> scène. `fusionner` et `parts` n'existent plus.

**La carte de production (`sectionPert`)** — le croquis de Pablo (2026-09-18, soir) : « en
un coup d'œil, ce que font tous les membres et comment ils interagissent ; les recettes ont
une colonne bien précise et identifiable avec un début et une fin, rangées pour voir les
dépendances le plus clairement possible ». Donc **une colonne par recette** : un pill de
départ noir en haut, une vertèbre, un pill d'arrivée en bas qui porte l'état (rouge « à
commencer », vert « x/N · en cours », vert plein « ✓ terminée »). **L'heure descend** : chaque
étape est un pill posé sur sa colonne à son heure prévue (`dispatcher`), avec le geste, le
titre et le cuisinier (« C1 »). Une étape d'atelier (bord noir épais) porte sous elle ce que
sa recette en attend : « 404 g · lamelles · avec Natty wrap » (`np-lab`, avec le bouton
**Spécifier** en rouge quand la découpe manque), et un **pont** la relie à sa jumelle de
l'autre colonne. C'est là qu'on voit les recettes interagir.
- **Échelle** (`ECH`) réglée sur la colonne la plus dense : deux étapes qui se suivent à
  g minutes ne se chevauchent pas (H + 6 px), plafond 10 px/min ; deux étapes qui partent en
  même temps (cumul) se partagent la largeur, sinon la seconde descend sous la première.
- **Largeur de colonne** : la largeur disponible partagée, 170 px au moins, 280 au plus ;
  défilement horizontal seulement quand ça ne tient pas. Sous 700 px, toute la largeur.
- **Puces « Éclairer »** (`pucesFocus`, `S.focus`) : un poste ou un cuisinier, tout le reste
  s'estompe — pas un filtre, rien ne bouge. C'est « ce que font tous les membres ».
- Filtres qui restent : Aliment, Recette (cacher une colonne a un sens).
- États sur le pill : prêt (bord noir), fait (vert, estompé, ✓), en attente (gris), poste
  non pris (rouge), attente four/repos (tirets), **l'étape en cours de sa recette** (halo
  ambre, `avancementRecette`).
> ⚠️ **Les ateliers ne sont plus réservés à la taille** : tout geste actif (sauf dresser,
> attendre, reposer, réfrigérer) sur le même aliment dans deux recettes se fait en une fois
> — le croquis met « Mettre le poulet au four » à cheval sur le curry et le wrap. Clé =
> geste + aliment ; titre = celui des parts s'il est le même, sinon « Saisir : poulet » ;
> poste et règle de durée = ceux du geste. La découpe n'a de sens que pour « couper ».
> ⚠️ Les vagues, les tris et les arêtes SVG de la version du matin ont été **retirés** :
> Pablo les a jugés trop compliqués. La dépendance se lit par la position dans la colonne
> (plus bas = après) et par l'enjambement ; le détail « avant · après » reste dans la scène.

**L'écran d'une étape (`htmlEcran`) — la scène, puis le détail.** Pablo : « rendre l'interface
plus simple : seulement l'ingrédient en illustration SVG, le geste ou action, l'unité et la
pastille de couleur pour désigner le plat ; l'illustration doit être le plus gros élément, à
gauche, comme une notification Apple ». La scène est donc une carte : à gauche
l'**illustration** de l'ingrédient (`illustration`, `ILLUS` : ~25 glyphes en traits blancs,
viewBox 64, choisis sur le premier mot de l'aliment qui commence par une clé, au singulier,
clés à plusieurs mots d'abord — « pommes de terre » avant « pommes » ; sans correspondance,
l'assiette) ; à droite la pastille du plat, l'action (le titre de l'étape), la **quantité du
jour avec son unité** en gros (`quantitePrincipale` : le premier ingrédient de l'étape, les
autres en petit ; sans ingrédient relié, la durée). Rien d'autre. Tout le reste est derrière
**« Détails ▾ »** (`htmlDetail`, état `C.details` conservé d'un écran à l'autre).
> ⚠️ **Les étapes bloquantes sont sur les côtés, en gris** (`bloquantes`, `carteBloquante`) :
> les dépendances pas encore faites, avec leur poste et qui le tient — « ⏳ attend 2 étapes
> d'un autre poste » sous la quantité. Sur un écran large (≥ 900 px) elles encadrent la carte
> à gauche et à droite ; sur un téléphone elles passent au-dessus. C'est le même graphe que
> le PERT, vu depuis l'étape où l'on est.
> ⚠️ Ajouter un ingrédient = une ligne dans `ILLUS` (clés, tracés). Un glyphe est deux ou
> trois `path` ; ne pas y mettre de couleur, c'est le CSS de la carte qui trace en blanc.
> ⚠️ **Sous la carte, « Pour » et « Débloque à HH:MM »** (`suitesScene`) : pour un atelier,
> les recettes servies ; pour toute étape, ses suites dans le plan avec leur recette, leur
> poste, qui les tient et l'heure où elles partent — celles d'une autre recette encadrées.
> C'est « avec quelle étape d'une autre recette on interagit, et à quel moment ».

**Le détail d'une étape (`htmlDetail`, `REPERES`)** — Pablo : « le plus de détail possible :
ce qu'il faut faire, combien de grammes, de centimètres, pendant combien de temps, la
température, la texture, le visuel, ce qu'il faut avoir à la fin ». L'écran, dans l'ordre :
**À faire** (la consigne de la fiche, ou « aucune consigne écrite — à compléter dans
l'onglet Chef ») ; **Quantités du jour** (grammes par ingrédient × fiches, ou « aucun
ingrédient ne porte ce mot ») ; **Les chiffres** — durée (et « par défaut » si la fiche ne
le dit pas, avec le ×√fiches expliqué), température (ou « non renseignée » pour les gestes
qui en demandent une), découpe (ou « à spécifier »), attente, « en même temps que » ;
**Repères du geste** — `REPERES[geste]` : feu, texture, visuel, à la fin, pièges — des
repères de cuisine **généraux**, valables pour toute recette, et affichés comme tels (« la
fiche prime ») ; **Avant · après** — ce qui doit être fini avant (avec ✓/○) et ce que
l'étape débloque, recette voisine comprise.
> ⚠️ **Rien de spécifique à une recette n'est inventé.** Une température, une découpe, une
> durée que la fiche ne donne pas sont affichées **manquantes**, jamais devinées — c'est la
> règle du module. Les repères par geste sont la seule chose écrite ici, et ils sont
> annoncés comme généraux. Si Pablo veut du spécifique (« 2 cm », « cœur à 75 °C »), c'est
> la fiche qu'il faut enrichir (consigne, température, découpe), pas ce tableau.

Vérifié au banc `_test-production-pert.html` (hors dépôt, doublure de `sb()` en mémoire,
deux recettes qui coupent des carottes) : 14 contrôles sur les vraies fonctions du module
(`_dependances`, `_decoupeDe`), puis en navigateur : 9 blocs pour 10 étapes (1 atelier
carottes ; riz et poulet du curry marqués ⇆, chacun son bloc), 9 arêtes tracées après la
pose, trois vagues ; un bloc touché ouvre sa fiche (À faire, quantités, chiffres, repères,
avant/après), « Fait ✓ » depuis la fiche → bloc vert, arête verte ; à 375 px : un bloc par
ligne, aucun débordement, SVG redimensionné au resize ;
atelier fait → « Cuire les légumes » attend encore les oignons, oignons faits → prêt ;
« Monter la sauce » attend le poulet du wrap, indépendant du curry ; Spécifier → PATCH →
badge rouge disparu ; filtre Recette = curry seul → 5/8 affichées, l'atelier reste ;
« rien » sur Aliment → « Rien ne passe les filtres », « tout afficher » → 8 ; le service
écran par écran affiche le cumul en un écran, part par part ; Gantt : les trois chaînes du
curry en parallèle sur deux cuisiniers, fin 08:51 = le chemin critique (16 + 10 + 25).
🔄 **Non vérifié avec une session d'équipe réelle**, ni sur les 38 vraies fiches : leurs
aliments sont du texte libre, l'inférence y trouvera des cas à corriger par « dépend de ».

#### 🔴 La refonte du 2026-09-20 : 1 ingrédient = 1 étape, 1 poste = 1 cuisinier
Quatre demandes de Pablo, dont la première remet en cause le découpage. **Les paragraphes
au-dessus décrivent l'état d'avant** ; ils sont conservés pour le RAISONNEMENT (la cible
calorique, la fiche lue comme elle est écrite, l'ordonnancement), pas pour leur description
des postes.

**1 INGRÉDIENT = 1 ÉTAPE.** « "Tailler" regroupe 4 étapes en 1, alors qu'il faut détailler
1 étape par aliment, avec l'illustration de l'aliment pour s'y retrouver. » Une étape de
fiche dont l'aliment nomme plusieurs ingrédients de la recette devient autant de tâches
(`ingredientsEtape`), chacune avec son illustration, ses grammes, sa coche et son écran.
Mesuré : le Natty wrap passe de 2 étapes de production à 6, la journée de 20 à 43.
> ⚠️ **La liste vient des INGRÉDIENTS DE LA FICHE**, jamais du texte de l'aliment découpé aux
> virgules : on obtient des noms exacts et des grammages, là où découper la chaîne aurait
> donné des libellés sans quantité et « pommes de terre » en deux morceaux.
> ⚠️ **La durée se PARTAGE** (15 min ÷ 4 = 4 min par tâche), sinon la journée s'allonge le
> jour où le chef détaille mieux ses fiches. Et **une étape passive ne se découpe pas** : un
> mijotage de 30 min n'est pas trois mijotages de dix.
> ⚠️ **Ça répare l'atelier au passage.** Le rapprochement « même geste, même aliment, deux
> recettes » exigeait que deux étapes portent EXACTEMENT les mêmes mots : le wrap, qui taille
> « poivron, carotte, concombre, poulet », n'en formait aucun avec le curry alors que les
> carottes et le poulet se taillent en une fois. Ingrédient par ingrédient, les deux se
> retrouvent — 7 ateliers au banc.

**UN POSTE EST UN LOT DE RECETTES, ET IL Y EN A AUTANT QUE DE CUISINIERS.** Deux demandes
successives du même jour, la seconde remplaçant la première — « 1 poste = 1 recette », puis
« il faut qu'il y ait 3 postes si il y a 3 cuisiniers ; toujours 1 poste = 1 cuisinier ;
regrouper les recettes les plus similaires dans le dispatch des postes ». Les deux corrigeaient
le même défaut de départ (les familles de gestes faisaient passer une recette par quatre
personnes, et la carte — une colonne par recette — racontait autre chose que le plan) ; la
seconde va plus loin, parce qu'une recette par poste laissait **cinq** postes pour trois paires
de mains, deux « libres » donc bloquées, et rien pour dire qui devait prendre quoi.

**LE REGROUPEMENT EST LE CŒUR** (`postesDuJour`). On part d'une recette par poste et on fusionne
à chaque tour la paire qui PARTAGE LE PLUS, en couples **(geste, ingrédient)** — c'est-à-dire
exactement ce que l'atelier fera en une fois. Deux recettes qui taillent les mêmes carottes et
saisissent le même poulet tombent dans la MÊME main : on taille une fois pour deux plats.
Séparées, le même geste se fait deux fois.
> ⚠️⚠️ **CHAQUE CLÉ PORTE SES MINUTES** (`clesRecette`), et ce n'est pas un détail comptable :
> c'est ce qui rend la répartition équilibrée toute seule. Deux recettes réunies ne taillent les
> carottes qu'UNE fois, donc additionner leurs deux charges surestime le poste — et le garde-fou
> d'équilibre refuse alors les regroupements qui font justement gagner du temps. Mesuré avant
> correction : Chili + Curry annoncés à **97 min** contre 43 pour les deux autres, et une fin à
> 10 h 13 à deux cuisiniers. `economie()` retranche le travail partagé et le plafond est tombé de
> 1,6 à **1,25 × la moyenne**.
>
> | cuisiniers | postes | fin |
> |---|---|---|
> | 1 | [Chili+Curry+Soupe+Natty] 116 min (−24) | 10:17 |
> | 2 | [Chili+Curry] 87 (−10) · [Natty+Soupe] 40 (−3) | 09:48 |
> | 3 | [Curry] 56 · [Chili] 41 · [Natty+Soupe] 40 (−3) | 09:05 |
> | 4 | une recette chacun | 09:05 |
>
> ⚠️ **Plus de cuisiniers que de recettes : les postes en trop restent VIDES, et l'écran le
> dit.** Découper une recette entre deux personnes annulerait ce qu'on vient de gagner — un plat
> suivi par deux mains n'est suivi par personne.
> ⚠️ **La carte d'un poste dit POURQUOI il est constitué ainsi** : ses recettes, ce qu'elles ont
> en commun (« 🔗 🔪 carotte »), et ce que ça fait gagner (« ~3 min à les faire ensemble »). Un
> regroupement qu'on ne comprend pas est un regroupement qu'on défait.
> ⚠️ **La règle de cumul n'a jamais appartenu au poste, elle appartient au GESTE**
> (`regleCumul`) : deux cuissons en même temps, c'est deux feux et la plus longue décide ;
> deux tailles, c'est deux fois le couteau.
> ⚠️⚠️ **`production_postes` GARDE UNE LIGNE PAR RECETTE**, et la colonne `poste` porte un
> identifiant de RECETTE (depuis le 2026-09-20). Prendre un poste écrit autant de lignes qu'il
> contient de recettes. Faire porter un **numéro de poste** à la colonne aurait été pire : le
> regroupement se recalcule dès qu'un bon arrive, et « poste 2 » aurait changé de contenu sous
> les mains de celui qui l'avait pris. La clé primaire `(jour, poste)` continue donc de dire
> « une recette, une personne ». Une ligne d'avant ne désigne aucune recette : elle est affichée
> comme telle, ne compte pas comme un cuisinier, et `natty_production.sql` donne le DELETE.
> ⚠️ **Et plus rien n'est « bloqué » par défaut.** Une recette que personne n'avait nommément
> réclamée sortait en rouge : on ne pouvait pas voir l'heure de fin d'une journée à trois sans
> que trois personnes se soient inscrites. Le nombre de cuisiniers est une donnée de
> planification, pas une liste de présence.

**LES COCHES, À DEUX ÉTAGES.** `production_etapes.etape_id` référence une étape de FICHE ; un
morceau n'a pas d'identifiant en base. Le morceau se coche sur l'appareil
(`natty_prod_faits_<jour>`), l'étape passe en base quand TOUS ses morceaux sont faits.
> ⚠️ **Décocher un morceau garde les autres cochés** : la ligne repart de la base, mais les
> frères restent locaux — sinon corriger une carotte effacerait les oignons, l'ail et le
> poulet. Vérifié dans les deux sens au banc.
> ⚠️ **Une étape non éclatée garde `id === etapeId`** : son comportement est exactement celui
> d'avant, base comprise. L'étage local n'existe que pour ce que la base ne sait pas nommer.

**LE MATÉRIEL** (`MATERIEL`, `materielDe`, `materielRecette`) — la mise en place complète sur
la carte d'un poste, ce qu'il faut sortir sur l'écran d'une étape.
> ⚠️ **C'est DÉDUIT DU GESTE et annoncé comme tel.** La fiche ne porte aucune colonne
> « matériel » ; l'inventer par recette serait écrire à la place du chef. Ce qui est propre à
> un plat — un chinois, un cercle — se met dans la consigne, onglet Chef.

**LE NOMBRE DE CUISINIERS SE CHANGE EN COURS DE PRODUCTION**, et c'est lui qui commande le
nombre de postes. Le champ disparaissait dès qu'une personne avait pris quelque chose : arriver
à trois en renfort ne changeait rien, et les recettes non réclamées restaient bloquées.
> ⚠️ **Les « renforts » anonymes ont disparu**, et c'est le même chantier. Ils étaient un
> pansement sur le défaut d'origine : ils bouchaient les trous d'une répartition à une recette
> par poste sans jamais dire POURQUOI telle recette allait avec telle autre. Le regroupement le
> dit ; les renforts n'ont plus rien à boucher.

**🍗 ET L'APP DIT CE QUE LA FICHE NE PRÉPARE PAS.** Pablo, sur le wrap : « il faut préparer et
cuire le poulet » — aucune étape ne le nommait. L'app ne peut pas inventer l'étape manquante ;
elle nomme les ingrédients que personne ne taille, ne cuit ni ne dresse.
> ⚠️ **Huiles, sel, poivre et épices exclus** (`estAssaisonnement`) : ils s'ajoutent en cours
> de route. Sans cette exception l'avertissement sortait « huile olive » sur trois recettes sur
> quatre et noyait le seul cas qui comptait — les haricots verts du curry. Un avertissement
> qu'on apprend à ignorer ne sert plus à rien.

**Le survol d'un nom de recette** ouvre ses ingrédients du jour et leurs grammes ; ceux qu'une
autre recette demande aussi sont en couleur, et les toucher éclaire cet ingrédient partout où
il passe — la puce du haut nomme alors les recettes qui le partagent.

**Trois défauts de mise en page, tous trouvés en MESURANT :**
- ⚠️ les pills se partageaient la largeur quand ils partaient à la même minute : **107 px**
  chacun, et « oignon » s'affichait « oi… ». Ils s'empilent désormais — la simultanéité se lit
  déjà au pont et à la ligne d'heure, pas besoin de la payer deux fois ;
- ⚠️ l'étiquette sous un pill d'atelier était en `overflow:visible` et **courait sur les deux
  colonnes voisines** ;
- ⚠️⚠️ et la hauteur réservée à un pill **ignorait cette étiquette**, qui passait donc SOUS le
  pill suivant. Quatrième occurrence dans ce dépôt d'une hauteur demandée mais pas réservée.
  Remesuré : 17 étiquettes, 43 pills, **0 chevauchement**, aucun débordement horizontal.
- ⚠️ `COLW` est monté de 170 à **210 px minimum** et la carte défile : une carte qu'on fait
  défiler se lit, une carte illisible non.

**LES MACROS DE CHAQUE PORTION, À CÔTÉ DE SES CALORIES** (`fiche.macPortion`,
`portionPour().mac`, `libMacros`). Une portion annonçait « 900 kcal · 478 g · ×0,75 » — le
chiffre qui décide de sa taille, rien de ce qu'il y a dedans, alors que c'est là qu'on ferme
la boîte et qu'on pose l'étiquette. Elle dit « 900 kcal · 71 g P · 59 g G · 38 g L · 478 g »,
dans l'écran Assemblage comme dans le service écran par écran. **Même chemin que les kcal** :
ce que la fiche ÉCRIT (`prot_portion`…), ce que ses ingrédients permettent de DÉDUIRE
(`ingredients_base`), puis le facteur client.
> ⚠️⚠️ **Elles se comptent sur LEURS PROPRES GRAMMES.** Une ligne d'`ingredients_base` peut
> porter ses calories et laisser les trois macros à `null` : les additionner sous la condition
> des kcal les compte **zéro**, et l'écran annonce « 0 g de lipides » sur une huile d'olive. Un
> zéro se lit comme une mesure. D'où `connusMac` à côté de `connus` — et **rien du tout**
> quand aucun ingrédient n'en porte (vérifié en retirant les trois colonnes du banc : les kcal
> restent, les macros disparaissent).
> ⚠️ **L'infobulle dit laquelle des deux sources parle** : la balance pèse des grammes, pas des
> protéines.
> ⚠️ `fiche()` portait déjà `prot`/`gluc`/`lip` avec un `|| 0`, que **rien ne lisait** :
> remplacés par `macPortion`, qui vaut `null` quand on ne sait pas.

**LES HÉROS DANS L'ÉCRAN PAR ÉCRAN.** « Ajouter les héros illustrations des aliments dans
l'écran par écran. » L'illustration de l'aliment passe de 124 à **170 px** de boîte (124 px de
glyphe) : le cuisinier sait qu'il taille, il veut savoir QUOI, et à deux mètres de la plaque
124 px ne se voyaient pas. Et partout où un ingrédient est nommé dans ces écrans — les quantités
du jour, les grammes de chaque portion à l'assemblage — il porte désormais la sienne (`.ill`,
26 px).

🔄 **Non vérifié avec une session d'équipe réelle ni sur les 5 recettes du jour.**

#### 📚 Le cours de l'étape, et les fiches réécrites (2026-09-20, soir)
Demande de Pablo : « détailler les étapes avec le plus de détails possible afin que quelqu'un
qui ne connaît pas du tout la cuisine puisse réaliser le plat au niveau d'un grand chef —
décrire exactement toutes les réactions, textures, eau, température », puis « n'hésite pas à
modifier et ajouter des étapes pour être plus précis ».

**1. `assets/admin-savoir.js` (`NattySavoir`) — un cours par geste × famille d'aliment.**
Ce qu'il y avait derrière « Détails » : cinq lignes par GESTE (`REPERES`), les mêmes qu'on
saisisse du bœuf, du cabillaud ou un oignon. Ce qu'il y a : 23 familles (`FAMILLES`, mêmes
règles de rapprochement que les illustrations), ~90 couples, écrits à partir des couples que
les 38 fiches produisent RÉELLEMENT. Chaque cours : `pourquoi` (la réaction — Maillard,
collagène, chlorophylle, amidon, émulsion), `pas` (pas-à-pas), `chiffres` (températures, eau,
temps, ratios), `sens` (voir / entendre / sentir / toucher), `fin` (réussi quand), `erreurs`
(✗ → rattrapage). `html(geste, candidats)` rend les six blocs ; `CSS` est posé par
`admin-production.js` dans sa feuille.
> ⚠️ **GÉNÉRAL et annoncé comme tel** (« la fiche prime ») : rien n'y est propre à une recette,
> ce que la fiche ne dit pas reste affiché manquant. Températures à cœur d'un plat LIVRÉ :
> volaille 74, haché 70, poisson 63.
> ⚠️ **Le cours se choisit par le TITRE pour mélanger, assaisonner, mixer, dresser**
> (`[titre, aliment de la fiche, ingrédient]`), par l'ingrédient pour les autres. Depuis que
> 1 ingrédient = 1 étape, choisir sur l'ingrédient donnait « salsa de tomates » pour la
> courgette d'une soupe qu'on mouille — vu au banc. `FAMILLES` porte donc aussi des mots de
> titre (`mouill`, `singer`, `faconn`, `vinaigrette`, `sauce yaourt`). Et `plat` ne contient
> plus `salsa` ni les sauces : elles précédaient les émulsions dans l'ordre des familles.
> ⚠️ `condiments` (sauce soja, miel) est distinct de `liquides` (bouillon, vin) : « Mouiller »
> ne doit pas tomber sur le cours de la sauce soja.
> ⚠️ Le module est **facultatif** : sans lui l'écran le dit, il ne se tait pas.

**2. Les 38 fiches réécrites — 236 → 317 étapes** (`scripts/fiches-natty.mjs`, importées).
Chaque description porte les grammes pour 6, les temps, les températures, le repère de fin
(« la fourchette entre sans forcer », « anneau blanc sur chaque grain »). Étapes ajoutées là où
une seule en cachait plusieurs : rincer le riz et le quinoa, sécher et saler avant de dorer,
raffermir les boulettes au froid, fleurir les épices, frire la pâte de curry dans la crème de
coco, reposer, **refroidir à 10 °C en moins de 2 h avant de dresser** (sur toutes), émincer le
chou (il manquait). Le format gagne deux champs facultatifs : `°C` (→ `temperature_c`, 41
étapes) et `dépend de` (→ `depend_de`, 42 étapes).
> ⚠️ **Passé en base par UPDATE/INSERT ciblés, pas par `importer-fiches.mjs`** : l'import
> complet réécrit aussi les ingrédients et cascade `production_etapes` (0 ligne ce jour-là,
> donc rien perdu — mais à vérifier avant de le relancer). L'importeur écrit désormais
> `temperature_c` et `depend_de` lui aussi.

**3. L'inférence des dépendances relue sur les 38 fiches** (`_dependances`, banc en
navigateur) — deux causes d'erreur, deux correctifs :
- un mot de plat qui retombe sur un ingrédient : « Mijoter le chili » attendait « Fleurir les
  épices » (aliment `chili, cumin`), « Mijoter le curry » la pâte de curry. Aliments renommés
  (`épices`, `pâte`, `curry`) ;
- un geste sur un aliment jamais vu qui attendait toute la frontière : « Saler le poulet ←
  cuire le riz, émincer l'ail, laver les épinards ». **`GESTES_DEPART` élargi** à assaisonner,
  fouetter, huiler, refrigerer, enfourner. Contrepartie : « Mouiller » (assaisonner sur des
  liquides jamais vus) devient un départ — il porte `dépend de` dans les trois fiches
  concernées. ⚠️ L'aliment `four` (préchauffage) n'entre plus dans la frontière, et toute
  étape `enfourner` de la recette en dépend implicitement.
Le reste (« même poêle », parures pour la sauce vierge, jus d'agrumes pour les raisins) est
posé en `dépend de`. Vérifié : les 38 graphes lus étape par étape, banc `_test-production.html`
sans régression (fin 09:48 inchangée).

🔄 **Non vérifié avec une session d'équipe réelle** : le cours a été vu dans le service écran
par écran du banc (fixtures), pas sur les 317 vraies étapes.

#### 🔴 La couverture MESURÉE, et l'aiguillage du dressage (2026-09-23)
Le cours avait un **repli silencieux** : quand aucune famille ne correspond, `pour()` rend le
`_` du geste, qui s'affiche exactement comme un vrai cours. Mesuré pour la première fois sur
les tâches que les 38 fiches produisent réellement (**490**, éclatement « 1 ingrédient = 1
étape » compris) : **98 en repli, soit 20 %** — dont **TOUT le dressage (63 sur 63)** et le
**refroidissement d'un plat chaud (17)**, c'est-à-dire la fin de journée et le seul point
sanitaire de la production. Le cuisinier lisait « peser, refroidir, fermer » sans qu'on lui
dise qu'une sauce de braisé fige, qu'un riz boit ou qu'un filet se casse.
**`node scripts/verifier-savoir.mjs`** rejoue la mesure (sortie 1 s'il reste un repli) et
nomme les couples manquants. Après cette passe : **490 / 490, zéro repli.**

> ⚠️⚠️ **DEUX DE CES TROUS N'ÉTAIENT PAS DES MANQUES MAIS DES CÂBLAGES.** Le cours du riz
> rincé existait — `rincer.graines`, « Rincer le quinoa, le riz » — et n'était **jamais
> montré**, parce que `riz` est une famille à part dans `FAMILLES` ; celui des feuilles lavées
> (`rincer.herbes`) ne servait pas aux épinards. Deux alias suffisent. C'est le défaut maison
> d'un savoir écrit et jamais atteint (`K_ENTERS` de `narration.html`, §3), et il ne se voit
> qu'en mesurant : à la lecture, le cours est là.
> ⚠️ **Et un cours PIRE que le repli** : sur l'étape « rincer | pois chiches, épinards », la
> tâche des épinards recevait « Rincer lentilles corail, pois chiches en boîte » — `pour()`
> essaie les candidats dans l'ordre et prend le premier dont la famille a un cours, donc
> l'aliment de l'ÉTAPE l'emportait sur l'ingrédient qu'on a dans les mains.

**⚠️⚠️ DRESSER NE PORTE PAS SUR UN INGRÉDIENT, MAIS SUR LA BOÎTE ENTIÈRE** — d'où
`SAVOIR.dresser._aiguillage`, consulté par `pour()` **avant** les familles. L'aliment d'une
étape de dressage est l'assemblage (« salade + poulet + vinaigrette », « bourguignon + pommes
de terre »), et `famille()` rend celle du **premier mot reconnu** : mesuré, le bourguignon
tombait sur la pomme de terre et recevait le cours du bol composé, pendant qu'un wrap et une
soupe recevaient celui d'un plat en sauce. On classe donc la BOÎTE, du plus spécifique au plus
général — **poisson** (c'est lui qui casse) · **wrap** · **soupe** · **salade** · **sauce** ·
**émulsion** —, le **bol** composé étant le défaut.
> ⚠️ L'émulsion est **en dernier**, sinon « quinoa + légumes + tahini » deviendrait un pot de
> sauce. Et le déclencheur ne retient que `vinaigrette`, `sauce yaourt`, `sauce vierge` — pas
> `tahini` ni `sauce` nu.
> ⚠️ Les 40 étapes de dressage des fiches ont été relues une par une après coup : 11 sauce,
> 9 poisson, 8 bol, 7 salade, 5 wrap, 2 soupe, 1 émulsion — **aucune mal classée**.
> ⚠️ `_aiguillage` n'est PAS un cours : tout parcours de `SAVOIR[geste]` doit sauter ce qui
> n'est pas un objet de cours (c'est ce que fait le contrôle des sept champs).

**Sept cours écrits ou réécrits** : `dresser.sauce` (les morceaux comptés à la pince AVANT la
sauce, sinon les trois premières boîtes prennent la viande), `dresser.bol`, `dresser.salade`
(le sel tire l'eau, l'acide vire la chlorophylle), `dresser.soupe` (2 cm sous le bord, le
dépôt qui se sépare), `dresser.wrap` (garnir sur le tiers inférieur, sec contre la galette),
`dresser.poisson`, `dresser.emulsion` ; plus `refrigerer.plat` (63 → 10 °C en moins de 2 h, la
couche de 3–5 cm, **et le plat qui se jette au-delà — la recuisson ne détruit pas les toxines
déjà produites**), `refrigerer.tofu`, `enfourner.four` (le voyant s'éteint avant les parois).
Deux cours préexistants avaient un bloc « si ça tourne mal » **vide**, donc absent à l'écran
sans que rien ne le dise (`mixer.graines`, `reposer.viande`) : complétés.

**A/B contre `HEAD`** : 391 tâches au cours **inchangé**, 98 qui gagnent une famille, **1
corrigée** (les épinards ci-dessus). La nouvelle famille `four` ne capte que l'aliment `four`
du préchauffage — aucun ingrédient des 38 fiches ne porte ce mot. Vérifié en navigateur
(375 × 812 et 768 × 1024) : 12 cours, **72 blocs sur 72**, aucun bloc vide, aucun élément qui
déborde en largeur.

**Onglet Chef** — chaque étape porte désormais titre, durée, température, **phase**
(Production en masse / Assemblage par portion), **attente** et poste. Le PATCH passe par
`sb()` (jeton d'équipe) et non plus par la clé anon, refusée par la RLS. Depuis le
2026-09-18, **découpe** et **« dépend de »** (numéros) s'y saisissent aussi — mais les deux
champs n'apparaissent que si la ligne chargée porte la colonne (`'decoupe' in e`) : envoyer
une colonne inconnue ferait refuser TOUTE la sauvegarde de l'étape par PostgREST.

**D'où viennent les bons** — `api/webhook.js` crée un `bons_commande` au paiement :
achat à l'unité (`checkout.session.completed`, `type=unite`, plats choisis dans `plats`),
première semaine d'un abonnement (même événement), puis **une par renouvellement**
(`invoice.paid` avec `billing_reason=subscription_cycle`). Idempotent par `stripe_ref`
(`cs_<session>` / `in_<invoice>`, unique → 409 ignoré). Le jour de livraison saisi dans
`offre.html` (« mardi ») devient la prochaine occurrence à ≥ 2 jours ; sans jour, le bon est
créé SANS date et ressort en rouge.
> 🔴 ⚠️ **JOUR ET ADRESSE DE LIVRAISON N'ÉTAIENT ÉCRITS NULLE PART** avant cette session :
> `offre.html` les envoyait à `/api/checkout`, qui les ignorait. Et un achat à l'unité ne
> laissait AUCUNE trace en base. Ils voyagent maintenant dans les métadonnées Stripe
> (`livraison`, `adresse`, `plats` ; 500 caractères max par valeur, adresse tronquée) et sur
> la souscription pour les cycles suivants.

**Vérifié en navigateur** (banc `_test-production.html`, doublure de `sb()` en mémoire) : les
quatre vues, la cible de Ferreol (2 200), les grammes par portion (427 kcal/portion fiche
recalculés depuis `ingredients_base`), l'attribution écrite et le statut qui passe à
`attribue`, la génération depuis les abonnements, le bon manuel, le Gantt à 2 cuisiniers
avec deux attentes qui libèrent, l'assemblage 5 + 1 portions, aucun débordement horizontal.
🔄 **Non vérifié avec une session d'équipe réelle** : `admin.html` exige un compte staff.
🔄 **Le webhook n'a pas été rejoué contre Stripe** — le premier vrai paiement le vérifiera ;
`bons_commande` est à 0 ligne tant qu'aucun paiement n'a eu lieu depuis le déploiement.

### `api/claude.js`
Proxy vers l'API Claude pour les conseils nutritionnels.

### `api/save-conseils.js`
Sauvegarde les conseils dans `profil_conseils` avec la clé service. **N'est plus appelé que
par `index.html`** (l'ancien dashboard web) : depuis août 2026, l'écriture de la génération
hebdomadaire est faite directement par `api/_generation.js`.

### `api/_generation.js` + `api/generer-conseils.js` — la génération de la semaine, côté serveur
**Un seul appel à Claude produit tout ce que les écrans lisent, et une seule écriture le range.**
`_generation.js` est le cœur partagé (Vercel ignore les fichiers d'`api/` préfixés `_`) ;
`generer-conseils.js` est la route qu'appelle l'app pour UNE personne, `conseils-hebdo.js` le cron
du lundi pour tout le monde.

**Pourquoi côté serveur** — deux mesures du 2026-08-04 :
- La réponse complète (2 recettes détaillées + les six conseils) demande **~71 s**. Depuis une
  page, l'appel meurt avec la page (changement d'écran, téléphone verrouillé) et se fait couper
  par le délai réseau de la WebView. `maxDuration = 120` sur la route ; mesuré, une fonction de
  ce déploiement a tenu **204 s** sans être coupée.
- ⚠️ **Le plafond de jetons était LE défaut** qui répondait « Échec » à l'écran Repas :
  `1300 × nb + 800` donnait 3400 jetons pour deux recettes, la réponse était **coupée en plein
  JSON**, donc inparsable, donc « aucune recette ». Vérifié : 3500 → tronqué, **8000 → JSON
  complet** (`MAX_TOKENS = 3200 × NB_RECETTES + 1600`). Un plafond n'est pas une cible : ce qui
  n'est pas produit n'est pas facturé.

**Ce qu'une génération écrit, en une requête** (c'est ce qui garantit qu'aucun écran ne
régénère) :

| Colonne | Lue par |
|---|---|
| `conseil_prot` … `conseil_points_forts` | overlay « Conseils personnalisés » de `suivi.html`, cartes de `coaching.html` |
| `conseils_json` = `{recettes:[schéma app], plats_macro, nb_repas, conseils, genere_le}` | `.recettes` → `repas.html` et la liste de courses de `coaching.html` (via `NattyReco.recettesDeLaSemaine`) ; `.plats_macro` → la planification de la semaine (`assets/planning.js`) |
| `recettes_json` (schéma d'affichage : `emoji`, `macros.prot/gluc/lip/cal`, étapes en chaînes) | overlay « Mes recettes » de `suivi.html` |
| `liste_courses_json` | overlay « Liste de courses » de `suivi.html` |

> ⚠️ **Le bug qui a motivé cette fusion** : le cron écrivait `conseils_json` **sans clé
> `recettes`** (son schéma d'affichage), alors que la génération navigateur y écrivait
> `{recettes:[…]}`. Après un passage du cron, `NattyReco.lireCache()` ne trouvait donc rien et
> l'écran Repas reproposait « Générer » indéfiniment. Un seul écrivain, un seul schéma.

**`plats_macro` — les trois plats de la planification, ajoutés en août 2026.** Un par
macronutriment, dans l'ordre p → g → l, plus simples qu'une recette (pas d'étapes). Ils sont
demandés ICI et non par `assets/planning.js`, parce que ce sont les mêmes que les conseils :
un plat « protéines » n'a de sens que s'il découle du conseil protéines écrit le même jour.
- `MAX_TOKENS` porté de `3200×n + 1600` à `+1400` : un plafond trop juste tronque le JSON
  entier, et c'est la **fin** de la réponse qui saute — donc précisément ce qu'on vient
  d'ajouter.
- ⚠️ **La génération dure maintenant ~85 s** (mesuré contre l'API réelle le 2026-08-05, contre
  ~71 s avant). Deux marges ont bougé en conséquence : `maxDuration` de `generer-conseils`
  (120 → 180 s) et le `BUDGET_MS` du cron (230 → 180 s — le test regarde le temps *écoulé*, pas
  celui qui reste, donc à 230 s un utilisateur entamé à 229 s se faisait couper).

`recettes_json` et `liste_courses_json` sont **dérivées** des recettes (`versAffichage()`,
`listeDeCourses()`), jamais redemandées à l'IA : deux textes différents décriraient sinon le même
plat, et l'écran qui affiche le second donnerait l'impression que la génération a changé d'avis.

Autres points de vigilance :
- **`semaine` vient du client** quand il la fournit. Le serveur est en UTC : un lundi entre 00 h
  et 02 h à Paris, il calculerait le lundi *précédent* et la page conclurait aussitôt « périmés ».
- **Le garde-manger est transmis dans le corps de la requête**, et le reste même depuis que la
  table `garde_manger` existe : c'est le **navigateur** qui détient la session, donc lui seul
  peut lire les lignes que la policy « soi seulement » protège. Le serveur, avec sa clé service,
  pourrait techniquement les lire — mais il faudrait alors qu'il devine quel `user_id` demander
  et refaire le nettoyage du module. Passer la liste dans la requête reste plus court et plus sûr.
- **`forcer`** (vrai depuis l'app, faux depuis le cron) : sans lui, `processUser` s'arrête dès
  qu'une ligne existe pour la semaine — **même vide**, ce qui était l'état de la base et bloquait
  le bouton en silence. Une ligne sans `conseils_json` ne compte plus pour faite.
- Vérifié de bout en bout contre l'API réelle : JSON complet, 6 conseils, 2 recettes × 10 étapes,
  **aucune clé `illu` inconnue** (donc `assets/recette.js` sait toutes les dessiner), `dispo`
  renseigné quand un garde-manger est transmis.

### `assets/generation.js` — l'attente, et sa mise en scène
Écran plein blanc (`#ngen`, tout préfixé `ngen`), chargé par **suivi, repas, coaching, menu/
www/index, profil, social**. Anneau qui tourne avec l'emoji de l'étape, titre + sous-titre qui
nomment l'étape réelle en cours, **barre de progression**, points d'étape, et le mot qui compte :
« vous pouvez fermer l'application ».

- **Le drapeau est dans `localStorage`** (`natty_generation_en_cours` = `{debut, discret, semaine}`) :
  chaque écran qui charge le module le lit et **reprend l'attente là où elle en était** — le texte
  et la barre suivent le temps écoulé depuis le début RÉEL, pas depuis l'ouverture de l'écran.
- **« Continuer en arrière-plan »** ferme l'écran et laisse une pastille « Conseils en
  préparation… » (tapable pour revenir). Le travail étant sur le serveur, il n'y a rien à
  interrompre.
- **La barre ne dépasse pas 96 %** avant que la ligne ne soit lue en base, et ne revient jamais
  en arrière. Une barre qui atteint la fin sans que rien n'arrive est pire que pas de barre.
- ⚠️ **On n'attend PAS la réponse HTTP de l'endpoint** et on ne peut pas compter sur elle (la
  WebView la coupe souvent avant). La preuve d'aboutissement, c'est la relecture de
  `profil_conseils` toutes les 3 s. Un `fetch` rejeté ne déclenche donc **pas** d'échec — seul un
  `!r.ok` explicite, ou l'expiration au bout de 4 min.
- À l'aboutissement, l'événement **`natty:conseils-prets`** est émis avec la ligne : `suivi.html`
  repeint ses conseils, `repas.html` ses recettes, `coaching.html` sa liste — sans rechargement.
  `lancer()` renvoie aussi une promesse, pour les écrans qui préfèrent `await`.

### `api/conseils-hebdo.js`
Cron Vercel — déclenché 12 fois le lundi matin (toutes les 5 min de 8h à 8h55) pour couvrir tous
les utilisateurs. `maxDuration = 300`, et un **budget de 230 s** : on n'entame pas un utilisateur
qu'on ne pourra pas finir (un appel coupé au milieu est de l'API payée pour rien). Les 12 passages
se relaient, `processUser` sautant ceux qui ont déjà une ligne pleine pour la semaine.

### `api/send-email.js`
Notifications email via Resend.

### `onboarding.html`
Questionnaire d'onboarding client — 7 étapes.

### `api/checkout.js` — un prix unitaire, une quantité
Crée une session Stripe Checkout. Handler serverless classique (`export default async function handler`, pas edge).

- Parse manuel du body (fallback si `req.body` vide/string via lecture stream), lit `{priceId, userId, token}`.
- `POST https://api.stripe.com/v1/checkout/sessions` : `mode=subscription`, `line_items[0][price]=priceId`, `success_url=https://natty-suivi.vercel.app/?token=<token>&subscribed=1`, `cancel_url=.../offre.html?token=<token>&cancelled=1`, `metadata[user_id]` + `subscription_data[metadata][user_id]`.
- Retourne `{url: session.url}`, consommé par `offre.html`.
- ⚠️ **Pas de validation serveur de `priceId`** : le client peut envoyer n'importe quel `price_...` Stripe existant sur le compte (le front n'envoie que `PRICE_3`/`PRICE_4`, mais rien ne l'impose côté serveur). À corriger : allowlist des deux price IDs légitimes.
- `console.log` verbeux (body reçu, réponse Stripe) — à nettoyer avant prod si les logs Vercel sont partagés.

### `api/scan-plat.js` — ✅ supprimé (juillet 2026)
Existait comme pipeline photo de plat → macros en 2 étapes (LogMeal + Claude), jamais appelé par aucune page. **Supprimé** après découverte que `index.html` a déjà une feature complète et fonctionnelle pour ça : `analyserAvecIA()` (ligne ~2455) + `saveIA()` (ligne ~2668), branchée aux boutons caméra/galerie IA (`btnCamIA`/`btnGalIA`). Elle envoie directement la photo à **`/api/claude`** (un seul appel Claude vision, pas de LogMeal) avec un prompt qui identifie aliments + quantités + macros, affiche une liste d'ingrédients éditable avec recalcul live des macros (`recalcAIMacros`), puis sauvegarde (upload Cloudinary + `meal_ingredients`) via `saveIA()`. **"Analyse de plat par IA (photo → macros)" n'est donc PAS une feature manquante — elle est déjà livrée**, corrigé en §8 (ce document la listait à tort comme "à faire").

### `api/supabase.js` — ✅ supprimé (juillet 2026)
Existait comme proxy REST générique vers Supabase, jamais importé par aucun autre fichier `api/*.js` ni appelé par aucune page HTML (chaque fichier réimplémente son propre `fetch(SB_URL+'/rest/v1/...')` en dur). Supprimé — code mort.

### `api/webhook.js`
Webhook Stripe — **déjà implémenté**, pas un stub (corrigé : ce document le listait à tort comme "À CRÉER" en §8, alors qu'il existe et fonctionne). `export const config = { runtime: 'edge' }`.

Events gérés :
- `checkout.session.completed` : `session.metadata.user_id` → refetch `GET /v1/subscriptions/<id>` pour connaître le `priceId` → compare à `STRIPE_PRICE_3_REPAS`/`STRIPE_PRICE_4_REPAS` (env) pour déduire `formule` → `POST abonnements` (`user_id, stripe_customer_id, stripe_subscription_id, formule, statut:'actif', date_debut`).
- `invoice.paid` : `PATCH abonnements?stripe_subscription_id=eq.<id>` → `{statut:'actif'}`.
- `customer.subscription.deleted` : `PATCH abonnements?stripe_subscription_id=eq.<id>` → `{statut:'annule'}`.

> ✅ **Signature Stripe vérifiée** (corrigé juillet 2026) : `verifyStripeSignature()` recalcule le HMAC-SHA256 (`Web Crypto`, compatible edge runtime) sur `timestamp + '.' + rawBody` et le compare au header `stripe-signature`, avec tolérance 5 min contre le replay. **Fail-closed** : si `STRIPE_WEBHOOK_SECRET` n'est pas configuré en variable d'env Vercel, le handler rejette tout (500) — **variable requise avant déploiement**, sinon l'activation des abonnements Stripe s'arrête. Récupérer le "Signing secret" (`whsec_...`) dans Stripe Dashboard → Developers → Webhooks → l'endpoint concerné.
> `SUPABASE_KEY` a un fallback en dur sur la clé anon si la variable d'env est absente — écrire dans `abonnements` suppose que la RLS autorise l'anon en INSERT/UPDATE (sinon échec silencieux, visible uniquement en HTTP 500 côté Stripe).

### `api/suggestions-macros.js` et `api/analyse-nutrition.js` — ❌ créés puis supprimés (juillet 2026)
Créés dans cette session pour combler des 404 dans `progression.html` (voir §7), puis supprimés avec `progression.html` une fois celle-ci remplacée par `narration.html` dans l'usage réel (décision Pablo du 2026-07-26). N'ont jamais été appelés en conditions réelles.

### [narration] Fichiers du module parcours

#### `narration.html` — moteur principal (~2,4 Mo, ~121 beats, 10 chapitres)
Le livrable. Contient le contenu du parcours (`STORY[]`), le moteur d'affichage classique (beats) ET le **moteur cinématique « kinetic »** porté depuis `motion_lab.html`.

**Deux systèmes de rendu cohabitent** :
1. **Rendu beat classique** (`render(b,pair)`) — pour les flash cards et les mini-jeux interactifs. Élément `.beat` dans `#stage`.
2. **Moteur kinetic** (`#klayer`, tout préfixé `k_`) — pour les explications/transitions animées « façon vidéo ». C'est le système à privilégier pour tout ce qui est texte/annonce.

**Dispatch central** : `go()` lit le beat courant, calcule son mode via `univFor()`/`k_modeOf()`, puis :
- beat `chapter` → `k_chapterSeq()` (annonce kinetic) puis enchaîne ;
- changement de mode (jeu/cuisine/défi) → `k_modeSeq()` (annonce courte) ;
- beat `say` ou beat portant un champ `cine` → `k_dispatch()` → cinématique kinetic ;
- sinon → `k_renderBeat()` → rendu beat classique (flash cards, jeux).

**Moteur kinetic — fonctions clés** (toutes préfixées `k_`, scellées dans `#klayer`) :
- `k_playSeq(seqArr,onDone)` : joue une séquence de « plans » puis appelle `onDone` (souvent `nextBeat`).
- `k_step()` : affiche le plan courant ; **auto-avance** entre plans SAUF si le plan a un `btn` (alors il attend le clic). Séquence terminée → masque `#klayer` + `onDone`.
- `k_showPlan(p)` : construit un plan (illustration + contenu). Le **bouton d'action est placé dans une barre fixe en bas** (`#k_cta`), jamais dans le plan animé — il apparaît une fois la scène « posée » (settled) et ne disparaît pas.
- `k_buildContent(p)` / `k_buildIllu(p)` : texte animé (lignes/tokens) et illustration (emoji, SVG via `p.svg`, morph, photo).
- `k_sayToSeq(b)` : convertit un beat `say` en une **scène unique** centrée (emoji + titre + sous-titre + bouton) qui reste jusqu'au clic.
- `k_resolveCine(cine)` : exécute une séquence `cine` explicite ; garantit un bouton sur la dernière frame.
- `k_modeSeq(mode,b)` / `k_chapterSeq()` : annonces de mode/chapitre (scène unique de ~3 s : illustration SVG + titre).
- `k_clearPlan(el,outKind)` : applique l'animation de **sortie** au plan sortant puis le retire.
- Sons/vibrations : `k_sEnter`, `k_sSem`, `k_sFx` (dont l'effet « cut » = son de découpe), réutilisent l'audio existant de la narration.

**Bibliothèque SVG** : `K_SVG{}` = 9 illustrations 2D animées N&B (swipe/tinder, gauge, cut/couteau, balance, flame, macros-trio, plate, tier, paint) ; `K_GAME_SVG{}` mappe un type de jeu → l'illustration montrée pendant la transition de mode.

**Beats `cine`** : un beat peut porter un tableau `cine:[...]` décrivant une mini-vidéo plan par plan (entrée, contenu, effets de mots, illustration, `cta`). Utilisé pour les intros soignées (Bonjour, macros, cuisine/découpe, métabolisme/brûle).

**Bibliothèque « motion Apple »** (ajoutée juillet 2026) — entrées/sorties sobres, easing spring-like `cubic-bezier(.22,1,.36,1)`, pas de rebond/glitch :
- Entrées : `glide` (léger rise 14px), `focus` (flou 9px + zoom 1.06 → net, façon pull-focus — **non utilisé sur du texte**, voir plus bas), `parallax` (translation+scale discret 10px/0.97), `reveal` (wipe par `clip-path`, façon transition Keynote). S'ajoutent aux entrées existantes (`unblur`, `drift`, etc. — voir `[data-enter="X"]` dans le CSS pour la liste complète, 16 au total).
- Sorties : `settle` (fade + scale-down doux), `lift` (fade + légère remontée). S'ajoutent aux sorties `.plan.out-X` existantes.
- **`K_ENTERS`/`K_OUTS`/`k_pick()`** : pool + rotateur qui existaient déjà dans le code mais n'étaient **jamais appelés** (découverte de la session) — `k_sayToSeq()` forçait `enter:'unblur'` en dur pour tous les beats `say`, et la fin de séquence kinetic forçait `'out-up'`. Corrigé : les deux utilisent maintenant `k_pick(K_ENTERS)`/`k_pick(K_OUTS)`, donc **chaque beat `say` (~24 dans le parcours actuel) varie automatiquement** sa transition (rotation sans répétition consécutive) au lieu de toujours jouer la même.
- ⚠️ **Retrait du flou sur les textes** (juillet 2026, demande Pablo) : `K_ENTERS` ne contient plus aucun effet à base de `filter:blur()` — pool final `['glide','parallax','reveal','rise','pop']`. `K_OUTS` idem, `'shrink'` (flou) remplacé par `'drop'` → `['lift','settle','drop','slide','up']`. Les entrées `unblur`/`blur`/`drift`/`focus`/`through`/`recede`/`stretch` (floutées) **restent dans le CSS** (utilisables manuellement via `cine`/`enter:'X'` explicite, ex. jeux/défis) mais ne sont plus utilisées sur aucun texte : les 5 séquences `cine` à la main (Bonjour, macros, cuisine/découpe, métabolisme, + le nouveau beat balance ci-dessous) et `k_modeSeq`/`k_chapterSeq` ont tous été réécrits pour utiliser `glide`/`parallax`/`reveal` à la place. Seules les frames **illustration-only** (`svg:'cut'/'macros'/'flame'`, pas de `lines`) gardent `through`, puisque ce n'est pas du texte.
- `glitch`/`bounce`/`tunnel`/`squash`/`spin` restent aussi hors pool auto (trop ludiques pour du contenu explicatif) mais utilisables manuellement.

**Effets sémantiques par mot** (`tok.fx` dans un token `lines`/`content`) : au-delà des surlignages `hl`/`hlY`/`hlO`, il existe une bibliothèque d'effets bespoke liés au sens du mot, appliqués via `span.className=fx+'fx'` dans `k_buildContent()` — modèle : **`cut`** (`.cutfx`, le mot "découpe" se scinde en deux avec un trait de coupe + son de lame, `k_sFx('cut')`). Effets **déjà codés en CSS/JS mais quasi jamais utilisés avant juillet 2026** : `burn` (glow orangé + flammes montantes, utilisé 2× sur "brûle"/"calories"), `flow`, `beat`, `flex`, `freeze`, `sparkle`, `energy`, `grow`, **`balance`** (`.balancefx`, bascule comme une balance qui se stabilise, keyframe `k_balanceTilt` — nouvellement appliqué sur "valent pas" dans le beat ⚖️ "Mais toutes les sources ne se valent pas", voir §6). Seuls `burn/flow/beat/flex/freeze/sparkle/energy/grow` déclenchent aussi un son/particules via `k_sSem()` (liste en dur dans `k_buildContent` ligne ~2730) — `cut` et `balance` sont hors de cette liste (sons gérés séparément pour `cut` via `k_sFx`, `balance` est purement visuel pour l'instant). **Reste un boulevard de contenu** : la plupart de ces effets n'ont qu'1-2 usages ou aucun — à décliner sur d'autres mots-clés au fil des prochaines sessions, mais uniquement dans des beats convertis en `cine` (le texte doit passer par des tokens `lines`, pas par un simple champ `desc`/`sub` de flashcard).
- ⚠️ Un bloc CSS mort a été supprimé au passage : d'anciennes règles `.plan.out-up`/`-shrink`/etc. (keyframes `k_x*`) étaient entièrement masquées par un bloc plus récent définissant les mêmes sélecteurs (`k_o*`, plus loin dans le fichier) — la cascade CSS ne jouait jamais le premier bloc.

**Jeu de la jauge (canette/steak)** — `renderCan(el,b)` :
- Sujet **détouré** (PNG transparent `K_CUT`) posé sur un **panneau blanc** (`.paint-hero`), sans support ni ombre sous l'objet.
- Deux images superposées, **exactement même taille** : base en niveaux de gris (`.paint-base`, opacité réduite) + copie couleur (`.paint-fill`) révélée du bas vers le haut par un `clip-path:inset(X% 0 0 0)` → la jauge « épouse la forme » du sujet.
- Glisser vers le haut = estimer le % ; bouton « Valider mon estimation » actif dès `frac>0`.

**Défis photo (macros/étiquette/accord)** — `renderDefi(el,b)` (les 3 beats `type:'defi'` avec `steps:[{key,em,label,hint}]`) :
- `playAnnounce(b, then)` : écran d'annonce plein cadre (`#defiAnnounce`, z-index 45) avant chaque défi, bouton "Relever le défi".
- `step()` : affiche la cible (`s.label`/`s.hint`), capture photo via `<input type="file" capture="environment">`.
- **`k_verifyDefiPhoto(file, label, hint, cb)`** (ajouté juillet 2026) : convertit la photo en base64, POST `/api/claude` avec un prompt demandant si elle correspond à `label`/`hint`, réponse JSON attendue `{"correspond":bool,"raison":str}`. Overlay "Vérification…" pendant l'appel. Si `correspond:false` → ✕ rouge + raison + bouton "Reprendre la photo" (relance `cam.click()`). **Fail-open** : toute erreur (réseau, JSON invalide, pas de réponse) → `cb(true)`, la photo est acceptée — ne bloque jamais le défi. Non testé avec un vrai appel Claude (pas de backend en local) — à valider après déploiement.
- `renderDefiCreation()` (défi "crée ta recette") a aussi une étape photo mais **volontairement non vérifiée** : la photo y est optionnelle ("validable sans photo, la description suffit"), pas de consigne fixe à matcher (recette inventée par l'utilisateur).

#### `motion_lab.html`, `map.html`, `deploy-demo/` — ⚠️ n'existent pas dans ce repo
Ces trois éléments sont décrits dans les sections `[narration]` de ce document (moteur cinématique d'origine, carte de progression, dossier de déploiement iframe) mais **vérification faite (audit juillet 2026) : aucun des trois n'existe dans l'arborescence actuelle, ni sur `main`, ni dans tout l'historique git (`git log --all --diff-filter=A`), ni sur une autre branche.** Le moteur `k_` de `narration.html` est bien présent et fonctionnel (31 fonctions `k_*`, `K_SVG` avec 9 illustrations, confirmé par lecture directe) — donc le contenu qu'ils étaient censés fournir a déjà été porté dans `narration.html`. Mais les fichiers sources eux-mêmes sont absents : soit ils ont été produits dans une session locale jamais commit/push, soit cette doc était partiellement aspirationnelle.
**Si Pablo fournit ces fichiers** : ils se déploient exactement comme n'importe quel autre fichier du repo (commit → push GitHub → Vercel redéploie automatiquement, ~1 min) — aucune configuration spéciale n'est nécessaire pour `motion_lab.html`/`map.html`. Pour `deploy-demo/` (dossier avec son propre `vercel.json` et `frame-ancestors *`), vérifier d'abord s'il doit être un projet Vercel séparé ou un sous-dossier de celui-ci (à clarifier avec Pablo avant de créer une config qui pourrait entrer en conflit avec le `vercel.json` racine).

> ✅ **Conclusion (tranchée avec Pablo, juillet 2026) : aucun de ces 3 éléments n'est nécessaire pour continuer le travail sur `narration.html`.**
> - `motion_lab.html` n'était qu'un labo de prototypage — son contenu (le moteur `k_`) est déjà entièrement porté et fonctionnel dans `narration.html`. Ce ne serait utile que pour tester une nouvelle mécanique d'animation avant de la fusionner (règle §9 #25 "Prototyper puis fusionner"), pas une dépendance manquante.
> - `map.html` n'est pas un fichier perdu à récupérer, c'est une **feature jamais construite** (carte de progression, mise de côté). Si elle est voulue un jour, elle sera à construire from scratch, pas à restaurer.
> - `deploy-demo/` reste à créer le jour de l'intégration réelle au site (copie de `narration.html` + `vercel.json` iframe-friendly) — non bloquant tant que `narration.html` est testé en accès direct.
> **`narration.html` est donc autonome et suffisant en l'état pour toute suite de travail sur le parcours gamifié.**

---

## 4. Schéma Supabase

### Tables existantes et vérifiées

#### `meals`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | text | userId Wix hex-encodé |
| name | text | Nom du plat |
| photo_url | text | URL Cloudinary |
| meal_date | date | |
| meal_type | text | `Petit déjeuner` / `Déjeuner` / `Collation` / `Dîner`, ou **NULL** |
| created_at | **timestamp WITHOUT time zone** | ⚠️ voir l'encadré ci-dessous |
| partage | boolean | `false` = gardé pour soi (écrit par `assets/ajout.js`) |
| analyse_json | jsonb | l'analyse critique du plat, en cache |

> ⚠️⚠️ **`created_at` N'EST PAS UN `timestamptz`, ET C'EST UN PIÈGE ACTIF.**
> C'est un `timestamp WITHOUT time zone` dans lequel Postgres range l'heure
> **UTC** (le `now()` par défaut comme le `toISOString()` d'`assets/ajout.js`).
> PostgREST le rend donc **sans décalage** — `"2026-09-22T16:12:03.801"` — et
> `new Date()` parse une date-heure sans décalage comme une heure **LOCALE**
> (c'est la spec). Toute lecture directe se trompe donc de l'écart UTC : deux
> heures l'été à Paris, une l'hiver.
> **Toujours passer par `Natty.quand()`** (§3, `assets/core.js`), jamais par
> `new Date(m.created_at)`. Relevé sur les 190 repas en base : 23 déjeuners
> enregistrés à 12 h à Paris (10 h UTC) tombaient dans la tranche du **matin**.
> Corrigé le 2026-09-22 dans `creneaux.js`, `planning.js`, `bilan.js` et
> `macros-cal.js` — mais `suivi.html`, `index.html`, `chat.html` et
> `coaching.html` ont encore des `new Date(...created_at)` : ils ne servent qu'à
> afficher une date ou à trier, donc l'écart n'y change rien de visible. À
> basculer si l'un d'eux se met à raisonner sur l'HEURE.

> 🔴 ⚠️ **`meal_type` A LONGTEMPS PORTÉ UN DÉFAUT `'déjeuner'` QUE PERSONNE
> N'ÉCRIVAIT.** Les 190 lignes l'annonçaient donc toutes — petits déjeuners et
> dîners compris — et `assets/social.js` affichait cette valeur. Une valeur
> uniforme est **indiscernable d'une mesure**, donc pire qu'un manque : le fil
> étiquetait tout en « déjeuner » sans que rien ne le signale.
> Le défaut a été retiré et ces lignes remises à **NULL** (migration
> `meal_type_sans_defaut_et_avatar_membre`, 2026-09-22). `assets/ajout.js`
> remplit maintenant la colonne depuis l'analyse du plat, et
> `NattyCreneaux.typeDe()` retombe sur l'HEURE quand elle est nulle — une
> information vraie, contrairement à l'ancien défaut.
> ⚠️ Ne jamais lire `meal_type` en direct pour classer un repas : passer par
> `NattyCreneaux.typeDe(m)`, qui connaît le repli et les libellés.

#### `meal_ingredients`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| meal_id | uuid | FK → meals |
| name | text | |
| quantity_g | numeric | |
| calories | numeric | ← **renseignées depuis août 2026** par `assets/ajout.js` |
| proteins_g | numeric | |
| carbs_g | numeric | |
| fats_g | numeric | ⚠️ `fats_g`, **pas** `fat_g` |

> Les quatre colonnes de macros **existent depuis toujours** et sont restées **à 0 sur les
> 227 premières lignes** : chaque écran redevinait les macros avec la table locale de
> `core.js`, d'où « saucisson = 0 protéine, 0 kcal ». Depuis août 2026 elles sont écrites à
> l'enregistrement, et `Natty.calcMac` les préfère toujours à la table.
> (Vérifié à la clé anon : un `select` sur une colonne absente répond `42703`, sur une colonne
> présente sous RLS répond `[]` — c'est comme ça que `fat_g` s'est révélé être `fats_g`.)

#### `nutrition_scores`
| Colonne | Type | Notes |
|---|---|---|
| user_id | text | |
| variety_score | numeric | 0-100 |
| quality_score | numeric | 0-100 |
| relevance_score | numeric | 0-100 |
| score_date | date | |
| calculated_at | timestamptz | |

#### `onboarding`
Colonnes **relevées en base** (`select=*`, juillet 2026) :

| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | text | |
| created_at | timestamptz | |
| maturite | text | |
| motivation | text | |
| objectif_type | text | ex. `prise_masse` |
| objectif_valeur | numeric | |
| objectif_semaines | integer | |
| axe_amelioration | text | |
| contexte_repas | text | |
| hydratation_litres | numeric | |
| regime | text | |
| allergies | text | |
| aliments_refuses | text | |
| aliments_plaisir | text | |
| age | integer | |
| sexe | text | |
| poids | numeric | |
| taille | numeric | |
| activite | text | |
| bmr | numeric | |
| tdee | numeric | |
| deficit | numeric | |
| completed | boolean | |
| score_motivation | integer | 1-10 |
| score_rigueur | integer | 1-10 |
| score_nutrition | integer | 1-10 |
| email / prenom / nom | text | |
| rgpd_accepte | boolean | |
| nb_repas_semaine | integer | **repas livrés par semaine** (abonnement), PAS repas par jour |

> ⚠️ **Correction (juillet 2026)** : les versions précédentes de ce document listaient aussi
> `freins`, `repas_sautes`, `nb_repas`, `temps_cuisine`, `proteines`, `glucides`, `lipides`,
> `calories` dans cette table. **Aucune de ces colonnes n'existe** — un `select` qui les
> demande renvoie `42703 column onboarding.X does not exist` et fait échouer toute la requête
> (piège rencontré en développant `assets/ajout.js`, voir §7).
> - Les **macros quotidiennes** ne sont pas stockées : elles se dérivent de `poids` et `tdee`
>   côté client (`calcMacros()` de `suivi.html` : prot = poids×2, lip = tdee×0,25/9,
>   gluc = tdee×0,5/4, cal = tdee). Tout écran qui affiche des objectifs doit refaire ce calcul.
> - Le **nombre de repas par jour** vit dans `questionnaire_alim.nb_repas`, et c'est un
>   **libellé texte**, pas un entier : `1_2`, `3`, `3_collations`, `grignotage`.

#### `profil_conseils`
| Colonne | Type | Notes |
|---|---|---|
| user_id | uuid | |
| conseil_prot | text | |
| conseil_gluc | text | |
| conseil_lip | text | |
| conseil_cal | text | |
| conseil_amelioration | text | |
| conseil_points_forts | text | |
| conseils_json | jsonb | |
| semaine | date | Lundi de la semaine |
| generated_at | timestamptz | |

> ✅ **Correction (juillet 2026)** : `liste_courses_json`, `recettes_json` et `conseils_json` existent bien dans `profil_conseils` (testé : `select=` sur chacune renvoie 200). Les versions précédentes de ce document affirmaient le contraire. Le vrai bug était ailleurs : `api/save-conseils.js` ignorait ces champs à l'écriture, donc tout ce qui y était envoyé était silencieusement perdu.

#### `plans_repas`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | text | |
| plat_id | uuid | FK → plats_menu |
| plat_nom | text | |
| semaine_livraison | date | Lundi |
| jour_livraison | text | |
| quantite_g | integer | |
| prot_g | numeric | |
| lip_g | numeric | |
| gluc_g | numeric | |
| cal_kcal | numeric | |
| statut | text | en_attente/valide/livre |
| valide_par | text | |
| valide_at | timestamptz | |
| notes | text | |
| created_at | timestamptz | |

#### `ingredients_base`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| nom | text | |
| nom_normalise | text | lowercase pour recherche fuzzy |
| categorie | text | |
| cal_per_100g | numeric | ← colonnes macros |
| prot_per_100g | numeric | |
| lip_per_100g | numeric | |
| gluc_per_100g | numeric | |
| fibres_per_100g | numeric | |
| duree_conservation_j | integer | |
| temperature_conservation | text | |
| allergenes | text[] | |
| fournisseurs | text[] | |
| prix_kg_moyen | numeric | |
| ean | text | |
| zone_stockage | text | |
| poids_colis_kg | numeric | |
| prix_achat_ht | numeric | |

> 18 produits Metro importés via `natty_ingredients_base.sql`

#### `stocks_mp`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| ingredient_nom | text | |
| quantite_kg | numeric | |
| date_peremption | date | |
| temperature_stockage | text | frais/ambiant/surgele |
| statut | text | disponible/epuise/perime |
| lot | text | |
| created_at | timestamptz | |
| unite | text | 🔄 `kg` / `L` / `pièce`, défaut `kg` (migration 0021) — l'unité de `quantite_kg` |

#### `recettes`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| nom | text | = nom du plat dans plats_menu |
| description | text | |
| nb_portions | integer | |
| temps_prep_min | integer | |
| temps_cuisson_min | integer | |
| prot_portion | numeric | |
| gluc_portion | numeric | |
| lip_portion | numeric | |
| calories_portion | numeric | |
| actif | boolean | |

#### `recettes_ingredients`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| recette_id | uuid | FK → recettes |
| ingredient_nom | text | |
| ingredient_id | uuid | FK → ingredients_base (optionnel) |
| quantite_g | numeric | |
| unite | text | |
| ordre | integer | |

#### `recettes_etapes`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| recette_id | uuid | FK → recettes |
| numero | integer | |
| description | text | |

#### `notes_nutritionniste`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| client_id | text | |
| note | text | |
| action_semaine | text | |
| updated_at | timestamptz | |

#### `abonnements`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | text | |
| stripe_customer_id | text | |
| stripe_subscription_id | text | |
| formule | text | 3_repas / 4_repas |
| statut | text | actif/inactif/pause/annule |
| date_debut | timestamptz | |
| date_fin | timestamptz | |

#### `plats_menu`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| nom | text | |
| description | text | |
| photo_url | text | |
| calories | integer | |
| proteines | numeric | |
| glucides | numeric | |
| lipides | numeric | |
| semaine | date | |
| actif | boolean | |
| categorie | text | proteines/legumes/equilibre/low_carb |

#### `commandes`
| Colonne | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | text | |
| abonnement_id | uuid | |
| semaine | date | |
| plats_choisis | uuid[] | |
| statut | text | en_attente/confirmee/livree/annulee |
| skip | boolean | |

#### `planning_semaine` — ✅ **existe** (`natty_planning.sql`, exécuté)
| Colonne | Type | Notes |
|---|---|---|
| user_id | text | PK avec `semaine` |
| semaine | date | Lundi |
| plan | jsonb | tout le plan : les 21 cases « je prépare/j'achète », les 5 repas placés, les cibles |
| updated_at | timestamptz | |

> La clé primaire `(user_id, semaine)` est **ce que vise** le `?on_conflict=user_id,semaine`
> d'`assets/planning.js` : sans elle, une replanification repart en **409** au lieu d'écraser
> (même piège que `meal_likes`/`membre_amis`, §3).
> `plan` est du jsonb parce que sa forme appartient au module qui le compose — une colonne par
> champ imposerait une migration à chaque évolution de la séquence, pour une donnée que
> personne n'interroge par morceaux.
> Tant que la table manque, le plan reste dans le `localStorage` de l'appareil et l'écran le dit.

#### `bilan_jour` — ✅ **existe** (`natty_bilan.sql`, exécuté le 2026-08-10)
| Colonne | Type | Notes |
|---|---|---|
| user_id | text | PK avec `jour` |
| jour | date | PK |
| portee | text | `jour` / `semaine` |
| ressenti | text | « vous avez réussi à bien manger ? » — `oui`/`moyen`/`non` |
| motivation | text | `haute`/`stable`/`basse` |
| difficulte | text | `temps`/`envies`/`quantite`/`rien` |
| note | integer | la note du jour sur 100 |
| muscle_g / gras_g | integer | les **estimations** du jour |
| prot_g / cal_kcal | integer | ce qui a été mangé |
| updated_at | timestamptz | |

**Relevé à la clé anon le 2026-08-10**, cinq contrôles : la table répond `[]` (donc présente,
et non `PGRST205`) ; le témoin sur une colonne inventée répond `42703`, ce qui prouve que le
test lit vraiment le schéma ; les douze colonnes ci-dessus sont là ; un INSERT anon est refusé
en **`42501`**, donc la policy protège.
> ⚠️ **Et la clé primaire est confirmée par la MÊME mesure.** Un POST avec
> `?on_conflict=user_id,jour` répond `42501` et **non `42P10`** (« no unique constraint
> matching the ON CONFLICT specification ») : la requête a donc été **planifiée** avant d'être
> refusée, ce qui prouve que la cible du `ON CONFLICT` s'est résolue. Sans cette clé, un second
> bilan le même soir repartirait en **409** au lieu d'écraser — même piège que `meal_likes` /
> `membre_amis` / `notes_nutritionniste`. Même raisonnement que pour `garde_manger`.

Les colonnes chiffrées sont un **instantané, pas une source** : elles servent à relire une
série sans refaire le calcul, et le module les recalcule toujours depuis `meals` quand il
affiche l'écran. Si les deux divergeaient, ce sont les repas qui font foi.
`bilan_jour` est dans `TABLES_USER` d'`api/supprimer-compte.js` — ce qu'on répond le soir sur
sa motivation et ses difficultés est ce qu'il y a de plus personnel dans cette app.

#### `bons_commande` et `bons_attributions` — ✅ **existent** (`natty_production.sql`, appliqué le 2026-09-16 via MCP Supabase)
| `bons_commande` | | `bons_attributions` | |
|---|---|---|---|
| id | uuid PK | id | uuid PK |
| user_id | text | bon_id | uuid → `bons_commande` **on delete cascade** |
| type | `abonnement` / `unite` / `manuel` | recette_id | uuid → `recettes` on delete restrict |
| nb_repas | integer 1..40 | nb_portions | integer > 0 |
| jour_livraison | date (null = **en rouge**) | kcal_portion | integer — la cible retenue pour ce client |
| semaine | date (lundi) | facteur | numeric — instantané, recalculé à l'affichage |
| adresse | text | | unique (bon_id, recette_id) |
| plats | jsonb `[{id, n}]` — choix à l'unité | | |
| statut | `a_attribuer` / `attribue` / `en_production` / `livre` / `annule` | | |
| abonnement_id / stripe_ref | uuid / text **unique** (idempotence webhook) | | |

RLS activée : policy `_staff` (`est_staff()`) pour tout, `_soi` en lecture sur ses propres
bons. Le webhook écrit avec la clé service.
`recettes_etapes` a reçu **`phase`** (`production` / `assemblage`, défaut `production`),
**`passif`** (bool) et **`poste`** (text). `bons_commande` est dans `TABLES_USER`
d'`api/supprimer-compte.js` (une adresse de livraison est personnelle).

#### `recettes_etapes.depend_de` et `.decoupe` — 🔄 **à créer** (`natty_production_ateliers.sql`, 2026-09-18)
Deux colonnes **facultatives** : `depend_de int[]` (numéros des étapes de la même recette que
celle-ci attend ; null = inféré de l'aliment et du geste) et `decoupe text` (julienne, dés… ;
null = lu dans titre/consigne, sinon « Spécifier » en rouge dans l'atelier). L'onglet
Production marche sans elles ; elles servent à corriger sa lecture. Écrites depuis le PERT
(bouton Spécifier) et l'onglet Chef — qui n'envoie ces champs que s'il les a reçus (§3).

#### `production_postes` et `production_etapes` — ✅ **existent** (fin de `natty_production.sql`, appliqué le 2026-09-16)
Qui tient quel poste en cuisine ce jour-là, et quelles étapes sont faites
(`assets/admin-production.js`, §3). Vérifié à la clé anon le 2026-09-16 : les deux répondent
`[]` et non `PGRST205`.

| `production_postes` | | `production_etapes` | |
|---|---|---|---|
| jour | date, **PK** avec `poste` | jour | date, **PK** avec `etape_id` |
| poste | text, **PK** | etape_id | uuid → `recettes_etapes` **on delete cascade** |
| cuisinier_id | text | fait | boolean |
| cuisinier_nom | text | cuisinier_nom | text |
| pris_at | timestamptz | fait_at | timestamptz |

RLS activée, policy `est_staff()` pour tout — ce sont des données d'équipe, pas de membre.
> ⚠️ **La clé primaire `(jour, poste)` EST le verrou**, et c'est délibéré : deux cuisiniers
> qui prennent le même poste à la même seconde, c'est la base qui tranche, pas l'écran. Un
> `23505` au retour veut dire « quelqu'un vient de le prendre » — le module recharge et le
> dit, plutôt que d'annuler en silence.
> ⚠️ `production_etapes` est écrite en `merge-duplicates` **sans** `?on_conflict=` : PostgREST
> résout sur la clé primaire. Avec un `id` uuid, recocher une étape repartirait en **409** —
> même piège que `meal_likes`, `membre_amis` et `notes_nutritionniste`.

#### `membres_admin()` et les cinq lectures d'équipe — (`natty_admin_clients.sql`)
Pas une table : une **fonction** `SECURITY DEFINER` qui rend une ligne par COMPTE
(`user_id`, `email`, `inscrit_le`, `derniere_connexion`, `fournisseur`, `email_confirme`),
plus cinq policies de lecture pour l'équipe sur `bilan_jour`, `seances`, `planning_semaine`,
`materiel` et `garde_manger`.

> ⚠️ **`auth.users` n'est PAS exposé par PostgREST**, et c'est toute la raison d'être de cette
> fonction : sans elle, quelqu'un entré par Google ou Apple qui n'a jamais rien écrit dans
> `onboarding` n'existe nulle part pour le back-office. Relevé le 2026-09-16 : 68 comptes pour
> 36 lignes affichées.
> ⚠️ **Son existence n'est PAS vérifiable à la clé anon.** `revoke … from public` + `grant
> execute … to authenticated` fait disparaître la fonction du cache de schéma vu par `anon` :
> l'appel répond **`PGRST202`**, exactement comme une fonction qui n'existerait pas. Le seul
> témoin fiable est une session d'équipe. `admin.html` en tient compte — il annonce la
> dégradation en haut de la liste et nomme le SQL, plutôt que de servir une liste amputée qui
> aurait l'air complète.
> ⚠️ **Les cinq policies sont en LECTURE SEULE.** L'écriture reste au membre : ce sont ses
> réponses du soir, ses séances, son garde-manger. Un back-office qui pourrait les réécrire
> ferait douter de tout ce qu'il affiche.

#### `seances` — ✅ **existe** (`natty_seances.sql`, exécuté)
Le journal d'entraînement (`assets/seance.js`, §3).

**Relevé à la clé anon le 2026-09-16** : la table répond `[]` (donc présente, et non
`PGRST205`), ses cinq colonnes sont là, et le témoin sur une colonne inventée répond bien
`42703` — c'est ce qui prouve que le relevé lit vraiment le schéma. Les sections qui suivent
décrivaient l'état d'avant ; elles sont conservées pour le RAISONNEMENT (la clé primaire,
ce que `exos` ne doit pas porter), pas pour leur statut.

| Colonne | Type | Notes |
|---|---|---|
| user_id | text | **PK** avec `jour` — voir ci-dessous, c'est structurel |
| jour | date | **PK** |
| exos | jsonb | `[{cle,g,nom,ic,unite,met,charge,charges,series:[10,10,8]}]` |
| duree_min | integer | la durée SAISIE, quand elle l'a été ; sinon déduite du volume |
| libre | text | le texte brut de la saisie à la main |
| updated_at | timestamptz | |

RLS activée, policy « soi seulement » : ce que quelqu'un soulève, à quelle fréquence et quels
jours il ne vient pas est un relevé de sa forme physique et de ses habitudes. `seances` est
dans `TABLES_USER` d'`api/supprimer-compte.js`.

> ⚠️ **`(user_id, jour)` en clé primaire, et c'est structurel** : `enregistrer()` écrit en
> `resolution=merge-duplicates` **sans** `?on_conflict=`, PostgREST résout donc sur la clé
> primaire. Avec un `id` uuid, corriger une séance repartirait en **409** et la deuxième
> saisie du même jour ne serait jamais enregistrée — piège déjà payé sur `meal_likes`,
> `membre_amis` et `notes_nutritionniste`.
> ⚠️ **Une ligne par JOUR est un choix de produit**, pas une contrainte technique : le
> calendrier montre un jour, pas une liste de séances. Deux entraînements dans la même journée
> sont deux blocs d'exercices dans le même `exos`.
> ⚠️ **`exos` ne porte RIEN de calculé** — voir §3, c'est la leçon d'`api/_nutrition.js`.
> `charge` (une valeur pour l'exercice) et `charges` (une par série, quand on pyramide) sont
> des SAISIES, pas des calculs : le tonnage et l'intensité s'en déduisent à la lecture.
> Les deux sont **facultatives** et valent `null` par défaut — une ligne écrite avant le
> 2026-09-02 n'en porte aucune, et se comporte exactement comme avant.
> 🔄 **Tant qu'elle n'existe pas, tout fonctionne** : les séances vivent dans le
> `localStorage` de l'appareil, le bilan les compte, et les deux écrans qui les montrent le
> DISENT. Ce que la créer débloque : la séance notée à la salle sur le téléphone comptée par
> le bilan ouvert le soir sur un autre appareil.

#### `materiel` — ✅ **existe** (`natty_materiel.sql`, exécuté)
Le matériel de cuisine (`assets/materiel.js`, §3).

**Relevé à la clé anon le 2026-08-27**, quatre contrôles : la table répond `[]` (donc présente,
et non `PGRST205`) ; le témoin sur une colonne inventée répond `42703`, ce qui prouve que le test
lit vraiment le schéma ; les quatre colonnes ci-dessous sont là ; un INSERT anon est refusé en
**`42501`**, donc la policy protège.
> ⚠️ **Et la clé primaire est confirmée par la MÊME mesure.** Le POST portait
> `Prefer: resolution=merge-duplicates` **sans** `?on_conflict=` et répond `42501`, **pas `42P10`**
> (« no unique constraint matching the ON CONFLICT specification ») : la requête a donc été
> **planifiée** avant d'être refusée, ce qui prouve que la cible du `ON CONFLICT` s'est résolue,
> donc que la clé primaire sur `user_id` est en place. Même raisonnement que pour `garde_manger`,
> `bilan_jour` et `membre_bloques`.
> ⚠️ **Conséquence directe : le CRON DU LUNDI tient enfin compte du matériel.** C'était le
> seul écart de comportement que le retard sur ce SQL produisait (voir l'encadré ci-dessous, qui
> décrit l'état d'avant).

| Colonne | Type | Notes |
|---|---|---|
| user_id | text | **PK** — voir ci-dessous, c'est structurel |
| items | jsonb | les clés du catalogue possédées (`["four","poele",…]`) |
| resume | text | la phrase prête pour le prompt, composée par le navigateur |
| updated_at | timestamptz | |

RLS activée, policy « soi seulement » : ce qu'on a dans sa cuisine dit l'équipement, donc le
logement et les moyens. `materiel` est dans `TABLES_USER` d'`api/supprimer-compte.js`.

> ⚠️ **`user_id` en clé primaire, et c'est structurel** : `sauver()` écrit en
> `resolution=merge-duplicates` **sans** `?on_conflict=`, PostgREST résout donc sur la clé
> primaire. Avec un `id` uuid, chaque enregistrement repartirait en **409** — piège déjà payé
> sur `meal_likes`, `membre_amis` et `notes_nutritionniste`.
> ⚠️ **Ce que la créer débloque vraiment, c'est le CRON DU LUNDI.** Sans navigateur, il n'a pas
> de `localStorage` à interroger : tant que la table manque, la génération automatique
> continuera de proposer un gratin au four à quelqu'un qui n'en a pas, alors que la même
> génération lancée à la main, elle, en tiendra compte. Deux comportements pour la même semaine
> selon qui a appuyé — c'est le seul vrai coût du retard sur ce SQL.
> ⚠️ **`items` ET `resume` : pas une redondance.** Voir l'encadré de §3 — le catalogue vit dans
> le module navigateur, et en tenir une copie côté Node est exactement ce qui a fait diverger
> `api/_nutrition.js` de `core.js`.

#### `membre_prefs` — le réglage du fil, la photo de profil et la bio
| Colonne | Type | Notes |
|---|---|---|
| user_id | text | **PK** — voir ci-dessous, c'est structurel |
| fil_public | boolean | `false` = le membre sort du fil des autres |
| avatar_url | text | la photo de profil (Cloudinary) — **ajoutée le 2026-09-22** |
| bio | text | la description du profil — **ajoutée le 2026-09-22** |
| updated_at | timestamptz | |

> 🔴 ⚠️ **LA PHOTO DE PROFIL NE VIVAIT QUE DANS LE `localStorage`**, et c'était
> le défaut signalé par Pablo (« je ne vois pas la photo de profil choisie par
> les personnes dans le social ni quand je clique sur leur profil »). Une photo
> rangée dans le stockage local de celui qui la choisit est invisible aux autres
> membres **par construction** — aucun autre appareil ne peut lire ce stockage —
> et perdue au changement de téléphone. Ce n'était donc pas un oubli
> d'affichage : la donnée n'existait nulle part d'où le fil aurait pu la lire.
> ⚠️ **La policy de lecture de cette table est `USING (true)`**, l'écriture
> réservée à `auth.uid() = user_id` : exactement le contrat d'une photo de
> profil — faite pour être vue, modifiable par son seul propriétaire.
> Conséquence à connaître : `avatar_url` et `bio` sont lisibles par **tout
> membre connecté**. C'est l'intention, mais rien d'autre ne doit être ajouté
> ici sans se reposer la question.
> ⚠️ **`user_id` en clé primaire, et c'est structurel** : `ecrireProfilPublic()`
> de `profil.html` écrit en `merge-duplicates` **sans** `?on_conflict=`, donc
> PostgREST résout sur la clé primaire. Même piège que `garde_manger`,
> `materiel` et `seances`.
> ⚠️ **Toute lecture de `avatar_url` doit avoir un repli SANS elle.** PostgREST
> refuse la requête ENTIÈRE sur une colonne inconnue (42703) : sans ce repli,
> une instance où la migration n'est pas passée perdrait aussi `fil_public`, et
> tous les plats redeviendraient visibles. Une photo manquante est un
> désagrément ; un réglage de confidentialité qui saute est un manquement.
> C'est ce que fait `chargerPrefs()` d'`assets/social.js`.

#### `signalements` et `membre_bloques` — ✅ **existent** (`natty_moderation.sql`, exécuté le 2026-08-14)
Modération du fil social (App Store Review Guideline 1.2, voir §11).

**Relevé à la clé anon le 2026-08-14**, quatre contrôles : les deux tables répondent `[]` (donc
présentes, et non `PGRST205`) ; le témoin sur une colonne inventée répond `42703`, ce qui prouve
que le test lit vraiment le schéma ; un INSERT anon est refusé en **`42501`**, donc la policy
protège.
> ⚠️ **Et la clé primaire est confirmée par la MÊME mesure.** Le POST portait
> `?on_conflict=user_id,bloque_id` et répond `42501`, **pas `42P10`** (« no unique constraint
> matching the ON CONFLICT specification ») : la requête a donc été **planifiée** avant d'être
> refusée, ce qui prouve que la cible du `ON CONFLICT` s'est résolue. Sans cette clé, masquer
> deux fois le même membre repartirait en **409**. Même raisonnement que pour `garde_manger` et
> `bilan_jour`.

| `signalements` | | `membre_bloques` | |
|---|---|---|---|
| id | uuid PK | user_id | text, PK avec `bloque_id` |
| meal_id | uuid → `meals` **on delete cascade** | bloque_id | text |
| auteur_id | text — le membre signalé | created_at | timestamptz |
| signaleur_id | text | | |
| motif | text, `check` sur 5 valeurs | | |
| commentaire | text | | |
| statut | text — `nouveau`/`traite`/`rejete` | | |
| traite_par / traite_at | text / timestamptz | | |

> ⚠️ **Ces deux tables sont sous RLS AVEC policies**, contrairement à celles de
> `natty_social.sql` (likes, vues, amis) qui ont la RLS désactivée. Ce n'est pas de la prudence
> de principe : `signalements` contient des **accusations nominatives** et `membre_bloques` dit
> **qui ne supporte plus qui**. Ouvertes à la clé anon publique, elles seraient l'endroit le
> plus toxique de la base. On ne relit que SES propres signalements — assez pour afficher
> « Déjà signalé », jamais assez pour savoir qui d'autre a signalé quoi. L'équipe voit tout,
> via `est_staff()` (natty_staff.sql §2).
> ⚠️ **Les deux contraintes sont VISÉES par un `?on_conflict=`** : `meal_id,signaleur_id` et la
> clé primaire `user_id,bloque_id`. Sans elles, PostgREST résout sur la clé primaire et un
> second geste repart en **409** — piège déjà payé sur `meal_likes`, `membre_amis` et
> `notes_nutritionniste`.
> ⚠️ **`on delete cascade` est un choix qui a un coût** : un membre qui supprime son plat
> efface les signalements qui le visaient. Assumé — garder l'accusation sans la pièce qui
> permettrait de la juger n'a pas de sens. Le compteur par membre de l'admin se lit donc
> « signalements EN COURS », jamais « historique ».

Les quatre colonnes qui désignent une personne sont effacées par `api/supprimer-compte.js` :
`membre_bloques.user_id` dans la boucle, puis `bloque_id`, `signaleur_id` et `auteur_id` à
part — n'en effacer qu'une laisserait un compte supprimé nommé dans une accusation.

### RLS — état actuel
- `recettes`, `recettes_ingredients`, `recettes_etapes` : **RLS désactivé** (`DISABLE ROW LEVEL SECURITY`)
- ⚠️ `profil_conseils` : **RLS ACTIVE, 4 policies** — mesuré en base le 2026-08-12
  (`pg_class.relrowsecurity`). Cette ligne disait « RLS désactivé » : c'était vrai avant
  `natty_rls.sql` (2026-08-04) et faux depuis. Une route qui écrit ici avec la clé
  service passe donc PAR-DESSUS une protection bien réelle, ce qui est exactement ce qui
  rendait `api/save-conseils.js` dangereux.
- Autres tables : policies permissives `USING (true)` — à sécuriser en production

---

## 5. Design & DA

### Dashboard client / Login / Index (style principal)
- **Fond** : `#f0f0f3` (gris perle)
- **Variables CSS** :
  - `--bg: #f0f0f3`
  - `--so: 6px 6px 16px rgba(174,174,192,0.42), -6px -6px 16px rgba(255,255,255,0.88)` (ombre sortante)
  - `--si: inset 3px 3px 8px rgba(174,174,192,0.35), inset -3px -3px 8px rgba(255,255,255,0.85)` (ombre rentrante)
  - `--sm: 4px 4px 10px rgba(174,174,192,0.38), -4px -4px 10px rgba(255,255,255,0.85)` (ombre moyenne)
  - `--text: #2d2d3a`, `--muted: #9a9aaa`, `--black: #1a1a2e`
  - `--green: #34c759`, `--orange: #ff6b35`, `--amber: #ff9500`
- **Typographie** : Inter (Google Fonts)
- **Border-radius** : 16-28px selon les éléments
- **Overlays** : `display:none` → `display:flex` (PAS classList.add('active') pour les overlays injectés dynamiquement)
- **Sheets (bottom sheets)** : `-webkit-overflow-scrolling: touch` pour le scroll mobile

### Thème sombre (août 2026) — voir `assets/theme.js` en §3
Chaque écran porte désormais **deux jeux de jetons**, le clair et son pendant
`:root[data-theme="dark"]`. Fond `#0e0e11`, carte `#1c1c22`, encre `#f4f4f7`,
filets `#2a2a32`, verts/orangés/rouges en valeurs « dark system » d'Apple
(`#32d74b`, `#ffb340`, `#ff453a`) — les couleurs vives du thème clair bavent
sur du noir.

⚠️ **Le neumorphisme ne s'inverse pas.** Un relief blanc à `.88` sur fond noir
n'est plus un relief, c'est un halo : les cartes ont l'air allumées par en
dessous. Les reliefs tombent à `~.035` et c'est **l'ombre portée** qui creuse.
Deux fois ce défaut a été trouvé **à l'écran et nulle part ailleurs** — la
carte « Historique de repas » de `suivi.html` (`--sh-out`) et toutes celles
d'`offre.html`, dont les ombres étaient écrites en dur, hors variable.

⚠️ **`--ink` / `--black` avaient DEUX rôles**, et c'est là qu'est toute la
difficulté : couleur du **texte** (134 usages dans `suivi.html`) et fond des
**surfaces sombres** (49 usages). En sombre l'un doit s'éclaircir et l'autre
rester sombre — les confondre rend forcément l'un des deux illisible. D'où la
séparation en `--surface-ink` (le fond) et le couple `--ink` / `--on-ink`
(ce qui se pose dessus). Toute nouvelle règle doit choisir son rôle.

**Ce qui reste volontairement clair en thème sombre** : les boutons
principaux (`--ink` sur fond de page) s'inversent en pastille claire à texte
sombre — c'est le contraste attendu, pas un oubli. De même le bouton *Sign in
with Apple* garde son noir et son blanc : son habillage est imposé par Apple.

### Admin (style neumorphique)
- Même variables CSS que le dashboard
- Typographie : DM Sans
- Onglets : highlight vert `#34c759` sur l'onglet actif
- ⚠️ **Pas de thème sombre** : `admin.html` et l'ancien `index.html` vivent
  dans un navigateur de bureau, pas dans l'app. Ils ne chargent pas
  `assets/theme.js` et restent clairs.

### [narration] DA du module parcours (mise à jour — N&B uniforme)
- **DA noir & blanc uniforme, neumorphisme sobre façon Apple, police Inter.** Fini les palettes colorées par univers.
- **Deux thèmes seulement** (via `applyUnivers()` → `body[data-u]`) :
  - **Clair** (`base`) : fond **blanc pur `#ffffff`**, encre `#0d0d0f` — pour l'apprentissage/lecture.
  - **Sombre** (`jeu`/`defi`) : fond `#0f1014`, encre blanche — pour les **mini-jeux, la cuisine ET les défis** (blanc sur noir). Accent or `#f0b429` réservé aux défis.
- **Aucune animation de fond** (pas d'emojis flottants) : fond uni. La fonction `floaters()` a été neutralisée.
- Surlignages de mots kinetic en **noir** (`hl`) par défaut ; jaune (`hlY`) réservé au sens fort/défis.
- Le jeu de la jauge utilise un **panneau blanc** dédié même en thème sombre, pour que le sujet détouré et la jauge restent lisibles.
- Colonne mobile **480 px** : `#klayer` est ancré à cette colonne centrée (et non à la fenêtre entière) pour un rendu correct sur ordinateur comme sur mobile.
- ⚠️ **`narration.html` NE SUIT PAS le mode sombre de l'app** (décision d'août
  2026, en même temps que `assets/theme.js`). Il ne charge pas `theme.js` et
  garde son alternance blanc/noir pilotée par le type de beat. Ce n'est pas un
  oubli : ici le blanc est une **matière**, choisie plan par plan comme dans un
  film, et le parcours alterne déjà les deux à chaque écran — un utilisateur en
  mode sombre y voit donc des écrans blancs *par construction*, pas par défaut
  de thème. Le rendre « sombre » demanderait de reprendre ses 68 blancs écrits
  en dur et sa bibliothèque `K_SVG`, au risque des bugs de rendu documentés en
  §7. À faire un jour comme un chantier à part, pas comme un correctif.

---

## 6. Décisions prises

### Architecture & données
- **postMessage Wix → index.html non fonctionnel** : solution = URL params. Décision actée, ne pas revenir en arrière.
- **Token persistence** : localStorage (`natty_token`, `natty_user_id`) pour éviter la reconnexion à chaque reload.
- **Macros** : calculées depuis `poids` et `tdee` côté client. Les colonnes existent dans `onboarding` mais ne sont pas toujours renseignées.
- **Supabase direct depuis le front** : pas de proxy pour CRUD standard.
- **`sbFetch` doit être `async`** : elle utilise `await` — la déclarer sans `async` retourne une Promise non résolue → toutes les données semblent vides.
- **Overlays injectés avant `</body>`** : le fichier `index.html` uploadé par Pablo est tronqué (pas de balises fermantes). Toujours appender les overlays + `</body></html>` à la fin du fichier source.
- **`lockScroll` = overflow:hidden uniquement** : `position:fixed` sur body casse le scroll mobile iOS/Android. Décision actée.
- **Overlays : style.display flex/none** (PAS classList.add/remove('active')) pour les overlays injectés dynamiquement — classList ne fonctionnait pas car pas de règle CSS `.active`.

### Conseils hebdomadaires
- **Colonnes `*_json`** : `liste_courses_json`, `recettes_json` et `conseils_json` existent. Le piège réel n'est pas la lecture mais l'écriture — voir la règle 9 et §7.
- **Guard localStorage** (pas sessionStorage) : `sessionStorage` se vide à chaque reload → toujours utiliser `localStorage` pour le guard "conseils frais cette semaine".
- **`ouvrirListeCourses` et `ouvrirRecettes`** n'appellent PLUS `conseilsGenererEtSauvegarder` — affichent un message simple si pas de données en cache.
- **Popup conseils ne lockScroll pas** : le popup est une bottom sheet légère, lockScroll gelait toute la page.

### Admin
- **Calcul stocks par ingrédient** : `plans_repas → recettes (match par nom) → recettes_ingredients → besoins en kg`. Ne PAS comparer `plat_nom` avec `ingredient_nom` directement (jamais identiques).
- **Macros auto dans le formulaire plat** : readonly, calculées depuis `ingredients_base` (colonnes `*_per_100g`), fond vert quand calculées auto.
- **Inline onclick interdit** : `onclick="fn(''+var+'')"`  cause `Unexpected string`. Toujours utiliser `data-*` + `addEventListener`.
- **`window._factureProduitsCache`** : les données facture sont stockées dans un array global avec `data-idx` plutôt qu'en JSON dans `data-produit` (causait `Unexpected string`).

### Login
- **login.html** : page standalone pour accès direct sans Wix. Encode user_id en hex → même format que le token Wix.
- **Google OAuth** : nécessite configuration dans Supabase (Site URL + Redirect URLs) ET dans Google Console (Authorized redirect URIs = `https://hrsvcelmwdlcswwagxfa.supabase.co/auth/v1/callback`).

### Thème sombre (août 2026)
- **`assets/theme.js` dans le `<head>`, en synchrone** — pas dans `core.js`.
  Une seule raison, mais elle suffit : `core.js` est en fin de `<body>`, donc
  le thème s'appliquerait après le premier rendu et chaque changement d'écran
  ferait un éclair blanc.
- **Un interrupteur, trois états.** Pablo a demandé « un switch », et un
  segmenté Clair/Sombre/Auto aurait été plus bavard que le réglage ne le
  mérite. L'état `auto` reste donc l'état *par défaut*, invisible et non
  sélectionnable : l'interrupteur montre ce qui est à l'écran, le premier
  geste fige. Personne n'a à choisir « auto », c'est déjà le cas.
- **Préférence en `localStorage`, jamais en base** : un thème est un réglage
  d'appareil (voir §3).
- **`--surface-ink` séparé de `--ink`/`--black`** dans `suivi.html`,
  `login.html`, `onboarding.html`, `questionnaire-alim.html` et `offre.html` :
  fond sombre d'un côté, couleur de texte de l'autre. Voir §5 pour le
  pourquoi — c'est la décision structurante de tout ce chantier.
- **`narration.html` reste hors du thème** (voir §5, [narration]).
- **`admin.html` et l'ancien `index.html` restent clairs** : ils vivent dans
  un navigateur de bureau, pas dans l'app.

---


### [narration] Décisions du module parcours
- **Un seul moteur pour les explications** : tout ce qui est texte/annonce/transition passe par le moteur kinetic (`#klayer`), pas par le rendu beat classique — évite les conflits de double rendu qui causaient des chevauchements.
- **DA N&B uniforme** : seuls les jeux/cuisine/défis passent en thème sombre ; le reste est blanc pur. Décision actée (voir §5).
- **Bouton d'action hors du plan animé** : placé dans une barre fixe en bas (`#k_cta`). Raison : quand il était dans le plan, l'animation de sortie l'emportait et il « disparaissait » avant le clic.
- **Auto-avance entre frames, pause sur la frame à bouton** : les frames intermédiaires d'une cinématique s'enchaînent seules ; seule la frame qui porte un bouton attend le clic — et **son texte/illustration reste figé net jusqu'au clic** (voir bug « settled » ci-dessous).
- **Séquence d'une scène** : entrée → **figée au point net (settled)** → apparition du bouton → au clic, sortie animée → scène suivante. Depuis juillet 2026, **aucun texte n'utilise plus d'entrée/sortie à base de flou** (voir bibliothèque « motion Apple » en §3) — demande explicite de Pablo, jugé pas assez "clean". Le flou reste disponible en CSS pour un usage manuel ponctuel (illustrations SVG uniquement, ex. `through` sur `svg:'cut'`), jamais sur du texte.
- **Transitions de mode = une seule scène de ~3 s** (illustration SVG liée au jeu + titre animé), pas d'enchaînement multi-plans.
- **Images détourées via `rembg`** pour le jeu de la jauge, posées sur panneau blanc ; jauge par `clip-path` sur une copie couleur superposée pixel-perfect à la base grise.
- **Ordre du parcours = décidé au fil de l'eau par Pablo**, pas figé par la structure initiale : ex. les 2 beats "Tier list" (protéines/glucides) ont été déplacés juste après le premier mini-jeu de tri (`gameTri`), sur sa demande, pour renforcer l'idée "toutes les sources ne se valent pas" tout de suite après le premier jeu de classification. Le thème (`univFor`) et le mode (`k_modeOf`) sont dérivés du `type` du beat, pas de sa position dans `STORY[]` — réordonner des beats de même famille (ex. plusieurs `gameXxx`) est donc sûr sans casser le thème.
- **Validation systématique** : extraire le `<script>` et lancer `node --check` avant toute livraison (le fichier est trop gros pour être relu à l'œil).

## 7. Pièges & bugs récurrents

### `sbFetch` non async
**Problème** : `function sbFetch(path){var r=await fetch...}` sans `async` → retourne une Promise non résolue → `result = []` partout.
**Solution** : `async function sbFetch(path){...}`. Vérifier avec `node --check` avant livraison.

### Double async
**Problème** : chaque session qui corrige sbFetch ajoute `async` même s'il y en a déjà un → `async async function sbFetch` → SyntaxError.
**Solution** : `re.sub(r'async\s+async\s+function', 'async function', content)` avant livraison.

### ✅ « Colonnes inexistantes dans profil_conseils » — c'était faux (corrigé juillet 2026)
Ce document a longtemps affirmé que `liste_courses_json` et `recettes_json` n'existaient pas et faisaient échouer les SELECT en 400. **Vérification faite en base : les trois colonnes `*_json` existent** (`select=` sur chacune renvoie 200).

**Le vrai problème était à l'écriture** : `api/save-conseils.js` déstructurait une liste figée de champs et ignorait tout le reste. Les recettes et la liste de courses générées par `suivi.html` étaient donc silencieusement perdues, et `conseils_json` restait `null` — ce qui rendait inopérant le cache hebdo pourtant déjà présent en lecture dans `assets/reco.js`.

**Corrigé** : `save-conseils.js` construit maintenant sa ligne à partir des seuls champs transmis. Effet de bord bénéfique — un appel partiel n'écrase plus le reste de la ligne avec des `null` (l'upsert `merge-duplicates` le faisait potentiellement, ce qui pouvait effacer les conseils juste écrits).

### `conseils_json` est une colonne **texte**, pas jsonb
PostgREST la renvoie en `string`. Toujours `JSON.stringify` à l'écriture, et reparser à la lecture — `reco.js:lireCache()` tolère les deux cas.

### Overlays manquants (fichier tronqué)
**Problème** : le fichier uploadé par Pablo n'a pas de `</body>` ni `</html>` → tous les overlays injectés précédemment disparaissent.
**Solution** : toujours travailler depuis le fichier source uploadé, vérifier `'</body>' in content`, appender les overlays + balises fermantes si absents.

### lockScroll bloque le scroll mobile
**Problème** : `position:fixed` sur body + `top: -scrollY` → page gelée sur iOS/Android.
**Solution** : `body.style.overflow = 'hidden'` uniquement, sans position:fixed.

### touch-action:none bloque les clics
**Problème** : `touch-action: none` sur les overlays interceptait tous les events touch y compris les clics sur les boutons.
**Solution** : supprimer `touch-action: none` sur le fond des overlays.

### classList.add('active') ne fonctionne pas sur overlays injectés
**Problème** : les overlays injectés dynamiquement n'ont pas de règle CSS `.active` → classList.add ne les rend pas visibles.
**Solution** : `el.style.display = 'flex'` / `el.style.display = 'none'` directement.

### forEach addEventListener avec éléments null
**Problème** : `['ovProchainRepas','ovListeCourses','ovRecettes'].forEach(id => document.getElementById(id).addEventListener(...))` → TypeError si l'élément n'existe pas encore.
**Solution** : `var el = document.getElementById(id); if (el) el.addEventListener(...)`.

### Inline onclick avec quotes
**Problème** : `onclick="fn(''+var+'')"` dans des strings JS → `Unexpected string` (quotes non échappées).
**Solution** : utiliser `data-*` + `addEventListener` systématiquement.

### masterPage.js — $w('#html3').onMessage sur toutes les pages
**Problème** : `onMessage` n'existe que sur les pages avec un élément `#html3`. Sur les autres pages → `TypeError: $w(...).onMessage is not a function` → tout le `$w.onReady` crashe → pas de token → pas de redirection.
**Solution** : `const hasHtml3 = typeof $w('#html3').onMessage === 'function'` avant d'appeler.

### Cache Vercel/navigateur — ✅ cause trouvée (août 2026)
**Problème** : ancienne version servie malgré un nouveau déploiement.
**Cause réelle, longtemps invisible** : les headers `no-cache` existaient bien… dans un fichier
nommé **`vercel`**, sans extension, que Vercel ne lit pas. `vercel.json` ne les a **jamais**
portés (vérifié sur tout l'historique git). La parade n° 2 ci-dessous masquait le symptôme sur
les pages Wix, d'où la persistance du bug ailleurs. Corrigé : headers rapatriés dans
`vercel.json`, fichier orphelin supprimé.
**Solution** :
1. `vercel.json` avec headers `Cache-Control: no-cache` sur les `.html` — **c'est fait**,
   et ne jamais les remettre dans un fichier au nom approchant
2. `masterPage.js` : `?v=Date.now()` sur toutes les URLs
3. En dernier recours : vider le cache navigateur (Cmd+Shift+Suppr sur Mac/Chrome)

### sessionStorage vs localStorage pour le guard conseils
**Problème** : `sessionStorage` se vide à chaque rechargement → popup s'affiche à chaque reload même si conseils frais.
**Solution** : utiliser `localStorage.setItem('natty_conseils_semaine_' + USER_ID, lundi)` — persiste entre rechargements jusqu'à la semaine suivante.

### postMessage Wix
**Problème** : `$w('#html3').onMessage is not a function` sur iFrames externes.
**Solution** : passer TOUTES les données en URL params. Ne plus jamais utiliser postMessage pour `#html3`.

### Supabase RLS 401
**Problème** : INSERT retourne `401 Unauthorized`.
**Solution** : `ALTER TABLE table DISABLE ROW LEVEL SECURITY` pour les tables admin/back-office.

### Supabase SQL Editor — syntaxe
**Problème** : erreur `42601` avec commentaires `--` dans les requêtes.
**Solution** : exécuter chaque requête séparément, sans commentaires.

### [narration] Fichier vidé / tronqué par script
**Problème** : un script Python qui plante peut vider ou tronquer `narration.html` ; les uploads de Pablo sont aussi souvent tronqués.
**Solution** : backup avant toute passe de script ; vérifier la présence des balises fermantes ; `node --check` après chaque édition.

### [narration] Texte/illustration qui disparaît avant le clic (bug « settled »)
**Problème** : une classe `settled` (ou une animation de « respiration ») ajoutée en fin d'entrée **écrasait l'état final** de l'animation d'entrée (`forwards`), faisant revenir l'opacité ou le flou de départ → le texte/illustration disparaissait ou restait flou pile quand le bouton apparaissait.
**Solution** : `#klayer .plan.settled{opacity:1!important;filter:none!important;letter-spacing:normal!important;transform:none!important}` et **ne pas** couper l'animation d'entrée (`animation:none` réintroduit le bug). La scène doit rester **figée nette** jusqu'au clic.

### [narration] Animations de sortie absentes → plans qui se chevauchent
**Problème** : les classes `.out-*` n'avaient jamais été portées → le plan précédent restait affiché sous le nouveau (empilement, chevauchement).
**Solution** : définir les keyframes de sortie (`k_xUp`, `k_xShrink`, `k_xThrough`, …, avec flou), les sceller sous `#klayer .plan.out-*`, et retirer le plan après ~650 ms.

### [narration] Bouton kinetic invisible / transparent
**Problème** : doublons de règles `.btn` + une animation d'entrée qui laissait `opacity:0` si interrompue.
**Solution** : bouton dans la barre fixe `#k_cta`, `opacity:1`, couleur pilotée par le thème (`color:var(--bg);background:var(--ink)` → lisible en clair comme en sombre).

### [narration] Surlignage partiel / mots collés
**Problème** : `hl/hlY/hlO` en `inline` ne couvraient qu'une partie du mot ; letter-spacing très négatif collait les mots/lignes.
**Solution** : surlignages en `inline-block` (fond pleine hauteur), letter-spacing et line-height relâchés, `unblur` finit en `letter-spacing:normal`.

### [narration] Jeu de la jauge : sujet mal calé / invisible
**Problème** : sujet en niveaux de gris quasi invisible sur fond sombre, et copie couleur débordant du panneau (deux images mal alignées).
**Solution** : panneau **blanc** dédié ; base et copie **strictement même taille** (`height` fixe, `width:auto`) ; révélation par `clip-path` sur la copie ; plus de conteneur de découpe séparé.

### [narration] Décalage vertical 84px après un beat classique (flashcard) — ✅ corrigé
**Problème** : au clic sur le bouton "Suivant" (`.cta`) d'un beat classique (flashcard, quiz...), le focus natif du bouton cliqué déclenchait un scroll interne (`document.body.scrollTop` passait à 84) — `overflow:hidden` sur `html,body` masque la scrollbar mais n'empêche pas ce scroll programmatique. Conséquence : le header (flèche retour, barre de progression) se retrouvait caché au-dessus de l'écran, et `.map-screen` (censé être entièrement hors-écran via `transform:translateY(100%)` quand fermé) laissait dépasser ~84px de son en-tête "Toutes les épreuves ✕" en bas de l'écran, sur tous les beats classiques suivants.
**Solution** : `document.body.scrollTop=0` au tout début de `go()` (dispatch central de chaque transition de beat, classique et kinetic) — neutralise le scroll parasite avant chaque rendu.
**Détection** : repéré en testant l'app directement dans un navigateur (pas visible à la simple lecture du code — nécessite d'observer `document.body.scrollTop` en conditions réelles après un clic).

### [narration] Retour/carte inaccessibles pendant les scènes kinetic — ✅ corrigé
**Problème** : `#klayer` (z-index 9999, plein écran) recouvrait `.top` (z-index 30, contient les boutons retour ← et carte 🗺️) sur **toute scène kinetic** — la majorité du parcours. Les clics sur cette zone étaient interceptés par `#klayer .k-dots` (points de progression, plein largeur) ou `.plan` (le contenu de la scène), jamais transmis aux vrais boutons. Confirmé en testant dans le navigateur (`document.elementFromPoint` sur les coordonnées du bouton retournait `k_dotsEl`/`.plan`, pas le bouton).
**Solution** : `.top` passe à `z-index:10000` (au-dessus de `#klayer`). `#klayer .k-dots` reçoit aussi `pointer-events:none` (purement décoratif, aucun handler dessus).

### [narration] Carte invisible quand ouverte pendant une scène kinetic — ✅ corrigé
**Problème** : `openMap()` fonctionnait (classe `.on` ajoutée, `mapScreen.classList.contains('on')` devenait `true`) mais `.map-screen` (z-index 50) restait **visuellement cachée derrière `#klayer`** (z-index 9999) si une scène kinetic était active au moment du clic sur 🗺️.
**Solution** : `.map-screen` passe à `z-index:10001` (au-dessus de `.top` et de `#klayer`).

### [narration] Saut vers un mini-jeu/défi depuis la carte : ancienne scène kinetic bloquée à l'écran — ✅ corrigé (le plus grave des 3)
**Problème** : le clic sur un nœud de la carte (`.mdot[data-goto]`) appelait `render(b,pair)` **directement**, sans jamais masquer `#klayer`. Si on avait ouvert la carte pendant une scène kinetic, celle-ci restait `.on` (affichée, z-index 9999) et cachait **entièrement** le beat cible fraîchement rendu en dessous — y compris les défis/mini-jeux, rendant la fonction "sauter à n'importe quelle épreuve" de la carte essentiellement inutilisable dans ce cas. Confirmé en sautant vers un beat `defi` : `idx` changeait bien, le contenu se rendait correctement dans le DOM, mais rien n'était visible à l'écran.
**Solution** : le handler de clic sur les nœuds de la carte réinitialise `#klayer` (retire `.on`, vide `k_stage`/`k_cta`, annule `k_timer`) avant de fixer `idx=target` et d'appeler **`go()`** (au lieu de `render()` direct) — `go()` gère correctement le dispatch classique/kinetic et le changement de thème (`applyUnivers`) quelle que soit la provenance du saut.

### [narration] Jeu "Tier list" : les items ne se plaçaient pas de manière fiable — ✅ corrigé
**Problème confirmé par Pablo** (une observation précédente notée "non confirmée, probable artefact de test" dans cette même section était en fait le vrai bug) : `bindDrag()` écoutait `pointermove`/`pointerup` directement sur l'item glissé (`it`), en comptant sur `it.setPointerCapture(ev.pointerId)` pour continuer à recevoir ces événements même quand le doigt quitte la zone de l'item. Si la capture échoue ou se comporte différemment selon le navigateur/appareil, `pointerup` ne se déclenche jamais sur `it` : le ghost (clone flottant qui suit le doigt) reste bloqué à l'écran et l'objet n'est jamais déposé dans un tier.
**Solution** : les listeners `pointermove`/`pointerup`/`pointercancel` sont attachés à `document` (filtrés par `pointerId`) dès le `pointerdown`, puis retirés proprement à la fin du geste — ne dépend plus de `setPointerCapture`. Testé avec de vrais `PointerEvent` simulés (down → move ×2 → up) : les 6 aliments se placent correctement, aucun ghost résiduel, écran de correction 6/6 fonctionnel.
**Piège méthodologique découvert en creusant** : `mcp__Claude_Browser__navigate` sans `force:true` peut ne pas recharger réellement la page si seule la query string change — l'état JS (y compris des closures comme `placed` dans `renderTier`) peut alors persister d'un "faux rechargement" à l'autre, produisant des résultats de test trompeurs. Toujours passer `force:true` pour un état frais garanti lors de tests répétés sur `narration.html`.

### Navigation `accueil.html` → `suivi.html` au lieu d'`index.html` — ✅ corrigé (impact réel incertain)
**Problème** : `accueil.html` redirigeait vers l'ancienne version du dashboard (`suivi.html`, avec son propre login Supabase Auth embarqué) au lieu d'`index.html`.
**Solution appliquée** : les 2 occurrences dans `naviguer()` remplacées par `index.html`.
**Nuance découverte après coup** : Pablo confirme que `accueil.html` **n'est pas la vraie page d'accueil de l'app** (celle-ci vit sur Wix, hors repo) — donc ce bug avait potentiellement un impact réel très faible ou nul en prod. Le fix reste appliqué (inoffensif, cohérent avec le reste de l'app), mais ne pas re-prioriser de travail sur `accueil.html` sans clarifier d'abord son usage réel avec Pablo.

### `api/progression.js` — doublon HTML déployé comme fonction serverless — ✅ résolu (fichier supprimé)
**Problème** : `api/progression.js` était un copier-coller intégral de `progression.html` (contenu identique, hash MD5 identique) avec l'extension `.js`. Si Vercel tentait de le construire comme fonction serverless, le fichier commençait par `<!DOCTYPE html>` et non par `export default`/`module.exports` → échec probable du build/exécution de cette route.
**Solution appliquée** : fichier supprimé. `progression.html` lui-même a ensuite été supprimé aussi (voir ci-dessous), donc ce problème est définitivement clos.

### Endpoints manquants appelés par `progression.html` — ✅ résolu (page et endpoints supprimés)
**Problème** : `chargerSuggestions()` et `chargerAnalyse()` appelaient `POST /api/suggestions-macros` et `POST /api/analyse-nutrition`, qui n'existaient nulle part dans `api/`. Échec 404 systématique, masqué silencieusement par des fallbacks statiques.
**Solution initiale** (devenue obsolète) : les deux endpoints avaient été créés sur le pattern de `api/claude.js`. **Solution finale** : `progression.html` a été remplacée par `narration.html` dans l'usage réel (décision Pablo, 2026-07-26) — la page et les deux endpoints ont été supprimés plutôt que maintenus.

### Webhook Stripe sans vérification de signature
**Problème** : `api/webhook.js` traite `await req.json()` sans jamais vérifier le header `stripe-signature` ni utiliser `STRIPE_WEBHOOK_SECRET`. N'importe qui connaissant l'URL peut POSTer un faux event `checkout.session.completed` avec un `user_id` arbitraire et activer un abonnement gratuit.
**Solution** : implémenter `stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET)` et rejeter (400) toute requête dont la signature ne correspond pas. **Priorité sécurité avant toute mise en prod réelle** (voir aussi §8).

### Thème sombre : un `:root` coupé en deux, et deux halos — ✅ corrigés
Trois défauts trouvés en **regardant l'écran**, aucun détectable par lecture
ni par `node --check`. Ils sont ici parce qu'ils se reproduiront à la
prochaine page qu'on thémera.

1. ⚠️ **`suivi.html` a DEUX blocs `:root`**, séparés de 850 lignes. En
   insérant le bloc sombre au milieu du second, tout ce qui le suivait —
   `--metal-black`, `--sh-metal` — s'est retrouvé **défini uniquement en mode
   sombre**. Résultat : en mode **clair**, les cartes Calories et Objectif
   perdaient leur fond noir et affichaient du blanc sur gris perle. Le mode
   qu'on ne venait pas de toucher. Avant d'insérer un bloc de variables dans
   un fichier de 5 000 lignes : `grep -c ':root'`.
2. ⚠️ **Les ombres neumorphiques ne sont pas toutes dans des variables.**
   `--sh-out` (`suivi.html`) et une quarantaine de `rgba(255,255,255,.88)`
   écrits en dur dans `offre.html` ont continué à peindre un reflet blanc sur
   fond noir : un **halo**, comme si les cartes étaient rétroéclairées.
   Dans `offre.html` les valeurs sont conservées **une par opacité**
   (`--relief-88`, `--creux-42`…) plutôt que normalisées : normaliser les
   alphas aurait retouché un écran clair qui fonctionnait.
3. ⚠️ **Un `color:#fff` n'est pas toujours à remplacer.** Sur `var(--ink)` il
   faut `var(--on-ink)` — mais sur une photo, sur du vert, ou sur une carte
   volontairement noire dans les deux thèmes, il doit **rester**. C'est ce qui
   interdit un simple rechercher-remplacer : il faut lire le fond de chaque
   règle.

**Comment vérifier une page sans la relire** : en thème sombre, balayer le DOM
et remonter tout bloc de plus de 40×20 px dont le `backgroundColor` calculé a
une luminance > 0,8 et qui ne porte pas d'image. Ce qui passe par une variable
a déjà basculé ; ce qui ressort est écrit en dur. Sur les six écrans de la nav
il ne reste ainsi que des boutons principaux **volontairement** inversés.

### 🔴 `created_at` est en UTC et arrive SANS décalage — `Natty.quand()`
Corrigé le 2026-09-22. `meals.created_at` est un `timestamp WITHOUT time zone`,
Postgres y range l'heure **UTC**, et PostgREST la rend **nue** :
`"2026-09-22T16:12:03.801"`. Or `new Date()` parse une date-heure sans décalage
comme une heure **locale** — c'est la spec, pas une bizarrerie de moteur. Toute
l'app lisait donc ses repas deux heures trop tôt l'été.

Ce n'est pas un défaut d'affichage, c'est le **créneau** qui se trompe. Relevé
sur les 190 repas en base : **23 déjeuners** enregistrés à 12 h à Paris (10 h
UTC) tombaient dans la tranche du MATIN. Conséquences mesurées : le `+`
repartait d'une cible de petit déjeuner à midi, le guide du jour cochait la
mauvaise étape, `planning.js` plaçait la mauvaise case, et le fil de la journée
du bilan décalait chaque repas.

**Parade** : `Natty.quand(v)` (`assets/core.js`). Une chaîne qui porte déjà son
décalage (`Z`, `+02:00`) est rendue intacte — les colonnes `timestamptz` de la
base sont justes. La colonne étant homogène, il n'y a **rien à migrer**.

> ⚠️ C'est le pendant exact de `Natty.jour()` : là il fallait cesser de
> convertir en UTC, ici il faut cesser d'oublier que c'en est déjà.
> ⚠️ Vérifier avant d'ajouter un calcul d'heure : `grep -n "new Date(.*created_at"`
> rend encore des résultats dans `suivi.html`, `index.html`, `chat.html` et
> `coaching.html`. Ils n'affichent ou ne trient que des dates, donc l'écart n'y
> est pas visible — mais le premier qui raisonnera sur l'HEURE devra passer par
> `Natty.quand()`.

### 🔴 `titre()` du bilan ne surligne QU'UN MOT, et il ne le dit pas
Le marqueur `*mot*` de `titre()` (`assets/bilan.js`) est cherché **après** un
découpage sur les espaces : `*petit déjeuner*` n'est donc jamais reconnu et
s'affiche **avec ses astérisques**. Vu à l'écran deux fois le même jour
(2026-09-22) — dans la scène de rééquilibrage du bilan, puis dans
`assets/permissions.js`.

⚠️ **Ce n'est pas un défaut à corriger dans `bilan.js`** : c'est ce découpage par
mot qui porte le délai d'animation mot à mot, l'essentiel de la cinématique. La
contrainte est donc voulue, et désormais écrite dans le code. Tout titre
construit depuis une donnée doit surligner un mot **dont on sait qu'il en est
un** (les `court` de `NattyCreneaux.CANON`), ou ne rien surligner.
`assets/permissions.js`, qui n'a pas d'animation par mot, découpe lui sur le
MOTIF et accepte plusieurs mots.

### 🔴 Les classes courtes d'un module injecté héritent du style de la page
Trouvé en mesurant, le 2026-09-22, sur `assets/macro-guide.js`. Un module qui
s'invite sur `suivi.html` avec des classes comme `.hero`, `.col` ou `.dots`
reçoit les règles de la page : `.hero{border-radius:28px;padding:26px 22px;
background:var(--metal-black)}` — la carte noire des calories — posait un grand
bandeau sombre derrière l'illustration du titre, et `.dots{font-size:16px;
letter-spacing:1px}` cassait les points du carrousel.

⚠️ **Le pare-feu de `bilan.js` (`#id *{margin:0;padding:0;border:0}`) NE SUFFIT
PAS** : il ne couvre ni `background`, ni `border-radius`, ni `box-shadow`. Seul
un **préfixe** met à l'abri — `nmg-` pour le guide de macro, `np-` pour les
permissions — et il faut le tenir sur toute nouvelle classe.
Relevé des collisions connues sur les écrans porteurs : `suivi.html` définit
`.hero` et `.dots` ; `repas.html` `.v` et `.em` ; `social.html` `.st`, `.n`,
`.v`. La liste n'est pas figée : préfixer est plus sûr que la relire.

### ⚠️ Une animation d'entrée EN VOL se mesure comme un débordement
Payé le 2026-09-22 : j'ai lu 409 px de contenu pour 375 de large dans le guide
de macro, conclu à un débordement horizontal, et déplacé un rembourrage pour
rien. C'était l'animation d'entrée (`ncEavIn` de `cine.js`, un
`translateX(34px)`) mesurée sur un volet qui **ne peint pas** : l'animation y
reste « running » avec une horloge à 0, donc l'élément est mesuré à son état de
DÉPART. Remesuré après coup : 375 = 375.

**Parade** : forcer la fin des animations avant toute mesure de géométrie —
`el.getAnimations().forEach(a => a.finish())` sur le sous-arbre, puis mesurer.
C'est le pendant du piège déjà connu (« un banc qui ne peint pas gèle les
animations ») : là on lisait l'état de départ d'une opacité, ici d'une position.

### Colonnes fantômes de `onboarding` (`42703`)
**Problème** : demander `nb_repas`, `proteines`, `glucides`, `lipides`, `calories`, `freins`,
`repas_sautes` ou `temps_cuisine` dans un `select` sur `onboarding` renvoie
`42703 column onboarding.X does not exist`. PostgREST rejette **toute la requête** : on ne perd
pas juste la colonne, on perd la ligne entière — donc les objectifs retombent silencieusement
sur les valeurs par défaut. Rencontré en écrivant `assets/ajout.js` (les anneaux affichaient
2000 kcal/jour au lieu du vrai TDEE de 3494).
**Solution** : ne demander à `onboarding` que `poids`/`tdee` et refaire le calcul des macros
côté client (`calcMacros()`), et lire le nombre de repas par jour dans
`questionnaire_alim.nb_repas` — qui est un **libellé** (`1_2`, `3`, `3_collations`,
`grignotage`), pas un entier : `parseInt("1_2")` vaut 1, d'où un « 1 repas / jour » faux.
Tableau des colonnes réelles en §4.

### Boucle de connexion : un refus de POLICY pris pour une session morte — ✅ corrigé
**Problème** (constaté par Pablo le 2026-08-04, juste après l'activation des RLS) : on se
connecte, on appuie sur « Suivi », on retombe sur l'écran de connexion, indéfiniment. Les
journaux GoTrue le disaient sans ambiguïté — **cinq connexions réussies en treize minutes**
depuis la même adresse, entrecoupées de « 400: Refresh token is not valid ».
**Deux confusions en série**, toutes deux inoffensives tant que la RLS dormait :
1. `appel()` (`assets/core.js`) traitait **tout** 401/403 de PostgREST comme un jeton
   révoqué. Or PostgREST répond aussi 401/403 quand c'est la **policy** qui refuse
   (`42501`) : le jeton est bon, c'est l'écriture qui n'est pas permise, et renouveler n'y
   change rien. Depuis les RLS, ce cas est devenu le cas courant.
2. `rafraichirSession()` appelait `deconnecter()` dès qu'un renouvellement était refusé. Un
   `refresh_token` est **à usage unique** : deux écrans qui le dépensent en même temps
   suffisent à le faire refuser, alors que l'`access_token` en poche vaut encore une heure.
**Solution** : ne renouveler que sur `PGRST301`/`PGRST303`/`JWT` et jamais sur `42501` ; et
ne déconnecter que si le jeton courant est **réellement** périmé (`perime()`, sans la marge
de 60 s d'`expireBientot()`).
**Vérifié en A/B**, même session factice et même page : ancienne version → `menu.html`
finit sur `login.html` ; nouvelle → `menu.html` ouvre le suivi et la session tient. Refait
sur la prod après déploiement.
> ⚠️ Leçon transposable : **un `catch` qui déconnecte est un piège**. Tant que la RLS était
> désactivée, aucune requête ne revenait en 403, donc ce chemin n'avait jamais été
> emprunté. Toute la classe « erreur serveur → on suppose que la session est morte » est à
> relire avant d'activer une sécurité côté base.

### « Les conseils ne se génèrent jamais » — trois défauts empilés, tous mesurés — ✅ corrigés
Constaté par Pablo le 2026-08-04 : dans l'app, les conseils tournent indéfiniment
(« Chargement des conseils… » qui ne devient jamais rien) et l'écran Repas répond « Échec —
vérifiez votre connexion » avec une connexion parfaitement valide. Trois causes distinctes, dont
aucune n'était une panne de réseau :

1. **`suivi.html` exigeait `assets/reco.js`… sans jamais le charger.** La page ne chargeait que
   `core.js`, et `conseilsGenererEtSauvegarder()` commençait par
   `if (!window.NattyReco) throw new Error('assets/reco.js requis')`. La génération levait donc
   **avant le moindre appel**, depuis chaque bouton, à chaque fois. C'était structurellement
   impossible depuis le refactor qui avait déplacé le prompt dans reco.js.
   > Leçon : une dépendance vérifiée à l'exécution (`if (!window.X) throw`) ne prouve rien tant
   > que personne ne vérifie la balise `<script>`. Le message d'erreur était juste, et invisible.
2. **Plafond de jetons trop bas → JSON tronqué → « aucune recette ».** `recommander()` demandait
   `1300 × nb + 800` jetons, soit 3400 pour deux recettes détaillées. Mesuré : la réponse est
   coupée en pleine étape, `extraireJson()` renvoie null, `recommander()` renvoie `[]`, et le seul
   mot qui parvient à l'utilisateur est « Échec — vérifiez votre connexion ». Il faut **8000**
   jetons (vérifié : JSON complet, 12 511 caractères, 2 recettes de 10 étapes).
   > Leçon : une troncature par `max_tokens` ne ressemble PAS à une erreur d'API — elle ressemble
   > à une réponse vide. Toujours faire dire au message d'erreur la longueur reçue.
3. **Un garde qui sortait sans rien afficher.** `fetchProfilConseils()` faisait
   `if (sessionStorage.getItem('natty_conseils_ok_…')) return;` — sans peindre. Le
   « Chargement des conseils… » écrit **en dur dans le HTML** de l'overlay restait alors à l'écran
   pour toujours. Un garde doit empêcher un travail inutile, jamais laisser un écran à moitié peint.

**Corrigé** en déplaçant la génération côté serveur (voir §3, `api/_generation.js` et
`assets/generation.js`) : la page déclenche, regarde et affiche ; elle ne génère plus. Et parce
que la réponse complète demande **~71 s**, elle ne pouvait de toute façon pas vivre dans une page
— ni survivre au changement d'écran, ni au délai réseau d'une WebView.

### Analyse critique d'un plat : générée une fois, figée ensuite — ✅ vérifié
`ouvrirAnalysePlat()` (suivi.html) lit d'abord un cache à deux étages — `localStorage`, puis la
colonne `meals.analyse_json` si elle existe — et n'appelle Claude que s'il est vide.
`peindreAnalysePlat()` est un rendu pur, utilisé aussi bien à la première génération qu'aux
ouvertures suivantes : l'affichage est donc strictement le même dans les deux cas.
**Vérifié en navigateur** : première ouverture = 1 appel à `/api/claude` ; fermeture puis
réouverture du même plat = **toujours 1 appel**, texte identique, et ce même avec la colonne
absente (repli local).
🔄 `natty_analyse_plat.sql` (une ligne) reste à exécuter pour que l'analyse suive l'utilisateur
d'un appareil à l'autre. Sans elle, tout marche, mais en local.

### Realtime WebSocket manuel (protocole obsolète ?)
**Problème** : `chat.html`, `challenges.html` et `suivi.html` ouvrent chacun un `WebSocket` manuel vers `wss://.../realtime/v1/websocket` avec un `phx_join` minimal (`{topic:'realtime:public:<table>', payload:{}}`), sans `config.postgres_changes` — c'est le protocole Supabase Realtime **pré-`postgres_changes`**, potentiellement incompatible avec une instance Supabase récente (qui exige ce champ de config pour router les événements).
**Solution** : à tester en conditions réelles (envoyer un message/défi et vérifier la réception live) ; si cassé, migrer vers le client `supabase-js` (`.channel().on('postgres_changes', ...)`) plutôt que le protocole WebSocket brut.

### ⚠️ Un banc qui ne PEINT pas gèle les animations — et fait conclure à un bug
Trouvé en développant `assets/journee.js` (août 2026), après **deux fausses pistes**. Quand la
page du banc n'est pas rendue (onglet en arrière-plan, aucune capture depuis un moment), le
navigateur **suspend les animations CSS et les transitions**. On mesure alors, deux secondes
après l'insertion, un `opacity: 0` sur un titre parfaitement correct, et une pastille qui n'a
pas bougé alors que son `left` cible a bien été écrit.
**La lecture au banc dit donc l'état de DÉPART, pas l'état final** — et elle ressemble trait
pour trait à « l'animation ne se déclenche pas ».
**Parade** : prendre une **capture d'écran d'abord** (elle force un rendu), et mesurer ensuite.
Deux captures successives permettent en plus de voir une transition à deux instants, ce qui est
le seul moyen de vérifier qu'un mouvement a bien lieu — c'est comme ça que le défilement de
l'arc de « Ma journée » a été constaté.
> À rapprocher de la règle 31 : `node --check` valide la syntaxe, pas le comportement visuel.
> Ici, même le navigateur ment si on ne le fait pas peindre.

### La clé la plus longue gagne — sauf pour un complément (`getNutri`, passe 0)
**Problème** (2026-08-13) : « Whey isolate chocolat » était compté comme du **chocolat**. Les
deux clés font un mot, et c'est alors la plus longue qui gagne (« chocolat », 8 lettres,
contre « whey », 4) : 164 kcal et 1,5 g de protéines pour une dose qui en apporte 24.
**Fausse solution, testée puis écartée** : « le premier mot du nom gagne » transforme
« Salade de poulet » en salade à 15 kcal. C'est spécifiquement le nom d'un complément qui est
dominant — il ne désigne jamais l'ingrédient secondaire d'un plat, seulement son parfum.
**Solution** : une passe 0 sur la liste `FORTS` avant les deux passes habituelles. Aucun des
256 libellés déjà en base ne contient un de ces mots, donc elle ne peut rien changer pour eux.
Vérifié en A/B sur 10 cas de non-régression (dont « Salade de poulet », « Pâte de campagne »,
« Riz au lait », « chocolat noir »).

### 🔴 UN PLEIN ÉCRAN REFERMÉ AVALAIT ENCORE LES TAPS — ✅ corrigé (2026-08-25)
Signalé par Pablo : « quelquefois il faut s'y reprendre à plusieurs fois pour ajouter un plat,
et surtout pour générer les conseils et planifier ». Ce n'était **pas** trois bugs, c'en était
un seul, et il était dans le CSS.

Tous les plein écran de l'app se referment en **retirant `.on`**, donc en fondu d'opacité, et
ne détachent leur nœud qu'à la **fin** du fondu (220 à 520 ms plus tard). Pendant ce temps
l'élément est `opacity:0` — invisible — mais toujours `position:fixed;inset:0` et
**parfaitement cliquable**. C'est la demi-seconde où l'on appuie et où il ne se passe rien.
**Mesuré en A/B dans le navigateur** : règle retirée → `opacity:0`, `pointer-events:auto`, et
`elementFromPoint` au centre de l'écran rend **`npchauffe`** ; règle en place → le tap passe.

Neuf écrans étaient concernés — `#nconf`, `#ngen`, `#ngenQ`, `#njour`, `#nplan`, `#nplf`,
`#nmat`, `#npchauffe`, `#nnotifInv`. **Un seul l'avait déjà : `#nbil`**, qui portait
`pointer-events:none` dès l'origine. Correctif : `'#xxx:not(.on){pointer-events:none}'`.
> ⚠️ **`#npchauffe` sort en AJOUTANT `.part`, pas en retirant `.on`** : le seul `:not(.on)` ne
> l'aurait jamais couvert — c'est-à-dire pas le cas qui compte, celui où l'on découvre l'étape 1
> de la recette. Sa règle est `'#npchauffe:not(.on),#npchauffe.part{pointer-events:none}'`.
> ⚠️ Toute nouvelle règle `#xxx.on{opacity:1}` doit venir avec la sienne — voir règle 41 (§9).

### 🔴 Trois gardes « un écran est-il déjà ouvert ? », donc trois qui divergent — ✅ corrigé
Même signalement, seconde cause. La planification (5 s), le guide du jour (6,5 s) et le bilan
du soir (9 s) s'invitent seuls après l'arrivée sur un écran, et **chacun tenait sa liste** des
plein écran devant lesquels se taire. Deux défauts en sont sortis :
- **Aucune des trois ne connaissait `#nmat` ni `#ngenQ`** — les questions du matériel et du
  garde-manger, posées par `NattyGeneration.lancer()` **AVANT** qu'il ne pose son marqueur.
  `enCours()` répondait donc « non » pendant tout ce temps, et un guide plein écran venait se
  poser par-dessus la question. Le tap partait dans le mauvais écran, la génération ne
  démarrait jamais, et il fallait recommencer.
- **Elles testaient `getElementById`, or la moitié de ces nœuds sont RÉUTILISÉS.**
  `#nattyAjout`, `#nvue`, `#nrCine`, `#ncmd`, `#nmcf` sont construits une fois et restent dans
  la page en `display:none` une fois refermés : dès le premier plat ajouté, les trois gardes se
  croyaient occupées **à vie** et plus rien ne se proposait de la journée. (`journee.js` avait
  déjà appris la leçon pour `#nrCine` — et pour lui seul.)

La liste vit désormais dans **`Natty.ecranOccupe()`** (`assets/core.js`), qui lit le **style
calculé** et non la présence. Un écran en train de s'effacer compte encore comme occupé.

### 🔴 `NattyPlanning.ouvrir()` pouvait rester coincé — ✅ corrigé (2026-08-25)
`ouvert = true` était posé, puis quatre `await` réseau s'enchaînaient **sans filet**. La moindre
exception laissait le drapeau levé ET `#nplan` monté sur sa scène d'attente : `ouvrir()` sortait
alors par son `if (ouvert) return` **à vie**, jusqu'au rechargement de la page. « Je clique sur
Planifier et il ne se passe rien », définitivement. Le corps est sous `try/catch`, qui referme.

### `/api/generer-conseils` n'avait aucun recours sur un 401 — ✅ corrigé (2026-08-25)
`Natty.appel()` sait renouveler la session quand PostgREST refuse un jeton (§7, le tri
`PGRST301` / `42501`). **Nos propres routes, elles, ne pouvaient que constater le refus** : un
jeton mort depuis une minute — l'app rouverte après une nuit, typiquement — sortait « Le serveur
a répondu 401 », et le seul remède connu de l'utilisateur était d'appuyer une seconde fois, ce
qui marchait puisque le renouvellement avait eu lieu entre-temps. `envoyer()` force désormais le
renouvellement (`Natty.jeton(true)`, nouveau paramètre) et rejoue **une** fois.

### Icône PWA cassée (`/icon-192.png` inexistant)
**Problème** : `manifest.json`, `suivi.html` et `onboarding.html` référencent `/icon-192.png`, fichier absent de la racine (seuls `icon-512.png` et les `natty-icon-*.png` existent).
**Solution** : soit ajouter un `icon-192.png` à la racine, soit faire pointer ces références vers `/natty-icon-192.png` (qui existe déjà).

---

### ⚠️ Une variable CSS inconnue n'échoue pas : elle emporte sa déclaration
Trouvé dans `admin.html` (2026-09-16) : `--bdr` était utilisée par plusieurs
`border-bottom:.5px solid var(--bdr)` et **définie nulle part**. Une `var()` non résolue rend
la déclaration **invalide**, et le navigateur la jette en silence — donc aucun séparateur,
nulle part, sans le moindre message. Même famille que `.prog-stat-val.green`, posée sur tous
les chiffres des moyennes et jamais définie.
**Parade** : avant d'écrire `var(--x)` dans une page, vérifier que `--x` est dans son `:root`.
Ces pages ont chacune leur jeu de jetons (§5) et ils ne se recouvrent pas — c'est précisément
ce qui a fait inventer `--nm-out` et `--text` dans une autre session.

### ⚠️ Lire une variable JS non déclarée LÈVE — elle ne vaut pas `undefined`
`appliquerFiltres()` d'`admin.html` lisait `currentAbonnFilter`, déclaré nulle part : chaque
frappe dans la recherche levait une `ReferenceError`, la liste ne se repeignait jamais, et
**rien à l'écran ne le disait**. C'est le pire des deux mondes : une fonctionnalité morte qui
a l'air présente. Même forme que le `sbFetch` d'`admin.html`, emprunté à `assets/core.js` que
cette page ne charge pas, et qui tuait trois panneaux de la fiche client (§3).
**Parade** : une fonction appelée depuis un gestionnaire d'événement ne se vérifie pas à la
lecture — l'exception meurt dans la console de l'utilisateur. Un banc qui EXTRAIT la fonction
du fichier et l'appelle avec ses vraies entrées la trouve en trois lignes.

## 8. État d'avancement

### ✅ La série du 22 septembre 2026 — six chantiers, tous livrés
Demandés en deux messages, faits dans l'ordre où ils se tiennent (le socle
d'abord, parce que deux d'entre eux en dépendaient).

| Chantier | État |
|---|---|
| Compteur cumulé sur la journée dans le `+` | ✅ §3, `assets/ajout.js` |
| Détection du type de repas (petit déj / déj / collation / dîner) | ✅ §3, `creneaux.js` + `ajout.js` |
| Répartition par repas dans le bilan, et proposition de rééquilibrage | ✅ §3, `assets/bilan.js` |
| Guide cinématique d'une macro (4 blocs → carrousel → aliments notés) | ✅ §3, `assets/macro-guide.js` |
| Social : dernières publications en tête, photos de profil visibles | ✅ §3 + §4 |
| Chaîne d'autorisations à la première ouverture | ✅ §3, `assets/permissions.js` |

**Deux défauts de base trouvés sous les pieds de ces demandes, et corrigés :**
- 🔴 `meals.created_at` lu avec deux heures d'écart (23 déjeuners sur 190
  classés en petits déjeuners) — voir §7 et §4 ;
- 🔴 `meals.meal_type` rempli d'un défaut `'déjeuner'` que personne n'écrivait,
  et que `social.js` affichait — voir §4.

**Six défauts trouvés au banc, aucun par `node --check` :** la collation à la
fois redistribuée et proposée ; les barres d'habitude jamais posées ; `titre()`
qui ne surligne qu'un mot ; `--b-acc` et `--b-piste` non déclarés ; les classes
courtes du guide de macro héritant du style de `suivi.html` ; le sucre blanc noté
« Très bien » comme source de glucides.

🔄 **Rien n'a été vu sur un téléphone ni avec une vraie session.** Tous les bancs
tournent contre des doublures de `Natty`, `NattyCreneaux`, `NattyDecouverte`,
`fetch` et de Capacitor. Trois choses ne se jugent que sur un iPhone :
- la **chaîne d'autorisations** — les dialogues système n'existent pas dans un
  navigateur, et c'est tout l'objet de l'écran ;
- la **prise de vue** du `+` : le viseur plein écran et le recadrage de la
  capture n'ont jamais été joués sur une vraie caméra ;
- le **rythme** des deux nouvelles cinématiques (bilan, guide de macro).

🔄 **Et un nouveau build est nécessaire** : `@capacitor/camera` est un plugin
natif, il ne s'ajoute pas à un binaire déjà signé (§11).

### ✅ PABLO A TESTÉ SUR IPHONE — 2026-08-13
Rapporté tel quel : « j'ai testé sur iPhone, tout est ok ». Cette section existe pour ne pas
avoir à corriger douze entrées une par une : **les mentions « 🔄 non vérifié sur téléphone »
qui suivent, et qui portent sur le RENDU et les GESTES, sont levées** — rythme des
cinématiques, zones sûres, glissements, `<select>` natif d'unité, thème et barre d'état,
caméra depuis la WebView, arc du guide du jour, visionneuse, bilan, planification.

⚠️ **Ce que ce test ne couvre PAS, et qu'il ne faut pas cocher au passage** — parce qu'aucun
de ces points ne peut fonctionner aujourd'hui, quel que soit le téléphone :
- le **push serveur** : un jeton APNs réel demande un build signé (le
  `CODE_SIGNING_ALLOWED=NO` du simulateur empêche d'embarquer l'entitlement), et `appareils`
  est encore vide — recompté le 2026-08-15. La clé Apple, elle, est donnée pour posée depuis
  cette date (§8, point 1) : ce n'est donc plus elle qui bloque, c'est le jeton ;
- le **retour de paiement Stripe** par deep link : joué en doublure seulement, jamais en vrai
  aller-retour Safari → app ;
- le **tap sur une notification** vers `narration.html` ;
- **Android**, jamais compilé — aucun JDK ni SDK sur la machine de développement ;
- tout ce qui exige une **vraie session en base** : les bancs de cette session tournaient
  contre des doublures de `fetch`, faute de mot de passe de compte.

### ✅ Fait (sessions suivi client / admin / conseils — sessions 10-11)

**Page suivi client (`index.html`)**
- Score nutritionnel ring SVG animé
- Macros du jour avec barres de progression
- Historique repas avec photos et scores
- Popup ajout repas (photo + ingrédients + Cloudinary)
- Conseils hebdomadaires IA (génération + sauvegarde + affichage)
- Popup "Générer mes conseils" avec guard localStorage semaine
- Overlay profil complet (score, macros, infos, conseils, courses, recettes)
- Overlay commande repas (3 étapes : date/créneau → menu → confirmation)
- Overlay liste de courses et recettes
- Token persisté dans localStorage
- Page login.html standalone (email/password/Google OAuth)
- CTA "Commencer le suivi" pour utilisateurs non connectés
- Scroll mobile fonctionnel (overflow:hidden)
- Tous les overlays présents dans le HTML

**Admin (`admin.html`)**
- Authentification 3 rôles (Admin/Chef/Logistique)
- Onglets : Clients, Repas à programmer, Menu, Commandes, Chef, Stocks, Équipe
- Saisie plats avec ingrédients et macros auto depuis `ingredients_base`
- Calcul stocks par ingrédient réel (via recettes)
- Import facture Metro avec `window._factureProduitsCache`
- Tous les inline onclick remplacés par data-* + addEventListener
- Syntax JS validée node --check

**Infrastructure**
- `vercel.json` fusionné : crons + headers no-cache
- `masterPage.js` : Vercel URLs + cache-buster + guard hasHtml3
- 18 produits Metro dans `ingredients_base` et `stocks_mp`
- Tables `recettes`, `recettes_ingredients`, `recettes_etapes` (RLS désactivé)
- `profil_conseils` (RLS désactivé)

### ✅ Corrections de statut (audit juillet 2026)
Ce document listait par erreur les éléments suivants comme "à faire" alors qu'ils sont **déjà implémentés** dans le repo actuel :
- `api/webhook.js` — **existe et fonctionne** (checkout.session.completed / invoice.paid / subscription.deleted → table `abonnements`), mais sans vérification de signature Stripe (voir §7, priorité sécurité).
- `offre.html` — **complet et fonctionnel**, intégration Stripe Checkout déjà branchée sur `api/checkout.js`.
- Stripe Checkout integration — **fait** (`api/checkout.js` + `offre.html`).

### 🔄 À faire

**Bugs de navigation & code mort découverts (audit juillet 2026)**
- ✅ `accueil.html` redirigeait vers `suivi.html` (legacy) au lieu d'`index.html` — corrigé, mais impact réel incertain : `accueil.html` n'est pas la vraie page d'accueil (celle-ci est sur Wix) — voir §3/§7.
- ✅ `api/progression.js` (doublon HTML cassé) — supprimé.
- ✅ `progression.html` (page orpheline, jamais reliée) et ses endpoints `/api/suggestions-macros`/`/api/analyse-nutrition` — supprimés, remplacés par `narration.html` dans l'usage réel (voir ci-dessous et §3).
- ✅ `api/scan-plat.js` — supprimé, doublon d'une feature déjà livrée (`analyserAvecIA()`/`saveIA()` dans `index.html`, voir §3).
- ✅ `api/supabase.js` (proxy générique Supabase, orphelin) — supprimé.
- ✅ Icônes PWA : plus aucune référence à `/icon-192.png`. `manifest.json` pointe sur
  `/natty-icon-192.png` (présent), `www/manifest.json` sur ses `.webp` (tous présents, types
  corrects). Cette entrée était **périmée** — rien à faire.
- ✅ Fichier `vercel` (sans extension) supprimé, et ses headers no-cache **rapatriés dans
  `vercel.json`** : ils n'avaient jamais été actifs (voir §2, c'est la cause du bug de cache).
- ✅ Service worker : `onboarding.html` (+ `www/`) enregistrait encore `/sw.js` alors que
  `index.html`/`suivi.html` désinscrivent tout. Aligné sur la désinscription — `sw.js`
  s'auto-désinscrivant, l'enregistrement n'avait aucun effet, seulement une incohérence.

**Abonnements & paiements**
- ✅ `api/webhook.js` sécurisé (vérification de signature Stripe, voir §3/§7), **et
  `STRIPE_WEBHOOK_SECRET` EST configurée sur Vercel** — mesuré le 2026-08-12 : un POST portant
  une signature bidon reçoit **400 « Signature invalide »** et non le 500 « Webhook non
  configuré » du repli fail-closed. C'est la seule façon de le savoir de l'extérieur, une
  variable d'environnement Vercel n'étant pas lisible. Cette entrée réclamait la variable
  depuis plusieurs sessions : elle était posée.
- ✅ **PAYER N'ENFERME PLUS LE CLIENT DANS LA WEBVIEW** (2026-08-12). `checkout-retour.html` et
  la branche `natif` d'`api/checkout.js` existaient depuis le portage Capacitor, mais **rien ne
  les déclenchait** : `www/offre.html` n'envoyait jamais `plateforme`, donc Stripe recevait
  toujours les URL de retour du site. Le paiement s'ouvrait alors DANS la WebView — qui n'a ni
  barre d'adresse ni bouton retour : qui renonçait restait enfermé sur une page Stripe hors du
  bundle, qui payait atterrissait sur Vercel, pareillement piégé. C'est le piège décrit en §11,
  et un motif de refus en review.
  Stripe s'ouvre désormais par `Browser.open()` et le retour passe par le scheme custom, comme
  la connexion Google. **Vérifié en navigateur avec une doublure Capacitor** : `plateforme:
  'natif'` envoyé, `Browser.open` appelé avec l'URL Stripe, **la WebView ne navigue pas**, le
  retour `statut=annule` rend le bouton, `statut=ok` mène à `suivi.html`, et un deep link émis
  par une **autre app** (`com.autreapp://checkout`) est intégralement ignoré.
  🔄 Non vérifié sur téléphone : le passage réel Safari → app n'a pu être joué qu'en doublure.

**Ajout de plat (bouton +)**
- ✅ Parcours complet livré dans `assets/ajout.js` (voir §3) : caméra directe, analyse IA,
  anneaux de macros restantes **par repas**, enrichissement (resservir / ingrédients / autre
  repas / dessert) et carrousel de suggestions. Branché sur les 5 écrans porteurs de la nav.
- 🔄 À valider sur téléphone réel : ouverture de la caméra depuis la WebView Capacitor
  (le `capture="environment"` n'a pu être testé qu'en navigateur desktop).
- ✅ **Les macros sont stockées par ingrédient** depuis août 2026 (`meal_ingredients.calories`,
  `proteins_g`, `carbs_g`, `fats_g`), et `Natty.calcMac` les préfère à la table. Cette entrée
  disait le contraire : c'était vrai avant `65c8a4e`.
- ✅ **LE RECALCUL A ÉTÉ LANCÉ, ET IL EST FINI.** Compté en base le 2026-08-12 :
  **323 lignes chiffrées sur 329**, aucune sans grammes. Cette entrée réclamait le passage
  depuis plusieurs sessions ; il a eu lieu.
  Les **6 lignes restantes à zéro sont correctes, et il ne faut pas les « réparer »** —
  c'est exactement la règle du module (un manque visible vaut mieux qu'un chiffre inventé) :

  | Ligne | Pourquoi zéro |
  |---|---|
  | « Verre d'eau » 200 g | l'eau **fait** 0 kcal — la valeur est juste, pas manquante |
  | « Assaisonnement » 2 g, « Basilique » 1 g | reconnus, mais 1 à 2 g d'aromate s'arrondit à 0 |
  | « a », « Mempn », « Marcos en boîte » | indéchiffrables, et déjà documentés comme tels |

  Autrement dit la couverture réelle est **totale** sur ce qui est chiffrable : il ne reste
  aucun nom à ajouter à la table de `core.js`, donc rien à régénérer dans `api/_nutrition.js`.

**Saisie des quantités, unités, compléments (2026-08-13)**
- ✅ **Unités g / ml / pièce** avec détection automatique — `assets/unites.js`, branché sur le
  `+` et sur l'éditeur de repas. Vérifié en navigateur : `banane` → 1 banane (120 g),
  `pâtes` → 100 g, `whey` → 1 dose (30 g), `lait` → 200 ml, `œufs` → 1 œuf puis « 3 œufs »
  (165 g), et la bascule pièces → grammes qui recale les deux nombres.
- ✅ **Compléments reconnus** : 27 entrées dans la table de `core.js` (whey, isolat, caséine,
  collagène, gainer, maltodextrine, créatine, BCAA, barres et boissons protéinées, gels,
  spiruline…), la passe 0 de `getNutri`, les doses dans `unites.js`, et la consigne dans le
  prompt de l'analyse photo.
- ✅ **Modifier un repas enregistré** : nom, quantités, ajout/retrait d'ingrédients, depuis
  l'historique ou par `suivi.html?repas=<id>`. Vérifié bout en bout avec `fetch` sous cloche :
  PATCH du nom, DELETE puis POST des ingrédients avec leurs macros justes (poulet 250 g →
  413 kcal / 77,5 P ; whey 30 g → 120 kcal / 24 P), `analyse_json` remise à null, rechargement
  des macros du jour. Suit les deux thèmes.
- ✅ **Bug bloquant corrigé** : « + Ajouter un ingrédient » du `+` levait une exception tant
  qu'aucune photo n'avait été prise (voir §3) — la saisie à la main était inaccessible.
- 🔄 **Non vérifié sur téléphone** : le menu déroulant d'unité est un `<select>` natif, dont le
  rendu (roue iOS) n'a pu être jugé qu'en navigateur de bureau.
- 🔄 **Non vérifié avec une vraie session** : l'éditeur a tourné contre une doublure de `fetch`
  et des repas fabriqués. Aucune écriture réelle n'a été faite en base.

**Zoom retiré de toute l'application (2026-08-13)**
- ✅ **`assets/zoom.js`**, chargé dans le `<head>` des 34 écrans (racine + `www/`) : pincée,
  double-tap et zoom automatique du texte. Détail et pièges en §3.
- ✅ Vérifié en navigateur sur quatre familles de pages — `menu.html` (avec `style.css`),
  `suivi.html` (feuille propre), `narration.html` (aucune feuille partagée) et `cgu.html`
  (`legal.css`) : `touch-action` calculé à `pan-x pan-y` sur `html` ET `body`, une seule balise
  viewport normalisée, `gesturestart`/`gesturechange` interceptés, **le défilement intact**
  (250 px et 400 px demandés, obtenus), et un élément glissable qui conserve `touch-action:
  none`.
- 🔄 **Non vérifié sur iPhone** — et c'est le seul endroit où la question se pose vraiment,
  puisque c'est iOS qui ignorait le `<meta viewport>`. À refaire au prochain build : pincer,
  double-taper, et vérifier qu'un glissement dans les jeux du parcours répond toujours.

**Guide « Ma journée » — parcourir et corriger (2026-08-13)**
- ↩️ **Bandeau de `menu.html` : agrandissement de 30 % essayé puis RETIRÉ** le jour même, à la
  demande de Pablo (« oublie le grossissement »). Il faisait passer le bas des deux cartes
  sous la barre d'onglets. Le bandeau est revenu à sa taille de confort — vérifié :
  213 px à 375 × 812, accueil de nouveau atteignable sans défiler.
- ✅ **L'arc se parcourt** : tap sur un jalon, glissement, flèches du clavier. Une étape faite
  propose « Modifier ce repas » ; l'étape du soir et la scène « Journée complète » proposent
  « Revoir le récap ». Vérifié en navigateur : aller sur le matin déjà noté (coche verte
  conservée sur la pastille sélectionnée), glisser vers le déjeuner, revenir au dîner par la
  flèche, et un seul bloc dans le DOM après chaque transition (pas d'empilement).
- 🔄 **Non vérifié sur téléphone** : le glissement réel (inertie, seuil de 28 px) et le rendu
  des scènes n'ont pu être jugés qu'en navigateur, avec des doublures de `NattyCreneaux`,
  `NattyPlanning`, `NattyNav` et `NattyBilan`.

**Matériel de cuisine (2026-08-15)**
- ✅ **Livré** — `assets/materiel.js` (+ `www/`), détail et pièges en §3. Question plein écran
  posée **une seule fois**, à la première génération, avant celle du garde-manger ; panneau
  « Mon matériel » en bas de l'écran Repas pour la corriger ensuite ; section `ÉQUIPEMENT DE
  CUISINE` et quatre règles dans `api/_generation.js` **et** `assets/reco.js`.
- ✅ **Aucune régression sans réponse** : A/B contre `HEAD`, prompt identique au caractère près.
- ✅ Vérifié en navigateur (375 × 812, clair et sombre) : grille, pré-cochage, repli local
  **et** chemin table, enchaînement matériel → garde-manger → envoi, et la seconde génération
  qui ne repose pas la question.
- ✅ **`natty_materiel.sql` EXÉCUTÉ** — vérifié à la clé anon le 2026-08-27 (quatre contrôles,
  dont la preuve de la clé primaire par `42501` plutôt que `42P10` — voir §4). La réponse suit donc
  la personne d'un appareil à l'autre, et **le cron du lundi en tient compte** : c'était le seul
  écart de comportement que le retard sur ce SQL produisait. Cette entrée le réclamait depuis
  plusieurs sessions ; il était fait.
- 🔄 **Non vérifié avec une vraie session ni sur téléphone** : bancs à doublures uniquement.
- 🔄 Le catalogue tient 14 appareils, choisis pour ce qui CHANGE une recette. En ajouter un ne
  réécrit pas les `resume` déjà en base — voir la contrepartie en §3.

**Cuisiner une recette : le héros du moment, la mémoire, la photo, les XP (2026-08-15)**
- ✅ **Le héros de `repas.html` est le repas planifié au moment où l'on regarde** — recette ou
  plat macro, validé ou non. Pastilles « 📅 Aujourd'hui · Midi » et « ✓ Cuisinée ». Détail et
  pièges en §3.
- ✅ **La cinématique se souvient** : l'étape atteinte est retenue par recette, `suivre()` y
  reprend, le badge « ↩ Vous vous étiez arrêté ici » l'annonce, et ‹ ramène à l'étape 1.
- ✅ **Rien ne valide sans photo**, puis félicitation + **50 XP** et total courant.
- ✅ **La recette validée est cochée sur les DEUX cartes** : la rangée « Recettes conseillées »
  de `repas.html` et le calendrier « Ma semaine » d'`assets/planning.js`.
- ✅ **Le calendrier se manipule** : taper n'importe laquelle des cases pleines amène SON repas
  en héros — recette comme plat macro — et un anneau blanc dit laquelle est affichée. Le plat
  macro se **réalise** (`NattyRecette.realiser()`, photo comprise) au lieu de s'ouvrir en
  feuille de lecture : sans ça, trois repas de la semaine sur cinq n'étaient que consultables.
- ✅ **Le héros se fait défiler au doigt** (2026-08-16) : tous les repas de la semaine sont dans
  `PLATS`, le geste les parcourt en boucle, des points disent où l'on est. Détail en §3.
- ✅ **La transition guide → recette ne saute plus** (2026-08-16, demande de Pablo : « après la
  cinématique la page repas se charge brusquement… le mieux serait une petite animation de
  chargement, style préchauffage du four, aiguisage des couteaux, en SVG qui alternent »).
  `assets/prechauffe.js` couvre le trajet : cinq scènes SVG qui tournent, l'écran Repas ne se
  compose jamais sous les yeux, et on arrive directement sur l'étape 1. Détail et pièges en §3.
- ✅ **« Mot de passe oublié » réinitialise enfin quelque chose** : le lien reçu par email
  ouvrait l'app en annonçant « Connexion réussie », avec l'ancien mot de passe intact. Voir
  l'encadré rouge de §3, `login.html`.
- 🔴 ✅ **Et le vrai blocage était ailleurs** : `depuisPlanRepas()` jetait les étapes portées par
  `plan.repas[].src`, donc une recette planifiée absente de la liste courante était **impossible
  à lancer** — c'est ce que Pablo a constaté. Voir l'encadré rouge de §3.
- ✅ Vérifié en navigateur (375 × 812, les deux thèmes), avec de vrais `TouchEvent` : la recette
  orpheline retrouve ses 6 étapes et sa cinématique, les 5 repas de la semaine atteignables au
  doigt, le tour complet dans les deux sens, un geste trop court (20 px) et un geste vertical
  qui ne changent rien, l'anneau du calendrier et le point actif qui suivent, un plat macro
  atteint au doigt toujours réalisable, et les deux replis (aucun plan, un seul plat).
- ✅ **Pont vers `assets/ajout.js`** : `start({file, nom})` saute la prise de vue et analyse la
  photo déjà prise, plutôt que de faire rephotographier la même assiette.
- ✅ **Deux défauts trouvés au banc, aucun par `node --check`** : le bouton restait à
  « 📸 Prendre la photo » après la photo (il validait quand même — un bouton qui ment), et le
  compteur d'XP restait à « +0 XP » sur une page qui ne peint pas. Détail en §3.
- ✅ **Un défaut préexistant corrigé au passage** : `.hero-foot` débordait de 45 px à 375 px et
  faisait défiler la page horizontalement. Voir l'encadré rouge de §3.
- ✅ **Un troisième défaut trouvé au banc** : la case du repas du moment n'était marquée qu'au
  premier tap — `rendreSemaine()` posait `actif` à la main au lieu de passer par
  `poserActif()`. L'anneau n'apparaissait donc jamais à l'ouverture, c'est-à-dire au seul
  moment où il explique quelque chose.
- ✅ Vérifié en navigateur (375 × 812, thèmes clair ET sombre) sur deux bancs à doublures :
  49 contrôles sur les modules (identifiant, reprise, refus sans photo, validation, non-doublon,
  pas d'empilement de plans, coche du calendrier, repas du moment) et 30 sur `repas.html`
  lui-même (héros recette, héros plat macro, rangée qui l'exclut, libellés du bouton, coche,
  calendrier, pastilles, absence de plan, pont vers `NattyAjout` **appelé en 1 ms**, donc dans
  le geste — la condition iOS pour la caméra).
- 🔄 **Non vérifié sur téléphone ni avec une vraie session** : tout a tourné contre des
  doublures de `Natty`, `NattyReco` et `NattyGardeManger`. Restent à juger sur un iPhone : la
  vraie caméra depuis l'écran de fin, le rythme de la félicitation, et le rendu de la photo.
- ✅ **La validation n'est plus la porte d'entrée** (2026-08-19) : `realiser()` ouvre une
  présentation du plat, « ↻ Refaire les étapes » figure sur la photo et sur la félicitation, et
  le compteur de la barre du haut ouvre un **sommaire** qui mène à n'importe quelle étape, à
  « Recommencer » ou à la validation. Détail et pièges en §3.
  Vérifié en navigateur (375 × 812, thèmes clair ET sombre), deux bancs : le module — intro d'un
  plat sans étapes avec ses ingrédients, bouton « Je l'ai préparé ✓ », sommaire (saut à l'étape
  3, états cochés/en cours, saut à la validation), « Refaire les étapes » depuis la photo ET
  depuis la félicitation, validation réelle (+50 XP) puis réouverture qui repart de l'étape 1 ;
  et `repas.html` — `refRecette` et `libelleCta` **extraits du vrai fichier** (une copie ne
  prouverait que la copie), quatre libellés sur quatre états.
- 🔄 **La validation vit en `localStorage`, donc par appareil.** Cuisiner sur son téléphone puis
  ouvrir l'app sur un autre montrera une semaine non cochée. C'est le seul manque du chantier :
  le porter en base demanderait soit une colonne dans `planning_semaine.plan` (synchronisée,
  mais `assets/recette.js` n'aurait plus le droit d'être sans dépendance), soit une table de
  plus. À trancher avec Pablo.
- 🔄 **Les XP ne vivent que là.** `narration.html` a les siens, calculés depuis `maxIdx` du
  parcours ; les deux compteurs ne se parlent pas. Les réunir est une décision produit, pas un
  correctif.

**Séances d'entraînement, et le bilan qui en découle (2026-09-02)**
- ✅ **Livré** — `assets/seance.js` (+ `www/`), `natty_seances.sql`, panneau sur
  `coaching.html`, scène `scSeance` dans le bilan. Détail et pièges en §3.
- ✅ **Le calendrier avec un `+` par jour**, le parcours groupe → machines → séries → reps, et
  la saisie libre qui produit la même structure. Exactement le parcours décrit par Pablo.
- ✅ **Le muscle et la graisse du bilan en découlent** : la dépense de la séance entre dans le
  déficit (donc dans les grammes de graisse), son volume dans le stimulus (donc dans le muscle).
- ✅ **Aucune régression pour qui ne journalise pas** : `journalise()` garde l'ancien modèle au
  gramme près. Vérifié en A/B — 40 g dans les deux cas.
- ✅ **Trois défauts trouvés au banc, aucun par `node --check`** : le plafond du facteur séance
  qui faisait BAISSER le muscle quand on déclarait sa séance (21 g → 13 g), `compter()` qui
  laissait « 0 g » sur une page qui ne peint pas, et la réserve du bas qui cachait la mention
  « gardées sur cet appareil » derrière la barre d'action. Détail en §3.
- ✅ **`natty_seances.sql` exécuté** — vérifié à la clé anon le 2026-09-16 (§4). Cette entrée le réclamait depuis plusieurs sessions ; il était fait.
- 🔄 **Non vérifié sur téléphone ni avec une vraie session.**
- ✅ **TOUT EST CALCULÉ EXERCICE PAR EXERCICE** (second passage du 2026-09-02, « ça ne doit
  pas être uniquement 48 g »). Durée, énergie et stimulus sont des SOMMES sur les exercices :
  les reps, le type de mouvement et le MET y entrent tous. Mesuré, 7 séries de squat rendent
  147 kcal et 8,0 de volume contre 93 kcal et 7,0 pour 7 séries de machines — la première
  version rendait le même chiffre dans les deux cas. Plus l'après-séance (EPOC, 5 à 13 % selon
  la part de polyarticulaire) et la fréquence hebdomadaire du groupe.
- ✅ **La nutrition est jugée sur trois mesures** et non plus sur un ratio : protéines en g/kg
  (plateau à 1,8), énergie rapportée à la dépense réelle du jour, et répartition des doses sur
  les repas. Tableau de mesures en §3.
- ✅ **La décomposition est affichée** : chaque facteur avec sa jauge et la mesure d'où il
  sort. Le facteur le plus bas est ce qu'il y a à corriger demain, et ça se voit.
- ✅ **LA CHARGE EST DEMANDÉE** (troisième passage du 2026-09-02, « oui ») — une valeur par
  exercice, pré-remplie avec la dernière fois, plus un dépliant par série. Elle apporte le
  **tonnage** (charge × reps), seule MESURE de tout le module, et l'**intensité relative**
  comparée à ce que cette personne charge d'habitude sur CE mouvement. Détail et les quatre
  pièges en §3.
- ✅ **Aucune régression sans elle** : une charge à `null` laisse le modèle strictement
  identique, vérifié en A/B au banc. Et l'entrer à son niveau habituel est **neutre** (46 g
  dans les deux cas) ; un record fait monter (49 g).
- ✅ **Quatre défauts trouvés au banc, aucun par `node --check`** : le squat annonçait
  « 2,8 t » sans qu'aucune charge soit saisie ; rouvrir une séance effaçait ses charges ; un
  record se comparait à lui-même et rendait 100 % ; et « Vélo 20 min » comptait 45 minutes
  (défaut préexistant). Détail en §3.
- 🔄 **Le 1RM n'est pas estimé** et le tonnage ne se compare qu'à la dernière séance du même
  mouvement. Une courbe de progression par exercice serait la suite naturelle.
- ✅ **COURBE DE PROGRESSION PAR EXERCICE** (2026-09-02) — liste des mouvements avec leur
  micro-courbe et leur écart en %, puis le détail (grand graphique, record, charge maxi,
  séances datées). Un point = une séance, placé à sa DATE ; sans charge, on trace les
  répétitions et on le dit. Détail et les six pièges en §3.
- ✅ **L'OBJECTIF S'ADAPTE À L'ENTRAÎNEMENT**, calories ET macros (2026-09-02) — séance
  notée, programmée, ou habitude du jour de semaine, plus la reconstruction du lendemain.
  Mesuré : 3 200 → **3 500 kcal** le lundi de pecs, et 160→179 g de protéines, 400→445 g de
  glucides, 89→94 g de lipides. Aucun changement sans séance ni module.
- ✅ **`Natty.macrosJour` : LA formule, qui vivait en QUATRE copies** — `suivi.html` (deux
  fois), `creneaux.js`, `bilan.js`. Elles auraient divergé au premier ajustement. Et
  `bilan.js` distingue maintenant `cible` (la dépense) de `cibleDu(jour)` (l'objectif).
- ✅ **LE PROGRAMME DE LA SEMAINE**, proposé le lundi (11 s, après les trois autres plein
  écran) : sept jours, des groupes ou « repos », pré-remplis par l'habitude, avec l'objectif
  de chaque jour affiché.
- ✅ **Le bilan est réclamé par une notification** à 21 h 15 (`suivi.html?bilan=1`) — il ne
  s'ouvrait que si l'on ouvrait l'app après 21 h, c'est-à-dire jamais.
- ✅ **L'objectif s'ajoute et se modifie depuis Suivi** (feuille `#ovObjectif`), et deux
  défauts silencieux corrigés : la modification existante écrivait avec la **clé anon** sous
  un « mis à jour ✓ » mensonger, et le `tdee` restait figé. Détail en §3.
- ✅ **LA BASE DES MACROS FAIT MAINTENANT LE COMPTE** (2026-09-03, sur décision de Pablo).
  Elle posait trois valeurs indépendantes dont la somme ne tombait à 100 % que par accident :
  mesuré à 80 kg pour 3 200 kcal, les trois anneaux n'en faisaient que **3 041** — 5 %
  manquants, donc quelqu'un qui remplissait exactement ses anneaux n'atteignait jamais ses
  calories. Les protéines restent une cible de poids de corps, le RESTE des calories se
  partage entre lipides et glucides dans le même rapport 1:2 qu'avant. Ce que ça déplace, à
  80 kg / 3 200 kcal : lipides 89 → 95 g, glucides 400 → 427 g, protéines et calories
  inchangées. Plafond à 40 % des calories pour les protéines, sans quoi un profil lourd à
  dépense basse n'aurait plus que 7 g de lipides.
- ✅ **LES 114 PLATS DU CATALOGUE SE CUISINENT** (2026-09-03) — 623 étapes, 862 ingrédients,
  macros calculées et non estimées. Détail et pièges en §3.
- 🔄 **`assets/decouverte.js` pèse 419 Ko** (95 avant). Acceptable en natif (fichier local),
  ~80 Ko gzippés sur le web. Un fichier compagnon chargé à la demande est possible — voir §3.
- 🔄 **Le programme de la semaine vit en `localStorage`** : même contrat que les séances tant
  que `natty_seances.sql` n'est pas exécuté.
- 🔄 **Le nouveau modèle de nutrition change les chiffres de tous les comptes**, séances ou
  pas (voir l'encadré de §3). Le facteur séance, lui, reste neutre pour qui ne journalise
  pas — vérifié en A/B.
- 🔄 **Le bilan ne s'ouvre que quand l'app est ouverte** : pour qu'il réclame la séance de
  lui-même le soir, il faut le brancher sur `assets/notifs.js`.

**Le graphique du bilan est continu (2026-09-02)**
- ✅ **Les trous sont RELIÉS, en pointillé** — courbe des 30 jours ET barres de la semaine, par
  la même fonction `relier()`. Le trait va d'un bout à l'autre ; ce qui n'a pas été mesuré se
  distingue sans lire la légende. Détail et pièges en §3.
- ✅ Vérifié sur 30 jours avec 8 trous volontaires (dont deux avant le premier jour noté) :
  18 segments mesurés + 11 ponts, 22 points posés, aucun débordement horizontal, légende à
  trois entrées qui passe à la ligne.

**Production en cuisine : bons de commande → attribution → calendrier → dispatch (2026-09-16)**
- ✅ **Livré** — `assets/admin-production.js`, onglet « 🏭 Production » d'`admin.html`,
  `natty_production.sql` (appliqué), webhook et checkout qui créent les bons. Détail en §3.
- ✅ Onglet Chef : durée, phase, attente et poste sur chaque étape de la fiche technique.
- 🔄 **Non vérifié avec une session d'équipe réelle ni contre un vrai paiement Stripe.**
- ✅ Les 38 fiches sont en base avec geste + aliment ; vue « Par geste + aliment » en Production (voir ci-dessous).
- 🔄 Les durées scalent en √(fiches) et l'ordre des étapes vaut dépendance : deux
  approximations à valider en cuisine, avec le chef.
- 🔄 `commandes`, `plans_repas` et l'onglet « Repas à programmer » vivent à côté sans être
  reliés aux bons — à fusionner ou retirer, décision de Pablo.
- ✅ **La vue Production refaite** (2026-09-18) — cinq tuiles héros, une section à la fois ;
  les étapes d'une recette forment un **graphe** (aliment → geste → `depend_de`) et non plus
  une file ; **ateliers** partagés par aliment avec grammes par recette et découpe, bouton
  rouge « Spécifier » ; **cumuls** (même recette, même poste, prêtes en même temps →
  posées ensemble sur le même cuisinier, max aux feux / somme à la taille, mais **un bloc
  par étape**) ; **diagramme de PERT** déroulé de haut en bas dans la page, par vagues
  (Fait / Prêt / En attente, chemin critique), **filtres** Aliment / Poste / Recette sur le
  côté ; toucher un bloc ouvre **sa fiche détaillée** (consigne, grammes, durée,
  température, découpe, repères du geste, avant/après). **Poste est un tri, pas un filtre**
  ~~(Vague · Poste · Recette)~~ → remplacés le soir même par la **carte de production** :
  une colonne par recette, départ et arrivée, l'heure qui descend, les étapes partagées à
  cheval sur leurs colonnes avec grammes et découpe par recette, puces « Éclairer » par
  poste ou cuisinier. L'écran d'une étape est une **scène** façon
  notification (illustration SVG de l'ingrédient à gauche, action, quantité + unité,
  pastille du plat) avec les **étapes bloquantes en gris sur les côtés** ; le détail
  derrière « Détails ». Détail en §3.
- 🔄 **`natty_production_ateliers.sql` à exécuter** (§4) — sans lui, « Spécifier » et « dépend
  de » répondent `PGRST204` ; l'écran le dit. Tout le reste marche sans.
- 🔄 **À relire sur les 38 vraies fiches** : l'inférence lit des aliments en texte libre. Le
  PERT montre ce qu'elle a compris ; ce qui est faux se corrige dans la fiche.
- ✅ **Le cours de chaque étape couvre les 490 tâches des 38 fiches** (2026-09-23) — il en
  laissait 98 sur le repli générique du geste, dont tout le dressage et le refroidissement
  d'un plat chaud. Mesure rejouable : `node scripts/verifier-savoir.mjs`. Détail, aiguillage
  du dressage et les deux cours qui existaient sans être atteints : §3.
- 🔄 **La mesure lit `scripts/fiches-natty.mjs`, pas la base** : `recettes_etapes` ne répond
  plus à la clé anon depuis les RLS. C'est le même contenu — c'est ce qui a été importé —,
  mais une fiche retouchée EN BASE et pas dans le script passerait sous le radar.
- ✅ **Le service en cuisine, poste par poste** (2026-09-16, soir) — `production_postes` et
  `production_etapes` (§4), « Je prends » sur chacun des 5 postes, les tâches d'un poste que
  personne n'a pris barrées en rouge et **comptées** au-dessus du Gantt, et « Mon service,
  écran par écran » : plein écran noir, une étape par écran, les grammes de chaque ingrédient
  sur la balance. Vérifié au banc `_test-production.html` — jour sans livraison, prise et
  libération d'un poste, poste déjà pris par un autre, service qui avance (2/4 · 1 ✓).

**Admin — la liste des inscrits et la fiche client (2026-09-16, soir)**
- 🔴 ✅ **`sbFetch` n'existe pas dans `admin.html`** : trois panneaux de la fiche client étaient
  morts (Alimentation, RDV, Progression). Détail et leçon en §3 et §7.
- 🔴 ✅ **La recherche client et les quatre pastilles ne marchaient pas** — `ReferenceError` sur
  une variable jamais déclarée.
- 🔴 ✅ **La fiche Progression demandait trois colonnes inexistantes** (`42703`).
- 🔴 ✅ **L'admin calculait les cibles avec l'ancienne formule**, en deux exemplaires. Il n'en
  reste qu'un, aligné sur `Natty.macrosJour`, et `scripts/verifier-cibles-admin.mjs` le
  compare à la source sur 245 profils × 4 valeurs — **0 écart**.
- ✅ **La liste montre les 68 inscrits**, plus seulement les 36 questionnaires finis
  (`membres_admin()`, §4), avec les comptes sans questionnaire et les orphelins Wix marqués.
- ✅ **La fiche montre le suivi** : bilan du soir, séances, matériel, garde-manger, semaine
  planifiée — les cinq tables que `natty_admin_clients.sql` a ouvertes en lecture à l'équipe,
  et que rien ne lisait.
- ✅ Deux jetons CSS utilisés sans être définis (`--bdr`, `.prog-stat-val.green`) : les
  séparateurs et la couleur des chiffres étaient silencieusement perdus.
- 🔄 **Rien n'a été vu avec une session d'équipe réelle** : `admin.html` exige un compte staff,
  et `membres_admin()` n'est pas interrogeable à la clé anon (§4). Tout a été vérifié au banc,
  sur les fonctions extraites du fichier, plus un rendu en navigateur avec la vraie feuille
  de style.
- 🔄 **Le filtre par nutritionniste n'existe toujours pas** : `chargerClients()` charge tout le
  monde (« nutritionniste_id not in schema »), donc chaque nutritionniste voit tous les
  inscrits. À trancher avec Pablo — c'est une colonne à ajouter, pas un correctif.

#### Les 38 fiches techniques Natty, le geste + l'aliment, et le récap de commande (2026-09-16, soir)
- **`scripts/fiches-natty.mjs`** — les 38 fiches .docx de Pablo (dossier « fiche rectte
  natty »), transcrites : ingrédients en grammes **pour 6 portions** (la dernière fiche le
  dit ; féculents en poids cuit, `qte` affiche le cru), étapes avec **geste** (les 16
  d'`assets/recette.js`), **aliment**, durée, passif, phase. Codes : PS = prise de masse
  (le titre du Bourguignon PS le dit), PP = perte de poids, VG, SG — **PM inconnu, à
  confirmer**. `Steak de thon (2).docx` est un doublon du risotto de boulgour : ignoré.
- **`scripts/importer-fiches.mjs`** — calcule les macros par portion avec la table de
  `core.js` (jamais à la main), émet une fonction SQL + un appel JSON. ✅ **Importé** :
  `recettes` (38, `nb_portions=6`, catégorie = code), `recettes_ingredients` (345),
  `recettes_etapes` (236, avec `geste`/`aliment`), et **un `plats_menu` par fiche** (ce que
  le client choisit à l'unité), relié par `recettes.plat_id`. Rejouable (remplace par nom).
  Ajoutés à `core.js` pour chiffrer les fiches : millet, pamplemousse, vinaigre de cidre,
  vinaigre balsamique, pignons de pin, piment ; `api/_nutrition.js` régénéré (0 écart).
  ⚠️ Le vin du bourguignon est compté **0** (alcool évaporé) — le compter en entier
  ajoutait 212 kcal/portion.
- **`recettes_etapes.geste` / `aliment`** (colonnes ajoutées, appliquées) — l'onglet Chef les
  édite (menu des 16 gestes + champ aliment) ; l'onglet **Production** a une vue **« Par
  geste + aliment »** : toutes les tâches du jour rangées par geste dans l'ordre d'une
  cuisine, puis par aliment **un par un** (« oignons, ail, carottes » apparaît sous oignon,
  sous ail et sous carotte), avec « 3 recettes — à faire en une fois ». Le Gantt porte
  l'emoji du geste et les attentes ont autant de lignes qu'il faut pour ne pas se couvrir.
- **Le récap de commande part au paiement** (`api/webhook.js`, `envoyerRecap`) : email au
  client (`onboarding.email`, sinon l'email vu par Stripe), email à
  **contact@natty-nutrition.com** (un par commande), et **un message dans l'app**
  (`messages`, expéditeur `nutritionniste` — la conversation est le seul canal in-app que le
  client lit déjà). Best-effort : un email qui ne part pas ne fait jamais rejouer le webhook.
  Un webhook rejoué (409 sur `stripe_ref`) n'envoie rien une seconde fois.
  🔄 Dépend de `RESEND_API_KEY` et `RESEND_FROM` sur Vercel (voir `api/send-email.js`) :
  sans domaine vérifié, Resend n'écrit qu'au titulaire du compte.

**Le fil de la journée, la photo plein écran, l'analyse en scènes (2026-09-04, soir)**
- ✅ **La jauge du bilan est centrée**, le pourcentage **au-dessus** de la barre et
  au format `64 %` — plus de fraction « 64/100 », qui se lisait comme une note
  d'école sous une phrase qui parle d'objectif.
- ✅ **Le graphique des 30 jours se découvre de gauche à droite** : `nbVolet`
  poussait le mauvais bord, donc le tracé avançait à contresens de son axe.
- ✅ **Nouvelle scène « Le fil de la journée »** : trois cartes, une par macro, avec
  le cumul en escalier contre la cible en pointillé, et deux tuiles pour l'heure qui
  a couvert le plus de vos besoins et celle qui en a couvert le moins. Couleurs des
  arêtes, des lueurs, des courbes et des pourcentages corrélées à la macro.
- ✅ **`chargerJours` range chaque repas avec ses trois macros** : le total du jour
  ne disait pas QUAND il s'était constitué.
- ✅ **L'ajout d'un plat : la photo occupe tout l'écran, les macros sont dessus** —
  trois anneaux posés sur la photo, apparition échelonnée, `contain` sous une copie
  floue en `cover`, et `cover` plein cadre quand la photo a déjà la forme de l'écran.
- ✅ **Le détail montre la macro dominante de chaque ingrédient** : « Poulet · 180 g »
  puis « 56 g de protéines », à la couleur de la macro, recalculé à chaque frappe.
- ✅ **L'analyse du plat est cinématique** : verdict, ce qui va, à surveiller,
  conseils, prochain repas, puis le choix de publication — six plans, chacun avec son
  illustration SVG et son grand titre, dans la DA du bilan.
- ✅ **`profil.html` charge `assets/cine.js`** : c'était le seul écran porteur du `+`
  à ne pas l'avoir, donc le seul où les illustrations seraient retombées sur un emoji.
- ✅ Vérifié en navigateur (375 × 812) contre des doublures : la séquence complète du
  bilan jusqu'au fil de la journée (trois courbes tracées, deux tuiles), le récap
  photo dans ses deux modes (`contain` et `plein`), les anneaux et leurs valeurs, la
  feuille de détail et ses quatre macros dominantes, et les six plans de l'analyse.
- 🔄 **Non vérifié sur téléphone ni avec une vraie session.** Et le banc n'a pas de
  caméra : le mode `plein` a été mesuré en forçant la classe, pas sur une vraie prise
  de vue.

**Bilan : la note en deux temps, et une seule DA (2026-09-04)**
- ✅ **L'écran de la note s'ouvre sur la jauge SEULE**, agrandie au milieu d'un
  écran vide pendant qu'elle monte ; à 2,1 s elle se réduit et remonte, et les
  critères paraissent en dessous. Le même écran sert au bilan du jour et à celui
  de la semaine.
- ✅ **Tout le bilan porte la peau de la page de progression** : critères,
  décomposition du muscle, chiffres du corps, module des calories et boutons du
  questionnaire ont le même panneau et la même arête lumineuse que les graphiques
  et les tuiles — un seul groupe de sélecteurs.
- ✅ **Le module des calories a quitté le noir métallisé** : il était illisible sur
  le thème clair (couleurs de texte écrites en dur) et se lisait comme un objet
  venu d'un autre écran.
- 🔴 ✅ **`--b-ombre` était déclaré deux fois par thème** — la seconde déclaration,
  une simple couleur, l'emportait : `box-shadow:var(--b-ombre)` était donc une
  déclaration invalide et **les cartes et les tuiles n'avaient aucune ombre**.
- 🔴 ✅ **Le filet de la jauge ne l'arrêtait pas** : il posait la valeur finale à
  1,75 s, puis une image rAF tardive la réécrasait — mesuré, la jauge repassait de
  57 à 9. C'est ce que fait une app remise au premier plan en pleine animation.
- 🔴 ✅ **L'agrandissement de la jauge était annulé par le filet de `cine.js`**
  (`.nc-pret [data-in]{transform:none!important}`), une demi-seconde avant la
  révélation : la jauge se réduisait en deux temps au lieu d'un.
- ✅ Vérifié en navigateur (375 × 812, thèmes sombre ET clair) contre des doublures
  de `Natty` et 30 jours de repas avec 6 trous : la séquence complète du bilan du
  jour, l'état solo mesuré (bande de 400 px, jauge centrée, `.apres` vide), la
  révélation (bande à 236 px, quatre critères en panneaux), la jauge qui atteint
  bien sa vraie note (57 = moyenne des quatre critères), les boutons du
  questionnaire et le bouton retenu sans arête, l'écran du corps, et la page de
  progression avec ses tuiles enfin ombrées.
- 🔄 **Non vérifié sur téléphone ni avec une vraie session.** Et le banc n'a pas pu
  filmer le premier temps en direct : les allers-retours de l'outil dépassent les
  2,1 s de la révélation, donc l'état solo a été vérifié par MESURE et en le
  reposant à la main, pas au vol.

**Ajout d'un plat : la caméra plein écran, puis un récap sobre (2026-09-04)**
- ✅ **Toutes les portes d'entrée mènent au nouveau parcours.** Trois chemins ouvraient
  encore l'ancien overlay `ovRepas` de `suivi.html` — `?add=1` (donc le lien de
  `profil.html` et le repli de la nav), l'action « repas » du popup conseils, et le
  bouton caché de la page. Ils passent par `ouvrirAjoutPlat()`, l'ancien overlay
  restant le repli si le module n'est pas chargé.
- ✅ **Prise de vue plein écran** : la caméra occupe tout l'écran, la maison en haut à
  gauche, et en bas galerie / obturateur / crayon. Les anneaux et le module noir des
  calories ont quitté cet écran — ils y décrivaient un reste avant qu'il y ait un plat.
- ✅ **Récap redessiné** : photo en héros fondue vers le bas, « Valeurs nutritionnelles »,
  trois cartes sobres (anneau de 22 px + emoji, libellé, chiffre en graisse 300, barre),
  **carte des calories du repas**, et deux pastilles rondes — enrichir à gauche, valider
  (coche noire sur rond blanc) à droite.
- ✅ **La capture est recadrée sur ce qui est à l'écran.** Le viseur passant en `cover`,
  envoyer l'image entière aurait fait analyser ce que personne n'avait cadré — le défaut
  du cadre 3/4, retourné dans l'autre sens.
- ✅ **Quatre défauts trouvés en MESURANT, aucun par `node --check`** : les enfants du
  récap se comprimaient (photo réduite à un bandeau, rangée de vignettes à 0 px débordant
  par-dessus le titre) ; la marge négative de la photo créait un défilement horizontal de
  22 px ; `majAnneaux()` effaçait la forme ronde du bouton valider à chaque
  rafraîchissement ; et sur un écran de 667 px la carte des calories passait entièrement
  sous la barre des boutons. Détail et raisons en §3.
- ✅ Vérifié en navigateur (375 × 812 **et** 375 × 667) contre des doublures de `Natty` et
  `NattyCreneaux` : le parcours photo → analyse → récap, les valeurs et les barres qui
  suivent la saisie, le dépassement (chiffre et barre en ambre, « Enrichir » atténué),
  **aucun débordement horizontal** (375 = 375 sur les deux gabarits), l'aller-retour vers
  « Enrichir » qui ne casse pas les boutons ronds, l'état d'attente qui masque la coche,
  et l'écran de prise de vue avec sa barre de trois gestes.
- 🔄 **Non vérifié sur téléphone ni avec une vraie session** : tout a tourné contre des
  doublures, et le navigateur du banc n'a pas de caméra — le viseur `cover` et le
  recadrage de la capture n'ont donc pas pu être joués en vrai. C'est le premier point à
  regarder au prochain build iOS.

**« Découvrir » : le même sur Social et sur Repas (2026-09-02)**
- ✅ **Livré** — le rendu des trois rangées est passé dans `assets/decouverte.js`
  (`monter`, `carte`) ; `social.html` et `repas.html` ne fournissent plus qu'un hôte. Les trois
  cartes vers les mini-jeux ont disparu de l'écran Repas, remplacées par le catalogue.
- ✅ Vérifié sur les deux écrans, avec les quatre entrées de la visionneuse et la recherche.
- ✅ **Un défaut trouvé en mesurant** : la grille de recherche de `social.html` ne prenait pas
  sa mise en page (`.ndx` et `.dishes` sur le même élément). Détail en §3.
- 🔄 **`assets/minijeux.js` n'est plus relié à aucun écran.** Le fichier reste au dépôt ; le
  rebrancher ne tient qu'à une ligne. À trancher avec Pablo : le supprimer, ou lui trouver une
  autre porte d'entrée.

**Garde-manger & génération de recettes**
- ✅ Panneau « Mon garde-manger » dans `repas.html` : scan des courses, du ticket de caisse ou
  d'une photo importée, plus saisie libre ; bouton « Générer mes repas avec ces ingrédients ».
  Les recettes affichent ce qu'il reste à acheter. Voir `assets/garde-manger.js` en §3.
- ✅ **Table `garde_manger` créée** (`natty_garde_manger.sql`, exécuté par Pablo le 2026-08-05,
  vérifié en base — voir §3) : la liste suit désormais l'utilisateur d'un appareil à l'autre.
  RLS activée, policy « soi seulement », INSERT anon refusé.
- 🔄 Le garde-manger ne se décrémente pas quand une recette est suivie ou un repas enregistré :
  l'utilisateur retire les ingrédients à la main.

**Découvrir (plats du monde)**
- ✅ **Livré** (août 2026) — `assets/decouverte.js`, détail en §3. 93 plats, 19 cuisines, trois
  rangées en tête de `social.html`, et la visionneuse plein écran en geste latéral. Photos
  fournies par Pablo, recompressées dans `assets/img/decouverte/` (10,3 Mo, deux tailles).
- ✅ Vérifié en navigateur (colonne 375 × 812, thèmes clair ET sombre) : les 3 rangées, les
  **186 images qui répondent toutes** (aucun slug orphelin), l'ouverture depuis une cuisine /
  une étiquette / la grille du jour, l'ouverture **à un index non nul** (6/9 demandé, 6/9
  obtenu, au pixel de défilement près), un **vrai geste de glissement** qui avance de deux
  plats et cale la jauge, le retour qui rend le défilement à la page et vide la piste, les
  pastilles d'ingrédients dans les deux sens **jusque dans la liste de courses réelle**,
  « Tout ajouter » (6/6), un nom à apostrophe (« Huile d'olive ») qui ne casse pas le
  sélecteur, la recherche croisée fil + catalogue, et la sélection du jour stable sur deux
  appels avec 8 pays distincts.
- 🔄 **Non vérifié sur téléphone** : le rythme du défilement par à-coups, la zone sûre du bas
  et la lisibilité du texte sur les photos les plus claires n'ont pu être jugés qu'en
  navigateur.
- 🔄 **Ces plats ne sont pas des recettes** : pas d'étapes, pas de grammages, donc pas de
  macros (voir l'encadré de §3). Les brancher sur la génération de la semaine — « je veux
  celui-là jeudi » — reste à faire, et c'est la suite naturelle.
- 🔄 Les photos sont servies depuis le dépôt. Si le poids devient un sujet, elles suivront le
  même chemin que `narration.html` : Cloudinary (`CLOUD_BASE`), cloud `dujji1s6g`.

**Fil social**
- ✅ **Rien n'est publié sans qu'on l'ait demandé** (août 2026) : le bouton `+` écrit
  `partage: false`, et le choix se fait à la fin du bilan. Les plats enregistrés AVANT ce
  changement restent publics (`partage` à `null` vaut public) — les basculer tous en privé est
  une décision qui ne se reprend pas, elle appartient à Pablo.
- ✅ **Profil d'un membre** : taper un nom ou une photo, n'importe où dans le fil, ouvre sa page
  (moyennes de ce qu'il publie, score moyen, tous ses plats). Aucune requête de plus.
  ⚠️ `[data-membre]` est testé AVANT `[data-id]` : l'en-tête d'auteur est dans la carte du plat.
- ✅ **Trois points sur ses propres plats** (`profil.html`) : renommer, retirer du fil / y
  remettre, supprimer. La suppression retire les `meal_ingredients` d'abord — sans cascade en
  base, ils resteraient orphelins et continueraient de peser dans les macros que le fil
  recalcule. `prompt()` natif étant proscrit dans le bundle, le renommage passe par une boîte
  maison (`demanderTexte`).
- ✅ `social.html` + `assets/social.js` livrés (voir §3) : tendances, amis, communauté,
  meilleurs scores nutritionnels, profils aux besoins proches, recherche, détail en bottom
  sheet. L'onglet « Coaching » de la nav a laissé sa place à « Social » ; `coaching.html`
  reste atteignable depuis `menu.html`.
- ✅ Abonnements entre membres (`membre_amis`) : section « Vos amis », annuaire « Gérer »,
  bouton Suivre dans les listes et dans le détail d'un plat, suggestions par proximité de
  profil quand on ne suit encore personne.
- ✅ Réglage de confidentialité dans `profil.html` : interrupteur « Mes plats dans le fil »
  (`membre_prefs.fil_public`). Désactivé et explicite tant que la table n'existe pas.
- ✅ **`natty_social.sql` exécuté le 2026-08-03** : `meal_likes`, `meal_vues`, `membre_amis`,
  `membre_prefs` et `meals.partage` sont en base. Vérifié bout en bout — écriture, doublon,
  suppression, contrainte anti-auto-abonnement, et surtout : un membre passé en
  `fil_public=false` sort bien du fil des autres (57 → 42 plats sur les données réelles) et
  de l'annuaire.
- ✅ Correctif `?on_conflict=…` sur les trois POST concernés (voir l'encadré PostgREST en §3) —
  sans lui, aimer ou suivre depuis un second appareil repartait en 409 et l'interface annulait
  le geste.
- 🔄 `meals.partage` (masquer UN plat) n'est écrit par aucun écran — réglage manuel/admin
  pour l'instant.
- 🔄 Les scores plafonnent bas (~57/100 sur les données actuelles) parce que beaucoup
  d'ingrédients manquent à la table de `core.js` et que `nb_repas='1_2'` gonfle la cible par
  repas. Le classement reste juste (même biais pour tous), pas les valeurs absolues.

**Bilan du soir et de la semaine**
- ✅ **Livré** (2026-08-10) — `assets/bilan.js`, détail en §3. Récap de ce qui a été mangé,
  trois questions, quatre critères, corps (muscle/graisse estimés), courbe sur un mois ; et
  le samedi, la même séquence sur les sept jours. Branché sur `suivi`, `repas`,
  `menu`/`www/index` (+ copies `www/`).
- ✅ **`natty_bilan.sql` exécuté le 2026-08-10** et vérifié à la clé anon (cinq contrôles,
  dont la preuve de la clé primaire par `42501` plutôt que `42P10` — voir §4). Les réponses
  suivent donc la personne d'un appareil à l'autre.
- ✅ **Les deux défauts de macros signalés par Pablo sont corrigés** : `afficherMacros()`
  prenait la **moyenne 7 jours** (`calcMoyenneMacros`) pour le consommé du jour — d'où
  « il reste 89 g » après en avoir mangé 15 sur 140. Une moyenne ne se remet pas à zéro à
  minuit. C'est `macAuj` qu'il fallait lire, et il existait déjà sans être utilisé ici. Et
  les anneaux **se remplissent** désormais (Suivi + `+`), fraction plafonnée à 1 — sans
  plafond, un dépassement enroule l'arc une seconde fois et un gros excès ressemble à un petit.
- 🔄 **Non vérifié sur téléphone**, ni avec une vraie session : tout a tourné contre des
  doublures, en navigateur (375 × 812, les deux thèmes, les deux séquences de bout en bout).
- 🔄 **La courbe couvre 30 jours, pas « depuis le début »** — choix assumé de lisibilité sur
  375 px, à retrancher avec Pablo.
- 🔄 **Le samedi ne pose pas les trois questions** (voir §3) — à décider.
- 🔄 Il ne s'ouvre que **quand l'app est ouverte**. Pour qu'il arrive de lui-même le soir, il
  faut le brancher sur `assets/notifs.js` (le rappel du soir existe, il pointe vers le
  parcours).

**Guide « Ma journée »**
- ✅ **Livré** (août 2026) — `assets/journee.js`, détail en §3. Arc de jalons qui défile de
  droite à gauche, version longue à la première ouverture du jour, version courte aux moments
  clés. Branché sur `menu.html`/`www/index.html`, `suivi.html` et `repas.html` (+ copies `www/`).
- ✅ **Refonte du 9 août 2026** (« beaucoup trop d'éléments ») : séquence en quatre temps —
  bonjour seul, arc seul, jour/date/étape/bouton, envol vers la fonction. Neuf blocs de texte
  retirés de la scène finale, V vert et barillet ajoutés, et le **bandeau très sobre** en tête
  de `menu.html`. Détail en §3.
- ✅ Vérifié en navigateur (colonne 375 × 812) sur **cinq scénarios**, avec des doublures
  complètes et une horloge pilotée : 8 h rien de fait, 12 h 40 avec recette prévue, 21 h 50 tout
  fait, 9 h semaine non planifiée, 16 h avec le midi jamais noté (jalon « manqué »). Vérifié
  aussi que l'arc **se déplace réellement** entre deux instants, que le déclencheur ouvre une
  fois par jour puis une fois par créneau (3ᵉ passage silencieux, réouverture au dîner), et que
  l'étape « Planifier » disparaît quand `planning.js` n'est pas chargé.
- 🔄 **Non vérifié avec une vraie session** : toutes les lectures (`meals`, `onboarding`,
  `questionnaire_alim`, `planning_semaine`) n'ont tourné que contre des doublures — il faut un
  mot de passe de compte, que je n'ai pas. Le calcul, lui, est celui de `NattyCreneaux` et de
  `NattyPlanning`, déjà éprouvés ailleurs.
- 🔄 **Non vérifié sur téléphone** : le rythme des scènes, le défilement de l'arc et la zone
  sûre en bas n'ont pu être jugés qu'en navigateur.
- 🔄 Les moments clés ne se déclenchent que **quand l'app est ouverte**. Pour qu'ils arrivent
  d'eux-mêmes, il faut passer par les notifications (`assets/notifs.js` envoie déjà un rappel à
  midi vers `suivi.html`, et le rappel du soir vers le parcours) — le guide prend alors le relais
  à l'ouverture. Une notification qui ouvrirait directement le guide reste à faire.

**Planification de la semaine**
- ✅ **Le nombre de repas placés n'est plus écrit en dur** (2026-08-11). Deux textes disaient
  « Cinq repas » en toutes lettres — l'invitation et le titre du calendrier — du temps où la
  génération rendait invariablement 2 recettes + 3 plats macro. Le compteur juste en dessous,
  lui, a toujours dit le vrai chiffre : une ligne à 7 recettes affichait donc « Cinq repas »
  au-dessus de « 10 repas planifiés sur 21 ». Le titre lit `plan.repas.length`, l'invitation
  `nbAPlacer()`.
- ⚠️ **Combien de repas peut-on placer, et par quel levier.** `placer()` boucle sur
  `['p','g','l']` : **exactement trois plats macro sont placés, quel que soit leur nombre dans
  `conseils_json`**. Le seul levier est donc le nombre de RECETTES, dont la boucle est
  générique. 10 repas = 7 recettes + 3 plats macro.
  Plafond réel : les créneaux que la personne se réserve. Le défaut est
  `[false, true, true]` (petit-déjeuner acheté, midi et soir préparés), soit **14 cases
  libres** — 10 y tiennent. Quelqu'un qui décoche un créneau global tombe à 7 et le placement
  s'arrête là, sans le dire.
- 🔄 **`NB_RECETTES` reste à 2 dans `api/_generation.js`**, et le monter n'est pas gratuit :
  2 recettes détaillées demandent déjà ~85 s, `maxDuration` de `generer-conseils` vaut 180 s.
  À 7 recettes la génération dépasserait très probablement le plafond — et une génération
  coupée ne rend rien du tout, ce qui est pire que 5 repas. Si l'on veut 10 repas pour tout le
  monde, il faut soit découper la génération en deux appels, soit rendre les repas
  supplémentaires courts (sans étapes, comme les plats macro) et généraliser la boucle de
  `placer()`.
- 🔄 **Les 7 recettes se partagent 2 photos** (`PHOTOS[k % PHOTOS.length]`) : le dépôt n'a que
  `plat-demo1/2-week.png`. À 2 recettes ça passait, à 7 la répétition saute aux yeux.
- ℹ️ **Le compte `ansermet.pablo@gmail.com` a reçu une génération de 10 repas** semée à la main
  le 2026-08-11 (7 recettes + 3 plats macro, `semaine` = le lundi courant). Elle sera
  **écrasée** par la prochaine génération réelle — le cron du lundi, ou un
  « ↻ » depuis l'overlay des conseils — qui repassera à 5 tant que `NB_RECETTES` vaut 2.
- ✅ **Séquence complète livrée** (août 2026) — `assets/planning.js`, détail en §3. Bonjour →
  invitation → deux questions → placement → calendrier → livraison → validation, puis le
  calendrier dans « Ma semaine » en haut de `repas.html`. Branchée sur `menu.html`/
  `www/index.html` (déclencheur à 5 s) et `repas.html` (panneau), copies `www/` faites.
- ✅ Vérifié en navigateur (colonne mobile 375 px), avec un `Natty` factice et 28 jours de
  repas volontairement pauvres en protéines le midi : les 3 plats macro et les 2 recettes se
  placent aux bons créneaux (le plat protéines atterrit bien sur un midi), le compteur affiche
  « 5 repas planifiés sur 21 », le repli local s'annonce quand l'écriture en base échoue,
  la validation affiche bien la coche verte `#34c759`, et le panneau « Ma semaine » rend les
  7 jours sans défilement.
- ✅ **`natty_planning.sql` exécuté** — vérifié le 2026-08-05 à la clé anon : `planning_semaine`
  répond `[]` (la table existe, la RLS filtre) et non `PGRST205`. Le plan suit donc bien
  l'utilisateur d'un appareil à l'autre. Cette entrée réclamait le SQL depuis plusieurs
  sessions : il était fait.
  > ⚠️ La table manquait à la liste `TABLES_USER` d'`api/supprimer-compte.js` — un compte
  > supprimé laissait ses plans derrière lui, donc *quand la personne est chez elle et ce
  > qu'elle mange*. Ajoutée.
- 🔄 **Non vérifié avec une vraie session** : les lectures `meals`/`onboarding`/
  `questionnaire_alim` et l'appel `/api/claude` des 3 plats macro n'ont tourné que contre des
  doublures. Il faut un compte pour aller plus loin.
- ✅ **Le plan se consomme** (août 2026) : un créneau planifié qui a reçu son repas passe au
  vert dans les deux calendriers, l'en-tête dit « N repas sur 5 déjà faits », et un repas
  enregistré hors du plan laisse un point. Relu en base, jamais coché à la main — détail et
  raison en §3. Vérifié : 3 créneaux cochés sur des données de test, et un plat ajouté en
  cours de session marque son créneau **sans recharger la page**.
- ✅ **Réglage jour par jour livré** (la maquette 13 de Pablo) : chevron, sept traits, segments
  « Je prépare / J'achète », et « Tout voir d'un coup » vers la grille. Vérifié : les choix
  tiennent en revenant en arrière, une seule carte dans le DOM après sept passages (pas
  d'empilement, cf. le bug connu de `narration.html`).
- ✅ **Génération unique** (août 2026, demande de Pablo) : les 3 plats macro sortent du même
  appel que les conseils et les recettes (`conseils_json.plats_macro`). `assets/planning.js`
  n'appelle plus l'IA du tout — il lit et place. **Vérifié contre l'API réelle** : 6/6 conseils,
  2 recettes de 11 et 10 étapes, 3/3 plats macro avec leurs macros et leur « pourquoi » ancré
  dans le profil, aucune clé `illu` inconnue, JSON complet (15 730 caractères) en **85,4 s**.
- ✅ **Carte « Ma semaine » refaite** : noire, jours en colonnes, ~115 px de haut au lieu d'une
  carte plus haute que le repas du jour. La fiche d'un repas passe au noir aussi.
- ✅ **Les 3 plats macro ont leur image** (2026-08-12) : ils se choisissent eux aussi dans le
  catalogue (`cle` demandée au prompt, validée par `normaliserPlatsMacro`), donc photo ou
  illustration comme les recettes. Vérifié contre l'API réelle : **3/3 ancrés**, et le modèle
  a pioché dans « Le quotidien » — cohérent, un plat macro est un correctif simple, pas une
  découverte. Une clé inconnue est effacée : le plat garde son emoji, ce qui est un manque
  visible plutôt que la photo d'un plat voisin.
  ~~Ancien état : seulement leur emoji ; les deux seules photos de~~
  plats du dépôt (`plat-demo1/2-week.png`) sont des plats précis : les coller sur « Poulet
  rôti » serait un mensonge à l'écran. Il faut de vraies photos, fournies par Pablo (règle §9
  #24 : on ne va pas en chercher sur le web).

**Thème sombre**
- ✅ **Livré** (août 2026) — `assets/theme.js` + un pendant `[data-theme="dark"]`
  sur chaque écran, et l'interrupteur « Mode sombre » en tête des réglages de
  `profil.html`. Détail en §3, décisions en §5/§6, pièges en §7.
- ✅ Couvre les **six écrans de la nav** (suivi, repas, menu/`www/index`,
  social, coaching, profil), les **écrans d'entrée** (login, onboarding,
  questionnaire-alim), **chat**, **offre** et les **trois pages légales** ;
  plus les modules injectés `nav.js`, `core.js` (`Natty.confirmer`),
  `generation.js`, `liste.js`, `minijeux.js`, `recette.js`.
- ✅ Vérifié en navigateur (colonne 375 px) sur chacun de ces écrans, dans les
  **deux** thèmes — le clair a été recontrôlé après coup, et c'est là qu'a été
  attrapée la régression du `:root` coupé en deux (§7). Balayage automatique
  des fonds restés clairs : plus rien d'involontaire.
- 🔄 **Non vérifié sur téléphone** : la barre d'état (`theme-color`) et les
  contrôles natifs (`color-scheme`) n'ont pu être testés qu'en navigateur.
  À regarder au prochain build iOS, en même temps que le reste.
- 🔄 **Le suivi « en direct » du réglage système n'a pas pu être vérifié.**
  L'émulation `prefers-color-scheme` des outils de développement change bien la
  requête média mais **ne déclenche pas l'événement `change`** — mesuré : un
  écouteur posé à la main juste avant la bascule reçoit 0 événement, donc c'est
  le banc de test, pas le code. La résolution, elle, est juste (`appliquer()`
  appelé à la main rend le bon thème). Au pire, en `auto`, la bascule du
  téléphone se verrait au changement d'écran suivant, chaque page rejouant
  `appliquer()` au chargement.
- 🔄 **`narration.html` volontairement hors périmètre** (§5). C'est le seul
  écran de l'app qui reste blanc quand le reste est sombre.
- 🔄 `admin.html` et l'ancien `index.html` restent clairs — écrans de bureau.

**Notifications**
- ✅ **Rappel quotidien livré** — `assets/notifs.js` + interrupteur dans `profil.html`
  (voir §3). `@capacitor/local-notifications` installé, `npx cap sync ios` fait.
- ✅ Vérifié sur simulateur iPhone 17 Pro (iOS 26.3) : demande d'autorisation, planification,
  et **notification réellement délivrée** avec le bon texte.
- 🔄 **Non vérifié** : le tap sur la notification → `narration.html`. Le code est en place
  (`localNotificationActionPerformed` + liste blanche de routes), mais la cellule du centre de
  notifications du simulateur n'a pas réagi aux taps synthétiques. À confirmer sur un téléphone.
- 🔄 **Android jamais compilé** (comme le reste du projet) : le canal, l'icône de statut et
  la permission `POST_NOTIFICATIONS` n'ont pas pu être testés.
- ✅ **Push serveur — code écrit et testé aussi loin que possible sans un iPhone signé.**
  (La clé Apple est donnée pour posée depuis le 2026-08-15 ; ce qui bloque maintenant est
  le jeton, pas la clé — voir le point 1 ci-dessous.)
  `assets/push.js`, `api/_apns.js`, `api/_nutrition.js`,
  `api/rappel-macros.js`, `api/push-amis.js` (le diagnostic ex-`push-test.js`
  y est fusionné depuis le 2026-09-25, §3), `natty_push.sql`, plugin installé,
  capability + entitlement iOS en place, `AppDelegate` complété. Détail en §3.
  **Vérifié** : signature ES256 (64 octets, r|s), calcul des macros identique à l'app sur
  10 repas réels, les deux endpoints en dry-run sur les vraies données (rappel du soir avec
  le bon reste en grammes, agrégation « Hélène a ajouté 4 plats », et le filtre de
  confidentialité qui fait tomber 11 repas à 7), payload reçu par le plugin sur simulateur
  (`xcrun simctl push`).

  🔄 **Ce qui manque, et qui n'est PAS du code :**
  1. 📣 **La clé APNs — POSÉE, dit Pablo (2026-08-15). NON VÉRIFIÉE, ET ELLE NE PEUT PAS
     L'ÊTRE D'ICI.** Cette ligne est un rapport, pas une mesure, et il faut la lire comme
     telle jusqu'à ce que quelqu'un lance la commande ci-dessous.
     > ⚠️ **Pourquoi c'est invérifiable de l'extérieur, et c'est voulu.** Le seul endpoint
     > qui rend compte de la configuration APNs est `api/push-test`, et il commence par
     > `autorise(req)` : sans `CRON_SECRET` il répond **401**, exactement comme avec un
     > mauvais secret. Mesuré le 2026-08-15 sur la prod — `/api/push-test`,
     > `/api/push-test?secret=faux` et `/api/rappel-macros?dry=1` répondent **tous les trois
     > 401 `Unauthorized`**. C'est la bonne nouvelle sur le fail-closed (cf. l'encadré des
     > crons), et c'est précisément ce qui empêche de distinguer « clé posée » de « clé
     > absente » sans le secret. Ne pas conclure d'un 401 : il ne dit rien de la clé.
     > ⚠️ `api/push-test` a depuis été fusionné dans `api/push-amis` (§3, 2026-09-25) —
     > la mesure ci-dessus, datée, reste vraie pour l'endpoint qui existait ce jour-là ;
     > la commande à lancer AUJOURD'HUI est celle qui suit.
     > **La commande qui tranche**, à lancer avec le `CRON_SECRET` lu dans Vercel →
     > Settings → Environment Variables :
     > ```
     > curl "https://natty-suivi.vercel.app/api/push-amis?diag=1&secret=<CRON_SECRET>"
     > ```
     > Elle rend `cle_apns`, `equipe`, `topic`, `environnement`, `cle_supabase` et le nombre
     > d'appareils. ⚠️ **`equipe` et `topic` ont un DÉFAUT dans le code** (`DJLW82GU5A` et
     > `com.nattynutrition.app`) : les voir affichés ne prouve donc pas que les variables
     > existent — le libellé « (défaut — …) » est là pour ça, et c'est lui qu'il faut lire.
     > `cle_apns`, elle, n'a pas de défaut : c'est la seule des cinq qui répond vraiment à la
     > question.
     ⚠️ **Et une clé posée ne suffit pas à envoyer quoi que ce soit.** Relevé en base le
     2026-08-15 : `appareils` est **toujours à 0 ligne** (`push_etat` à 0 aussi,
     `push_config` à 1). Il n'existe donc **aucun jeton APNs**, donc aucune notification ne
     peut atteindre qui que ce soit, quelle que soit la clé. Le point 3 (build signé sur un
     vrai iPhone) est ce qui produit le premier jeton — c'est lui le vrai blocage
     aujourd'hui, pas la clé. Le jour où `appareils` passe à 1, l'envoi est testable pour de
     bon.

     Rappel de ce que la clé doit être (Apple Developer → Keys → Apple Push Notifications
     service, Team **`DJLW82GU5A`** — l'équipe **Natty**, depuis l'achat de la licence Apple
     Developer Program le 2026-08-10 ; l'ancien `SAZQ9AFAMZ` était le compte **individuel**
     de Pablo et ne sert plus).
     > ⚠️ **Une clé `.p8` appartient à UNE équipe.** Si une clé avait été créée sous le
     > compte individuel, elle ne peut pas signer pour l'app de l'équipe Natty : il en faut
     > une **nouvelle**, donc `APNS_KEY_ID` **et** `APNS_P8` changent avec `APNS_TEAM_ID`.
     > Les trois se posent ensemble, jamais l'une sans les autres — un `iss` qui ne
     > correspond pas à l'équipe signataire de l'app se paie d'un **403 sans un mot**
     > d'explication (voir l'encadré `dsaEncoding` plus haut, même symptôme, autre cause).
     Puis sur Vercel : `APNS_KEY_ID`, `APNS_P8` (contenu du .p8),
     `APNS_TEAM_ID`, `APNS_TOPIC` = **`com.nattynutrition.app`** (le bundle id, **le même partout**
     depuis le 2026-08-10 — voir §11), `APNS_ENV` = `sandbox` pour un build
     Xcode, `production` pour TestFlight/App Store. Plus `CRON_SECRET` et
     `SUPABASE_SERVICE_KEY` s'ils manquent. Vérification : `GET /api/push-amis?diag=1&secret=…`.
  2. ✅ **`natty_push.sql` — EXÉCUTÉ.** Relevé le 2026-08-12 : `appareils`, `push_etat` et
     `push_config` existent toutes les trois, **RLS activée et aucune policy** sur les deux
     dernières — exactement l'état voulu (illisibles à la clé anon, lues par la seule fonction
     `SECURITY DEFINER`). `push_config` porte **1 ligne**, donc le secret y a bien été semé et
     le `REMPLACER_PAR_LE_CRON_SECRET` du fichier a été remplacé. `appareils` est à **0 ligne**,
     ce qui est normal et attendu : aucun jeton APNs réel ne peut exister tant que l'app n'a
     pas tourné sur un iPhone signé (un simulateur n'en produit pas). Recompté le
     2026-08-15 : **toujours 0**. Il ne reste donc, de toute cette liste, que la clé Apple
     (donnée pour posée, à confirmer par la commande du point 1) et le build signé — et
     c'est le build qui commande, puisque c'est lui qui produit le premier jeton.
  3. **Un build signé.** ⚠️ Le `CODE_SIGNING_ALLOWED=NO` documenté en §11 empêche l'embarquement
     de l'entitlement : l'enregistrement échoue alors avec « aucune autorisation
     *aps-environment* valide » (constaté). L'entitlement lui-même est correct — le
     `App.app-Simulated.xcent` généré porte bien `aps-environment: development` et
     l'identifiant d'application préfixé de l'équipe. Il vaut désormais
     **`DJLW82GU5A.com.nattynutrition.app`** ; le relevé d'origine disait
     `SAZQ9AFAMZ.com.pabloansermet.nattysuivi` — les DEUX moitiés ont changé le 2026-08-10
     (équipe et bundle id), donc une capture ou une note antérieure à cette date est fausse
     de bout en bout. **Un simulateur ne peut de toute façon pas
     obtenir de vrai jeton APNs** : le premier jeton réel viendra d'un iPhone.
  4. ✅ **Crons : réglé.** `{ "path": "/api/rappel-macros", "schedule": "0 16 * * *" }` ajouté
     à `vercel.json` avec l'accord de Pablo (16 h UTC = 18 h à Paris en été, 17 h en hiver —
     Vercel ne connaît que l'UTC). Un cron quotidien passe sans problème : mesuré le
     2026-08-03 dans Vercel → Observability, les 12 crons hebdo déclarés se sont bien exécutés.
     **`push-amis` ne dépend plus d'un cron du tout** : Pablo a tranché pour le déclencheur
     Supabase (`pg_net`), donc la question d'une cadence courte ne se pose plus.
  5. **Android : bloqué en amont.** Le plugin passe par Firebase Cloud Messaging et exige un
     `google-services.json` (donc un projet Firebase) ; l'app Android n'a de toute façon jamais
     été compilée. `appareils.plateforme` est prévu pour accueillir des jetons FCM sans changer
     de schéma.

**Génération de la semaine (conseils + recettes + liste de courses)**
- ✅ **Les recettes se CHOISISSENT dans le catalogue** (2026-08-12) — règle 0 du prompt, clé
  validée par `ancrerAuCatalogue()`. C'est ce qui donne à chaque plat de la semaine sa vraie
  photo, au lieu des deux images de démonstration qui tournaient (§3, `assets/plats-illu.js`).
- ✅ **Vérifié contre l'API RÉELLE, trois générations complètes** (2026-08-12, via le proxy
  `/api/claude` avec le prompt réel) : **6/6 recettes ancrées au catalogue**, clés existantes
  (`thai-pad-thai-crevettes`, `mar-tajine-citron`, `viet-poisson-vapeur`, `tur-kisir`,
  `thai-pad-thai-poulet`, `quo-saumon-riz`), noms alignés sur le catalogue, 11 à 12 étapes par
  recette, 3 plats macro, 6/6 conseils, **aucune clé `illu` inconnue**, et les photos des plats
  choisis présentes sur disque. Le modèle n'a jamais inventé de plat.
- ℹ️ **Les plats du quotidien ne sortent pas pour tous les profils, et c'est correct.** Sur les
  deux générations au profil de Pablo (défi « variété », envie de cuisine vietnamienne), les
  quatre plats tirés étaient des cuisines du monde — la règle 2 pousse justement à se démarquer
  de la semaine écoulée. Contrôle à profil opposé (« pas le temps », aucune envie de
  découverte) : `quo-saumon-riz` sort immédiatement. Les 20 plats du quotidien sont donc
  atteignables, ils perdent simplement face à un profil qui demande de la découverte.
- 🔄 **La marge de durée a fondu.** Le catalogue ajoute ~3 300 jetons d'entrée : mesuré
  **95 à 107 s** contre ~85 s avant, pour un `maxDuration` de 180 s sur `generer-conseils`.
  Ça passe, mais il reste moins de marge qu'avant — à surveiller si le catalogue grossit
  beaucoup, et c'est une raison de plus de ne pas monter `NB_RECETTES`.
- ⚠️ **`/api/claude` normalise la réponse en `{text}`**, il ne rend pas la forme brute
  `{content:[{text}]}` de l'API Anthropic — que lit, elle, `api/_generation.js`, qui appelle
  l'API en direct. Un banc qui passe par le proxy et lit `content[0].text` conclut « JSON
  illisible » sur une réponse parfaite (erreur commise en écrivant cette vérification).
- ✅ **Une seule génération, côté serveur, pour tous les écrans** (août 2026) : `api/_generation.js`
  + `api/generer-conseils.js` + `assets/generation.js`. Un appui sur un bouton, une attente
  plein écran avec barre de progression, et ensuite **plus aucune régénération** — tous les écrans
  lisent `profil_conseils` jusqu'au lundi suivant. Détail et mesures en §3, causes du blocage
  précédent en §7.
- ✅ **Quitter l'écran ne perd plus rien** : le travail est sur le serveur, l'attente se reprend
  sur n'importe quel écran (drapeau `localStorage`), et « Continuer en arrière-plan » laisse une
  pastille. Vérifié en navigateur : passage Repas → Suivi en cours de génération, l'attente
  reprend au bon palier et au bon pourcentage ; à l'aboutissement, conseils et recettes
  s'affichent d'eux-mêmes sans que l'utilisateur touche à quoi que ce soit.
- ✅ `assets/reco.js` ne génère plus la semaine (`genererTout`, `genererSemaine`,
  `enregistrerTout`, `enregistrerSemaine` retirés) : il ne reste que `recommander()` pour
  « Découvrir » et la LECTURE du cache. Un seul écrivain pour `profil_conseils`.
- 🔄 **Non vérifié en conditions réelles** : l'endpoint n'a pas encore tourné avec une vraie
  session (il faut un mot de passe de compte, que je n'ai pas). Le contenu, lui, a été validé
  contre l'API réelle bout en bout.
- 🔄 « Découvrir » (`assets/minijeux.js` → `recommander(3, contrainte)`) reste un appel **depuis la
  page**. Son plafond de jetons est corrigé, mais 3 recettes demandent ~100 s : à vérifier sur
  téléphone, et à basculer côté serveur si ça échoue.

**Améliorations index.html**
- ✅ **Action de la semaine du nutritionniste — livrée** (août 2026). Carte noire en tête de
  `suivi.html` (`#actionSemaine`), alimentée par `notes_nutritionniste.action_semaine`.
  La colonne `note` est la note **interne** du nutritionniste : elle ne sort jamais de
  l'admin, seule `action_semaine` s'adresse au client (vérifié : la note de test n'apparaît
  nulle part dans la page). Passé 21 jours, le libellé devient « Dernière action de ton
  nutritionniste » plutôt que de faire passer une consigne d'un mois pour celle de la semaine.
  Chargée indépendamment de l'abonnement.
  > ⚠️ **Bug bloquant trouvé et corrigé au passage** : `sauvegarderNotes()` d'`admin.html`
  > postait sans `?on_conflict=client_id` — **409 dès la 2ᵉ sauvegarde** pour un même client
  > (mesuré en base : 201 puis 409). Le nutritionniste pouvait écrire son action une fois et
  > ne jamais la corriger. Même piège que `meal_likes`/`membre_amis`, voir §3.
- ~~Analyse de plat par IA (photo → macros)~~ — **déjà livré** (`analyserAvecIA()`/`saveIA()`), ce n'était pas un backend à créer mais une feature existante mal documentée. Corrigé en §3.

**Admin**
- ✅ **Calendrier commandes — corrigé** (août 2026). Ce n'était pas un « reset à 0 » :
  `getLundiSemaineAdmin()` **applique déjà** `semaineOffset` (elle appelle
  `getLundi(semaineOffset)`), et `chargerCommandesCalendrier()` le rajoutait. Un clic sur
  « semaine suivante » sautait donc **deux** semaines, et le libellé d'`updateSemaineLabel()`
  — qui ne compte l'offset qu'une fois — désignait une autre semaine que les données
  affichées. Mesuré avant/après : offset 1 interrogeait le 16 août au lieu du 10.
  Vérifié en navigateur : 3 → 10 → 17 août, libellé et requête d'accord.
- ✅ **Badge abonnement dans la liste clients — livré** (août 2026). Il n'existait pas du
  tout : « badge logic à corriger » désignait une feature absente, pas un bug. La liste
  affiche désormais « ★ Abonné » (noir plein, seule pastille pleine de la carte) ou
  « Sans abonnement ». L'info vient d'`abonnements?statut=eq.actif`, pas d'`onboarding`.
  > ⚠️ **`abonnements.formule` est nulle sur les lignes réelles** (le webhook ne la
  > renseigne que s'il retrouve le priceId). La pastille se fonde donc sur la **présence**
  > de la ligne, pas sur la formule — sinon elle affichait « Sans abonnement » à quelqu'un
  > qui paie (défaut attrapé au test : 0 abonné détecté sur 2 réels).

**Sécurité**
- ✅ **`api/claude.js` REFERMÉ** (2026-08-13) : session obligatoire, jeton vérifié auprès de
  GoTrue avec la clé service — jamais avec le jeton de l'appelant. On ne contrôle QUE l'existence
  d'une session : il n'y a pas de `user_id` dans le corps, donc rien à faire correspondre.
  **Mesuré en direct de part et d'autre du déploiement : 200 avant, 401 « Session requise »
  après.** Les plafonds (16 000 jetons, 80 000 caractères, image 6 Mo) restent — une session
  vole, et un compte légitime peut partir en boucle.
  ~~Ancien état :~~ proxy OUVERT vers l'API Anthropic payante. Relevé le 2026-08-12 en s'en
  servant pour valider la règle 0 — trois générations complètes, ~9 400 jetons chacune, sans la
  moindre clé.
  ⚠️ **Il y avait 14 sites d'appel, pas « quelques-uns »**, et aucun n'envoyait de jeton. Le
  recensement était le vrai travail :
  `assets/ajout.js` ×3, `assets/garde-manger.js`, `assets/reco.js`, `suivi.html` ×3 passent
  désormais par **`Natty.enTetesIA()`** (nouveau dans `core.js`, il s'appuie sur `jeton()` donc
  rafraîchit la session — sans quoi un jeton périmé aurait donné un 401 sur l'analyse photo,
  c'est-à-dire sur le geste central de l'app) ; `narration.html` lit la session en
  **localStorage** parce qu'il ne charge pas `core.js` (autonome par choix), et sa vérification
  de photo étant fail-open un 401 accepte la photo ; `admin.html` envoie `jetonStaff()` ;
  l'ancien `index.html` a **cinq** appels sans session qui repartent tous en 401 — même
  arbitrage que `save-conseils`, cette page ne lit déjà plus rien sous RLS.
  ⚠️ **`Authorization` ajouté à `Access-Control-Allow-Headers`** : sans lui le pré-vol CORS
  rejette l'en-tête et l'appel arrive sans jeton depuis un navigateur, donc en 401 alors que
  l'appelant l'avait bien envoyé. Vérifié en production, l'en-tête est bien annoncé.
  ⚠️ **Fail-closed si `SUPABASE_SERVICE_KEY` manque**, ce qui couperait TOUTE l'IA de l'app.
  Vérifié avant de s'y engager : `POST /api/save-conseils` avec un `user_id` bidon répond
  « Session requise » (401) et non « clé manquante » (500) — la variable est donc posée. La
  sonde fonctionne parce que `save-conseils` teste la clé **avant** le jeton.
- ✅ **`api/save-conseils.js` REFERMÉ** (2026-08-12) : session obligatoire, jeton vérifié auprès de GoTrue avec la clé service, et refus si `auth.uid()` ne vaut pas le `user_id` demandé. Coût assumé : l'ancien `index.html` perd l'écriture — mais il ne lit déjà plus rien sous RLS. Détail dans l'en-tête du fichier. ~~Ancien état :~~ **n'était PAS authentifié, et écrivait avec la clé service.**
  Il accepte un POST anonyme portant n'importe quel `user_id` et écrase la ligne
  `profil_conseils` correspondante (la clé primaire étant `user_id`, l'upsert met à jour, il
  ne duplique pas). N'importe qui connaissant l'URL peut donc remplacer les conseils, les
  recettes et la liste de courses de n'importe quel membre — la RLS n'y peut rien, elle est
  contournée par la clé service. Relevé le 2026-08-11 en s'en servant pour semer une
  génération (voir « 10 repas à planifier » ci-dessous) : ça a marché du premier coup, sans
  la moindre authentification.
  ⚠️ **Ne pas le fermer sans regarder qui l'appelle** : l'ancien `index.html` (dashboard web)
  s'en sert encore, et c'est la seule voie d'écriture depuis août 2026 pour lui. La parade
  cohérente avec le reste du dépôt est celle d'`api/recalc-macros.js` — exiger un JWT et
  vérifier que `auth.uid()` vaut le `user_id` demandé.
- ✅ **`api/conseils-hebdo` est fail-closed** (relu le 2026-08-12 : `if (!process.env.CRON_SECRET || secret !== …) return 401`, et `autorise()` d'`_apns.js` fait de même). L'entrée qui suivait disait le contraire — elle décrivait un état corrigé depuis. ~~Ancien texte : ouvert si `CRON_SECRET` n'est pas configurée~~ : la garde
  compare `secret !== process.env.CRON_SECRET`, donc `undefined === undefined` laisse passer
  n'importe qui — et chaque appel consomme l'API Claude. Volontairement **pas** rendu
  fail-closed : si la variable n'existe pas encore sur Vercel, ça couperait net la génération
  hebdomadaire. À trancher avec Pablo — une fois `CRON_SECRET` posée (elle l'est de toute
  façon pour le push), remplacer la ligne par la garde d'`_apns.js` (`autorise`).
- ✅ Signature Stripe vérifiée dans `api/webhook.js` (voir §3/§7) — reste à ajouter `STRIPE_WEBHOOK_SECRET` sur Vercel avant déploiement.
- ✅ **`api/conseils-hebdo` verrouillé** (août 2026) : garde fail-closed, et les trois formes
  du secret acceptées. Pablo a confirmé que `CRON_SECRET` existe sur Vercel.
- ✅ **[PRIORITÉ SÉCURITÉ] RLS — ACTIVÉE. Pablo a exécuté `natty_rls.sql` le 2026-08-04.**
  Le trou de départ (mesuré le 2026-08-03) : avec la seule clé anon publique, lecture de
  **toutes** les tables — 31 profils, 66 repas, les conversations privées avec le
  nutritionniste, les allergies, les poids, les âges — et **écriture sur les données
  d'autrui** (`PATCH` sur l'`onboarding` d'un autre membre → **204**).
  **Relevé après activation**, refait table par table avec la clé anon : `onboarding`,
  `meals`, `meal_ingredients`, `messages`, `nutrition_scores`, `questionnaire_alim`,
  `profil_conseils`, `notes_nutritionniste`, `daily_macros`, `challenges`, `membre_*`,
  `meal_likes`, `meal_vues`, `staff`, `appareils`, `push_etat`, `rdv`, `plans_repas`,
  `stocks_mp`, `recettes*`, `ingredients_base`, `offres_clients` → **0 ligne**.
  `staff_configure()` renvoie `true` (les mots de passe partagés sont donc refusés) et
  `nutritionnistes.mdp_hash` a bien été supprimée.
  > ✅ **REFERMÉE — étape 5 exécutée par Pablo le 2026-08-05.** Relevé refait le jour même
  > avec la seule clé anon publique : `abonnements` **0**, `commandes` **0**, `plats_menu`
  > **0**, `nutritionnistes` **0**, et `membre_public` répond `42501 permission denied for
  > view` (le `revoke` a porté). Plus rien de personnel ne sort de la base sans compte.
  > Vérifié aussi, par la même méthode : `meals.partage` et `meals.analyse_json` **existent**
  > (une colonne absente répond `42703`, une colonne présente sous RLS répond `[]` — le test
  > de contrôle sur une colonne inventée confirme la lecture). Donc « Garder pour moi » et le
  > cache d'analyse d'un plat fonctionnent réellement, sans repli silencieux.
  > ✅ **`garde_manger` existe** (`natty_garde_manger.sql`, exécuté le 2026-08-05) : RLS
  > activée, policy « soi seulement », INSERT anon refusé en `42501`. Le garde-manger suit
  > désormais l'utilisateur d'un appareil à l'autre.
  >
  > **Déployé le 2026-08-04** : `main` sert le code d'app-native (vérifié en prod —
  > `POST /api/generer-conseils` répond « Session requise », ce qui n'existe que sur cette
  > branche). Il reste **l'étape 5** à coller : mesuré le même jour, `abonnements` (2),
  > `commandes` (3), `plats_menu` (3), `nutritionnistes` (3) et la vue `membre_public` (26
  > prénoms + poids + TDEE) répondent **encore à la clé anon publique**. Le runbook est
  > `natty_avant_publication.sql` § 1, et sa seule précaution est que le § 5 de
  > `natty_staff.sql` soit passé — sinon l'admin perd la vue sur les abonnements.
  > Contexte historique de ce point (à conserver, il explique le séquencement) :
  > **la prod était éteinte.** `natty-suivi.vercel.app` est déployé depuis **`main`**, dont
  > l'`index.html` parle à Supabase avec la clé anon et **rien d'autre**
  > (`Authorization: Bearer SB_KEY`, 7 occurrences). Toutes les tables qu'il lit
  > renvoient désormais `[]` — en HTTP **200**, donc sans la moindre erreur visible :
  > tableau de bord vide, macros par défaut, historique vide, messagerie vide.
  > **Déployer `app-native` sur `main` n'est plus une option de confort, c'est la
  > réparation** : c'est cette branche qui porte `assets/core.js` (JWT) et
  > `SESSION_OBLIGATOIRE`. Voir aussi §11.
  > ⚠️ Il reste **quatre tables et une vue** ouvertes à la clé anon — `abonnements` (2
  > lignes), `commandes` (3), `plats_menu` (3), `nutritionnistes` (3), `membre_public`
  > (26 : prénom, poids, tdee ; une vue, donc un GRANT et non une policy). C'est
  > aujourd'hui **tout ce qui répond encore à la prod** : le bloc qui les referme est
  > l'**étape 5 de `natty_rls.sql`**, à ne coller **qu'après** le déploiement.
  Les trois points qui bloquaient l'activation, pour mémoire :
  1. ✅ **`admin.html` a maintenant une identité en base** (option A, tranchée par Pablo le
     2026-08-03), **et les comptes existent** : `staff_configure()` renvoie `true`, donc le
     mode de secours par mots de passe partagés est fermé, de lui-même et sans
     redéploiement. Le back-office se connecte par Supabase Auth, envoie le JWT de la
     personne connectée à PostgREST, et lit son rôle dans `staff` (`natty_staff.sql`).
     > ⚠️ **Trois restes de l'ancien monde retirés le 2026-08-04**, tous devenus faux par la
     > suppression de `nutritionnistes.mdp_hash` : l'ancienne `login()` (mot de passe maître
     > en clair + `btoa(pwd) === mdp_hash`) — déjà morte, `window.login` écrasant ce nom
     > avant la pose du listener, mais elle lisait une colonne disparue ; la reprise de
     > session `nutri_session`, qui rouvrait le back-office **sans jeton d'équipe** et donc
     > sur des tables fermées par la RLS (un écran d'apparence normale, vide de bout en
     > bout) ; et surtout `sauvegarderNutri()`, qui envoyait encore `mdp_hash` — PostgREST
     > refusant une colonne inconnue, **ajouter ou modifier un nutritionniste échouait
     > entièrement**. Le champ « Mot de passe » du formulaire d'équipe est remplacé par la
     > marche à suivre (compte Auth + ligne `staff`), affichée après l'enregistrement avec
     > l'identifiant de la fiche déjà rempli.
  2. ✅ **Fil social** : `social.js` lit désormais la vue `membre_public` au lieu
     d'`onboarding`/`questionnaire_alim` (commit `b7b6b9d`, session parallèle). La RLS
     filtrant des lignes et non des colonnes, c'est la vue qui restreint les colonnes.
  3. ✅ **Migration des sessions — faite** (août 2026). `SESSION_OBLIGATOIRE` est passé à
     `true` : un utilisateur sans session est renvoyé vers `login.html`, et s'il avait une
     identité héritée (`natty_token` / `?token=`) il arrive sur `login.html?reconnexion=1`
     avec un mot d'explication — il se croyait connecté, on ne le dépose pas devant un
     formulaire sans rien dire. L'identité héritée est effacée au passage, sinon la page
     suivante rejouait le même aller-retour. **Fait maintenant plutôt qu'au moment
     d'activer la RLS** : ce drapeau vivant dans le code et la RLS dans le SQL, les basculer
     ensemble se serait payé en écrans vides. Vérifié : hérité → message + nettoyage ;
     visiteur sans rien → `login.html` nu ; aucune boucle.
- ✅ **`nutritionnistes.mdp_hash` supprimée** (2026-08-04, fin de `natty_staff.sql`). Ce
  n'était pas un hachage mais du base64, réversible en une ligne, dans une table lisible
  avec la clé anon publique : les mots de passe de toute l'équipe étaient en clair pour qui
  savait regarder. Vérifié : la colonne n'existe plus (`42703`), et plus aucun code ne la
  demande. Les nutritionnistes entrent désormais par leur compte Auth.
- ✅ **`onboarding.html` branché sur la session** (2026-08-04). Il postait son profil avec la
  clé anon : une fois `onboarding` sous RLS, l'INSERT repartait en `42501` **à la dernière
  étape, après tout le questionnaire**. La page charge maintenant `assets/core.js`, tire son
  identité de la session (plus de `?token=` hex) et appelle `Natty.entetes()`.
  `requireAuth()` renvoie se connecter **avant** de faire remplir quoi que ce soit.
  ⚠️ Pas de `on_conflict=user_id` malgré le `merge-duplicates` : `onboarding.user_id` n'a
  aucune contrainte d'unicité (la table contient de vrais doublons), PostgREST répondrait
  `42P10`. C'est aussi pourquoi un second passage ajoute une ligne au lieu de corriger la
  première — à régler en base.
- ✅ `priceId` validé côté serveur dans `api/checkout.js` (allowlist des deux formules,
  commit `d6aafbe`).
- ✅ **Journalisation de `api/checkout.js` nettoyée** (août 2026) : le handler écrivait le
  body entier dans les logs Vercel — donc **l'adresse de livraison, l'email et le token de
  session** de chaque personne qui souscrit. Ne restent qu'un identifiant de formule et des
  booléens ; la réponse Stripe n'est tracée qu'en cas d'échec, et seulement son message.

### ✅ Fait (sessions précédentes)
- Chat temps réel Supabase Realtime
- Admin multi-nutritionniste
- Notifications email Resend
- Onboarding 7 étapes
- Module parcours gamifié `narration.html` : moteur kinetic porté et intégré, DA N&B uniforme, cinématiques (Bonjour, macros, cuisine/découpe, métabolisme), bibliothèque `K_SVG` (9 illustrations), jeu de la jauge canette/steak (sujets détourés `rembg`)

### ✅ [narration] Fait (session intégration — juillet 2026)
- Bug `.cta`/`fc-hint` (chevauchement bouton "Suivant" et indice de la flashcard) corrigé — en adoptant une version plus aboutie de `narration.html` fournie par Pablo (qui n'avait jamais eu la régression de l'animation de respiration `k_planBreathe` non plus)
- Bug de décalage vertical 84px après un beat classique (`document.body.scrollTop`) découvert en testant l'app dans le navigateur et corrigé — voir §7
- **`narration.html` intégré à `index.html`** : l'onglet "Progression" (bas de l'app) ouvre désormais `narration.html` en plein écran au lieu de l'ancien mini dashboard donuts/graphique (`#pageProg`, HTML/JS conservés mais devenus inaccessibles depuis la nav)
- `progression.html` (page orpheline concurrente) supprimée avec ses 2 endpoints
- **3 bugs de navigation trouvés et corrigés** (retour/carte inaccessibles pendant les scènes kinetic, carte invisible si ouverte pendant une scène kinetic, saut vers un mini-jeu depuis la carte qui laissait l'ancienne scène bloquée à l'écran) — voir §7 pour le détail
- **Vérification IA des photos de défi** : les 3 défis photo (macros/étiquette/accord) passent désormais par Claude vision (`k_verifyDefiPhoto`) avant de valider la photo, avec fail-open si l'API est indisponible — voir §3
- **Bibliothèque « motion Apple »** : 4 nouvelles entrées + 2 nouvelles sorties sobres ajoutées, et surtout `K_ENTERS`/`K_OUTS`/`k_pick()` (qui existaient sans jamais être appelés) branchés sur `k_sayToSeq()` et la fin de séquence kinetic — voir §3. **Chaque beat `say` (~24) varie désormais sa transition automatiquement**, ce qui répond en grande partie à "décliner le soin cinématique sur plus de notions" (avant : tous identiques sur `unblur`/`out-up`) sans avoir eu à récrire chaque beat à la main.

### 🔄 [narration] Reste à faire / à surveiller
- Valider sur **téléphone réel** le rythme des cinématiques, le figé net des scènes, et le jeu de la jauge
- Décliner un niveau de soin **cine hand-authored** (comme Bonjour/macros/cuisine) sur davantage de notions individuelles si voulu — la variété auto (ci-dessus) couvre déjà les beats `say`, mais un traitement sur-mesure reste possible notion par notion
- Basculer les images base64 → Cloudinary (`CLOUD_BASE`) pour repasser le fichier à ~60 Ko avant prod
- ~~Intégrer la feature au site~~ — **fait** : onglet Progression de `index.html` → `narration.html`. Reste éventuellement à revoir l'intégration Wix (iframe) si l'app entière y est encore embarquée.
- Fournir les vraies photos manquantes (étiquette, ustensiles, etc. — placeholders actuels)
- ⚠️ Vérifier manuellement le doublon visuel possible dans le jeu "Tier list" (voir §7) — probable artefact de test, pas confirmé
- Décider si `#pageProg` (ancien dashboard, code mort depuis le branchement vers `narration.html`) doit être nettoyé/supprimé de `index.html`, ou gardé en réserve

---

## 9. Règles pour Claude Code

1. **Lire le fichier avant de modifier** — ne jamais supposer son contenu
2. **`node --check` obligatoire** avant livraison — valide la syntaxe JS
3. **Vérifier `async async`** après toute correction de sbFetch — doublon fréquent
4. **Ne jamais utiliser postMessage Wix** pour `#html3` — URL params uniquement
5. **Vérifier `</body>` dans le fichier source** — souvent tronqué ; appender overlays + balises si manquants
6. **`lockScroll` = overflow:hidden** — jamais position:fixed (casse le scroll mobile)
7. **Overlays : style.display** (pas classList) pour les overlays injectés dynamiquement
8. **Inline onclick interdit** — `data-*` + `addEventListener` systématiquement
9. **Colonnes `profil_conseils`** : `conseils_json`, `recettes_json` et `liste_courses_json` existent et sont utilisables. En écriture, passer par `api/save-conseils.js`, qui n'écrit **que** les champs transmis (un appel partiel n'écrase plus le reste).
10. **Guard conseils = localStorage** (pas sessionStorage) pour persister entre rechargements
11. **Calcul stocks = par ingrédient** via `plans_repas → recettes → recettes_ingredients` — jamais par `plat_nom`
12. **Les macros d'un repas ne se redevinent pas** : elles sont sur la ligne
    `meal_ingredients` (`calories`, `proteins_g`, `carbs_g`, `fats_g`). La table `NT` de
    `core.js` est le **filet**, pas la source — tout écran qui recalcule doit passer par
    `Natty.calcMac`, qui applique cet ordre et signale les ingrédients inconnus (`.inconnus`).
13. **`ingredients_base` colonnes macros** : `cal_per_100g`, `prot_per_100g`, `gluc_per_100g`, `lip_per_100g`
13. **RLS** : `recettes`, `recettes_ingredients`, `recettes_etapes`, `profil_conseils` → RLS désactivé. Ne pas réactiver sans test.
14. **Demander confirmation** avant de modifier `vercel.json` ou `masterPage.js`
15. **SQL sans commentaires** dans Supabase SQL Editor — erreur de syntaxe garantie
16. **CREATE POLICY une par une** — pas en batch
17. **Ne jamais supposer l'existence de colonnes** — vérifier avec `information_schema.columns`
18. **Activer Realtime manuellement** sur toute nouvelle table utilisant les WebSockets
19. **Après chaque push GitHub**, attendre le redéploiement Vercel (statut Ready) avant de tester
20. **`window._factureProduitsCache`** — données facture dans array global avec `data-idx`, pas en JSON dans `data-produit`
31. **Compatibilité Capacitor** : signaler à Pablo toute décision qui dépendrait d'une API navigateur non supportée en WebView (voir §10), ou d'un chemin absolu qui casserait si l'app n'est plus servie depuis la racine du domaine
37. **Le zoom se coupe avec `touch-action`, jamais avec le seul `<meta viewport>`.** iOS ignore
    `user-scalable=no` depuis la version 10. Toute page nouvelle charge `assets/zoom.js` dans
    son `<head>`, juste après sa balise viewport — et si elle déclare un `touch-action` sur
    `body`, ce doit être `pan-x pan-y` et non `manipulation`, qui laisse passer la pincée.
35. **Une quantité se SAISIT dans une unité, elle se STOCKE en grammes.** Tout nouvel écran qui
    fait saisir un ingrédient passe par `assets/unites.js` (`deviner`/`saisir`/`poser`) et
    écrit `quantity_g`. Ne jamais enregistrer `qte`/`unite` en base : rien ne les lit, et une
    quantité dont l'unité serait perdue deviendrait un chiffre faux. Et si l'affichage change
    l'arrondi, ce sont les grammes qui suivent — jamais l'inverse.
36. **Toujours vérifier qu'une règle `@media` suit la valeur de base qu'elle corrige.** Trouvé
    deux fois : la carte de la visionneuse à 66 % sous 700 px alors que la base passait à
    56 %, donc plus grande sur petit écran. Une valeur de repli qui ne bouge pas quand la
    valeur principale bouge finit par l'inverser.
33. **Une couleur écrite en dur est une couleur qui ne basculera pas.** Toute
    nouvelle règle CSS passe par un jeton (`--bg`, `--card`, `--ink`,
    `--on-ink`, `--muted`, `--line`, ou les `--nt-*` pour un module injecté).
    Et avant d'écrire `color:#fff`, se demander sur quoi il repose : sur
    `var(--ink)` c'est `var(--on-ink)` ; sur une photo ou sur du vert, `#fff`
    est juste. Voir §5 et §7.
34. **Toute page nouvelle charge `assets/theme.js` dans le `<head>`**, avant
    sa feuille de style — sinon elle clignote en blanc à chaque ouverture.
38. **Tout prompt qui produit une RECETTE reçoit le matériel de cuisine** (`NattyMateriel.pourPrompt()`,
    ou `materiel.resume` côté serveur). Une recette qui demande un appareil absent n'est pas
    « moins bien adaptée », elle est infaisable — donc sautée, donc un repas de moins dans la
    semaine, sans que rien à l'écran ne l'explique. Et si le catalogue d'appareils bouge, il ne
    bouge qu'à un endroit : `assets/materiel.js`. Ne jamais en écrire une seconde version côté
    Node — c'est le défaut d'`api/_nutrition.js`, qui a fini par annoncer d'autres macros que
    l'écran.
39. **Une rangée qui mêle un chiffre et un bouton à libellé variable doit pouvoir passer à la
    ligne.** `white-space:nowrap` + `flex-shrink:0` des deux côtés, c'est un débordement
    horizontal garanti au premier libellé un peu long — et un débordement horizontal ne se voit
    pas en lisant le code, seulement en mesurant `documentElement.scrollWidth` à 375 px. Le
    réflexe est `flex-wrap:wrap` et une marge automatique pour recaler, jamais de tronquer un
    nombre ou un verbe.
40. **Un compteur animé en `requestAnimationFrame` a besoin d'un filet.** Une page qui ne peint
    pas n'en reçoit aucune : le chiffre reste sur sa valeur de départ, c'est-à-dire qu'il annonce
    le contraire de ce qu'il célèbre. Doubler d'un `setTimeout` qui pose la valeur finale — même
    précaution que la classe `on` de `Natty.confirmer`.
41. **Un plein écran qui se referme en opacité DOIT porter `pointer-events:none`.** Le nœud
    survit à son fondu : invisible et cliquable, il avale les taps pendant 0,2 à 0,5 s — et
    c'est exactement « j'appuie et il ne se passe rien ». Toute règle `#xxx.on{opacity:1}`
    vient avec son `#xxx:not(.on){pointer-events:none}` (et sa variante si la sortie se fait
    en ajoutant une classe plutôt qu'en retirant `.on`).
42. **« Un écran est-il déjà ouvert ? » se demande à `Natty.ecranOccupe()`, jamais à
    `getElementById`.** La moitié des plein écran sont construits une fois et réutilisés : ils
    restent dans la page, en `display:none`. Les tester par leur présence, c'est se croire
    occupé à vie dès le premier usage. Et un module qui s'invite tout seul ne tient pas sa
    propre liste — trois listes, c'est trois qui divergent.

43. **Un chiffre qui compte ne dépend jamais d'une seule `requestAnimationFrame`.** Le
    compteur du bilan annonçait « 0 g » là où il y avait 250 g, parce qu'une page qui ne peint
    pas n'en reçoit aucune. Même chose pour toute mesure de mise en page faite en rAF (la
    réserve du bas d'`assets/seance.js`). Doubler d'un `setTimeout` — c'est la règle 40
    appliquée aux nombres et aux positions, pas seulement aux animations.
44. **Un rendu partagé par deux écrans vit dans UN module, jamais recopié.** Chaque fois que ce
    dépôt a laissé deux écrans raconter la même chose, ils ont divergé : `api/_nutrition.js`
    contre `core.js` (macros fausses en notification), `www/menu.html` contre `www/index.html`
    (un accueil fossile servi par le bundle), les ombres de `suivi.html`. La page fournit un
    HÔTE, le module fournit le HTML, le CSS et les écouteurs.
45. **Un modèle de calcul qui remplace une valeur par défaut doit pouvoir la DÉPASSER.** Le
    facteur séance plafonnait à 1, exactement la valeur de qui ne journalise pas : renseigner
    ses séances ne pouvait donc que baisser l'estimation. Avant de livrer un facteur, mesurer
    les trois cas — sans donnée, avec une donnée faible, avec une donnée forte — et vérifier
    que le troisième bat le premier.

46. **L'heure d'une ligne de base se lit par `Natty.quand()`, jamais par
    `new Date()`.** `meals.created_at` est un `timestamp WITHOUT time zone` qui
    porte l'heure UTC et arrive sans décalage : `new Date()` la prend pour une
    heure locale et se trompe de deux heures l'été. Ce n'est pas un détail
    d'affichage — c'est le CRÉNEAU qui change, donc la cible du `+`, l'étape du
    guide et la case du calendrier. Voir §7.
47. **Un module injecté préfixe TOUTES ses classes.** Le pare-feu
    `#id *{margin:0;padding:0;border:0}` ne couvre ni `background`, ni
    `border-radius`, ni `box-shadow` : avec des noms courts, les règles de la
    page hôte s'appliquent. Mesuré — `.hero` de `suivi.html` posait un bandeau
    noir derrière un titre. Voir §7.
48. **Mesurer une géométrie exige de finir les animations d'abord.** Un plan qui
    entre par un `translateX` se mesure à son état de DÉPART sur une page qui ne
    peint pas : `el.getAnimations().forEach(a => a.finish())` sur le sous-arbre,
    puis mesurer. Sinon on lit un débordement qui n'existe pas. Voir §7.
49. **Une note affichée dit de quoi elle est faite.** Toute note, score ou
    estimation posée à l'écran s'accompagne de la mesure d'où elle sort — « 1,9 g
    par kilo », « 80 g / 100 g · 5 kcal par gramme ». Une note sans son assiette
    de calcul est une note à croire, et elle rend tout le reste de l'écran
    suspect. Et quand une couche de jugement s'ajoute à la mesure (fibres, type
    de gras), elle est **nommée** à l'écran, pas fondue dans le chiffre.
50. **Un tri ne doit pas rendre son propre critère invisible.** Une liste
    « les plus gros apports » classée par NOTE affiche douze « Excellent » : la
    note ne dit plus rien, elle confirme le tri. Classer par ce que la demande
    nomme, et laisser le qualificatif varier — c'est là qu'il informe.
51. **Un repli silencieux se MESURE, il ne se lit pas.** Une table de savoir
    (ou d'illustrations, ou de libellés) indexée par clé avec un défaut rend
    toujours quelque chose : à la lecture tout a l'air couvert, à l'écran le
    défaut ressemble au vrai contenu. Mesuré sur `assets/admin-savoir.js`,
    20 % des tâches de production tombaient sur le défaut du geste — et deux
    des trous étaient des cours EXISTANTS que rien n'atteignait. Toute table à
    défaut vient donc avec un script qui la passe sur les **vraies** entrées et
    sort 1 s'il reste un repli (`scripts/verifier-savoir.mjs`).
52. **Une clé choisie dans une liste de candidats prend le PREMIER qui répond,
    pas le plus juste.** `pour()` essayait l'aliment de l'étape avant
    l'ingrédient de la tâche : les épinards recevaient le cours des pois
    chiches. Et quand le sujet du geste est le plat entier (dresser), la
    famille du premier mot reconnu décide — « bourguignon + pommes de terre »
    devenait une pomme de terre. Un geste dont le sujet n'est pas un ingrédient
    a besoin de son propre aiguillage, classé du plus spécifique au plus
    général, et il se vérifie en listant les vrais cas un par un.

32. **Push automatique autorisé** (décidé le 2026-07-26) : une fois un commit créé sur ce repo, `git push origin main` peut être fait directement, **sans redemander confirmation à chaque fois**. Authentification via clé SSH dédiée (`~/.ssh/id_ed25519_github`, clé "Claude Accès" sur GitHub, remote `origin` en SSH). Cette autorisation est spécifique à ce repo — ne pas l'étendre à un autre dépôt ou à d'autres actions destructrices (force-push, reset, etc., qui restent soumises à confirmation).

### [narration] Règles spécifiques au module parcours
21. **Backup avant grosse édition** : copier avant toute passe de script
22. **UTF-8 explicite** ; prudence avec les quotes échappées — préférer un heredoc Python à `str_replace` quand le texte contient `\'` (ex. `d'olive`)
23. **Valider le JS après CHAQUE édition** : extraire le `<script>` et lancer `node --check` (fichier trop gros pour relecture visuelle)
24. **Ne pas télécharger d'images sur le web** — demander à Pablo ; détourer via `rembg` si besoin
25. **Prototyper puis fusionner** : valider une mécanique dans un petit fichier avant intégration
26. **Éditer chirurgicalement** le moteur kinetic : tout est préfixé `k_` et scellé sous `#klayer` — ne pas casser le scoping CSS (une règle non scellée casse le layout)
27. **Ne jamais couper l'animation d'entrée d'un plan** (`animation:none` sur `.settled`) — réintroduit le bug « texte qui disparaît » ; garder le plan figé net via `!important`
28. **Bouton d'action toujours dans `#k_cta`** (barre fixe), jamais dans le plan animé
29. **Auto-avance uniquement sur les frames SANS bouton** ; une frame avec `btn` attend le clic et garde son contenu affiché
30. **Jauge canette/steak** : base et copie couleur strictement même taille ; révélation par `clip-path` ; sujet détouré sur panneau blanc, sans support
31. **Tester dans un vrai navigateur, pas juste `node --check`** : plusieurs bugs (dont le décalage `scrollTop` après clic) ne sont détectables qu'en observant l'app rendue (focus natif, scroll interne malgré `overflow:hidden`) — `node --check` valide la syntaxe, pas le comportement visuel

---

## 10. Compatibilité Capacitor / migration mobile (à garder en tête)

> Contexte : objectif produit à moyen terme = empaqueter le code web existant via **Capacitor** pour publier sur App Store / Play Store, **sans réécriture native**. Ce chantier n'a pas commencé (ne pas installer Capacitor sans demande explicite de Pablo) — cette section liste les points relevés dans le code actuel qui casseraient ou mériteraient une vérification dans une WebView native.

### Ce qui casserait tel quel
- **`window.self !== window.top` + `postMessage` vers un parent Wix** : présent dans quasi toutes les pages (`accueil.html`, `index.html`, `suivi.html`, `offre.html`, `questionnaire-alim.html`…) pour détecter si on est en iframe Wix. Dans une WebView Capacitor, il n'y a **jamais** de `window.top` différent de `window.self` (pas d'iframe) → toute la branche `postMessage` ne se déclenchera jamais. Ce n'est pas bloquant en soi (le fallback `window.location.href` prend le relais), mais il faudra vérifier que le fallback est bien complet partout et ne dépend pas silencieusement d'un message jamais reçu.
- **Chemins absolus (`/manifest.json`, `/icon-192.png`, `/sw.js`, etc.)** : fonctionnent tant que l'app est servie depuis la racine du domaine (cas actuel sur Vercel). Dans le bundle Capacitor, si `index.html` n'est pas à la racine du dossier `www/`, ces chemins casseraient. À vérifier lors de la config Capacitor (`webDir`).

### À tester en WebView avant de généraliser
- `alert()`/`confirm()` natifs (`questionnaire-alim.html`) — rendu différent voire bloquant selon la WebView/plugin.
- `navigator.clipboard` (`challenges.html`) — exige un contexte sécurisé, comportement à valider dans Capacitor.
- Les `WebSocket` manuels vers Supabase Realtime (`chat.html`, `challenges.html`, `suivi.html`) — devraient fonctionner en WebView (pas une limitation Capacitor), mais leur protocole est peut-être déjà obsolète côté serveur (voir §7) : à corriger avant de s'appuyer dessus en mobile.

### Ce qui est déjà une base saine pour la migration
- `sw.js` s'auto-désactive et `index.html` désinscrit tout service worker — pas de cache SW à gérer/désactiver spécifiquement pour la WebView (voir §2).
- `localStorage` (token, guards conseils) fonctionne nativement dans une WebView Capacitor, aucun changement attendu.
- Le module narration (`narration.html`) est déjà **100 % autonome sans réseau** — c'est la feature la plus "Capacitor-ready" du repo en l'état.

> **Règle de travail** : signaler à Pablo toute nouvelle décision technique qui introduirait une dépendance à une API navigateur non supportée en WebView, ou un chemin absolu fragile, avant de la committer.

---

*Contribution session 11 (Claude Sonnet, session admin multi-rôles / stocks / conseils / login — juillet 2026) :*
- **Section 1** : ajout mots de passe Chef et Logistique
- **Section 2** : ajout URL login, masterPage.js détaillé, vercel.json complet fusionné, user de test, tables Supabase nouvelles
- **Section 3** : documentation complète `index.html` v11 (overlays, token localStorage, conseils, scroll), `admin.html` (multi-rôles, stocks par ingrédient, import facture, macros auto), `login.html` (OAuth Google, flux)
- **Section 4** : ajout `profil_conseils` (colonnes exactes + colonnes inexistantes), `plans_repas`, `ingredients_base`, `stocks_mp`, `recettes`, `recettes_ingredients`, `recettes_etapes`, RLS état actuel
- **Section 5** : ajout variables CSS complètes, règles overlays display:flex/none
- **Section 6** : 12 nouvelles décisions (sbFetch async, overlays tronqués, lockScroll, localStorage guard, inline onclick interdit, window._factureProduitsCache, login.html, Google OAuth)
- **Section 7** : 10 nouveaux bugs documentés (double async, overlays manquants, lockScroll mobile, touch-action, classList overlays, forEach null, inline onclick, masterPage hasHtml3, cache Vercel, sessionStorage vs localStorage)
- **Section 8** : état d'avancement complet mis à jour
- **Section 9** : règles 3-20 ajoutées ou précisées

---

*Contribution session parcours/animations (Claude Opus, narration.html — juillet 2026) :*
- **Section 1** : statut de la feature (à intégrer au site, pas à migrer en natif), données nutritionnelles vérifiées
- **Section 2** : stack narration à jour (base64 + `K_CUT`, ~2,4 Mo, `CLOUD_BASE`, `rembg`)
- **Section 3** : documentation complète du **moteur kinetic** (`#klayer`, fonctions `k_`, dispatch `go()`, `K_SVG`, beats `cine`) et du **jeu de la jauge** (`renderCan`)
- **Section 5** : DA narration réécrite (N&B uniforme, thème clair/sombre, colonne 480 px, plus d'emojis de fond)
- **Section 6** : décisions du module parcours (moteur unique, bouton hors plan, séquence figé-net, transitions 3 s)
- **Section 7** : bugs narration détaillés (settled/opacité-flou, sorties manquantes, bouton transparent, surlignage, jauge)
- **Section 8** : état d'avancement narration + reste à faire
- **Section 9** : règles Claude Code 26-30 spécifiques au moteur kinetic

---

*Contribution session audit complet (Claude Sonnet, lecture intégrale du repo — juillet 2026), en préparation d'un futur portage Capacitor/App Store — lecture seule, aucun code fonctionnel modifié :*
- Renommage `CLAUDE FINAL.md` → `CLAUDE.md`
- **Section 1/Header** : clarification statut `map.html`/`motion_lab.html`/`deploy-demo` (inexistants dans ce repo), objectif Capacitor explicité
- **Section 2** : ajout PWA (`manifest.json`/`sw.js`, icône `/icon-192.png` cassée), fichier `vercel` orphelin identifié
- **Section 3** : documentation complète de `accueil.html`, `chat.html`, `challenges.html`, `offre.html`, `questionnaire-alim.html`, `progression.html`, `suivi.html` (statut legacy clarifié), `api/checkout.js`, `api/scan-plat.js`, `api/supabase.js` ; correction du statut de `api/webhook.js` (déjà fait, pas "à créer")
- **Section 7** : 6 nouveaux pièges documentés (navigation accueil→suivi.html, doublon `api/progression.js`, endpoints manquants dans `progression.html`, webhook Stripe sans signature, Realtime WebSocket protocole obsolète, icône PWA cassée)
- **Section 8** : correction de 3 statuts erronés ("à faire" → déjà fait), ajout des bugs/code mort découverts
- **Section 9** : règle 31 ajoutée (compatibilité Capacitor)
- **Section 10 (nouvelle)** : compatibilité Capacitor — ce qui casserait tel quel, ce qui est à tester, ce qui est déjà une base saine

---

*Contribution session corrections post-audit (Claude Sonnet, juillet 2026) — code fonctionnel modifié cette fois :*
- `accueil.html` : navigation `suivi.html` → `index.html` corrigée (impact réel incertain, `accueil.html` n'étant pas la vraie page d'accueil — celle-ci est sur Wix)
- `api/webhook.js` : vérification de signature Stripe ajoutée (HMAC-SHA256 via Web Crypto, tolérance replay 5 min, fail-closed si `STRIPE_WEBHOOK_SECRET` absent)
- `api/progression.js` (doublon HTML cassé) supprimé
- `api/suggestions-macros.js` et `api/analyse-nutrition.js` créés pour combler les 404 de `progression.html` (non testés en conditions réelles)
- `api/scan-plat.js` et `api/supabase.js` supprimés (code mort confirmé — `api/scan-plat.js` faisait doublon avec la feature déjà livrée `analyserAvecIA()`/`saveIA()` dans `index.html`, découverte pendant cette session)
- Toutes les modifications validées avec `node --check` avant commit

---

### ⚠️ `e01e20b` contient le travail de deux sessions — tranché : on ne réécrit pas
Le commit **`e01e20b` « Recettes : des étapes qu'on peut suivre en cuisinant… »** a emporté,
via un `git add -A`, le travail d'une session parallèle : `cgu.html`, `cgv.html`,
`confidentialite.html`, `assets/legal.css`, `api/supprimer-compte.js` et la zone
« supprimer mon compte » de `profil.html`. Son message n'en dit rien.

**Décision (2026-08-04, Pablo : « fais au mieux ») : on laisse l'historique tel quel.**
Le découpage propre exigerait un `git push --force` sur `app-native` **et** sur `main`, or :
- le commit est déjà **sur `main` et déployé** — réécrire le fait disparaître d'une branche
  qui sert la production ;
- **une autre session travaille sur ce dépôt en parallèle** : un force-push la laisse sur
  une base qui n'existe plus, à réparer à la main, sans prévenir ;
- le contenu, lui, est **intact et vérifié** (syntaxe, balises fermantes, endpoint valide).
Le seul dommage est un message de commit incomplet. Le coût de la réparation est très
supérieur au défaut. Cette note **est** la réparation : `git log` ne dit pas d'où viennent
les pages légales et la suppression de compte, ce paragraphe le dit.

> Règle qui en découle : **jamais de `git add -A` sur ce dépôt.** Plusieurs sessions y
> écrivent en même temps ; n'ajouter que les chemins qu'on a soi-même modifiés.

### ⚠️ `3d0a0ae` : la même chose, dans l'autre sens (2026-08-05)
Le commit **`3d0a0ae` « La semaine des macros se lit d'un coup d'œil »** appartient à la
session « calendrier des macros » (`assets/macros-cal.js`, et ses retouches à `suivi.html`).
Il a emporté, par le même `git add -A`, **tout le travail d'une session parallèle** —
celle-ci :

| Fichier | Ce qu'il contient, et qui ne vient pas du calendrier |
|---|---|
| `api/recalc-macros.js` | recalcul unique des macros de l'historique (§3) |
| `api/_nutrition.js` | table serveur réalignée : 185 aliments, appariement mot à mot |
| `api/rappel-macros.js` | demande enfin les quatre colonnes de macros |
| `assets/liste.js` (+ `www/`) | API des aliments ajoutés à la main (`basculerExtra`…) |
| `assets/reco.js` (+ `www/`) | `jsonSemaine()`, `alimentsSemaine()` |
| `coaching.html` (+ `www/`) | rangée « Aliments à privilégier » et sa liaison aux courses |

**Ce n'est pas un accident évitable par plus de prudence de mon côté** : mes chemins étaient
staggés nommément, et le `git commit --only` que j'allais lancer aurait épargné son index. La
séquence a été plus rapide que ça — son `add -A` a ramassé mon arbre de travail entre mon
`git add` et mon `commit`, et le commit était **poussé** avant que je puisse en faire un.

**Décision : on ne réécrit pas**, pour les trois raisons déjà données pour `e01e20b` — commit
poussé sur `main` qui sert la production, session active sur le dépôt, contenu intact. Vérifié
après coup, dans `HEAD` : 185 aliments côté serveur, `normNom` présent, `basculerExtra`
exporté, `maxDuration` sans `config.runtime` invalide, arbre de travail identique à `HEAD` —
donc c'est bien mon **état final vérifié** qui a été capturé, pas une édition à moitié faite.
Ce tableau est la réparation.

> Leçon qui s'ajoute à la règle : sur ce dépôt, **`git commit --only <chemins>` plutôt que
> `git add` puis `git commit`**. Le premier ne dépend pas de l'état de l'index au moment du
> commit — donc d'une autre session — et laisse intact ce qu'elle y avait déjà mis.

### ⚠️ `4887623` : troisième du genre (2026-08-13)
Le commit **`4887623` « iOS ignorait le meta viewport, donc le zoom n'a jamais été coupé »**
porte **8 lignes qui ne sont pas à lui** : le paragraphe d'hébergement des CGU (Vercel Inc. et
l'adresse de ses propres conditions), ramassé dans son `git add -A` pendant que je l'écrivais.
Son message n'en dit rien ; le mien (`5bfd4dc`) le dit, et ce paragraphe aussi.

Rien n'est perdu et **on ne réécrit pas**, pour les trois raisons déjà données : commit poussé
sur `main` qui sert la production, autre session active sur le dépôt, contenu intact et
vérifié. Le seul dommage est un `git log` qui attribue ces lignes à un commit parlant de zoom.

> Ce qui a marché cette fois, et qui confirme la règle : les commits suivants sont passés en
> `git commit --only <chemins>`, sans jamais toucher l'index global. Une session parallèle a
> poussé `0d058f5` entre-temps — aucun conflit, rebase propre, aucun fichier en commun.
> ⚠️ Seule exception nécessaire : un fichier **neuf** doit être `git add`é nommément avant que
> `--only` puisse le voir. Le faire dans la MÊME commande que le commit, pour ne pas laisser
> de fenêtre à une autre session.

### ✅ La branche avait divergé neuf jours, et rien n'a été perdu (2026-08-27)
Le dépôt local et `origin/main` se sont séparés le **19 août** (base commune `cb11b7f`) et ont
travaillé en parallèle sans le savoir&nbsp;:

| | Contenu |
|---|---|
| **local, non poussé** | 3 commits (avatar, inscription, clés de production) **et 22 fichiers jamais commités** |
| **distant, absent du local** | 6 commits, dont **la première archive App Store** (`66e2973`), le bundle repassé en français, le retour Apple vérifié |

⚠️ **C'est le pire moment pour une divergence&nbsp;: l'archive a été produite depuis l'état
DISTANT.** Construire depuis le dossier local aurait livré une app sans les correctifs de la
veille — dont les mois écrits en entier, qui se voient sur les captures de l'App Store.

**Réconcilié par rebase**, et tout survit. Les deux lignes ne touchaient presque pas les mêmes
fichiers, et là où elles touchaient le même c'était à des endroits différents&nbsp;: `merge-tree`
annonçait 0 conflit avant de commencer, et le rebase des 4 commits est passé sans un.
- ⚠️ **Deux conflits au retour du stash**, sur `coaching.html` et sa copie&nbsp;: les deux sessions
  avaient corrigé **le même bug** (les mois abrégés « aou », « fevr. ») et produit des tableaux
  **identiques**. Seul le distant portait les commentaires d'explication&nbsp;: on garde son côté,
  et git voit alors ces deux fichiers rigoureusement identiques à `origin/main` — la résolution
  n'ajoute donc rien, ce qui est la preuve que rien n'a été perdu non plus.
- Les 22 fichiers sont devenus **8 commits par sujet** plutôt qu'un bloc&nbsp;: blanc d'œuf compté
  comme œuf entier, photo dont l'extension mentait, liste de courses qui redemandait le
  garde-manger, semaine planifiée dans le passé, trois plein-écran en même temps, « Bonjour
  Pablo » écrit en dur, récapitulatif du questionnaire en clés de base, trois libellés faux.

> ⚠️ **Ces 8 commits portent la date du 27 août mais le code a été écrit le 26 par une autre
> session.** Je n'en suis pas l'auteur&nbsp;: je l'ai relu, vérifié et rangé. C'est l'inverse des
> trois épisodes ci-dessus — là un `git add -A` emportait le travail d'autrui sans le dire, ici
> le travail d'autrui était sur le point d'être perdu et il est repris en le disant.
> ⚠️ **Filet laissé en place**&nbsp;: la branche `sauvegarde-avant-fusion-27aout` pointe sur l'état
> local d'avant, et le stash n'a pas été jeté. À supprimer une fois la soumission passée.

**Vérifié après coup**, et pas seulement compilé&nbsp;: les 6 commits distants sont tous ancêtres de
`HEAD`, chaque ligne qu'ils ajoutaient est encore dans les 4 fichiers touchés des deux côtés,
les 73 fichiers JS et les 67 blocs inline des 38 HTML passent, les 155 références du bundle
résolvent, `www/index.html` est toujours identique à `www/menu.html`, et l'A/B
`core.js` ↔ `api/_nutrition.js` rend **0 écart sur 32 cas**.

## 11. Application native (Capacitor) — branche `app-native`

> Section rédigée en juillet 2026, quand le portage est passé de « projet » à « app qui compile et tourne ». Le §10 ci-dessus reste valable comme liste de vigilance ; celle-ci décrit ce qui est **fait**.

### Structure
- **`www/`** est le bundle de l'app : copie sélective des fichiers web. `menu.html` y devient `index.html` (point d'entrée). `admin.html`, `accueil.html`, l'ancien `index.html` et `api/` en sont volontairement exclus.
- **`ios/`** et **`android/`** sont commités (28 et 77 fichiers). Capacitor 8 utilise **Swift Package Manager, pas CocoaPods** — il n'y a rien à installer côté Ruby. `Package.resolved` est figé dans le repo.
- ⚠️ **Toute modification d'un fichier web doit être répercutée dans `www/`**, puis `npx cap sync`. Les deux arborescences ne sont pas liées automatiquement.
- **En revanche `ios/App/App/public` et `android/app/src/main/assets/public` sont GITIGNORÉS**
  (`ios/.gitignore:4`, `android/.gitignore:96`) : ce sont des sorties de `cap sync`, régénérées
  à chaque fois depuis `www/`. Il n'y a donc jamais rien à committer pour ces bundles, et **un
  `git show HEAD:<un de ces chemins>` échoue** — ne pas en conclure à une divergence
  historique, c'est simplement un fichier absent de l'index (l'erreur a été faite le
  2026-08-05). Ce qui compte, c'est `www/`.

> ⚠️ **`npx cap sync` n'avait jamais tourné pour ANDROID** (constaté le 2026-08-05, en le
> lançant). `android/app/capacitor.build.gradle` et `android/capacitor.settings.gradle` ne
> connaissaient que `@capacitor/app` et `@capacitor/browser` : **`local-notifications` et
> `push-notifications` en étaient absents**, alors qu'ils sont installés depuis août 2026 et
> déclarés côté iOS. Un build Android aurait compilé sans eux — `assets/notifs.js` et
> `assets/push.js` auraient trouvé le plugin manquant et se seraient tus, silencieusement,
> exactement là où on aurait cherché un bug de notification. Corrigé : les deux fichiers gradle
> déclarent maintenant les 4 plugins.
> Bon à savoir : `cap sync` **ne demande pas de JDK** (mesuré — il ne fait que copier et
> réécrire ces fichiers). C'est le *build* Android qui en a besoin, pas le sync : lancer
> `npx cap sync` reste donc possible et utile ici même sans Android Studio.

### Build iOS
```
npx cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 16 Pro' CODE_SIGNING_ALLOWED=NO build
```
- Xcode fournit le **SDK** iOS mais **pas la plateforme** : si aucune destination simulateur n'est éligible, lancer `xcodebuild -downloadPlatform iOS` (ne demande pas de mot de passe).
- Au tout premier lancement, la WebView peut mettre ~40 s à afficher quoi que ce soit (warm-up WebKit dans le simulateur). **Ce n'est pas un bug** — ne pas partir en chasse.

### Identité de l'app — `com.nattynutrition.app`, partout (2026-08-10)
Un seul identifiant : **bundle id iOS**, `appId` de `capacitor.config.json`, `applicationId`
et `namespace` Android, package Java (`android/app/src/main/java/com/nattynutrition/app/`)
et **scheme des deep links**.

**Deux valeurs sont mortes, et il faut savoir les reconnaître** — elles traînent encore dans
des captures, des notes et de vieux commits :

| Valeur | Ce que c'était | Pourquoi elle est morte |
|---|---|---|
| `com.pabloansermet.nattysuivi` | l'ancien bundle id **iOS seul** | le reverse-DNS du compte **individuel** de Pablo. Cohérent tant qu'il signait lui-même, absurde une fois l'équipe **Natty** en place : le nom d'une personne apparaît dans le profil de provisionnement et dans les URLs de l'App Store |
| `com.natty.app` | ce que disait tout le **reste** du dépôt (Capacitor, Android, scheme) | ⚠️ **REFUSÉ PAR APPLE** — « cannot be registered to your development team because it is not available », donc déjà enregistré par quelqu'un d'autre. Un bundle id est **globalement unique**, et celui-là est court et générique |

**Pourquoi `com.nattynutrition.app`.** C'est le reverse-DNS du vrai domaine,
`natty-nutrition.com` — donc un nom que Natty possède réellement, ce qui est l'unique garantie
contre une seconde collision. **Sans trait d'union** : un `namespace` Android doit être un
package Java valide, et Java interdit le tiret dans un identifiant. `com.natty-nutrition.app`
aurait été accepté par Apple et refusé par Gradle.

> ⚠️ **CE RENOMMAGE TOUCHE L'ARBORESCENCE, pas seulement des chaînes.** Le package Java a
> déménagé (`git mv`, pour que l'historique suive) : `java/com/natty/app/` →
> `java/com/nattynutrition/app/`, et `MainActivity.java` déclare le nouveau package. Un
> `sed` sur les fichiers seuls aurait laissé une classe dont le package ne correspond pas à
> son chemin — Gradle refuse de compiler, mais seulement au moment du build Android, qui
> n'a jamais été lancé ici (§11, « reste à faire »). L'erreur serait donc restée invisible.
>
> ⚠️ **Le scheme des deep links a changé AVEC.** Contrairement au premier renommage, celui-ci
> touche `login.html` (+ `www/`), `checkout-retour.html`, `api/checkout.js` et
> `AndroidManifest.xml` — et surtout **les Redirect URLs de Supabase**, qui vivent hors du
> dépôt. Tant qu'elles disent l'ancien scheme, la connexion Google en natif revient dans le
> vide : le navigateur système ouvre une URL que plus aucune app ne réclame.
>
> ⚠️ **Fait AVANT la première publication, et c'était la dernière occasion.** Après, changer
> de bundle id ne renomme pas une app : il en crée une **autre**, sans ses avis, son
> classement ni ses installations, et les appareils déjà équipés cessent de recevoir les
> mises à jour.
>
> ⚠️ **`APNS_TOPIC` doit valoir ce bundle id**, sinon **400 TopicDisallowed**. L'ancien
> avertissement de ce fichier — « c'est `com.pabloansermet.nattysuivi`, **PAS**
> `com.natty.app` » — est **doublement périmé** : aucune des deux valeurs n'est bonne.

**Si `com.nattynutrition.app` était refusé lui aussi** : tout renommer d'un coup, la liste des
fichiers est celle du premier paragraphe, plus le `git mv` du package Java et les Redirect URLs
Supabase. Un `grep -rn` sur l'ancien identifiant en dehors de `.git` doit ne rien rendre —
attention à ne pas compter les copies générées (`*/public/`, `*/assets/capacitor.config.json`),
qui sont ignorées par git et régénérées par `npx cap sync`.

### `@capacitor/camera` — installé, et pour une seule chose (2026-09-22)
`@capacitor/camera@8.2.4` est le **cinquième** plugin. Il ne sert **qu'à**
`requestPermissions()` / `checkPermissions()`, pour la chaîne d'autorisations de
`assets/permissions.js` (§3).

⚠️ **Le parcours d'ajout d'un plat ne l'utilise PAS** et continue de passer par
`<input type="file" capture="environment">` et `getUserMedia`. C'est délibéré :
ce chemin marche, il est éprouvé, et le remplacer n'apporterait rien — le plugin
n'a été installé que parce qu'**iOS ne permet pas de demander l'accès à la
caméra à l'avance depuis une WebView**. Sans lui, la demande n'apparaît qu'au
moment où l'appareil photo s'ouvre vraiment.

⚠️ Les deux descriptions d'usage étaient **déjà** dans `Info.plist`
(`NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`) et bien rédigées :
rien à y ajouter. `NSPhotoLibraryAddUsageDescription` n'est **pas** nécessaire —
elle ne concerne que l'écriture DANS la galerie, que l'app ne fait pas.

`npx cap sync ios` et `npx cap sync android` faits : les cinq plugins sont
déclarés des deux côtés (`Package.swift` pour iOS, `capacitor.settings.gradle` et
`capacitor.build.gradle` pour Android).
🔄 **Un nouveau build est donc nécessaire** avant que la chaîne fonctionne sur un
téléphone : un plugin natif ne s'ajoute pas à un binaire déjà signé.

### Deep links — `com.nattynutrition.app://`
Le scheme est déclaré dans `ios/App/App/Info.plist` (`CFBundleURLTypes`) et dans `AndroidManifest.xml` (intent-filter `VIEW`/`BROWSABLE`, activité déjà en `launchMode="singleTask"`). Deux usages :
- **`com.nattynutrition.app://oauth-callback`** — connexion Google. Google **refuse** l'auth depuis une WebView embarquée (`disallowed_useragent`) : `login.html` ouvre donc le navigateur système via `@capacitor/browser`, et récupère le retour par l'écouteur `appUrlOpen` de `@capacitor/app`.
  ⚠️ **Nécessite `com.nattynutrition.app://oauth-callback` dans Supabase → Authentication → URL Configuration → Redirect URLs.** Google Console n'a rien à changer (l'auth est courtée par Supabase).
- **`com.nattynutrition.app://checkout`** — retour de paiement. Stripe n'accepte que des URL http(s), d'où la page relais **`checkout-retour.html`** (côté web, racine) qui rebondit vers le scheme. `api/checkout.js` reçoit `plateforme: 'natif'` et pointe vers cette page.

> **Règle** : tout écouteur `appUrlOpen` doit vérifier le préfixe du scheme et ignorer le reste, sinon un deep link tiers peut injecter un jeton ou simuler un paiement.

### Safe area
La WebView est rendue **bord à bord**. `assets/style.css` applique `env(safe-area-inset-top)` sur `.top` (couvre Menu, Suivi, Coaching, Repas, Profil) ; `offre.html` et `narration.html` ont leur propre header et leur propre correctif. `nav.js` gérait déjà le bas. `env()` vaut 0 sur le web : aucun impact côté navigateur.

### L'icône maison ramène à l'accueil de l'app
Signalé par Pablo le 2026-08-05 (« certains boutons home renvoient sur le site
internet plutôt que sur menu.html »). Trois choses, dont une bien plus grave que
les deux autres :
- `profil.html` (+ `www/`) : l'icône maison pointait sur `https://www.natty-nutrition.com`.
  Sur un écran secondaire, une maison veut dire « retour à l'accueil » — corrigé.
- `menu.html` / `www/index.html` : même lien, sur l'écran d'accueil lui-même.
  Corrigé aussi, **et le gestionnaire `lienSite` a été retiré avec lui** : laissé en
  place, il aurait ouvert `menu.html` **hors** de l'app, dans le navigateur système.
  Conséquence assumée : **il n'y a plus de lien vers le site vitrine dans l'app.**
- 🔴 ⚠️ **`www/menu.html` était un fossile, et c'est LUI que servait le bundle.**
  Tous les écrans pointent vers `menu.html` ; dans le bundle ce fichier existait
  en doublon de `www/index.html`, figé depuis `99e57f3` — **sans `theme.js`
  (donc sans mode sombre), sans `planning.js` (donc sans déclencheur de
  planification), sans `garde-manger.js`**, et avec le lien sortant vers le site.
  Autrement dit, dans l'app native, taper « Accueil » depuis n'importe quel écran
  ramenait sur une vieille version de l'accueil. Réaligné sur `www/index.html`.
  > Le piège à retenir : `www/index.html` est le point d'entrée du bundle, mais
  > **`www/menu.html` doit exister ET rester identique**, parce que c'est le nom
  > vers lequel tous les liens pointent. Sur le web, `index.html` est l'ANCIEN
  > dashboard — les liens ne peuvent donc pas être renommés. Les deux fichiers se
  > répercutent ensemble, à chaque modification de `menu.html`.

### Ne pas piéger l'utilisateur hors du bundle
Un lien externe suivi dans la WebView sort de l'app **sans barre de navigateur pour revenir** (et c'est un motif possible de refus en review). Toute URL hors bundle doit passer par `@capacitor/browser`. Fait pour l'icône maison de `www/index.html`.

### Icônes et splash
Générés par `@capacitor/assets` depuis `resources/logo.png` (1024×1024) :
```
npx capacitor-assets generate --assetPath resources \
  --iconBackgroundColor '#ffffff' --iconBackgroundColorDark '#101014' \
  --splashBackgroundColor '#ffffff' --splashBackgroundColorDark '#101014'
```
⚠️ **Ne pas utiliser le dossier `assets/` par défaut** : à la racine, il contient déjà les assets web (`core.js`, `style.css`…). D'où `--assetPath resources`.
L'outil réécrit `www/manifest.json` — repasser derrière : il met `type: image/png` sur des `.webp`, et un `start_url` pointant vers `menu.html` qui n'existe pas dans le bundle.

### Repas de la semaine — une seule génération
`repas.html` appelait l'IA à chaque ouverture (~21 s). Désormais :
- La génération a lieu **une fois par semaine**, dans `suivi.html`, en même temps que les conseils (`NattyReco.genererSemaine`), et est stockée dans `profil_conseils.conseils_json`.
- `repas.html` et la **liste de courses de `coaching.html`** ne font que **lire** ce cache. La liste de courses est **dérivée** des recettes (agrégation des ingrédients), donc jamais désynchronisée et sans appel IA.
- Le **nombre de repas voulus** (1 à 7) est réglable dans `repas.html`. Préférence en `localStorage` (`natty_nb_repas_<userId>`) — donc **propre à l'appareil**, faute de colonne dédiée. La valeur réellement utilisée est conservée dans `conseils_json.nb_repas`.

### ✅ Guideline 4.8 — la connexion tierce (réglé le 2026-08-13)
L'écran de connexion offrait **Google**, et à côté un bouton **Apple qui ne fonctionnait pas** :
`APPLE_ACTIF = false`, parce que le provider n'est pas configuré côté Supabase. Il répondait
« Connexion Apple bientôt disponible ». Cet état cumulait **deux** motifs de refus — la 4.8
(une option respectueuse de la vie privée est exigée **dès qu'**une connexion tierce est
offerte) et la 2.1 (une fonctionnalité visible qui ne marche pas).

**Ce qui est fait** : `APPLE_ACTIF` gouverne désormais **les deux** boutons, par l'attribut
`data-social` posé sur le séparateur et les quatre boutons (deux panneaux, connexion et
inscription). Les deux positions du drapeau sont défendables devant la revue — c'est tout
l'intérêt :

| `APPLE_ACTIF` | Ce que voit l'utilisateur | 4.8 |
|---|---|---|
| `false` | email et mot de passe seuls | ne s'applique pas |
| `true` (**aujourd'hui**) | Google **et** Apple | satisfaite |

L'état intermédiaire — celui d'avant — n'était ni l'un ni l'autre.
⚠️ Les boutons sont **retirés du DOM**, pas estompés : un bouton encore cliquable reste
atteignable au clavier et par les outils d'accessibilité.
Vérifié en navigateur dans les deux positions : à `false`, zéro bouton tiers **et le séparateur
« ou » part avec eux** (sans quoi il resterait un trait orphelin au-dessus de rien) ; à `true`,
les deux reviennent, Apple dans son habillage imposé (fond noir mesuré).

✅ **RÉGLÉ — CE N'EST PLUS UN BLOCAGE (relevé le 2026-08-13).** Le provider Apple **est**
configuré côté Supabase et `APPLE_ACTIF` vaut `true` dans `login.html` **et** `www/login.html`
(les deux vérifiés identiques). Mesuré de l'extérieur, seule façon de le savoir sans accès au
tableau de bord : `GET /auth/v1/authorize?provider=apple` répond **302 vers
`appleid.apple.com`** avec le Services ID **`com.nattynutrition.app.signin`** — donc le Services
ID, le Key ID et la clé .p8 sont bien en place. Google répond de même. Les deux options sont
offertes, la 4.8 est satisfaite.
> ⚠️ Le titre de cette section disait « seul blocage dur qui reste ». Ce n'est plus vrai, et
> **le vrai blocage était ailleurs** : la modération du contenu des membres (guideline 1.2),
> que personne n'avait vue — voir la section qui suit.
⚠️ Reste valable si l'on y retouche un jour : ne PAS rallumer Google seul, c'est précisément
l'état intermédiaire qui fait refuser.

### 🔴 Guideline 1.2 — le contenu des membres, le blocage que personne n'avait vu (2026-08-13)
Le fil social affiche les **photos et les prénoms d'autres personnes**. Apple exige alors
quatre choses, et l'app n'en avait qu'une : la seule action offerte sur le plat de quelqu'un
d'autre était **« Suivre »** (relevé dans `social.html`, aucune table de signalement dans le
SQL du dépôt). C'est le motif de refus classique au premier envoi d'une app à contenu généré
par les utilisateurs, et il n'apparaissait dans aucune note de ce fichier — d'où le fait qu'on
se croyait prêt.

| Exigence 1.2 | Avant | Maintenant |
|---|---|---|
| Signaler un contenu | ❌ | « Signaler » dans le tiroir de la visionneuse, 5 motifs |
| Bloquer un membre | ❌ | « Masquer ce membre », réversible depuis l'annuaire |
| Filtrer / traiter | ❌ | onglet **🚩 Signalements** d'`admin.html`, réservé à l'admin |
| Contact publié | ✅ (email des CGU) | ✅ + le chemin dans l'app, écrit dans les CGU |

Détail du code en §3 (`assets/social.js`), des tables en §4 (`natty_moderation.sql`).

### Conformité App Store — fait en août 2026
Quatre choses qu'Apple vérifie à l'envoi, et qui n'existaient pas.

- **`ios/App/App/PrivacyInfo.xcprivacy`** — sans manifeste de confidentialité, App Store
  Connect renvoie **ITMS-91053 « Missing API declaration »** : Capacitor lit et écrit
  `UserDefaults`, qui fait partie des *required reason APIs*. Déclaré avec le motif
  **CA92.1** (accéder aux informations de l'app elle-même). Le fichier déclare aussi ce que
  l'app collecte — prénom, email, identifiant, santé (poids/taille/âge/repas), activité,
  photos, contenu des messages, état de l'abonnement — tout **lié à l'identité**, tout pour
  le **fonctionnement**, **rien pour le pistage**.
  > ⚠️ Le manifeste doit être **dans le bundle** : il est référencé dans `project.pbxproj`
  > (PBXFileReference + phase Resources), à la main, comme `App.entitlements` avant lui.
  > Vérifié après build : `App.app/PrivacyInfo.xcprivacy` présent. Capacitor et Cordova
  > apportent chacun le leur, ce qui couvre leurs propres API.
  > ⚠️ Les noms de catégories ne sont validés qu'à l'envoi : c'est le seul point de cette
  > liste qu'un build local ne peut pas prouver.
- **`ITSAppUsesNonExemptEncryption` = false** — l'app ne chiffre rien elle-même, elle ne
  fait que du HTTPS (exempté). Sans la clé, Apple repose la question à chaque envoi.
- **iPhone seulement** (`TARGETED_DEVICE_FAMILY = 1`, était `"1,2"`) — en universel, Apple
  **révise l'app sur iPad**, alors que toute la mise en page est une colonne mobile de
  480 px avec une barre d'onglets en bas.
- **Portrait seulement** — le plist promettait les deux paysages, que rien ne gère.

Vérifié : `xcodebuild` réussit, l'app se lance sur iPhone 17 Pro, et l'écran Repas affiche
les recettes de la semaine **depuis le cache** (aucune régénération) — la chaîne complète de
§3 fonctionne sur l'appareil.

### Dialogues natifs retirés du bundle — `Natty.confirmer` / `Natty.alerte`
`confirm()` et `alert()` **fonctionnent** dans une WebView, mais s'y affichent avec l'origine
du bundle en titre (« capacitor://localhost ») : sur un écran d'app, ça ressemble à un
avertissement de sécurité, et c'est ce que verra le testeur d'Apple. `narration.html` les
avait déjà proscrits ; `assets/core.js` porte maintenant la version partagée (feuille centrée,
promesse, taper le fond = annuler, jamais confirmer). Remplacés : la suppression d'un repas et
l'abandon d'un défi dans `suivi.html`, l'échec d'enregistrement de `questionnaire-alim.html`
(un `alert()` après sept étapes de questionnaire), l'abandon dans `challenges.html`.
`admin.html` et `index.html` gardent les leurs : ils vivent dans un navigateur, pas dans l'app.

> ⚠️ **Une classe de visibilité posée par la seule `requestAnimationFrame` ne se pose pas si
> la page ne peint pas** (onglet caché, app en arrière-plan) : la feuille resterait à
> `opacity:0` **tout en interceptant les taps**. Constaté en test — opacité encore 0 une demi-
> seconde après la création, jusqu'à ce qu'une capture force un rendu. Un `setTimeout(…, 60)`
> double la rAF, dans `core.js` **et** dans `assets/generation.js`.

### Reconnexion temps réel : palier au lieu d'acharnement (`chat.html`)
`ws.onclose` faisait `setTimeout(subscribeRealtime, 3000)`, sans condition. Hors ligne — ou
simplement app en arrière-plan — c'était une tentative toutes les trois secondes, sans fin,
batterie comprise. Désormais : palier qui double (3 s → 60 s max), **rien n'est retenté quand
l'écran est caché**, une seule socket vivante, et au retour à l'écran on repart du palier court
en rechargeant la conversation (le temps réel a pu manquer des messages). Le protocole, lui,
reste l'ancien `phx_join` — voir §7.

### ✅ Archive 1.0 (3) — faite et vérifiée (2026-09-05)
Produite en ligne de commande sur le Mac de Pablo, Xcode 26.3 : `ARCHIVE SUCCEEDED`
puis `EXPORT SUCCEEDED` en méthode `app-store-connect`. L'IPA (16,3 Mo) est sur le bureau —
`~/Desktop/Natty-1.0-build3.ipa`. Elle porte les **54 commits** faits depuis l'archive d'août :
les séances et la charge, l'objectif qui suit l'entraînement, les 114 plats du catalogue qui se
cuisinent, la refonte du bilan et celle de l'ajout d'un plat.

**Relevé sur le binaire exporté** : signature `Apple Distribution: Natty (DJLW82GU5A)` (certificat
« Cloud Managed »), profil *iOS Team Store*, `aps-environment: production`, `get-task-allow 0`,
`beta-reports-active 1` (donc TestFlight), `com.nattynutrition.app` **1.0 (3)**, arm64,
`MinimumOSVersion 15.0`, `ITSAppUsesNonExemptEncryption 0`, `PrivacyInfo.xcprivacy` embarqué.

> ⚠️⚠️ **LE NUMÉRO DE BUILD EST DÉCIDÉ À L'EXPORT, PAS DANS LE PROJET.** Mesuré le 2026-09-05 :
> `project.pbxproj` portait 2, `xcodebuild -showBuildSettings` disait 2, l'app **dans l'archive**
> disait 2 — et l'IPA exporté est sorti en **3**. C'est `-exportArchive` en méthode
> `app-store-connect` qui interroge App Store Connect et prend le prochain numéro libre. Deux
> conséquences : les builds **1 et 2 existent déjà** côté App Store Connect (c'est la seule façon
> de le savoir sans ouvrir l'interface), et `CURRENT_PROJECT_VERSION` n'est qu'un **plancher**.
> Vérifier le numéro réel dans `Natty-export/DistributionSummary.plist`, clé `buildNumber` —
> jamais dans le dépôt.

> ⚠️ **La commande, pour la refaire** (l'archive tient ~2 min, l'export ~40 s) :
> ```
> xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
>   -destination 'generic/platform=iOS' -archivePath ~/Desktop/Natty.xcarchive \
>   -allowProvisioningUpdates archive
> xcodebuild -exportArchive -archivePath ~/Desktop/Natty.xcarchive \
>   -exportOptionsPlist ExportOptions.plist -exportPath ~/Desktop/Natty-export \
>   -allowProvisioningUpdates
> ```
> `ExportOptions.plist` **est dans le dépôt, à la racine, depuis le 2026-09-25** — plus à
> recomposer à la main sur le Mac : `method` = `app-store-connect`, `teamID` = `DJLW82GU5A`,
> `signingStyle` = `automatic`, `uploadSymbols` = vrai, `destination` = `export`.

> ⚠️ **L'ENVOI VERS APP STORE CONNECT N'A PAS ÉTÉ FAIT, et pas par oubli.** Il demande soit une
> clé d'API App Store Connect (avec son Issuer ID), soit un mot de passe d'application — donc des
> identifiants. Les deux `.p8` présents dans `~/Downloads` sont selon toute vraisemblance les clés
> **APNs** (§8), qui ne savent pas envoyer un build. Le chemin le plus court est **Transporter.app**
> (déjà installé) : on y glisse l'IPA. C'est aussi ce qui produira le premier **jeton APNs réel**,
> qui manque toujours (`appareils` est vide), et ce qui met l'app sur le téléphone pour prendre
> les captures.

### ❌ Le chantier « photo de progression » — arrêté (2026-09-05)
Décision de Pablo, après l'étape 1. Le moteur d'étalonnage (7 calques en un shader WebGL2,
normalisation adaptative sur la médiane du sujet, cartes de macros au Canvas, placement
automatique évitant le visage, prise de vue avec gabarit et calque de la semaine précédente) est
resté au stade du banc `_test-photo-progression.html` — **gitignoré, donc jamais déployé**.
Les 24 Mo de MediaPipe vendorisés ont été **retirés des deux arborescences** : laissés en place,
`www/assets/vendor/` aurait mis 12 Mo de WebAssembly dans l'IPA pour une fonctionnalité
inexistante. Ils restent récupérables : `git checkout 9078f93 -- assets/vendor www/assets/vendor`.
Ce qui a été mesuré et vaut d'être su si le chantier reprend un jour est dans le commit `9078f93`
(dont : le PREMIER `segment()` de MediaPipe coûte ~4,3 s, contre ~90-160 ms une fois le graphe
préchauffé sur une vignette vide).

### ✅ La première archive App Store — faite et vérifiée (2026-08-26)
Produite sur le Mac de Pablo, Xcode 26.3 : `ARCHIVE SUCCEEDED` puis `EXPORT SUCCEEDED` en
méthode `app-store-connect`. L'IPA (15 Mo) est sur le bureau — `~/Desktop/Natty-1.0-build1.ipa`.

**Relevé sur le binaire exporté, pas sur le dépôt** : signature `Apple Distribution: Natty
(DJLW82GU5A)`, profil *iOS Team Store*, `aps-environment: production`, `get-task-allow 0`,
`beta-reports-active 1` (donc TestFlight), `com.nattynutrition.app` 1.0 (1), arm64,
`MinimumOSVersion 15.0`, iPhone seul, portrait seul, `ITSAppUsesNonExemptEncryption 0`,
`PrivacyInfo.xcprivacy` embarqué, icône 1024 RVB **sans couche alpha** (la cause n° 1 des
`ITMS-90717`). Le bundle web de l'IPA est identique à `www/`. Lancée sur iPhone 17 Pro simulé :
elle atteint `login.html`, Google **et** Apple affichés.

> ⚠️ **Le certificat de distribution n'apparaît PAS dans `security find-identity -p codesigning`**
> (seuls les deux « Apple Development » y sont) et pourtant `codesign` le trouve : ne pas
> conclure de cette liste qu'il manque, comme je l'ai fait pendant dix minutes. C'est
> l'**export** qui tranche, et lui seul.
> ⚠️ **`ios/App/App/Info.plist` déclare `UIRequiredDeviceCapabilities: armv7`, mais l'IPA
> porte `arm64`** — quelque chose le réécrit à la construction. Vérifier sur le binaire, jamais
> sur la source.

✅ **Le retour de la connexion Apple est en place**, et c'était le risque n° 1 :
`com.nattynutrition.app://oauth-callback` est **rendu tel quel** par
`/auth/v1/verify`, tandis que deux adresses témoins retombent sur le Site URL. Le retour web
(`/login.html?oauth=1`) passe aussi.
> ⚠️ **Sonder sur `/auth/v1/verify`, JAMAIS sur `/auth/v1/authorize`.** Ce dernier renvoie 302
> vers le fournisseur et **recopie n'importe quelle adresse**, y compris `com.autreapp://x` :
> il ne discrimine rien et fait conclure « invérifiable » à tort — erreur commise ici avant de
> relire la note de mémoire qui le disait déjà.
> ℹ️ Le **Site URL est repassé en `https://natty-suivi.vercel.app`** (il valait le scheme mort
> `com.natty.app://` le 14 août) : les emails d'auth sans `redirect_to` propre ne tombent plus
> sur une page noire.

**🔴 Deux blocages restants, aucun n'est du code** (runbook complet : voir l'artefact
« Natty passe en revue », 2026-08-26) :
1. **Un compte de démonstration garni** (semaine générée, repas photographiés) dans *App Review
   Information* : la connexion est obligatoire, un envoi sans identifiants revient sous 24 h.
2. **Les captures 1320 × 2868** — elles dépendent du compte de démonstration.

**Deux réponses à préparer** : pourquoi Stripe et non l'achat intégré (l'abonnement paie des
**repas livrés**, donc 3.1.3(e) ; à écrire dans les notes d'examen, sinon la 3.1.1 tombe), et le
questionnaire *App Privacy* — huit types déclarés par le manifeste : Name, Email Address, UserID,
Health, Fitness, PhotosorVideos, PurchaseHistory, OtherUserContent, tous liés à l'identité, tous
« fonctionnement de l'app », **aucun** pour le suivi publicitaire.

**Ce qui n'empêche pas de soumettre** : le push ne fonctionne toujours pas (aucun jeton en base,
clé APNs non vérifiable d'ici) — mais l'autorisation est dans le binaire et l'App ID a la
capacité. Le premier jeton réel viendra de TestFlight.

### Reste à faire
- **Android n'a jamais été compilé** — et ne peut pas l'être ici : **aucun JDK**
  (`java -version` → « Unable to locate a Java Runtime »), aucun SDK Android, pas de
  `ANDROID_HOME`. C'est Android Studio à installer, donc une décision de Pablo. Tant que
  ce n'est pas fait, **le Play Store est hors d'atteinte** (le push Android l'est aussi : le
  plugin exige un `google-services.json`, donc un projet Firebase).
- ✅ **Emoji en `?` : artefact du simulateur, rien à corriger.** Pablo a vérifié sur son
  iPhone le 2026-08-05 — les emoji s'affichent normalement. C'est le runtime du simulateur qui
  n'a pas la police. **Ne pas « corriger » ce qui se voit sur les captures du simulateur** :
  les emoji servent d'icônes dans presque tous les écrans, y toucher serait une régression
  gratuite.
- ✅ **`challenges.html` a quitté le bundle** (2026-08-12) — plus aucun écran n'y menait depuis
  que l'onglet « Défis » ouvre `narration.html` (revérifié : les occurrences de « challenges »
  dans `www/` sont toutes la **table** Supabase lue par `suivi.html`, jamais la page). La
  version racine, servie sur le web, est conservée. C'était le bon des deux choix : la page
  porte le WebSocket Realtime obsolète et un `navigator.clipboard` non testé en WebView, donc
  la relier aurait demandé de la reprendre d'abord.
- ✅ **Signature : l'équipe existe** (2026-08-10 — Pablo a pris la licence Apple Developer
  Program à 99 €). `DEVELOPMENT_TEAM = DJLW82GU5A`, l'équipe **Natty**, en Debug comme en
  Release, et l'entitlement `aps-environment: development` est posé. C'est ce qui débloque
  l'appareil réel, TestFlight, et le premier vrai jeton APNs.
  `CODE_SIGNING_ALLOWED=NO` reste ce qu'il faut pour le **simulateur** — mais c'est aussi ce
  qui empêche d'embarquer l'entitlement, donc à retirer dès qu'on construit pour un iPhone
  (voir §8, l'erreur « aucune autorisation *aps-environment* valide »).
  > ⚠️ **On ne travaille plus sur le compte individuel `SAZQ9AFAMZ`.** Tout ce qui est
  > rattaché à une équipe est à refaire sous la nouvelle : identifiant d'app, profils, et
  > surtout la **clé APNs** — une `.p8` n'est pas transférable d'une équipe à l'autre.
  > Pablo a posé une clé le **2026-08-15** ; qu'elle ait bien été créée sous `DJLW82GU5A`
  > est la première chose à contrôler si un envoi revient en **403 InvalidProviderToken**,
  > puisque c'est le symptôme exact d'un `iss` qui ne correspond pas à l'équipe signataire.
  ⚠️ **Sauf pour le push** : sans signature, l'entitlement `aps-environment` n'est pas embarqué
  et `PushNotifications.register()` échoue (« aucune autorisation *aps-environment* valide »).
  Ce n'est pas un défaut de configuration — et un simulateur ne peut de toute façon pas obtenir
  de jeton APNs utilisable. Le premier jeton réel viendra d'un iPhone. Voir §8.
- ✅ **`narration.html` est passé de 2,34 Mo à 250 Ko** (2026-08-13). Ses 62 photos étaient en
  base64 dans le document ; ce sont des fichiers, dans `assets/img/narration/`, et `IMGDATA`
  garde exactement les mêmes clés.
  ⚠️ **PAS sur Cloudinary, et c'est un écart assumé avec la note d'origine.** En natif ce
  fichier est LOCAL : ses images le sont donc aussi, et le parcours marche sans réseau — ce qui
  en fait la partie la plus solide du portage. Un CDN aurait échangé du poids de bundle, qu'on
  récupère ici autrement, contre une dépendance réseau sur le seul écran qui n'en avait aucune.
  Le choix reste ouvert : une seule ligne (`IMGB`) suffit, et l'extraction en fichiers était de
  toute façon le préalable. Chemin **relatif**, pour que l'ouverture en `file://` continue de
  marcher.
  Vérifié : 62/62 répondent, 62/62 se décodent, et le **SHA-256 de chaque fichier est identique
  au décodage du base64 d'origine** — rien n'a été recompressé.
  ⚠️ Piège de banc à retenir : les 404 de la console **persistent d'une navigation à l'autre**
  dans le navigateur piloté. J'ai cru à 50 ressources manquantes alors que le journal réseau
  était intégralement en 200 ; la preuve est venue de la sauvegarde en base64 pur, sans aucune
  image externe, qui affichait les mêmes 404. Ne pas conclure d'une console sans vérifier le
  réseau.

---

*Contribution session « ajouter un plat » (Claude Opus, juillet 2026) :*
- **Nouveau** `assets/ajout.js` : parcours complet du bouton `+` (caméra directe → analyse IA →
  anneaux de macros restantes par repas → enrichissement → carrousel de suggestions →
  enregistrement). Documenté en §3.
- `assets/nav.js` : le `+` appelle `NattyAjout.start()` en priorité (appel synchrone, sinon iOS
  n'ouvre pas la caméra), avec repli sur `NattyOnAdd` puis `suivi.html?add=1`.
- `suivi.html`, `repas.html`, `coaching.html`, `profil.html`, `menu.html` (+ copies `www/`) :
  chargement de `assets/ajout.js` ; `suivi.html` écoute `natty:repas-ajoute` pour rafraîchir.
- **§4 corrigé** : le tableau de `onboarding` listait 8 colonnes inexistantes (`nb_repas`,
  `proteines`, `glucides`, `lipides`, `calories`, `freins`, `repas_sautes`, `temps_cuisine`).
  Relevé réel en base + explication de où vivent vraiment les macros et le nombre de repas.
- **§7** : nouveau piège « colonnes fantômes de `onboarding` » (erreur `42703` qui fait échouer
  la requête entière, pas seulement la colonne).
- Vérifié dans le navigateur (viewport mobile) : les 4 écrans, la décroissance des anneaux à
  chaque ajout, le repli hors-ligne, et un enregistrement réel en base — lignes de test
  supprimées après vérification.

---

*Contribution session « garde-manger » (Claude Opus, juillet 2026) :*
- **Nouveau** `assets/garde-manger.js` : liste des ingrédients disponibles, remplie par scan
  (courses / ticket de caisse / photo importée) ou saisie libre. Documenté en §3.
- `assets/reco.js` (racine **et** `www/`) : `chargerProfil()` récupère le garde-manger,
  `construirePrompt()` ajoute la section « INGRÉDIENTS DISPONIBLES » + les règles 6 et 7
  (partir de ce stock, marquer `dispo`). Le commentaire d'en-tête affirmant que
  `liste_courses_json`/`recettes_json` n'existent pas a été retiré : il était faux (§7).
- `repas.html` et `www/repas.html` : panneau « Mon garde-manger » (4 actions, grille
  d'ingrédients avec retrait, bouton de génération) ; le panneau vit dans `#gmWrap`, hors du
  `#content` que `render()` remplace, pour rester visible pendant la génération. Les
  ingrédients d'une recette absents du garde-manger sont marqués « à acheter ».
- `www/suivi.html` : charge aussi le module, puisque la génération hebdomadaire part de cet écran.
- Vérifié en navigateur : saisie libre parsée (quantités avant/après le nom), scan d'un ticket
  de caisse factice via le vrai `/api/claude` (8 aliments extraits, totaux et sac écartés,
  « liquide vaisselle » filtré localement), génération réelle de 4 recettes partant du stock,
  et pastilles « 3 à acheter » sur la recette affichée.
- ⚠️ **Reste à faire** : créer la table `garde_manger` (SQL en §3). Sans elle le module
  fonctionne, mais la liste reste sur l'appareil.


---

*Contribution session « fil social » (Claude Opus, août 2026) :*
- **Nouveau** `social.html` + `assets/social.js` (+ copies `www/`) : mini réseau social sur les
  plats des membres — tendances, communauté, meilleurs scores nutritionnels, profils aux besoins
  proches, recherche, détail en bottom sheet. Documenté en §3.
- **Nouveau** `natty_social.sql` : tables `meal_likes` / `meal_vues` + colonne `meals.partage`.
  Non exécuté (pas d'accès DDL avec la clé anon) — à lancer par Pablo.
- `assets/nav.js` (racine **et** `www/`) : l'entrée « Coaching » devient « Social »
  (`social.html`), nouvelle icône. `coaching.html` n'est pas touché et reste atteignable par sa
  carte dans `menu.html`.
- Aucune table de posts créée : un repas enregistré depuis le bouton `+` est déjà un post.
  Le fil lit `meals` directement et recalcule les macros avec `Natty.calcMac` — les colonnes
  `calories`/`proteins_g`/… de `meal_ingredients` sont à 0 sur **les 227 lignes** en base.
- Vérifié en navigateur (viewport mobile, données réelles : 57 plats, 21 membres) : les quatre
  sections, la vedette « Top 1 🔥 », le rail, la recherche, la bottom sheet, le j'aime dans les
  deux sens et le comptage des vues. Aucune écriture en base pendant les tests (les tables
  n'existent pas encore, tout est passé par le repli localStorage).
- ⚠️ **Vie privée** : en l'état tous les repas sont publics dans le fil. `social.js` gère déjà
  `meals.partage`, mais le réglage côté profil reste à écrire.

---

*Contribution session « amis + confidentialité » (Claude Opus, août 2026) — suite directe de la
session « fil social » :*
- `assets/social.js` : abonnements entre membres (`membre_amis`, modèle « je suis quelqu'un »
  sans validation), annuaire `membres()`, section « Vos amis » avec repli en suggestions,
  et réglage global de confidentialité (`membre_prefs.fil_public`) via `lireMaPref()` /
  `ecrireMaPref()` / `estPrefsDispo()`. `charger()` va chercher explicitement les plats des
  membres suivis, car les 150 plus récents du fil général ne les contiennent pas forcément.
- `social.html` : section « Vos amis » + lien « Gérer » ouvrant la feuille des membres, boutons
  Suivre partout (listes, suggestions, détail d'un plat), toutes les occurrences d'un même
  membre à l'écran se mettent à jour ensemble.
- `profil.html` (+ `www/`) : interrupteur « Mes plats dans le fil » dans les réglages. Charge
  `assets/social.js` uniquement pour ce réglage. **Aucun repli localStorage volontairement** —
  un réglage de confidentialité local serait trompeur ; sans la table l'interrupteur est
  désactivé et le dit.
- `natty_social.sql` : ajout de `membre_amis` et `membre_prefs`.
- Vérifié en navigateur : suivre/ne plus suivre (persistance entre rechargements, bascule des
  sections, mise à jour de tous les boutons d'un même membre), feuille des membres (19 membres,
  tri amis d'abord puis proximité), et les trois états de l'interrupteur de confidentialité
  (table absente → désactivé ; actif on ; actif off, testés avec un double de `lireMaPref`,
  la création de table n'étant pas possible avec la clé anon).

---

*Contribution session « vérification du SQL social » (Claude Opus, 3 août 2026) :*
- `natty_social.sql` exécuté par Pablo : les 4 tables et `meals.partage` sont en base, RLS
  désactivée, contraintes correctes (unicité, `check (user_id <> ami_id)` — testé, rejeté en
  `23514`).
- **Défaut trouvé dans le code, pas dans le SQL** : `resolution=ignore-duplicates` sans
  `?on_conflict=…` fait résoudre PostgREST sur la clé primaire (`id` uuid neuf) et non sur la
  contrainte d'unicité → **409** au lieu d'un no-op. Le `.catch()` optimiste de `toggleLike` /
  `basculerAmi` annulait alors le geste à l'écran. Corrigé dans `assets/social.js` (+ `www/`)
  sur `meal_likes`, `meal_vues` et `membre_amis`. Encadré ajouté en §3.
- Vérifié après correctif, en rejouant le scénario exact du bug (ligne déjà présente en base,
  état local qui l'ignore — cas du second appareil) : le cœur et le bouton « Suivi ✓ » tiennent
  au lieu de revenir en arrière.
- Vérifié aussi : le réglage de confidentialité de bout en bout (défaut public → privé →
  relecture en base → retour public), et son effet réel sur le fil d'un AUTRE membre
  (le membre le plus prolifique passé en privé : 57 → 42 plats, zéro de ses plats dans les
  cinq sections, disparu de l'annuaire ; restauré ensuite).
- **Toutes les lignes de test ont été supprimées** : les 4 tables sont vides, les 65 `meals`
  intacts, aucun `meals.partage` à `false`.

---

*Contribution session « planification de la semaine » (Claude Opus, 5 août 2026) :*
- **Branché** `assets/planning.js`, qui existait dans l'arborescence mais **n'était chargé par
  aucune page** : ni script tag, ni copie `www/`, ni table, ni déclencheur, ni panneau. Le
  module était écrit, la fonctionnalité n'existait pas.
- `menu.html` + `www/index.html` : chargement + `NattyPlanning.proposerSiNecessaire()`
  (déclencheur à 5 s, sur l'écran d'arrivée **seulement**).
- `repas.html` + `www/repas.html` : `#planWrap` **au-dessus** du repas du jour et hors de
  `#content` (que `render()` remplace en entier), montage du calendrier, geste sur une case
  planifiée, écoute de `natty:planning-pret`. Le panneau des recettes devient
  « Recettes conseillées » pour ne plus porter le même titre que le calendrier.
- **Nouveau** `natty_planning.sql` : table `planning_semaine`, RLS activée, policy « soi
  seulement ». Un plan de repas dit quand la personne est chez elle et ce qu'elle mange.
- **Ajouté au module** : `detail()`, la fiche d'un repas placé (feuille du bas, style clair de
  l'app) — sans elle, taper un plat macro ne montrait rien, ces plats n'existant nulle part
  ailleurs dans l'app. Plus `vignette()`/`brancherVignettes()` (repli emoji quand une photo
  n'arrive pas).
- **Quatre défauts visuels trouvés en navigateur, aucun détectable par `node --check`** :
  le raccourci `animation` de `.respire` écrasait celui de `.trace` (illustrations
  partiellement **jamais dessinées**) ; `aspect-ratio:1/1` sur les cases rendait le compteur
  « 5 repas sur 21 » invisible sans défiler ; `#nplf .ing div` attrapait les enfants et
  découpait chaque ingrédient en trois pastilles ; les boutons de la barre d'action
  apparaissaient d'un coup par-dessus la scène sortante.
- **Pas touché** : `suivi.html` / `www/suivi.html`, modifiés par une session parallèle et
  laissés tels quels (règle « jamais de `git add -A` sur ce dépôt »).

*Suite de la même session (5 août 2026) — la semaine se coche, et se règle jour par jour :*
- **Consommation du plan** : `realises()` relit `meals` depuis le lundi et range par
  (jour × créneau) ; les deux calendriers passent le créneau au vert, l'en-tête compte les
  repas faits, un repas hors plan laisse un point. **Aucun drapeau stocké** — un drapeau rate
  ce qui est enregistré ailleurs et dérive dès qu'un repas est supprimé.
- **`scJours()`** : le réglage jour par jour de la maquette 13, en UNE scène pour les sept
  jours (sept scènes auraient fait clignoter le bouton d'action sept fois), avec bascule vers
  la grille par « Tout voir d'un coup ».
- Le module écoute lui-même `natty:repas-ajoute` : l'écran hôte n'a rien à brancher.

*Troisième passe de la même session (5 août 2026) — une seule génération, et une carte discrète :*
- **`api/_generation.js` produit désormais `plats_macro`** (3 plats, un par macro) dans le même
  appel que les conseils et les recettes. `assets/planning.js` les LIT : il n'appelle plus
  `/api/claude`. Un seul avis pour la semaine, une seule facture.
- Deux marges recalées sur la mesure réelle (85,4 s) : `maxDuration` de `api/generer-conseils`
  120 → 180 s, `BUDGET_MS` d'`api/conseils-hebdo` 230 → 180 s.
- **Ordre de la séquence corrigé** : générer d'abord, stocker, animer ensuite — au lieu de
  masquer/rallumer l'animation de planification autour du plein écran de génération.
- La mise en scène de la planification passe de 15 s à **3,6 s** : il n'y a plus d'appel à
  attendre, et une attente inventée se voit.
- **Carte « Ma semaine » : noire, jours en colonnes, trois lignes.** La fiche d'un repas suit.

*Quatrième passe de la même session (5 août 2026) — les macros, l'ordre du bilan, et les aliments :*
- **`assets/core.js`** : table nutritionnelle passée de ~60 à ~200 aliments (charcuterie,
  fromages, plats courants, boissons), et surtout **rapprochement mot à mot, plus long libellé
  gagnant**. Avant, `find()` prenait le premier venu : « pomme de terre » tombait sur « pomme »,
  « huile olive » sur « huile », et « ail » se trouvait dans « volaille ». `calcMac` préfère
  désormais les macros écrites sur la ligne et signale les ingrédients qu'il n'a pas su chiffrer.
- **`assets/ajout.js`** : analyse photo par ingrédient (valeurs pour 100 g), écriture des macros
  en base, contrôle de crédibilité asymétrique, liseré ambre sur un aliment non reconnu, cadre
  photo en `contain`, et le bilan remis dans l'ordre (enregistré → analyse → prochain repas →
  publier). **Vérifié sur trois vraies photos** via l'API : 6 ingrédients identifiés séparément
  par photo, valeurs pour 100 g cohérentes, totaux 497 / 782 / 456 kcal.
- **`api/_generation.js`** : chaque plat macro porte maintenant 4 à 6 **aliments à privilégier**.
  Vérifié : thon, crevettes, cabillaud, skyr, edamame pour les protéines — avec leur teneur.
- **`suivi.html`** : le détail d'une macro affiche le plat **généré** (au lieu de
  `PLATS_DEMO_MACRO`, trois plats codés en dur identiques pour tout le monde) et ses aliments à
  privilégier, chacun ajoutable à la liste de courses d'un tap. Les ajouts vivent en
  `localStorage` par semaine — `liste_courses_json` est dérivée côté serveur, y réinjecter des
  ajouts manuels les ferait écraser à la génération suivante.
  ⚠️ Ce commit emporte aussi le travail **non commité d'une session parallèle** sur `suivi.html`
  (`conseilsPresents`/`conseilsFrais`/`CONSEILS_COLS`, retrait des générations déclenchées par
  une simple consultation). Impossible de l'en séparer sans réécrire son travail ; c'est noté
  ici, comme pour `e01e20b`.

---

*Contribution session « mode sombre » (Claude Opus, 6 août 2026) :*
- **Nouveau** `assets/theme.js` (+ `www/`) : moteur de thème clair/sombre/auto,
  chargé en synchrone dans le `<head>` de tous les écrans de l'app. Détail en §3.
- **Interrupteur « Mode sombre »** en tête des réglages de `profil.html`, avec
  le sous-titre qui dit si l'on suit le téléphone ou un choix figé. Il écoute
  `natty:theme` pour ne pas mentir si le téléphone bascule pendant qu'il est
  affiché.
- Pendant `:root[data-theme="dark"]` ajouté à `assets/style.css`, `suivi.html`,
  `login.html`, `onboarding.html`, `questionnaire-alim.html`, `chat.html`,
  `offre.html` ; jetons `--nt-*` pour les modules injectés ; `assets/legal.css`
  passé aux variables.
- **`--surface-ink` séparé de `--ink`/`--black`** — la décision structurante :
  la même variable servait de couleur de texte ET de fond de carte sombre, deux
  rôles qui basculent en sens contraire (§5).
- Trois défauts trouvés **en regardant l'écran** et corrigés : un `:root` coupé
  en deux qui cassait le mode CLAIR de `suivi.html`, et deux séries d'ombres
  neumorphiques écrites hors variable qui faisaient halo sur fond noir (§7).
- Vérifié en navigateur sur les 13 écrans concernés, dans les deux thèmes, plus
  un balayage automatique des fonds restés clairs.
- **Pas touché** : `narration.html` (art direction propre, §5), `admin.html` et
  l'ancien `index.html` (écrans de bureau).

---

*Contribution session « Ma journée » (Claude Opus, 9 août 2026) :*
- **Nouveau** `assets/journee.js` (+ copie `www/`) : le guide cinématique des étapes du jour —
  arc de jalons qui défile de droite à gauche, version longue à la première ouverture, version
  courte aux moments clés. Documenté en §3, statut en §8.
- Branché sur `menu.html`, `suivi.html`, `repas.html` et les copies `www/` (`www/index.html` et
  `www/menu.html` répercutés ensemble, cf. §11 — c'est `menu.html` que visent tous les liens).
- `suivi.html` charge désormais `assets/planning.js` **pour le lire**, pas pour le déclencher :
  sans lui, le guide ne saurait pas quelle recette est prévue au créneau du moment, et
  proposerait de planifier une semaine peut-être déjà planifiée.
- **§7** : nouveau piège méthodologique — un banc qui ne peint pas gèle animations et
  transitions, et la mesure rend alors l'état de départ. Deux fausses pistes avant de le
  comprendre.
- Vérifié en navigateur sur cinq scénarios avec doublures et horloge pilotée ; banc jetable
  `_test-journee.html` (préfixe `_`, donc hors dépôt).

---

*Contribution session « Ma journée — refonte sobre » (Claude Opus, 9 août 2026) :*
- `assets/journee.js` (+ `www/`) : séquence remise en **quatre temps** à la demande de Pablo
  (« beaucoup trop d'éléments et d'information ») — bonjour seul → arc seul → jour + date +
  étape + un bouton → envol vers la fonction. Neuf blocs de texte retirés de la scène finale.
- Ajouts : **V vert type Apple** sur les étapes validées, **barillet** qui se cale sur l'étape
  en cours, **envol** de la pastille blanche au clic (avec le drapeau `sync` qui protège
  l'ouverture de la caméra sur iOS).
- **Nouveau** `NattyJournee.monterBandeau()` : le même arc en tout petit, en tête de `menu.html`
  (au-dessus des trois éléments de l'accueil) — date, étapes validées, où l'on en est.
- Code mort retiré au passage : le récapitulatif écrit, les pastilles de macros, l'en-tête
  « Ma journée », l'entrée `para` et le libellé `detail` de chaque étape.
- Vérifié au banc : les cinq scénarios inchangés côté logique, le barillet qui se cale sur la
  bonne icône (animation `finished`, transform identité), l'appel caméra à < 20 ms et la
  navigation différée, et le bandeau en thème clair.

---

*Contribution session « Ma journée — thème, arc, plats » (Claude Opus, 9 août 2026, 3ᵉ passe) :*
- 🔴 **Bug trouvé sur une capture de Pablo** : le barillet tournait **à l'envers** et la bulle du
  moment finissait sur l'illustration de l'étape **précédente** (le dîner affichait la coche du
  déjeuner). Le sens de `njBarillet` est inversé, et le pourquoi est écrit en §3 — c'est un piège
  qui se retendra à la première retouche.
- **Mode clair** : `assets/journee.js` suit désormais `assets/theme.js`. Toutes ses couleurs
  passent par des jetons `--j-*`, le clair ne redéfinit que les jetons. Vérifié dans les deux
  thèmes, styles calculés à l'appui (fond, encre, bouton, pastille active, creux).
- **Arc** : sommet ramené à −90° (centrage), rayon resserré et pas ouvert pour qu'il se lise
  comme un cercle, troisième orbite concentrique, lueur recentrée sur les jalons, colonne
  centrée verticalement — les quatre remarques de Pablo (« centrage », « trop haut », « plus se
  rapprocher de l'arc et de l'inspiration »).
- **Photos détourées** : la bulle d'un repas porte le plat prévu par la planification
  (`prevu.photo`), l'illustration au trait sinon ; repli si l'image n'arrive pas.
- **`menu.html`** : le bandeau devient un **en-tête** — date, arc de cercle, étape sous l'arc,
  avec la lueur du guide en fond.
- Banc `_test-entete.html` (préfixe `_`, hors dépôt) : monte au chargement, avec heure, thème et
  cas de figure en paramètres d'URL — c'est le seul rendu fiable dans ce navigateur (§7).

---

*Contribution session « Ma journée — le plat, et un seul style » (Claude Opus, 9 août 2026, 4ᵉ passe) :*
- **Le plat en grand sous le titre** (`.hero`) : photo détourée du repas prévu, illustration au
  trait sinon. Le titre remonte vers l'arc (`.zone` : 22 → 12 px de marge).
- **L'en-tête de `menu.html` est désormais LE MÊME écran, mis à l'échelle** — plus une seconde
  présentation dessinée à part. Le CSS du guide passe du sélecteur `#njour` à la classe **`njsk`**
  (jetons, arc, jalons, typographie, plat), que le plein écran ET le bandeau portent ; ne restent
  sous `#njour` que ses affaires à lui (fond, colonne, barre d'action, envol, fermeture).
  `htmlArc()` et `peindreArcDans()` sortent des variables globales pour servir aux deux.
- Deux réglages seulement pour tout le bandeau : `--njb-k` (0,58) et la hauteur, **mesurée**.
- Vérifié en navigateur (375 × 812 et 375 × 667, thèmes clair et sombre) : la séquence longue
  complète, la version courte, un repas prévu avec photo, un repas sans plan (illustration), la
  journée bouclée, le tap sur l'en-tête qui ouvre le guide, et l'accueil qui reprend juste sous
  l'en-tête (hauteur mesurée, pas devinée).
- Banc `_test-journee-plat.html` (préfixe `_`, hors dépôt) : heure, thème et cas de figure en
  paramètres d'URL, plein écran optionnel — la page doit peindre pour que les animations
  tournent (§7).

---

*Contribution session « Découvrir » (Claude Opus, 9 août 2026) :*
- **Nouveau** `assets/decouverte.js` (+ copie `www/`) : le catalogue des 66 plats du monde et
  la visionneuse plein écran en geste latéral. Documenté en §3, statut en §8.
- **Nouveau** `assets/img/decouverte/` (+ `www/`) : les 96 photos fournies par Pablo (69, puis
  26 de plus — Brésil, Chine, Géorgie, Iran, Italie, Philippines, Sénégal — déposées pendant
  la session, plus la feijoada extraite d'une page enregistrée), recompressées en deux tailles
  (860 px pour le plein écran, 400 px pour les vignettes) — 10,3 Mo au lieu de 18. Trois sources écartées et pourquoi : voir §3.
- `social.html` (+ `www/`) : les trois rangées « Découvrir » **en tête d'écran et hors de
  `#fil`**, le jeu d'illustrations au trait sur les titres de section, l'assiette-globe de
  l'état vide, l'assiette sous l'emoji des plats sans photo, et la recherche qui fouille
  aussi le catalogue.
- **Deux défauts trouvés à l'écran, aucun par `node --check`** : le verre dépoli **blanc** qui
  rendait les pastilles illisibles sur une photo claire (la pastille « Vietnam » du phở
  s'affichait vide), et le voile du bas trop lourd, qui éteignait le plat que la page entière
  sert à montrer. Les deux sont détaillés en §3 — ils se retendront à la prochaine retouche.
- Aucune écriture en base : ce catalogue est entièrement embarqué, il ne dépend d'aucune
  requête et fonctionne hors ligne. Le seul geste qui écrit quelque chose est l'ajout d'un
  ingrédient à la liste de courses, qui passe par `NattyListe` et sa clé existante.

---

*Contribution session « détail d'un plat, faux raccords, menu sans scroll » (Claude Opus,
9 août 2026) — trois demandes de Pablo, trois fichiers :*
- `social.html` (+ `www/`) : le détail d'un plat devient une **page-photo** — rectangle noir
  pour le titre, bulles de verre pour les macros, description courte, et un tiroir « Voir le
  détail » qui porte les ingrédients (ajoutables aux courses) et les actions. Détail en §3.
- `assets/journee.js` (+ `www/`) : **quatre faux raccords corrigés** dans la séquence du guide
  — l'arc qui se déplaçait de 105 px d'une scène à l'autre, le bloc sortant qui bondissait au
  centre, la réserve du bas qui montait et redescendait, et les jalons qui volaient depuis un
  coin au montage. Plus le voile du bas et le tracé de l'orbite, de la même famille. Tableau
  complet en §3.
- `assets/journee.js` encore : **l'échelle du bandeau se calcule sur la place disponible**, pour
  que l'accueil tienne sans défilement sur tous les gabarits. Vérifié sur quatre tailles, dans
  les deux sens (un aller-retour petit → grand a révélé un bug de mesure).
- Vérifié en navigateur avec un banc jetable `_test-journee2.html` (préfixe `_`, hors dépôt) :
  horloge, cas de figure et mode en paramètres d'URL. Positions relevées scène par scène —
  l'arc reste à 93 px sur les trois plans, et le bloc sortant à 302 px sur les deux
  transitions.
- 🔄 **Non vérifié sur téléphone** : la fluidité réelle des transitions et le rendu des zones
  sûres n'ont pu être jugés qu'en navigateur.

---

*Contribution session « une seule visionneuse » (Claude Opus, 9 août 2026) :*
- **Nouveau** `assets/visionneuse.js` (+ `www/`) : la page plein écran d'un plat, la MÊME pour
  « Découvrir » et pour le fil social. Fond qui suit le thème, héros à 70 % avec la photo
  libre de tout élément, bulle noire du titre et bulles sombres des macros SOUS la carte,
  « Voir les détails » en texte gris, geste latéral et tap-pour-avancer. Détail en §3.
- `assets/decouverte.js` (+ `www/`) : sa visionneuse est partie dans le module partagé — 283
  lignes en moins. Ne reste que la traduction d'un plat du catalogue en item de visionneuse.
- `social.html` (+ `www/`) : la page-photo maison est remplacée par le même appel ; le geste
  latéral parcourt la **section d'où vient le plat**, et non le seul plat touché.
- Vérifié en navigateur, thèmes clair ET sombre : héros à **70,0 %** mesuré, photo sans aucun
  enfant autre que l'image, tap sur la photo qui avance d'un plat et cale la jauge, tiroir,
  ingrédients (dont un à apostrophe) jusque dans la liste de courses réelle, j'aime, « Suivre »
  qui change de libellé, retour qui referme d'abord le tiroir, et 375 × 667 sans chevauchement.
- 🔄 **Non vérifié sur téléphone** : le rendu du neumorphisme sur écran OLED et la zone sûre du
  bas n'ont pu être jugés qu'en navigateur.

---

*Contribution session « derniers chantiers avant l'App Store » (Claude Opus, 12 août 2026) —
audit de soumission, deux correctifs, et quatre statuts périmés remis à jour :*

**Deux défauts trouvés, tous deux des motifs de refus en review :**
- 🔴 **Le paiement enfermait le client dans la WebView.** `checkout-retour.html` et la branche
  `natif` d'`api/checkout.js` existaient depuis le portage Capacitor, mais `offre.html`
  n'envoyait jamais `plateforme` : toute la machinerie de rebond n'avait **jamais servi**.
  Corrigé et vérifié avec une doublure Capacitor — détail en §8.
- 🔴 **Un bouton « Continuer avec Apple » visible et mort**, à côté d'un bouton Google actif.
  Un seul drapeau gouverne désormais les deux. C'était alors présenté comme « le seul blocage
  dur qui reste », et c'était faux deux fois : Pablo a configuré le provider Apple le
  2026-08-13 (la 4.8 est satisfaite), et le vrai blocage était **la guideline 1.2** — la
  modération du contenu des membres, que personne n'avait vue. Encadré dédié en §11.

**Quatre statuts de §8 étaient périmés, tous mesurés faits :**
`STRIPE_WEBHOOK_SECRET` posée sur Vercel (400 et non 500 sur signature bidon) ·
`natty_push.sql` exécuté (les trois tables sont là, `push_config` porte son secret) ·
le recalcul des macros de l'historique **passé** (323 lignes chiffrées sur 329, les 6 restantes
étant justes ou indéchiffrables) · `challenges.html` retiré du bundle.

⚠️ **Une session parallèle écrivait dans le dépôt pendant celle-ci** et a refermé les deux
routes ouvertes (`api/claude.js`, `api/save-conseils.js`) dans le commit `6a80a7a` — constaté
en voyant `save-conseils.js` changer entre deux lectures. D'où `git commit --only` sur mes
seuls chemins, et aucun `add -A` : la règle du dépôt a servi le jour même où elle a été écrite.

**Ce qui a été vérifié, et comment** : build iOS `BUILD SUCCEEDED`, app lancée sur iPhone 17 Pro
(l'écran de connexion s'affiche sans bouton tiers), contenu du `.app` construit inspecté
(`PrivacyInfo.xcprivacy` présent, `challenges.html` absent, correctif checkout embarqué),
production sondée (`/api/claude` répond 413 sur un prompt de 90 000 caractères,
`/api/generer-conseils` « Session requise »), et **toutes les tables sous RLS** relevées par
l'API Supabase.

🔄 **Rien de tout cela n'a été vu sur un iPhone réel** : le passage Safari → app au retour de
Stripe, la caméra, les notifications et les zones sûres n'ont pu être joués qu'en simulateur
ou en doublure.

---

*Contribution session « les derniers chantiers avant l'App Store » (Claude Opus, 13 août 2026) —
quatre chantiers, quatre commits, tous poussés :*

**1. Documents légaux terminés** (`5bfd4dc`) — le médiateur (FEVAD, demande faite par Pablo),
l'hébergeur qui manquait totalement alors que la LCEN l'exige, les bases juridiques RGPD, le
stockage local, et **le partage décrit à l'envers** dans les deux documents : ils promettaient
un fil en opt-out alors que `assets/ajout.js` écrit `partage: false` depuis août 2026.

**2. 🔴 Modération du fil social** (`8308791`) — LE blocage App Store, et il n'était documenté
nulle part. Voir la section « Guideline 1.2 » du §11, le module en §3, les tables en §4.
✅ **`natty_moderation.sql` exécuté par Pablo le 2026-08-14.**

**3. `api/claude.js` refermé** (`0e01d33`) — proxy ouvert vers l'API Anthropic payante. 14 sites
d'appel à recenser d'abord, aucun n'envoyait de jeton. Mesuré de part et d'autre du
déploiement : **200 avant, 401 après**.

**4. `narration.html` : 2,34 Mo → 250 Ko** (`f8dab56`) — 62 photos extraites en fichiers
locaux, SHA-256 identiques à l'octet. **Pas sur Cloudinary**, et le §8 dit pourquoi.

**Trois pièges de méthode, tous payés dans cette session :**
- ⚠️ **Vérifier qu'un helper existe AVANT de l'utiliser, pas après.** J'ai appelé `escapeHtml`
  62 fois dans `admin.html` puis grepé pour me rassurer : le grep comptait mes propres appels.
  La fonction n'existait pas. Même famille que les trois jetons CSS inventés (`--nm-out`,
  `--text`) — une variable CSS inconnue n'échoue pas, elle est ignorée en silence.
- ⚠️ **`w.MA_VARIABLE = …` ne fait RIEN sur un `let`/`const` de haut niveau.** Ils vivent dans
  l'environnement lexical global, pas sur `window` : l'affectation crée un homonyme que le code
  ne lit jamais. Trois états d'un banc rendaient tous le même résultat avant que je le
  comprenne. Passer par une fonction du module (ici `ecrireStaffSession()`).
- ⚠️ **Les 404 de la console du navigateur piloté persistent d'une navigation à l'autre.**
  J'ai cru à 50 ressources manquantes alors que le journal réseau était intégralement en 200.
  La preuve est venue en rechargeant la sauvegarde en base64 pur, qui ne référence aucune image
  externe et affichait les mêmes 404.

**Ce qui reste avant d'envoyer**, et rien n'est du code : fournir un **compte de démonstration**
à la revue (la connexion est obligatoire, un envoi sans identifiants est rejeté en 24 h), et
produire l'archive depuis **Xcode sur un Mac** — cette session tourne sous Windows, aucun build
n'a pu être fait ici.

*Point d'étape du 14 août 2026, rapporté par Pablo : `natty_moderation.sql` **exécuté**
(revérifié en base, quatre contrôles en §4), compte de démonstration **en cours**, build Xcode
**à faire**. Ajouté le même jour : les plats sans photo ne paraissent plus dans le fil social
(`0b3db71`).*

---

*Contribution session « matériel de cuisine » (Claude Opus, 15 août 2026) :*
- **Nouveau** `assets/materiel.js` (+ copie `www/`) : la question « qu'as-tu dans ta cuisine ? »,
  posée **une seule fois**, avant la première génération de la semaine — et le panneau
  « Mon matériel » de l'écran Repas, qui la rend rattrapable. Détail et pièges en §3.
- **Nouveau** `natty_materiel.sql` : table `materiel`, RLS + policy « soi seulement ». ✅ Exécuté
  depuis (vérifié le 2026-08-27, §4). ~~Restait à exécuter — c'est ce qui donne la contrainte au
  cron du lundi, seul chemin qui n'a pas de navigateur.~~
- `assets/generation.js` : la question passe **avant** celle du garde-manger, et le matériel
  part dans le corps de `/api/generer-conseils` à chaque génération.
- `api/_generation.js` : `collecterProfil` lit `materiel.resume`, `construirePrompt` ajoute la
  section `ÉQUIPEMENT DE CUISINE` et quatre règles, les trois plats macro sont contraints eux
  aussi. `api/generer-conseils.js` accepte `body.materiel`. `assets/reco.js` fait de même pour
  « Découvrir » — un plat au four y est tout aussi infaisable.
- `api/supprimer-compte.js` : `materiel` ajoutée à `TABLES_USER`.
- Les 13 écrans porteurs de la nav (+ `www/`) chargent le module, `repas.html` porte le panneau.
- **Numérotation des règles passée à un compteur** dans les deux prompts : elles sont
  conditionnelles, et une liste qui saute de 5 à 8 se lit comme une liste amputée.
- ✅ **A/B contre `HEAD` : sans réponse, le prompt est identique au caractère près**
  (16 444 / 16 910 caractères). Une question sans réponse ne contraint rien.
- ⚠️ Piège documenté au passage : le catalogue des appareils vit dans le module navigateur, et
  la ligne stocke la **phrase du prompt** à côté des clés plutôt que d'en tenir une copie côté
  Node — le défaut exact d'`api/_nutrition.js`, payé en macros fausses envoyées par notification.

---

*Contribution session « cuisiner une recette » (Claude Opus, 15 août 2026) — quatre demandes de
Pablo, quatre fichiers :*
- `repas.html` (+ `www/`) : **le héros est le repas que la semaine prévoit maintenant**, recette
  ou plat macro, validé ou non. Pastilles « quand » et « cuisinée », libellé de bouton qui dit
  où l'on en est, coche `.week-card.faite`. Détail et pièges en §3.
- `assets/recette.js` (+ `www/`) : **mémoire de l'étape en cours**, **photo obligatoire** pour
  valider, **félicitation + 50 XP**, et le pont vers le suivi. La cinématique passe de deux
  temps à trois (`phase`).
- `assets/planning.js` (+ `www/`) : `repasDuMoment()` / `maintenant()` / `cuisinees()`, et le
  calendrier « Ma semaine » qui coche une recette validée — la seule exception assumée au
  « aucun drapeau `fait` n'est stocké », et §3 dit pourquoi.
- `assets/ajout.js` (+ `www/`) : `start({file, nom})`, pour ne pas faire rephotographier une
  assiette déjà photographiée.
- **Trois défauts trouvés en navigateur, aucun par `node --check`** : le bouton resté à
  « 📸 Prendre la photo » après la photo (il validait quand même), le compteur d'XP bloqué à
  « +0 XP » sur une page qui ne peint pas, et surtout `.hero-foot` qui **débordait de 45 px** à
  375 px — défaut préexistant, que les nouveaux libellés rendaient systématique.
- Bancs jetables `_test-recette.html` et `_test-repas.html` (préfixe `_`, donc hors dépôt) :
  49 + 30 contrôles, thèmes clair et sombre, doublures de `Natty`, `NattyReco` et
  `NattyGardeManger`. `_test-repas.html` recharge le VRAI `repas.html` en y glissant ses
  doublures juste avant le script inline — c'est la seule façon de mesurer la page elle-même.
- 🔄 Rien vu sur téléphone, ni avec une vraie session. Et la validation reste en `localStorage`,
  donc par appareil : c'est le seul manque, il est en §8.

---

*Contribution session « pita, mot de passe, photo » (Claude Opus, 16 août 2026) :*
- `assets/decouverte.js` (+ `www/`) : **« Pita au saumon et feta »** entre au catalogue dans
  « Le quotidien » (`quo-pita-saumon-feta`), **avec sa photo** — le seul plat de ce groupe qui
  en ait une. `api/_catalogue.js` régénéré par `node scripts/gen-catalogue.mjs`, jamais édité.
- **Nouveau** `natty_pita_saumon_feta.sql` : pose ce plat comme prochain repas d'un compte
  donné. En SQL parce que `planning_semaine` est sous RLS « soi seulement » — écrire dans la
  semaine de quelqu'un demande la clé service, absente de cette machine. 🔄 À exécuter par Pablo.
- `login.html` (+ `www/`) : le lien de récupération arrive sous **deux formes** (fragment ou
  `?token_hash=`), les deux sont désormais prises en charge — et un lien illisible est **nommé**
  au lieu de retomber sur un formulaire de connexion muet. Voir les encadrés rouges de §3.
- `scripts/serveur-local.js` : route **`POST /__ecrire`**, bornée à `assets/img/`. Cette machine
  n'a ni sharp ni ImageMagick (le seul `convert` du PATH est l'utilitaire Windows de conversion
  de système de fichiers — **ne jamais l'invoquer**) ; le navigateur sait redimensionner et
  encoder, il ne savait pas rendre le résultat au disque. Sans elle, il fallait faire transiter
  185 000 caractères de base64 pour une seule image.
  > C'est le chemin à reprendre pour toute nouvelle photo de plat : la page recompose les deux
  > tailles du catalogue (860 px et 400 px, qualité 0,72) sur un **fond blanc** — un PNG détouré
  > rendrait sa transparence en NOIR une fois en JPEG — et les POSTe.
- 🔄 **Non vérifié** : que l'email de récupération arrive réellement. Le code ne peut pas le
  garantir ; les journaux d'authentification de Supabase, si.

---

*Contribution session « séances, Découvrir partagé, courbe continue » (Claude Opus,
2 septembre 2026) — trois demandes de Pablo, dans l'ordre où elles ont été faites :*

**1. « Le Découvrir de Social doit venir remplacer celui de Repas. »** Le rendu des trois
rangées est passé dans `assets/decouverte.js` (`monter`, `carte`) ; `social.html` et
`repas.html` ne fournissent plus qu'un hôte. Les trois cartes vers les mini-jeux ont quitté
l'écran Repas — et `assets/minijeux.js` avec elles, faute d'autre porte d'entrée.

**2. « Pouvoir ajouter sa séance avant le bilan, pour voir au gramme près. »**
**Nouveau** `assets/seance.js` (+ `www/`) et `natty_seances.sql` : calendrier avec un `+` par
jour, parcours groupe → machines → séries → reps, saisie libre, panneau sur `coaching.html`.
Le bilan intercale une scène `scSeance` **avant** l'écran du corps, et recalcule au retour :
la dépense de la séance entre dans le déficit, son volume dans le stimulus musculaire.

**3. « Le graphique n'est pas continu, il faut le lier. »** `relier()` interpole les jours non
notés ; le trait va d'un bout à l'autre, et les portions calculées sont en **pointillé clair**
— continu comme demandé, sans affirmer une mesure qui n'existe pas. La même fonction sert aux
barres de la semaine, dont les jours vides passent en hachures.

**Cinq défauts trouvés en MESURANT, aucun par `node --check` :**
- 🔴 le facteur séance plafonnait à 1, donc journaliser ne pouvait que **baisser** le muscle
  estimé (21 g → 13 g à alimentation identique) — l'inverse de ce que la fonctionnalité
  promet. Corrigé à 1,60, remesuré : 48 g un jour de salle contre 12 g un jour de repos ;
- 🔴 `compter()` du bilan laissait **« 0 g » sur une page qui ne peint pas**, sur les deux
  seuls chiffres qu'on vient y chercher ;
- 🔴 la grille de recherche de `social.html` ne prenait pas sa mise en page (`.ndx` et
  `.dishes` sur le même élément, sélecteur de descendance seul) : sept vignettes empilées ;
- la réserve du bas du plein écran des séances cachait sa dernière ligne derrière la barre
  d'action (130 px de barre pour 128 px réservés) ;
- le `+` de chaque jour du calendrier était invisible à 11 px / `#4a4a55` — or c'est
  l'affordance de toute la fonctionnalité.

**Un piège de rédaction, attrapé de justesse :** en remplaçant le gestionnaire `btnMonde` de
`social.html` par un commentaire d'explication, j'ai oublié le `*/` de fermeture. `node
--check` est passé — le commentaire se refermait sur celui du bloc suivant, avalant en silence
le gestionnaire `$('btnMembres')`. **Un commentaire mal fermé est syntaxiquement valide.**

⚠️ **Ce commit emporte aussi le travail NON COMMITÉ d'une session parallèle sur `suivi.html`
et `www/suivi.html`** : le bloc `#objVide` (illustration cible + « Enregistrez votre
objectif » quand `onboarding` n'a ni poids ni tdee, qui REMPLACE les deux cartes noires
plutôt que de les laisser annoncer « 0 g » sur un objectif absent). Ma seule modification de
ces deux fichiers est la ligne `<script src="/assets/seance.js">`. Impossible de l'en séparer
sans réécrire le travail de l'autre session ; c'est noté ici, comme pour `e01e20b` et
`3d0a0ae`. Rien n'est perdu, et le contenu a été vérifié (syntaxe des 5 blocs inline).

🔄 **Non vérifié sur téléphone ni avec une vraie session** : tout a tourné contre des
doublures de `fetch` (les 401 de la clé anon sur un jeton factice). Bancs jetables
`_test-seance.html` et `_test-bilan-seance.html` (préfixe `_`, donc hors dépôt).

---

*Second passage de la même session (2 septembre 2026) — « ça ne doit pas être uniquement 48 g,
ça doit être des vrais calculs en fonction de ce qu'il a dépensé pendant sa séance grâce à la
saisie de ses exercices ; ça doit vraiment être personnalisé en fonction de la qualité
d'entraînement ET de nutrition » :*

Le reproche était juste, et il portait sur le fond. La première version comptait
`séries × 2,2 min` : deux séances de 7 séries coûtaient **rigoureusement la même chose**, que
ce soit 7 × 20 reps au leg extension ou 7 × 5 reps de soulevé de terre. Ni les reps, ni le
mouvement choisi n'entraient dans le résultat — donc la moitié de ce que la personne venait de
taper ne servait à rien, et le chiffre affiché était presque une constante.

**Ce qui entre maintenant dans le calcul**, et rien n'y est forfaitaire :
- côté SÉANCE — le temps sous tension (vos reps), la récupération (par type de mouvement), le
  MET de chaque exercice appliqué à SA durée, l'après-séance selon la part de polyarticulaire,
  le volume pondéré par la plage de reps et le recrutement du mouvement, et la fréquence
  hebdomadaire du groupe travaillé ;
- côté NUTRITION — les protéines en g/kg de poids de corps (et non contre une cible arbitraire
  à 2 g/kg), l'énergie rapportée à la dépense RÉELLE du jour, et la répartition des doses sur
  les repas, que la base connaissait déjà repas par repas sans que personne la lise.

**Et la décomposition est à l'écran** : quatre lignes, chacune avec sa jauge et la mesure d'où
elle sort. C'est ce qui fait la différence entre un chiffre personnalisé et un chiffre qui en a
l'air — on voit lequel des facteurs retient le résultat, donc ce qu'il y a à corriger demain.

**Trois défauts trouvés en mesurant :**
- 🔴 la plage de reps pleine était réglée sur 6-20 : sept séries de squat à 5 reps rendaient un
  volume de **2,8** contre **7,0** pour sept séries de leg extension à 20 — le modèle annonçait
  qu'une séance lourde construit deux fois moins. Recalé sur 5-25 (Schoenfeld et ses
  répliques : de ~30 à ~85 % du maximum, l'hypertrophie est comparable près de l'échec) ;
- 🔴 `analyserJour` ne transmettait pas `protRepas` : « aucun repas n'a porté une dose utile »
  s'affichait juste sous « 1,7 g par kilo », deux lignes du même écran qui se contredisaient ;
- 🔴 la mention « Estimations, pas des mesures » finissait sous le dégradé de la barre
  d'action, à demi effacée — la seule ligne qui ne doit jamais l'être. La réserve du bas
  réserve désormais la barre entière.

⚠️ **Un piège de banc, en Node cette fois** : les modules écrivent
`window.Natty && Natty.USER_ID`, et hors navigateur l'identifiant **nu** n'est pas global. La
`ReferenceError` tombait dans le `try/catch` de `lireLocal()`, qui rendait `{}` en silence — le
banc annonçait donc « aucune séance » sur des données parfaitement présentes, et le modèle
paraissait cassé. Poser `global.Natty` en plus de `global.window.Natty`.

---

*Troisième passage de la même session (2 septembre 2026) — « oui », en réponse à « dis-moi si
tu veux le suivi de charge » :*

La charge en kilos avait été écartée deux fois, et le motif tenait — « un champ de plus par
série ferait abandonner la saisie ». Ce qui la rend tenable : **une valeur par exercice,
pré-remplie avec la dernière fois**, et un dépliant « charge différente par série » pour ceux
qui pyramident. À la deuxième séance on ne la retape pas ; on la corrige quand elle a bougé.

**Ce qu'elle apporte** — le **tonnage** (charge × reps), *seule mesure* de tout le module
(tout le reste est estimé), et l'**intensité relative** : ce qui a été chargé rapporté à ce
que CETTE personne charge d'habitude sur CE mouvement, l'historique passant avant la table.
L'intensité entre dans la dépense et dans le stimulus, **bornée** des deux côtés — une charge
saisie dix fois trop haute ne doit pas doubler la journée.

**Cinq défauts trouvés en mesurant, aucun par `node --check` :**
- 🔴 le **squat** portait `pdc` : sans aucune charge saisie, une séance de 7 × 5 squats
  annonçait « 2,8 t soulevées ». Un tonnage inventé, exactement ce que ce module s'interdit ;
- 🔴 **`demarrer()` jetait les charges** d'une séance rouverte pour correction — et
  l'enregistrement qui suit les aurait perdues pour de bon ;
- 🔴 un **record se comparait à lui-même** et rendait 100 % : le facteur d'intensité ne
  pouvait jamais dépasser 1. Le plafond du facteur séance (règle 45) sous un autre nom ;
- 🔴 **« Vélo 20 min » valait 3 × 15 min** — 45 minutes pour 20 annoncées, donc plus du double
  de calories. Défaut **préexistant**, trouvé en écrivant les essais de la charge ;
- le « kg » manquait à côté du champ par série : rempli, un champ ne montre plus son
  indication, et la ligne se lisait « 3 · 75 · 8 reps ».

**Aucune régression sans charge**, et c'est la règle structurante : une charge à `null` laisse
le modèle strictement identique (A/B au banc), et la saisir **à son niveau habituel est
neutre** — 46 g de muscle dans les deux cas ; un record fait monter à 49 g. L'inverse arrive
aussi, volontairement : sur une séance longue et un apport juste, charger plus fait baisser le
muscle estimé, parce qu'une séance plus lourde creuse le déficit — et c'est déjà la phrase que
le bilan met en premier dans ce cas.

⚠️ **`assets/bilan.js` passait `qualiteEntrainement()` SANS le poids** : sans lui une traction
pèse zéro et l'intensité n'a plus d'échelle, donc l'écran de la séance et le bilan auraient
annoncé deux volumes différents pour la même séance — la divergence déjà payée entre
`api/_nutrition.js` et `assets/core.js`. Corrigé, et la ligne « Entraînement » de la
décomposition porte désormais le tonnage.


---

*Quatrième passage de la même session (2 septembre 2026) — trois chantiers demandés, puis
deux ajouts en cours de route :*

**1. La courbe de progression par exercice.** Le tonnage se comparait d'une séance à la
suivante ; on ne voyait jamais la suite. Une liste des mouvements avec leur micro-courbe et
leur écart en %, puis un détail par mouvement. Un point = **une séance, placée à sa date** —
trois semaines sans venir se voient, et il n'y a aucun trou à relier puisque chaque point est
une mesure. Sans charge saisie, on trace les répétitions plutôt qu'un tonnage nul, et l'écran
le dit mouvement par mouvement.

**2. Le bilan réclamé par une notification**, à 21 h 15. Il ne s'ouvrait que si l'on ouvrait
l'app après 21 h — c'est-à-dire à l'heure où personne ne l'ouvre. Troisième série d'ids, le
créneau du jour sauté si le bilan est déjà fait, et `suivi.html?bilan=1` qui l'ouvre puis
retire le paramètre de l'URL.

**3. L'objectif s'ajoute et se modifie depuis Suivi.** « Commencer » renvoyait sur le
questionnaire d'inscription complet — sept étapes pour cinq chiffres. Deux défauts silencieux
corrigés au passage : la seule modification existante écrivait avec la **clé anon** (donc
refusée par la RLS depuis août, sous un « Informations mises à jour ✓ » qui mentait), et elle
gardait l'ancien `tdee` — changer son poids ne changeait pas l'objectif.

**4. « Que ça adapte mon objectif calorique de mon J+1 et du même jour de la prochaine
semaine. »** L'objectif valait `onboarding.tdee`, une constante posée à l'inscription : le
même chiffre le lundi de la salle et le dimanche du canapé. Il tient maintenant compte de la
séance **notée**, **programmée**, ou **habituelle ce jour de semaine** — et de la
reconstruction du lendemain. Mesuré sur une vraie séance de pectoraux : **3 200 → 3 500 kcal
le lundi**, exactement l'exemple donné. Plus le **programme de la semaine**, proposé le lundi,
qui permet à l'objectif de monter le matin même au lieu d'attendre deux mois d'habitude.

**5. « Pas que les calories mais toutes les macros s'adaptent. »** La formule des cibles était
recopiée **en quatre exemplaires** — deux fois dans `suivi.html`, plus `creneaux.js` et
`bilan.js`. Quatre copies figées, ça tenait ; quatre copies qui gagnent un supplément, non.
Elle vit dans `Natty.macrosJour`, et le supplément se répartit 60 % glucides / 25 % protéines
(plafonnées à 2,4 g/kg, le débordement rendu aux glucides) / 15 % lipides — les trois
fractions somment à 1, donc le supplément se retrouve exactement dans les macros.

**Quatre défauts trouvés en mesurant, aucun par `node --check` :**
- 🔴 les trois champs chiffrés de la feuille objectif étaient **muets** : l'aperçu ne bougeait
  pas et « Enregistrer » restait désactivé — sur une création, la feuille était un cul-de-sac ;
- 🔴 la note d'objectif se posait **par-dessus le « 0 / 3350 Kcal »** (`.hero` est une rangée) ;
- 🔴 le bouton « Enregistrer » passait **derrière la barre d'onglets** (z-index 340 < 500) ;
- 🔴 taper le rappel du soir **depuis Suivi ne faisait rien** — on était déjà sur la bonne
  page, donc aucune navigation, donc aucune action.

⚠️ **`bilan.js` a désormais DEUX cibles**, et les confondre serait un contresens : `cible`
est la **dépense** de maintien (celle du déficit), `cibleDu(jour)` l'**objectif** de ce
jour-là, supplément compris — sinon un jour de salle serait noté « trop mangé » pour avoir
mangé ce qu'il fallait.

🔄 **Rien n'est vérifié sur téléphone ni avec une vraie session** : bancs Node (3 fichiers,
~60 contrôles) et navigateur avec doublures, dans les deux thèmes.

---

*Cinquième passage de la même session (3 septembre 2026) — les deux derniers points de la
liste :*

**1. Les 114 plats du catalogue se cuisinent.** Un seul en portait les étapes ; les 113 autres
se regardaient sans pouvoir se faire. 623 étapes, 862 ingrédients, chacune avec son geste, son
détail et son conseil — et chaque ingrédient avec son grammage, ce qui permet enfin d'afficher
les macros d'un plat du monde sans rien inventer.

**Ce qui rend ce travail vérifiable, c'est le script.** `scripts/injecter-recettes.mjs` lit les
grammages, les passe dans la table de `assets/core.js` — celle qui compte les repas de l'app —
et écrit les macros par portion. Il refuse aussi les gestes que `assets/recette.js` ne sait pas
dessiner : une clé inconnue ne plante pas, elle dessine un saladier pour une cuisson au four, et
sur 623 étapes ça ne se voit qu'en les déroulant toutes. Il liste enfin les ingrédients que la
table ignore — c'est ce relevé, et non l'imagination, qui a dicté la trentaine d'aliments
ajoutés.

**Deux erreurs de table trouvées en chiffrant, toutes deux anciennes :**
- 🔴 « pâte brisée » tombait sur `pate`, **c'est-à-dire le pâté de campagne** : une quiche
  comptait 320 kcal et 2 g de glucides pour 100 g de pâte ;
- 🔴 « lait de coco » n'avait aucune clé et tombait sur `lait` — 61 kcal, le prix d'un lait de
  vache, pour un ingrédient qui en vaut 185. Un curry pour quatre était sous-compté de plus de
  400 kcal.

⚠️ **Et une convention qui manquait** : la table tient les féculents en poids CUIT. Écrire 400
pour « 400 g de pâtes sèches » comptait 524 kcal au lieu de 1 400. Le `qte` affiché dit le cru,
le champ `g` porte le cuit, et l'en-tête du script donne les facteurs.

⚠️ **`7a756b0` PORTE AUSSI LE RÉÉQUILIBRAGE DE LA BASE**, et son message n'en dit rien : les
deux chantiers touchaient `assets/core.js` et le second a été commité avec le premier. Rien
n'est perdu, le contenu est vérifié — mais `git log` attribue le rééquilibrage à un commit qui
parle de pâte brisée. Ce paragraphe est la réparation ; on ne réécrit pas un commit déjà poussé
sur `main` qui sert la production (même raison qu'`e01e20b` et `3d0a0ae`).

**2. La base des macros fait le compte.** Elle posait trois valeurs indépendantes — 2 g/kg de
protéines, 25 % de lipides, 50 % de glucides — dont la somme ne tombait à 100 % que par
accident : mesuré, les trois anneaux ne faisaient que 3 041 kcal sur 3 200 annoncées. Quelqu'un
qui les remplissait exactement n'atteignait jamais ses calories, sans comprendre pourquoi. Les
protéines restent une cible de poids de corps ; le reste des calories se partage entre lipides
et glucides dans le même rapport 1:2 qu'avant. Rien ne change dans l'esprit, tout tombe juste
dans les chiffres.

⚠️ **`scripts/gen-nutrition.mjs` remplace la consigne manuelle.** L'en-tête d'`api/_nutrition.js`
demandait de recoller la table à la main depuis un bout de Python en commentaire : c'est
exactement la manœuvre qui a laissé les deux tables diverger pendant des mois. Une commande le
fait, et compare les deux `getNutri` sur 37 cas × 2 quantités.

🔄 **`assets/decouverte.js` est passé de 95 à 419 Ko.** Local dans le bundle natif, ~80 Ko
gzippés sur le web. Si le poids devient un sujet, `rec` peut partir dans un fichier compagnon —
mais `recette()` est appelée de façon synchrone par la visionneuse, donc il faudrait rendre ce
chemin asynchrone.

---

*Sixième passage de la même session (3 septembre 2026) — « rends le bilan ainsi que la saisie
des séances plus cinématique, avec plus de transitions d'animations et d'illustrations SVG » :*

**Un module partagé plutôt que deux fois le même CSS.** `assets/cine.js` porte 19 illustrations
au trait (vocabulaire d'`assets/recette.js` : boîte de 64, `currentColor`, trait de 2,4), quatre
formes d'entrée échelonnée, la coche verte et le compteur. Les deux écrans sont noirs, plein
écran, et racontent une séquence : ils veulent le même vocabulaire, et le recopier aurait donné
deux vocabulaires qui divergent — la leçon d'`api/_nutrition.js` et des ombres de `suivi.html`.

**Et surtout, le filet est devenu systématique.** Une page qui ne peint pas ne joue AUCUNE
animation : tout ce qui part d'`opacity:0` y reste. C'est ce qui avait donné le « 0 g » du
bilan, le « +0 XP » des recettes et le trait invisible de `planning.js` — trois fois le même
défaut, corrigé trois fois séparément. `animer()` pose maintenant, par `setTimeout`, une classe
qui force l'état final de tout ce qui porte une animation à sens unique. Mesuré au banc :
animation neutralisée, un élément calcule `opacity: 0` sans le filet et `1` avec.

Ce qui rendait la chose possible sans risque : les illustrations sont décoratives, donc elles
peuvent partir de zéro ; les chiffres passent par `compteur()`, qui garde son propre filet.

**Trois pièges évités, tous déjà payés ailleurs dans ce dépôt :**
- `animation` est une propriété unique — une seconde déclaration écrase la première ;
- les tracés sont en `forwards` et jamais `both` : avec `both`, l'état invisible s'applique
  pendant le délai, et une page en veille y reste ;
- le programme de la semaine ne rejoue pas son entrée à chaque tap (`PE.peint`), sinon l'écran
  clignoterait sous le doigt à chaque case touchée.

Vérifié en navigateur (375 × 812 et 375 × 667) : les 10 scènes du bilan portent chacune leur
illustration, la fête de fin de séance compte jusqu'à 40 XP et ses trois chiffres, aucun
débordement horizontal, la réserve du bas suffit toujours, et sans `cine.js` les deux écrans
redeviennent exactement ce qu'ils étaient.

---

*Septième passage de la même session (3 septembre 2026) — les trois pistes de la liste :*

**1. Les scènes glissent au lieu de fondre.** Un fondu vertical dit « le contenu a changé » ;
un glissement latéral dit « on avance dans une séquence » — et il rend le retour lisible,
puisqu'il repart dans l'autre sens. La saisie des séances porte donc un SENS : le `‹` et les
boutons de retour repartent vers la droite, tout le reste vers la gauche. Le bilan, qui ne
revient jamais en arrière, avance toujours.

⚠️ **Et le piège maison a failli l'emporter une fois de plus.** `animation` est une propriété
unique : `#nsea .sc` et `#nbil .bloc.sort` écrasent les classes de `cine.js` quoi qu'il arrive
dans l'ordre des feuilles, parce que leur spécificité est plus haute. Sans les `:not(…)` posés
sur les règles de repli, le glissement ne se serait **jamais** joué — et rien ne l'aurait
signalé, exactement comme `.respire` écrasant `.trace` dans `planning.js`. Vérifié en mesurant
`animationName` : `ncEavIn` en avant, `ncEarIn` en arrière.

⚠️ Deuxième conséquence à ne pas manquer : un bloc pleine largeur translaté de 34 px élargit le
document d'autant. Sans `overflow-x:hidden` sur les colonnes défilantes, la page part en
défilement horizontal pendant un tiers de seconde. Mesuré pendant la transition.

**2. Les trois autres cinématiques ont adopté le filet** — une ligne chacune. C'est la seule
chose qu'elles empruntent : leurs illustrations restent les leurs, parce que l'arc de
`journee.js`, les seize gestes de `recette.js` et les SVG de `planning.js` sont leur identité,
et les remplacer serait une régression, pas une harmonisation. Ces trois modules avaient chacun
payé le même défaut séparément — le trait jamais dessiné, le compteur d'XP bloqué à zéro, les
animations gelées au banc. Ils sont maintenant couverts en entier, et il n'y a plus qu'un seul
endroit où corriger cette classe de bug.

**3. Les écrans laissés nus ont reçu leur illustration** — sauf un, délibérément : l'écran des
séries. C'est celui où l'on tape le plus, et 78 px de dessin pousseraient les pastilles sous le
pli sur un petit téléphone. Son icône de machine entre par le côté : le mouvement suffit.

🔄 **Les bancs Node de la session avaient été effacés du scratchpad.** J'en ai réécrit un de
non-régression sur le MODÈLE — tonnage, kcal, durée, besoin, saisie libre — puisque c'est lui
qu'une passe de présentation pourrait casser sans qu'on le voie. Il passe. Le reste a été
vérifié en navigateur, où ces changements se voient.

---

*Contribution session « ajout d'un plat : caméra plein écran et récap sobre » (Claude Opus,
4 septembre 2026) — maquettes fournies par Pablo :*

**Ce qu'il a demandé, et ce que ça impliquait.** « Les boutons qui y dirigent amènent sur
cette nouvelle page de saisie des plats » — trois d'entre eux ouvraient encore l'ancien
formulaire de `suivi.html`, donc deux parcours d'ajout coexistaient et l'un des deux avait
l'air d'une version périmée de l'app. Puis l'écran d'après : les graphiques de macros
gardés mais « plus sérieux et sobres », les calories globales ajoutées, un bouton valider
en petit — coche noire sur rond blanc, en bas à droite — et l'icône enrichir en bas à
gauche.

**Ce qui a été retiré, et pourquoi ça ne manque pas.** Les anneaux et le module noir des
calories restantes ont quitté l'écran de prise de vue. Ils y annonçaient un reste **avant
la photo** : avant qu'il y ait un plat à décrire, et alors que la photo allait de toute
façon le changer dans la seconde. Ils vivent maintenant sur le récap, où ils parlent d'un
repas qui existe — et l'anneau n'a pas disparu pour autant, il est passé en pastille de
22 px dans l'en-tête de chaque carte, tenu par le même code.

**Quatre défauts trouvés en mesurant, aucun par `node --check` :**
- 🔴 **les enfants du récap se comprimaient** — `.na-screen` est une colonne flex, où tout
  enfant vaut `flex-shrink:1`. La photo de 44 vh se réduisait à un bandeau montrant le seul
  bord de l'assiette, et la rangée de vignettes tombait **à 0 px**, sa vignette débordant
  par-dessus le titre « Valeurs nutritionnelles ». Quatrième occurrence de la même famille
  dans ce dépôt ;
- 🔴 **la photo pleine largeur créait un défilement horizontal** de 22 px — une marge
  négative dans un conteneur qui défile. Le rembourrage a été déplacé de la colonne vers
  l'écran ;
- 🔴 **`majAnneaux()` effaçait la forme ronde du bouton valider** : il réécrivait
  `className` à chaque rafraîchissement des anneaux ;
- 🔴 **sur un écran de 667 px, la carte des calories passait entièrement sous la barre des
  boutons** — donc le total du repas, précisément ce qu'on venait d'ajouter, n'était
  visible qu'en défilant.

**Un piège de banc, à retenir.** Le premier banc n'avait pas de `*{box-sizing:border-box}`.
Toutes les pages de l'app en ont un ; sans lui, `.na-col{width:100%;padding:0 22px}` fait
419 px de large dans une fenêtre de 375, et l'on passe un quart d'heure à chercher dans le
module un débordement qui vient de la page d'essai. Une doublure doit reproduire le reset
de la page qu'elle remplace, pas seulement ses variables.

🔄 **Rien n'a été vu sur un téléphone, ni avec une vraie session** : doublures de `Natty` et
`NattyCreneaux`, et un navigateur sans caméra — le viseur `cover` et le recadrage de la
capture n'ont donc pas pu être joués en vrai.

---

*Contribution session « bilan : la note en deux temps » (Claude Opus, 4 septembre 2026) —
seconde demande de la journée, sur les captures du bilan :*

**Ce qu'il a demandé.** Que l'écran de la note s'ouvre sur la barre de progression SEULE,
avec son animation et son pourcentage, et qu'elle se déplace ensuite pour laisser paraître
les critères ; et que tout le bilan porte la direction artistique de la page « Vos 30
derniers jours » — panneaux sombres à arête lumineuse, tuiles, couleurs adaptées.

**Ce que la seconde demande a révélé.** En rassemblant les six recettes de panneau en une
seule, `--b-ombre` s'est avéré déclaré DEUX FOIS par thème : une fois comme box-shadow
complet, une fois comme simple couleur, la seconde l'emportant. `box-shadow:var(--b-ombre)`
était donc invalide et silencieusement jeté — **les cartes et les tuiles de la page de
progression n'avaient jamais eu d'ombre**, et la bulle des graphiques perdait avec elle son
liseré interne. C'est le genre de défaut qu'un rapport ne signale pas : la page reste jolie,
elle est simplement plate.

**Deux défauts trouvés au banc, aucun par `node --check` :**
- 🔴 **le filet de la jauge ne l'arrêtait pas** — il posait la valeur finale à 1,75 s, puis
  une image `requestAnimationFrame` tardive la réécrasait par sa valeur intermédiaire : la
  jauge repassait de 57 à 9. Ce n'est pas un artefact de banc, c'est ce que fait une app
  remise au premier plan au milieu de l'animation ;
- 🔴 **l'agrandissement de la jauge était annulé par le filet de `cine.js`** :
  `.nc-pret [data-in]{transform:none!important}` tombe à 1,1 s, une demi-seconde avant la
  révélation, donc la jauge se réduisait en deux temps au lieu d'un. La mise à l'échelle est
  passée sur le conteneur, qui ne porte aucune animation d'entrée.

⚠️ **Un piège de banc, à retenir.** Les allers-retours de l'outil de navigation dépassent
les 2,1 s de la révélation : impossible de photographier le premier temps « au vol ». L'état
solo a donc été vérifié par MESURE (bande de 400 px, jauge centrée, `.apres` vide) puis en
le reposant à la main pour la capture — et non en essayant de tomber au bon moment.

🔄 **Rien n'a été vu sur un téléphone, ni avec une vraie session** : doublures de `Natty` et
30 jours de repas fabriqués, avec six trous volontaires.

---

*Contribution session « le fil de la journée, la photo plein écran, l'analyse en scènes »
(Claude Opus, 4 septembre 2026, troisième passage) — six demandes de Pablo :*

**Sur le bilan.** La jauge et son pourcentage n'avaient pas d'axe commun : posés côte à
côte, ni l'un ni l'autre n'était centré, et le premier temps — « la jauge SEULE au milieu
de l'écran » — ne tenait pas sa promesse. Le chiffre est passé au-dessus, en pourcentage :
« 64/100 » se lisait comme une note d'école sous une phrase qui parle d'objectif. Et le
graphique des 30 jours se découvrait de la droite vers la gauche, à contresens de son axe
du temps.

**La scène qui manquait.** Le bilan disait ce qui avait été mangé et ce que le corps en
avait fait, jamais QUAND. « Le fil de la journée » trace le cumul de chaque macro heure par
heure contre sa cible — en escalier, parce que rien ne s'accumule entre deux repas et
qu'une diagonale de 8 h à 13 h dessinerait un apport continu qui n'a pas eu lieu.

**Sur l'ajout d'un plat.** La photo était en haut d'une page noire et les cartes en
dessous : on regardait une fiche illustrée, pas son plat. Elle occupe maintenant tout
l'écran, en `position:fixed`, et les trois macros sont des anneaux posés dessus. Le détail
remonte par-dessus, et chaque ingrédient y dit ce qu'il APPORTE — « 56 g de protéines »
sous « Poulet · 180 g ».

**Un défaut trouvé à l'écran, et invisible autrement.** Les illustrations de l'analyse
étaient bien dans le DOM et parfaitement invisibles : `NattyCine.illu()` produit le
balisage, mais c'est `NattyCine.animer()` qui **injecte la feuille** de `cine.js`. Sans
elle, ni dimensions ni trait. Le genre de correctif qui a l'air posé et qui ne fait rien.

⚠️ **Deux pièges de banc, tous deux payés.** Les clics enchaînés dans un seul
`javascript_exec` visaient le plan SORTANT — il reste 380 ms dans le DOM avec `.sort` :
sélectionner `.bloc:not(.sort)`. Et un banc sans `*{box-sizing:border-box}` fait
déborder une colonne en `width:100%;padding:0 22px` de 44 px, ce qui envoie chercher dans
le module un défaut qui vient de la page d'essai.

🔄 **Rien n'a été vu sur un téléphone, ni avec une vraie session** : doublures de `Natty`,
`NattyCreneaux` et `/api/claude`, et un navigateur sans caméra — le mode plein écran de la
photo a été mesuré en forçant sa classe, pas sur une prise de vue réelle.

---

*Contribution session « six chantiers » (Claude Opus 5, 22 septembre 2026) — deux
messages de Pablo, six demandes, et deux défauts de base trouvés dessous :*

**Ce qui a été demandé, dans l'ordre où ça a été fait.** Le socle d'abord, parce
que deux chantiers en dépendaient : la lecture de l'heure d'un repas et le
vocabulaire des quatre blocs de repas. Puis le compteur cumulé du `+`, la
détection du type de repas, la répartition par repas du bilan, le guide
cinématique d'une macro, le social (dernières publications + photos de profil) et
la chaîne d'autorisations.

**🔴 Deux défauts de base, trouvés en regardant la base avant de coder, et qui
auraient rendu deux des six chantiers faux dès le départ :**
- `meals.created_at` est un `timestamp WITHOUT time zone` portant l'heure **UTC**,
  rendu **sans décalage** : `new Date()` le lisait comme une heure locale, donc
  avec deux heures d'écart l'été. Sur les 190 repas en base, **23 déjeuners** de
  12 h à Paris tombaient dans la tranche du matin. D'où `Natty.quand()`, et son
  usage partout où l'heure décide d'un créneau ;
- `meals.meal_type` existait avec un **défaut `'déjeuner'`** que personne
  n'écrivait : les 190 lignes l'annonçaient toutes, et `assets/social.js` affichait
  cette valeur. Une valeur uniforme est indiscernable d'une mesure, donc pire
  qu'un manque. Défaut retiré, lignes remises à NULL, colonne enfin écrite par
  l'analyse du plat.

**Six défauts trouvés au banc, aucun par `node --check`, et chacun instructif :**
- la collation était à la fois comptée comme manque à redistribuer **et** proposée
  comme repas à ajouter : l'écran se contredisait à deux cartes d'intervalle ;
- les quatre barres de « ce que vous faites d'habitude » n'étaient **jamais
  posées** — le sélecteur ne visait que les barres des repas — et restaient plates
  à côté des pourcentages qui les expliquent ;
- `titre()` du bilan ne surligne qu'**un mot** : « *petit déjeuner* » s'affichait
  avec ses astérisques. Je suis retombé dans le même piège le jour même, dans
  `permissions.js` ;
- `--b-acc` (préexistant) et `--b-piste` (mon invention) n'étaient déclarés
  nulle part : un `var()` non résolu rend la déclaration invalide et le navigateur
  la jette **sans un mot** — la lueur de la barre la plus haute du graphique de la
  semaine n'avait jamais été peinte ;
- les classes courtes du guide de macro héritaient du style de `suivi.html` :
  `.hero` y est la carte noire des calories, et posait un bandeau sombre derrière
  l'illustration du titre. Le pare-feu de `bilan.js` ne suffit pas, seul un
  préfixe met à l'abri ;
- le **sucre blanc** ressortait « Très bien » comme source de glucides. Le coût en
  calories par gramme mesure la **pureté**, donc il récompense le raffinement :
  c'est le défaut de fond d'une note calculée sur les quatre seuls chiffres de la
  table.

**Trois pièges de banc payés, tous déjà de la famille documentée :**
- les doublures posées **avant** `core.js` sont écrasées par lui, et l'écran part
  vers `login.html` ;
- une **animation d'entrée en vol** se mesure comme un débordement : le plan entre
  par un `translateX(34px)` et, sur un volet qui ne peint pas, reste à son état de
  départ. J'ai déplacé un rembourrage pour rien avant de le comprendre ;
- `loading="lazy"` laisse un avatar à `naturalWidth:0` tant que sa section est
  sous le pli — mesurer là fait conclure que les images ne chargent pas.

**Un plugin natif installé, à contrecœur et pour une seule chose** :
`@capacitor/camera`, uniquement pour `requestPermissions()`. iOS ne permet pas de
demander l'accès à la caméra à l'avance depuis une WebView, et c'était toute la
demande. Le parcours d'ajout d'un plat n'y touche pas.

**Ce qui a été écrit en base** (migration `meal_type_sans_defaut_et_avatar_membre`,
appliquée par MCP) : retrait du défaut de `meals.meal_type` et remise à NULL des
190 lignes ; ajout de `membre_prefs.avatar_url` et `membre_prefs.bio`.

🔄 **Rien n'a été vu sur un téléphone ni avec une vraie session** — tout a tourné
contre des doublures. Et un nouveau build est nécessaire pour que la chaîne
d'autorisations existe (§11).
