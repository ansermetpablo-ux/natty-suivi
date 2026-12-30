/* Les bornes du nombre de repas par semaine, côté serveur — c'est la SEULE
   place qui compte : un POST bricolé ne passe pas par l'écran, qui lit d'ailleurs
   ces valeurs par le GET plutôt que d'en tenir une copie.
   Dix, et non sept : un plat par jour n'est pas le plafond réel, quelqu'un qui
   fait livrer déjeuner ET dîner sur une partie de la semaine dépasse la
   douzaine de repas. Le plafond n'est pas là pour dire ce qui est raisonnable,
   il est là pour qu'une quantité bricolée ne crée pas une session à quatre
   chiffres. */
import { profilInvite, rattacherInvite, retrouver, CRENEAUX, dateMinPour, ajouterJours, codePostal, estIDF, lireParJeton, repondre, envoyerConfirmation, envoyerAnnulation, marquerConfirmationEnvoyee, estStaff } from './_commande.js';

import { randomUUID } from 'node:crypto';

/* L'abonnement : 4 à 10 plats par semaine (décision du 29/11/2026 — il
   commençait à 3 depuis le 14/10). C'est la SEULE formule : la commande à
   l'unité est arrêtée (voir le POST, `mode=unite` → 410). carte.html et
   offre.html relisent ces bornes par le GET. */
const REPAS_MIN = 4, REPAS_MAX = 10;

/* La DURÉE de l'abonnement, en semaines (offre.html la fait choisir en héros,
   2 par défaut). Elle MULTIPLIE la quantité Stripe : on facture « repas ×
   semaines » plats d'un coup, et la souscription se renouvelle toutes les N
   semaines (`interval_count`). Facturer chaque semaine une quantité multipliée
   serait facturer N fois trop. 24 = le plafond du curseur ; Stripe accepte 52. */
const SEMAINES_MIN = 1, SEMAINES_MAX = 24, SEMAINES_DEFAUT = 2;

/* La date de la PREMIÈRE livraison. Règle produit (2026-11-23) : une commande
   n'est JAMAIS livrée moins de 7 jours après avoir été passée — commandée un
   mardi, livrée au plus tôt le mardi suivant. Calculé à l'heure de Paris : le
   serveur est en UTC. La même règle vit dans api/_commande.js (questionnaire)
   et en base (trigger `bons_commande_j7`, migration 0023). */
function dateMinCommande() { return dateMinPour(null, false); }
function dateValide(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const min = dateMinCommande(), max = ajouterJours(min, 34);
  return v >= min && v <= max ? v : '';
}

/* Les actions de la confirmation de commande — fusionnées ici plutôt qu'une
   13e fonction serverless (plafond Hobby : 12). Discriminant EXPLICITE
   `action`, jamais une détection de forme.
     commande_lire     { token }                 public — la page commande.html
     commande_repondre { token, mode, …champs }  public — valider / modifier
     commande_retrouver { email, reference? | cp? }    public — suivre.html
     commande_envoyer  { bon_id, raison, modifications? }  staff (JWT) — le CRM
                       raison 'annulation' (+ motif?) : l'email d'annulation
                       brouillon: true → le même mail en texte, SANS Resend :
                       l'équipe l'envoie de sa messagerie, rien n'est noté
     commande_marquer  { bon_id, raison }        staff — « je l'ai envoyé à la main » */
async function actionCommande(req, res, body) {
  try {
    if (body.action === 'commande_lire') {
      const v = await lireParJeton(body.token);
      if (!v) return res.status(404).json({ error: 'Lien inconnu ou expiré' });
      return res.status(200).json(v);
    }
    if (body.action === 'commande_retrouver') {
      return res.status(200).json(await retrouver(body));
    }
    if (body.action === 'commande_repondre') {
      return res.status(200).json(await repondre(body.token, body));
    }
    /* Une commande SANS COMPTE, une fois payée, rattache les réponses utiles à
       la cuisine (allergies, besoins). Preuve demandée : la session Stripe,
       payée, d'un invité. */
    if (body.action === 'invite_profil') {
      const id = String(body.session || '');
      if (!/^cs_\w{10,200}$/.test(id)) return res.status(400).json({ error: 'Session invalide' });
      const s = await fetch('https://api.stripe.com/v1/checkout/sessions/' + id, {
        headers: { 'Authorization': 'Bearer ' + process.env.STRIPE_SECRET_KEY }
      }).then(r => r.json());
      const uid = (s && s.metadata && s.metadata.user_id) || '';
      if (!s || s.payment_status !== 'paid' || uid.indexOf('invite:') !== 0) return res.status(403).json({ error: 'Commande introuvable' });
      await profilInvite(uid, (s.customer_details && s.customer_details.email) || '', body.profil);
      return res.status(200).json({ ok: true });
    }
    /* Un compte vient de s'ouvrir : ses commandes passées sans compte, avec le
       même email vérifié, le rejoignent. */
    if (body.action === 'invite_rattacher') {
      const r = await rattacherInvite((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
      return res.status(r.status).json(r.ok ? { ok: true, rattachees: r.rattachees } : { error: 'Session requise' });
    }
    if (body.action === 'commande_envoyer') {
      const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const moi = await estStaff(jwt);
      if (!moi) return res.status(401).json({ error: 'Session d’équipe requise' });
      if (body.raison === 'annulation') return res.status(200).json(await envoyerAnnulation(body.bon_id, { motif: body.motif }));
      const raison = ['manuel', 'modification'].indexOf(body.raison) >= 0 ? body.raison : 'manuel';
      return res.status(200).json(await envoyerConfirmation(body.bon_id, { raison, modifications: body.modifications, brouillon: body.brouillon === true }));
    }
    if (body.action === 'commande_marquer') {
      const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!(await estStaff(jwt))) return res.status(401).json({ error: 'Session d’équipe requise' });
      return res.status(200).json(await marquerConfirmationEnvoyee(body.bon_id, body.raison));
    }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (e) {
    // Seuls les messages écrits pour le client sortent tels quels.
    if (e && e.public) return res.status(e.status || 400).json({ error: e.message });
    console.log('commande — %s', e && e.message);
    return res.status(500).json({ error: 'Erreur serveur, réessayez dans un instant.' });
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  /* GET — ce que cette route sait vendre aujourd'hui.
     ⚠️ On ne renvoie que des booléens et des bornes, jamais un identifiant de
     prix : cette route n'est pas authentifiée.
     `unite` reste dans la réponse, toujours `false` : une app native déjà
     installée le lit pour masquer son bouton « À l'unité » (commande arrêtée
     le 29/11/2026, quelle que soit la variable STRIPE_PRICE_UNITE). */
  if (req.method === 'GET') {
    return res.status(200).json({
      unite: false,
      /* `abo` dit si l'abonnement se vend AU PLAT — donc si un nombre
         quelconque de repas par semaine est possible. Sans ce prix, seules les
         deux formules historiques (3 et 4) existent, et l'écran ne doit
         proposer qu'elles : afficher « 5 repas » pour se faire refuser au
         paiement serait pire que ne pas l'afficher. */
      abo: !!process.env.STRIPE_PRICE_ABO,
      repas: process.env.STRIPE_PRICE_ABO ? { min: REPAS_MIN, max: REPAS_MAX }
                                          : { liste: [4] }
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // Parser le body manuellement
    let body = req.body;
    if (!body || typeof body === 'string') {
      const raw = await new Promise((resolve, reject) => {
        let data = '';
        req.on('data', chunk => data += chunk);
        req.on('end', () => resolve(data));
        req.on('error', reject);
      });
      try { body = JSON.parse(raw); } catch(e) { body = {}; }
    }
    if (body && body.action) return await actionCommande(req, res, body);

    const { priceId, token, plateforme, mode, quantite, repas } = body;
    /* SANS COMPTE (30/12/2026). Le webhook range tout par `user_id` : sans lui,
       une commande payée ne créait ni abonnement ni bon. Un invité reçoit donc
       un identifiant à lui, « invite:… », jamais celui d'un membre. */
    const userId = typeof body.userId === 'string' && body.userId && body.userId.indexOf('invite:') !== 0
      ? body.userId.slice(0, 80) : 'invite:' + randomUUID();

    /* Ce que la cuisine doit savoir du bon de commande, et qui n'était écrit
       NULLE PART jusqu'en septembre 2026 : le jour et l'adresse de livraison
       partaient d'offre.html vers ici, et s'arrêtaient là. Ils voyagent
       maintenant dans les métadonnées de la session Stripe, et c'est le
       webhook — au paiement, jamais avant — qui en fait un `bons_commande`.
       ⚠️ Une valeur de métadonnée Stripe est limitée à 500 caractères : on
       tronque l'adresse plutôt que de faire échouer le paiement dessus. */
    const livraison = {
      jour:    typeof body.jourLivraison === 'string' ? body.jourLivraison.slice(0, 20) : '',
      adresse: typeof body.adresse === 'string' ? body.adresse.slice(0, 480) : '',
      date:    dateValide(body.dateLivraison),
      creneau: CRENEAUX.indexOf(body.creneau) >= 0 ? body.creneau : '',
      // Les plats choisis à l'unité : [{id, n}] — l'attribution en cuisine
      // part de là. Bornée elle aussi.
      plats:   Array.isArray(body.plats)
        ? JSON.stringify(body.plats.slice(0, 20).map(function (p) {
            return { id: String(p && p.id || '').slice(0, 40), n: Math.max(1, Math.floor(Number(p && p.n) || 1)) };
          })).slice(0, 490)
        : ''
    };
    /* La page du SITE d'où vient la commande (www.natty-nutrition.com/commander).
       Stripe ne s'affiche pas dans un cadre : depuis Wix, c'est la page entière
       qui part au paiement, et elle doit revenir sur le site, pas sur Vercel.
       ⚠️ Liste blanche stricte : une URL de retour libre ferait de cette route
       une redirection ouverte. */
    const retourSite = typeof body.retour === 'string'
      && /^https:\/\/(www\.)?natty-nutrition\.com\/[\w\/-]*$/.test(body.retour) ? body.retour : '';
    livraison.retour = retourSite;
    // La page de l'app d'où part la commande : un paiement annulé y revient.
    livraison.depuis = ['parcours', 'carte', 'madeforme'].indexOf(body.depuis) >= 0 ? body.depuis : 'offre';
    /* Made For Me (29/11/2026) : 12 € le plat depuis le 29/12/2026, abonnement seulement. Le
       montant est fixé ICI, jamais pris du client ; il réutilise le produit
       de l'abonnement au plat (STRIPE_PRICE_ABO) via `price_data`.
       🔄 Aucun prix Stripe à 12 € n'existe : en créer un et le poser en
       STRIPE_PRICE_MFM rendrait le libellé propre sur le reçu. */
    const madeForMe = body.formule === 'madeforme';
    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

    // ⚠️ Ne jamais journaliser le body : offre.html y met l'adresse de
    // livraison, l'email et le token de session. Les logs Vercel sont
    // consultables par toute personne ayant accès au projet, et conservés —
    // une adresse postale n'a rien à y faire. On ne trace que ce qui sert au
    // diagnostic, et rien qui identifie quelqu'un.
    console.log('checkout: mode=%s, repas=%s, quantite=%s, natif=%s, cle=%s',
      mode === 'unite' ? 'unite' : 'abonnement',
      repas, quantite, plateforme === 'natif', !!STRIPE_SECRET_KEY);

    if (!STRIPE_SECRET_KEY) {
      return res.status(500).json({ error: 'Missing STRIPE_SECRET_KEY' });
    }

    /* ⚠️ Une date de livraison est OBLIGATOIRE et doit tomber la semaine
       suivante au plus tôt. L'écran grise la semaine en cours ; un POST
       bricolé, lui, ne passe pas par l'écran. */
    /* Une page qui ne fait choisir qu'un JOUR de la semaine (offre.html depuis
       octobre 2026, le site Wix) : la date est sa prochaine occurrence à J+7. */
    if (!livraison.date && livraison.jour) {
      const J = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'].indexOf(livraison.jour.toLowerCase());
      if (J >= 0) {
        let d = dateMinCommande();
        while (new Date(d + 'T12:00:00Z').getUTCDay() !== J) d = ajouterJours(d, 1);
        livraison.date = d;
      }
    }
    if (!livraison.date) {
      return res.status(400).json({ error: 'Choisissez une date de livraison à partir du ' + dateMinCommande() + ' (7 jours après la commande)' });
    }

    /* ⚠️ Natty ne livre qu'en Île-de-France. Refusé AVANT le paiement quand
       l'adresse est déjà connue : mieux vaut ne pas encaisser que rembourser.
       Sans adresse (achat à l'unité), le questionnaire de confirmation la
       demandera — et annulera la commande si elle est hors zone. */
    if (livraison.adresse && !estIDF(codePostal(livraison.adresse))) {
      return res.status(400).json({ error: 'Nous livrons uniquement en Île-de-France (75, 77, 78, 91, 92, 93, 94, 95).' });
    }

    /* ── L'achat À L'UNITÉ : ARRÊTÉ (décision du 29/11/2026) ──────────────
       Refus serveur, même si STRIPE_PRICE_UNITE est encore posée sur Vercel :
       c'est ce qui couvre une page restée ouverte, un POST bricolé et l'app
       native déjà installée. Le code de la session à l'unité (paiement
       unique, 4 à 20 plats) est dans l'historique git si l'offre revient.
       Le webhook, lui, sait toujours traiter un paiement `unite` : Stripe
       peut rejouer un ancien événement, et ces commandes restent honorées. */
    if (mode === 'unite') {
      return res.status(410).json({ error: 'La commande à l’unité n’est plus proposée : l’abonnement commence à ' + REPAS_MIN + ' plats par semaine.' });
    }

    /* ── L'ABONNEMENT, au plat ─────────────────────────────────────────────
       Le nombre de repas par semaine est libre : Stripe facture un prix
       UNITAIRE multiplié par la quantité, exactement comme la commande à
       l'unité. C'est ce qui remplace les deux formules figées.

       ⚠️⚠️ ON NE PEUT PAS METTRE UNE QUANTITÉ SUR LES ANCIENS PRIX. Ils valent
       27 € et 36 € À PLAT — ce sont 3 et 4 repas déjà multipliés. Leur passer
       `quantity: 5` facturerait 135 €, pas 45. D'où un prix distinct,
       `STRIPE_PRICE_ABO`, qui doit valoir 9 € par semaine et par plat.

       ⚠️ TANT QUE CE PRIX N'EXISTE PAS, ON NE VEND QUE 3 ET 4, via les anciens
       identifiants. C'est une dégradation volontaire et non un repli
       silencieux : 3 × 9 = 27 et 4 × 9 = 36, donc les deux chemins facturent
       le même tarif au plat. Refuser tout net aurait fermé la boutique en
       attendant qu'une variable d'environnement soit posée. */
    const PRIX_ABO = process.env.STRIPE_PRICE_ABO;
    /* Le prix « 3 repas » (27 €) n'est plus vendable depuis le 29/11/2026
       (minimum 4 plats) : il n'est plus dans la liste, donc un ancien
       `priceId` 3 repas est refusé comme une formule inconnue. */
    const LEGACY = {
      4: process.env.STRIPE_PRICE_4_REPAS || 'price_1TbhWk0TTrkVKRpiFNYOOcEJ'
    };

    // Le nombre de repas prime ; `priceId` reste accepté pour une page ouverte
    // avant ce déploiement, et il est alors le seul à décider.
    let n = Math.floor(Number(repas));
    if (!Number.isFinite(n) || n <= 0) {
      const ancien = Object.keys(LEGACY).filter(function (k) { return LEGACY[k] === priceId; })[0];
      if (!ancien) {
        console.log('abonnement refusé — repas=%s priceId=%s', repas, priceId);
        return res.status(400).json({ error: 'Formule inconnue' });
      }
      n = Number(ancien);
    }
    if (n < REPAS_MIN || n > REPAS_MAX) {
      return res.status(400).json({ error: 'Entre ' + REPAS_MIN + ' et ' + REPAS_MAX + ' repas par semaine' });
    }

    if (!PRIX_ABO && !LEGACY[n]) {
      return res.status(503).json({
        error: 'Seule la formule à 4 repas est ouverte pour le moment'
      });
    }

    let semaines = Math.floor(Number(body.semaines));
    if (!Number.isFinite(semaines) || semaines <= 0) semaines = SEMAINES_DEFAUT;
    if (semaines < SEMAINES_MIN || semaines > SEMAINES_MAX) {
      return res.status(400).json({ error: 'Entre ' + SEMAINES_MIN + ' et ' + SEMAINES_MAX + ' semaines' });
    }

    if (madeForMe && !PRIX_ABO && !process.env.STRIPE_PRICE_MFM) {
      return res.status(503).json({ error: 'Made For Me n’est pas encore ouvert au paiement' });
    }
    /* L'email donné par un invité : Stripe le reprend et le verrouille, c'est le
       même qui sert au récap, au CRM et à la création du compte. */
    const email = userId.indexOf('invite:') === 0 && /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(String(body.email || '')) ? String(body.email).slice(0, 120) : '';
    return await creerSession({
      email, res, STRIPE_SECRET_KEY, token, userId, plateforme, livraison,
      formule: madeForMe ? 'madeforme' : 'classique',
      prixUnitaire: madeForMe && !process.env.STRIPE_PRICE_MFM ? 1200 : null,
      priceId: madeForMe ? (process.env.STRIPE_PRICE_MFM || PRIX_ABO) : (PRIX_ABO || LEGACY[n]),
      /* La quantité Stripe = plats × semaines (chemin au plat), ou semaines
         (chemin historique, où le prix porte déjà les 3 ou 4 repas). */
      quantite: (PRIX_ABO || madeForMe ? n : 1) * semaines,
      stripeMode: 'subscription', repas: n, semaines
    });

  } catch (err) {
    console.log('Error:', err.message, err.stack);
    return res.status(500).json({ error: err.message });
  }
}

/* Une seule fabrique de session pour les deux parcours — l'abonnement
   hebdomadaire et le plat à l'unité. Ils ne diffèrent que par trois choses :
   le prix, la quantité, et `subscription` contre `payment`.
   Les faire vivre dans deux blocs séparés, c'était garantir qu'un correctif de
   retour natif serait appliqué à l'un et oublié dans l'autre — le défaut qui a
   justement coûté le piège de la WebView (§8). */
async function creerSession(o) {
  const { res, STRIPE_SECRET_KEY, token, userId, plateforme,
          priceId, quantite, stripeMode, repas, livraison, semaines, prixUnitaire, formule, email } = o;
  const origin = 'https://natty-suivi.vercel.app';
  const unique = stripeMode === 'payment';

  // Dans l'app native, renvoyer vers le site laisserait l'utilisateur bloqué
  // hors de l'app apres son paiement. Stripe n'acceptant que des URL http(s),
  // on passe par checkout-retour.html, qui rebondit vers com.nattynutrition.app://.
  const natif = plateforme === 'natif';
  /* Web : retour sur la page de commande, qui affiche la confirmation (ok) ou
     garde le panier (annule). Elle renvoyait vers « / », c'est-à-dire l'ancien
     tableau de bord. Depuis le site Wix, on revient sur la page du site. */
  const site = livraison && livraison.retour;
  const retour = (statut) => natif
    ? origin + '/checkout-retour.html?statut=' + statut + '&token=' + encodeURIComponent(token || '')
    /* Depuis le site Wix, on revient sur la page du site. Sinon, un paiement
       réussi mène au récap de ce qui vient d'être payé (mes-commandes.html
       attend que le webhook écrive le bon) ; un paiement abandonné revient sur
       la page de commande, panier gardé. */
    /* ⚠️ `#statut=`, pas `?statut=` : Wix sert une page VIDE dès qu'une adresse
       du site porte une requête (relevé le 23/11/2026 sur /commander et /suivi).
       Le fragment ne part pas au serveur ; <natty-app> le relit et le passe à
       la page de l'app. */
    : (site ? site + '#statut=' + statut
       : statut === 'ok' && String(userId || '').indexOf('invite:') === 0
         /* Sans compte, « Mes commandes » demanderait de se connecter. */
         ? origin + '/parcours.html?statut=ok'
       : statut === 'annule' && livraison && livraison.depuis === 'parcours'
         ? origin + '/parcours.html?statut=annule'
       : statut === 'ok'
         ? origin + '/mes-commandes.html?nouvelle=1&type=' + (unique ? 'unite' : 'abonnement')
         /* Une commande partie de la carte (carte.html) y revient, panier gardé. */
         : origin + '/' + (livraison && livraison.depuis === 'madeforme' ? 'carte.html?formule=madeforme&statut=' : livraison && livraison.depuis === 'carte' ? 'carte.html?statut=' : 'offre.html?statut=') + statut + (token ? '&token=' + encodeURIComponent(token) : ''));

  const params = new URLSearchParams();
  params.append('mode', stripeMode);
  if (!unique && ((semaines && semaines > 1) || prixUnitaire)) {
    /* ⚠️ UN PRIX RÉCURRENT PORTE SON INTERVALLE : le prix au plat est
       HEBDOMADAIRE. Pour renouveler toutes les N semaines, on recompose un prix
       à la volée (`price_data`) avec le MÊME produit et le MÊME montant unitaire
       — lus chez Stripe, jamais pris du client — et `interval_count = N`. */
    const pr = await fetch('https://api.stripe.com/v1/prices/' + encodeURIComponent(priceId), {
      headers: { 'Authorization': 'Bearer ' + STRIPE_SECRET_KEY }
    }).then(function (r) { return r.json(); });
    if (!pr || !pr.unit_amount || !pr.product) {
      return res.status(500).json({ error: 'Prix Stripe illisible' });
    }
    params.append('line_items[0][price_data][currency]', pr.currency || 'eur');
    params.append('line_items[0][price_data][product]', typeof pr.product === 'string' ? pr.product : pr.product.id);
    params.append('line_items[0][price_data][unit_amount]', String(prixUnitaire || pr.unit_amount));
    params.append('line_items[0][price_data][recurring][interval]', 'week');
    params.append('line_items[0][price_data][recurring][interval_count]', String(semaines || 1));
  } else {
    params.append('line_items[0][price]', priceId);
  }
  params.append('line_items[0][quantity]', String(quantite));
  params.append('success_url', retour('ok'));
  params.append('cancel_url', retour('annule'));
  if (email) params.append('customer_email', email);
  params.append('metadata[user_id]', userId || '');
  params.append('metadata[type]', unique ? 'unite' : 'abonnement');
  // ⚠️ `subscription_data` n'existe QUE pour un abonnement : l'envoyer sur un
  // paiement unique fait répondre Stripe en 400. C'est ce que lit le webhook
  // pour rattacher l'abonnement à son membre.
  /* ⚠️ LE NOMBRE DE REPAS PART EN MÉTADONNÉE, et pas seulement en quantité.
     Le webhook en a besoin pour écrire `abonnements.formule`, et le déduire du
     prix ne marche plus depuis qu'un seul prix sert à toutes les formules.
     Le lire dans la quantité de la ligne serait possible mais fragile : elle
     vaut 1 sur le chemin historique, où c'est le prix qui porte le nombre. */
  if (repas) params.append('metadata[repas]', String(repas));
  if (formule) params.append('metadata[formule]', formule);
  if (formule && !unique) params.append('subscription_data[metadata][formule]', formule);
  // Jour, adresse et plats : lus par le webhook pour créer le bon de commande.
  // Sur un abonnement ils vont AUSSI sur la souscription, parce que c'est elle
  // que `invoice.paid` porte à chaque semaine suivante — la session, elle, ne
  // sert qu'à la première.
  const liv = livraison || {};
  if (liv.jour)    params.append('metadata[livraison]', liv.jour);
  if (liv.adresse) params.append('metadata[adresse]', liv.adresse);
  if (liv.plats)   params.append('metadata[plats]', liv.plats);
  if (liv.date)    params.append('metadata[date]', liv.date);
  if (liv.creneau) params.append('metadata[creneau]', liv.creneau);
  if (semaines)    params.append('metadata[semaines]', String(semaines));
  if (!unique) {
    if (semaines)    params.append('subscription_data[metadata][semaines]', String(semaines));
    if (liv.creneau) params.append('subscription_data[metadata][creneau]', liv.creneau);
    params.append('subscription_data[metadata][user_id]', userId || '');
    if (repas) params.append('subscription_data[metadata][repas]', String(repas));
    if (liv.jour)    params.append('subscription_data[metadata][livraison]', liv.jour);
    if (liv.adresse) params.append('subscription_data[metadata][adresse]', liv.adresse);
  }

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + STRIPE_SECRET_KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString()
  });

  const session = await stripeRes.json();

  // La réponse de Stripe contient l'email et l'id client : on ne la journalise
  // qu'en cas d'échec, et seulement son message d'erreur.
  if (!stripeRes.ok) {
    console.log('checkout: Stripe %s — %s', stripeRes.status,
      (session && session.error && session.error.message) || 'sans détail');
  }

  if (!session.url) {
    return res.status(500).json({ error: 'No URL in response', details: session });
  }

  return res.status(200).json({ url: session.url, id: session.id });
}
