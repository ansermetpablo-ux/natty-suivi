/* ═══════════════════════════════════════════════════════════════
   Natty — le plan gratuit d'une semaine (plan.html), 28/11/2026.

   Il part des réponses du test de préparation (preparation.html, gardées
   en localStorage `natty_prepa_v1`) et de SON analyse, lue par
   window.NattyPrepa : besoins du jour, glucides visés selon la charge,
   protéines visées selon l'objectif. Rien n'est recalculé ici à part.

   Chaque jour, quatre repas :
     · petit-déjeuner et collation — des bases simples, dosées ;
     · déjeuner — un PLAT NATTY (data/plats.js), portion pesée sur le besoin ;
     · dîner — une recette de l'app, onglet Repas (assets/decouverte.js),
       à cuisiner soi-même, portion recalculée.
   Les quantités suivent la cible de CE repas ; autour d'une séance, le repas
   d'avant porte plus de glucides et celui d'après plus de protéines.

   ⚠️ Tout est une ESTIMATION et l'écran le dit. Les valeurs des plats Natty
   ne sont pas encore validées (nutrition_validee:false dans data/plats.js),
   et le filtrage des allergies se fait par mots-clés sur les ingrédients :
   il ne remplace pas la lecture d'une étiquette.
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

var $ = function (id) { return document.getElementById(id); };
var P = window.NattyPrepa, D = window.NattyDecouverte;
var CAT = window.NATTY_CATALOGUE || { plats: [] };
var CLE_PREFS = 'natty_plan_prefs';

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function norm(s) { return String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'"); }
function nb(n) { return Math.round(n).toLocaleString('fr-FR'); }
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function arr5(g) { return g >= 30 ? Math.round(g / 5) * 5 : Math.round(g); }

/* ─── Les préférences ────────────────────────────────────────── */
var REGIMES = [['tout', 'Pas de régime particulier'], ['pesce', 'Pescétarien'], ['vege', 'Végétarien']];
var ALLERGIES = [['gluten', 'Gluten'], ['lait', 'Lait'], ['oeufs', 'Œufs'], ['noix', 'Fruits à coque, arachide'],
                 ['poissons', 'Poissons, crustacés'], ['soja', 'Soja'], ['sesame', 'Sésame']];
/* Ce que chaque contrainte écarte, cherché dans le nom des ingrédients. */
var MOTS = {
  viande: ['poulet', 'boeuf', 'porc', 'agneau', 'dinde', 'jambon', 'lardon', 'chorizo', 'canard', 'veau', 'saucisse', 'bacon', 'merguez', 'viande', 'kefta', 'pancetta', 'prosciutto', 'bresaola', 'mouton', 'lapin', 'andouille', 'boudin', 'hache', 'bouillon de boeuf', 'bouillon de volaille'],
  poissons: ['saumon', 'thon', 'cabillaud', 'crevette', 'poisson', 'moule', 'calamar', 'anchois', 'sardine', 'maquereau', 'crabe', 'homard', 'dorade', 'colin', 'truite', 'poulpe', 'merlu', 'sole', 'gambas', 'saint-jacques', 'seiche', 'hareng', 'tilapia', 'espadon', 'eglefin', 'fruits de mer', 'surimi', 'nuoc', 'dashi', 'bonite', 'lieu'],
  gluten: ['pate', 'pain', 'farine', 'ble', 'boulgour', 'semoule', 'couscous', 'pita', 'tortilla', 'nouille', 'chapelure', 'orge', 'seigle', 'spaghetti', 'penne', 'lasagne', 'udon', 'ramen', 'biscuit', 'brioche', 'gnocchi', 'sauce soja', 'panko', 'orzo', 'naan', 'wrap', 'crouton', 'epeautre', 'freekeh', 'seitan', 'avoine', 'granola', 'muesli', 'tteok', 'vermicelle'],
  lait: ['lait', 'creme', 'fromage', 'feta', 'mozzarella', 'parmesan', 'beurre', 'yaourt', 'skyr', 'ricotta', 'paneer', 'emmental', 'comte', 'chevre', 'mascarpone', 'burrata', 'halloumi', 'gruyere', 'labneh', 'kefir', 'ghee', 'cheddar', 'pecorino', 'whey', 'kashk'],
  oeufs: ['oeuf', 'mayonnaise'],
  noix: ['amande', 'noix', 'noisette', 'cajou', 'pistache', 'pignon', 'cacahuete', 'arachide', 'pecan', 'macadamia', 'praline', 'granola'],
  soja: ['soja', 'tofu', 'edamame', 'tempeh', 'miso'],
  sesame: ['sesame', 'tahini', 'tahin', 'houmous', 'hummus']
};
/* « lait de coco » n'est pas du lait, « beurre de cacahuète » pas du beurre. */
var FAUX_AMIS = ['lait de coco', "lait d'amande", 'lait de soja', 'lait vegetal', "lait d'avoine", 'beurre de cacahuete', "beurre d'amande", 'noix de coco', 'noix de muscade', 'muscade', 'creme de coco', 'noix de saint'];
/* Les allergènes déclarés par les fiches Natty, rangés sous nos clés. */
var ALLERG_NATTY = { gluten: ['gluten'], lait: ['lait'], oeufs: ['oeufs'], noix: ['fruits_a_coque', 'arachides'],
                     poissons: ['poissons', 'crustaces', 'mollusques'], soja: ['soja'], sesame: ['sesame'] };

function prefsLire() {
  try { var o = JSON.parse(localStorage.getItem(CLE_PREFS)); if (o) return o; } catch (e) {}
  return { regime: 'tout', allergies: [], refus: '', fait: false };
}
function prefsGarder(p) { try { localStorage.setItem(CLE_PREFS, JSON.stringify(p)); } catch (e) {} }

/* Les mots interdits par les préférences, une fois pour toutes. */
function interdits(pr) {
  var l = [];
  if (pr.regime === 'vege') l = l.concat(MOTS.viande, MOTS.poissons);
  if (pr.regime === 'pesce') l = l.concat(MOTS.viande);
  (pr.allergies || []).forEach(function (a) { l = l.concat(MOTS[a] || []); });
  String(pr.refus || '').split(/[,;\n]+/).forEach(function (m) { m = norm(m).trim(); if (m.length > 2) l.push(m); });
  return l;
}
function passe(noms, mots) {
  var t = ' ' + noms.map(norm).join(' | ') + ' ';
  FAUX_AMIS.forEach(function (f) { t = t.split(f).join(' '); });
  return !mots.some(function (m) { return t.indexOf(m) >= 0; });
}

/* ─── Les bases du matin et de l'après-midi ──────────────────────
   Valeurs au total de la recette (portion de base), tirées des tables
   usuelles (Ciqual). Une base se dose : facteur 0,6 → 1,8. */
function ing(em, nom, g, u) { return { em: em, nom: nom, g: g, u: u || 'g' }; }
var BASES = {
  pdj: [
    { nom: 'Porridge, banane et skyr', em: '🥣', mac: { k: 547, p: 30, g: 85, l: 10 }, tags: ['gluten', 'lait'],
      ing: [ing('🌾', 'Flocons d’avoine', 70), ing('🥛', 'Lait demi-écrémé', 250, 'ml'), ing('🍌', 'Banane', 120), ing('🥛', 'Skyr', 100)] },
    { nom: 'Œufs brouillés, pain complet, avocat', em: '🍳', mac: { k: 527, p: 29, g: 38, l: 28 }, tags: ['oeufs', 'gluten'],
      ing: [ing('🥚', 'Œufs', 165), ing('🍞', 'Pain complet', 80), ing('🥑', 'Avocat', 60), ing('🍅', 'Tomate', 80)] },
    { nom: 'Skyr, granola et fruits rouges', em: '🫐', mac: { k: 474, p: 33, g: 64, l: 9 }, tags: ['lait', 'gluten', 'noix'],
      ing: [ing('🥛', 'Skyr', 250), ing('🥣', 'Granola', 50), ing('🫐', 'Fruits rouges', 100), ing('🍯', 'Miel', 15)] },
    { nom: 'Tartines au beurre de cacahuète, banane', em: '🍞', mac: { k: 618, p: 25, g: 79, l: 23 }, tags: ['gluten', 'noix', 'soja'],
      ing: [ing('🍞', 'Pain complet', 90), ing('🥜', 'Beurre de cacahuète', 30), ing('🍌', 'Banane', 120), ing('🥛', 'Boisson au soja', 250, 'ml')] },
    { nom: 'Galettes de riz, œufs et orange', em: '🍊', mac: { k: 379, p: 18, g: 49, l: 12 }, tags: ['oeufs'],
      ing: [ing('🍘', 'Galettes de riz', 40), ing('🥚', 'Œufs', 110), ing('🍊', 'Orange', 150)] },
    { nom: 'Riz au lait de coco, mangue', em: '🥭', mac: { k: 450, p: 7, g: 78, l: 12 }, tags: [],
      ing: [ing('🍚', 'Riz cuit', 150), ing('🥥', 'Lait de coco léger', 100, 'ml'), ing('🥭', 'Mangue', 150), ing('🍯', 'Sirop d’érable', 10)] }
  ],
  col: [
    { nom: 'Shake whey et banane', em: '🥤', mac: { k: 342, p: 34, g: 41, l: 6 }, tags: ['lait'], role: 'apres',
      ing: [ing('🥛', 'Whey', 30), ing('🍌', 'Banane', 120), ing('🥛', 'Lait demi-écrémé', 250, 'ml')] },
    { nom: 'Fromage blanc, miel et noix', em: '🍯', mac: { k: 226, p: 18, g: 17, l: 10 }, tags: ['lait', 'noix'], role: 'apres',
      ing: [ing('🥛', 'Fromage blanc', 200), ing('🍯', 'Miel', 10), ing('🌰', 'Noix', 15)] },
    { nom: 'Banane et amandes', em: '🍌', mac: { k: 252, p: 7, g: 29, l: 13 }, tags: ['noix'], role: 'avant',
      ing: [ing('🍌', 'Banane', 120), ing('🌰', 'Amandes', 25)] },
    { nom: 'Pain complet, houmous, carottes', em: '🥕', mac: { k: 340, p: 10, g: 44, l: 13 }, tags: ['gluten', 'sesame'], role: 'avant',
      ing: [ing('🍞', 'Pain complet', 60), ing('🫘', 'Houmous', 50), ing('🥕', 'Carottes', 100)] },
    { nom: 'Compote et galettes de riz', em: '🍎', mac: { k: 186, p: 3, g: 41, l: 1 }, tags: [], role: 'avant',
      ing: [ing('🍎', 'Compote sans sucre ajouté', 100), ing('🍘', 'Galettes de riz', 30)] },
    { nom: 'Yaourt de soja et fruit', em: '🍐', mac: { k: 190, p: 8, g: 28, l: 4 }, tags: ['soja'], role: 'apres',
      ing: [ing('🥛', 'Yaourt au soja', 125), ing('🍐', 'Poire', 150)] }
  ]
};

/* ─── Les cibles du jour, puis de chaque repas ─────────────────── */
var PART = { pdj: .25, dej: .35, col: .12, din: .28 };
var SLOTS = [['pdj', 'Petit-déjeuner'], ['dej', 'Déjeuner'], ['col', 'Collation'], ['din', 'Dîner']];
/* Une séance du matin se prépare au petit-déjeuner et se récupère au
   déjeuner ; en journée, déjeuner puis collation ; le soir, collation puis
   dîner. */
var AUTOUR = { m: ['pdj', 'dej'], j: ['dej', 'col'], s: ['col', 'din'] };

function ciblesJour(A, d) {
  var S = P.etat(), kg = S.poids, J = A.JRS[d];
  var p = kg * (A.protCible[0] + A.protCible[1]) / 2;
  var g = J.gluCible * kg;
  var l = (J.besoin - 4 * p - 4 * g) / 9;
  /* Jamais moins de 0,8 g/kg de lipides : on rogne alors les glucides,
     sans descendre sous 3 g/kg. */
  if (l < .8 * kg) { l = .8 * kg; g = Math.max(3 * kg, (J.besoin - 4 * p - 9 * l) / 4); }
  return { k: 4 * p + 4 * g + 9 * l, p: p, g: g, l: l };
}
function ciblesRepas(J, T) {
  var mult = { pdj: { p: 1, g: 1, l: 1 }, dej: { p: 1, g: 1, l: 1 }, col: { p: 1, g: 1, l: 1 }, din: { p: 1, g: 1, l: 1 } };
  var role = {};
  J.ses.forEach(function (x) {
    if (x.s.type === 'recup') return;
    var a = AUTOUR[x.c]; if (!a) return;
    mult[a[0]].g *= 1.3; mult[a[0]].l *= .6; role[a[0]] = 'avant';
    mult[a[1]].p *= 1.25; mult[a[1]].g *= 1.15; role[a[1]] = role[a[1]] || 'apres';
  });
  var R = {};
  ['p', 'g', 'l'].forEach(function (m) {
    var tot = 0; SLOTS.forEach(function (s) { tot += PART[s[0]] * mult[s[0]][m]; });
    SLOTS.forEach(function (s) { (R[s[0]] = R[s[0]] || {})[m] = T[m] * PART[s[0]] * mult[s[0]][m] / tot; });
  });
  SLOTS.forEach(function (s) { var r = R[s[0]]; r.k = 4 * r.p + 4 * r.g + 9 * r.l; r.role = role[s[0]] || ''; });
  return R;
}
/* L'écart d'un repas à sa cible : relatif, les protéines comptent double. */
function ecart(m, c) {
  return 3 * Math.abs(m.p - c.p) / Math.max(10, c.p) + Math.abs(m.g - c.g) / Math.max(15, c.g)
       + .7 * Math.abs(m.l - c.l) / Math.max(8, c.l) + Math.abs(m.k - c.k) / c.k;
}

/* ─── Les candidats, filtrés par les préférences ───────────────── */
function natty(mots, allerg) {
  return (CAT.plats || []).filter(function (p) {
    if (p.coherent === false) return false;
    var a = p.allergenes || [];
    if (allerg.some(function (k) { return (ALLERG_NATTY[k] || []).some(function (x) { return a.indexOf(x) >= 0; }); })) return false;
    return passe([p.nom].concat((p.ingredients || []).map(function (i) { return i.nom; })), mots);
  });
}
function recettes(mots) {
  if (!D) return [];
  return D.tous().filter(function (p) {
    var r = p.rec; if (!r || !r.macros || !r.macros.kcal) return false;
    /* Un dîner porte une vraie dose de protéines : les bols sucrés et les
       accompagnements restent dans « Découvrir ». */
    if (r.macros.p < 18 || r.macros.kcal < 300) return false;
    return passe([p.n].concat((r.ingredients || []).map(function (i) { return i.nom + ' ' + (i.nu || ''); })), mots);
  });
}
function bases(slot, mots) {
  return BASES[slot].filter(function (b) { return passe(b.ing.map(function (i) { return i.nom; }), mots); });
}

/* Le déjeuner : la portion d'un plat Natty, pesée sur la cible. */
function doserNatty(p, c) {
  var d = p.pour_100g, g = clamp(c.k / d.kcal * 100, 220, 850);
  return { g: Math.round(g / 10) * 10, m: { k: d.kcal * g / 100, p: d.proteines * g / 100, g: d.glucides * g / 100, l: d.lipides * g / 100 } };
}
function doserRecette(p, c) {
  var r = p.rec, f = clamp(c.k / r.macros.kcal, .6, 2.2);
  f = Math.round(f * 20) / 20;
  return { f: f, m: { k: r.macros.kcal * f, p: r.macros.p * f, g: r.macros.g * f, l: r.macros.l * f } };
}
function doserBase(b, c) {
  var f = Math.round(clamp(c.k / b.mac.k, .6, 1.8) * 20) / 20;
  return { f: f, m: { k: b.mac.k * f, p: b.mac.p * f, g: b.mac.g * f, l: b.mac.l * f } };
}
/* Le meilleur candidat, en évitant de resservir le même trop tôt. */
function choisir(liste, c, doser, deja, poidsRep, bonus) {
  var best = null;
  liste.forEach(function (x, i) {
    var dz = doser(x, c), s = ecart(dz.m, c) + (deja[x.id || x.cle || x.nom] || 0) * poidsRep + (bonus ? bonus(x) : 0) + i * 1e-4;
    if (!best || s < best.s) best = { x: x, dz: dz, s: s };
  });
  if (best) deja[best.x.id || best.x.cle || best.x.nom] = (deja[best.x.id || best.x.cle || best.x.nom] || 0) + 1;
  return best;
}

/* ─── La semaine ───────────────────────────────────────────────── */
function composer(pr) {
  var A = P.analyser(), S = P.etat(), mots = interdits(pr), allerg = pr.allergies || [];
  var obj = S.objectif;
  var cat = (obj === 'seche' || obj === 'descendre') ? 'perte' : (obj === 'masse' || obj === 'monter') ? 'masse' : 'bien';
  var N = natty(mots, allerg), R = recettes(mots), B = { pdj: bases('pdj', mots), col: bases('col', mots) };
  var deja = { natty: {}, rec: {}, pdj: {}, col: {} }, jours = [], manque = [];
  for (var d = 0; d < 7; d++) {
    var J = A.JRS[d], T = ciblesJour(A, d), C = ciblesRepas(J, T), repas = [];
    SLOTS.forEach(function (sl) {
      var k = sl[0], c = C[k], ch;
      if (k === 'dej' && N.length) {
        ch = choisir(N, c, doserNatty, deja.natty, .8, function (p) { return p.categorie === cat ? 0 : .15; });
        repas.push({ slot: k, lib: sl[1], type: 'natty', nom: ch.x.nom, photo: '/' + ch.x.photo, qte: 'Portion de ' + ch.dz.g + ' g',
          m: ch.dz.m, c: c, desc: ch.x.description });
      } else if ((k === 'din' || k === 'dej') && R.length) {
        ch = choisir(R, c, doserRecette, deja.rec, 2.5);
        var r = ch.x.rec, f = ch.dz.f / (r.portions || 1);
        repas.push({ slot: k, lib: sl[1], type: 'app', nom: ch.x.n, photo: D.img(ch.x), qte: String(ch.dz.f).replace('.', ',') + (ch.dz.f >= 2 ? ' portions' : ' portion'),
          m: ch.dz.m, c: c, pays: ch.x.paysNom, temps: r.temps_min,
          ing: (r.ingredients || []).slice(0, 7).map(function (i) { return { em: i.em, nom: i.nom, g: i.g ? arr5(i.g * f) : 0 }; }) });
        if (k === 'dej') manque.push('dej');
      } else if (B[k] && B[k].length) {
        ch = choisir(B[k], c, doserBase, deja[k], .6, function (b) { return b.role && c.role && b.role !== c.role ? .5 : 0; });
        repas.push({ slot: k, lib: sl[1], type: 'base', nom: ch.x.nom, em: ch.x.em, m: ch.dz.m, c: c,
          ing: ch.x.ing.map(function (i) { return { em: i.em, nom: i.nom, g: arr5(i.g * ch.dz.f), u: i.u }; }) });
      }
    });
    var tot = repas.reduce(function (a, x) { return { k: a.k + x.m.k, p: a.p + x.m.p, g: a.g + x.m.g, l: a.l + x.m.l }; }, { k: 0, p: 0, g: 0, l: 0 });
    jours.push({ d: d, J: J, T: T, repas: repas, tot: tot });
  }
  return { A: A, S: S, jours: jours, cat: cat, vide: !N.length && !R.length, natty: N.length, rec: R.length, manque: manque.length };
}

/* ─── Le rendu ─────────────────────────────────────────────────── */
var JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
var MOMENT = { m: 'le matin', j: 'en journée', s: 'le soir' };
function lundiProchain() {
  var d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return d;
}
function mac(m) {
  return '<span><b>' + nb(m.k) + '</b> kcal</span><span><b>' + nb(m.p) + '</b> g prot.</span><span><b>' + nb(m.g) + '</b> g gluc.</span><span><b>' + nb(m.l) + '</b> g lip.</span>';
}
function seances(J) {
  if (!J.ses.length) return 'Jour sans séance';
  return J.ses.map(function (x) { return x.t.nom + ' ' + MOMENT[x.c] + ', ' + x.s.duree + ' min'; }).join(' · ');
}
/* Ce que les plats ne couvrent pas, dit plutôt que caché : un jour de
   grosse charge demande plus de glucides qu'un plat n'en porte. */
function complement(j) {
  var l = [];
  if (j.T.g - j.tot.g > Math.max(40, .15 * j.T.g)) l.push('environ ' + nb(j.T.g - j.tot.g) + ' g de glucides (pain, riz, fruits, de préférence autour de la séance)');
  if (j.T.p - j.tot.p > Math.max(15, .12 * j.T.p)) l.push('environ ' + nb(j.T.p - j.tot.p) + ' g de protéines (skyr, œufs, une dose de whey)');
  return l.length ? '<p class="pl-jcomp">À compléter : ' + l.join(' ; ') + '.</p>' : '';
}
function carteRepas(x) {
  /* Une image de FOND plutôt qu'un <img> : html2canvas, qui fait le PDF,
     ignore object-fit et étirerait la photo ; background-size:cover, il sait. */
  var visu = x.photo
    ? '<div class="pl-photo" role="img" aria-label="' + esc(x.nom) + '" style="background-image:url(\'' + encodeURI(x.photo) + '\')"></div>'
    : '<span class="pl-em" aria-hidden="true">' + x.em + '</span>';
  var origine = x.type === 'natty' ? 'Plat Natty, livré' : x.type === 'app' ? 'À cuisiner · app Natty, onglet Repas' : 'À préparer';
  var ingr = x.ing ? '<ul class="pl-ing">' + x.ing.map(function (i) {
    return '<li><span>' + i.em + '</span>' + esc(i.nom) + (i.g ? ' <em>' + i.g + ' ' + (i.u || 'g') + '</em>' : '') + '</li>';
  }).join('') + '</ul>' : (x.desc ? '<p class="pl-desc">' + esc(x.desc) + '</p>' : '');
  return '<article class="pl-repas pl-' + x.type + '">'
    + '<div class="pl-visu">' + visu + '</div>'
    + '<div class="pl-corps"><p class="pl-moment">' + x.lib + ' <span>' + origine + '</span></p>'
    + '<h3 class="pl-tag"><span>' + esc(x.nom) + '</span></h3>'
    + (x.qte ? '<p class="pl-qte">' + x.qte + (x.temps ? ' · ' + x.temps + ' min' : '') + '</p>' : '')
    + '<p class="pl-mac">' + mac(x.m) + '</p>' + ingr + '</div></article>';
}
function rendre(W) {
  var L = lundiProchain(), S = W.S, h = '';
  var moy = W.jours.reduce(function (a, j) { return { k: a.k + j.tot.k / 7, p: a.p + j.tot.p / 7 }; }, { k: 0, p: 0 });
  var objLib = W.cat === 'perte' ? 'perdre du gras en gardant la force' : W.cat === 'masse' ? 'prendre de la masse' : 'performer et bien récupérer';
  var disc = P.discipline();
  h += '<header class="pl-tete" data-page="couverture"><span class="pl-marque-pdf">NATTY</span>'
    + '<p class="pl-sur">Plan nutritionnel · semaine du ' + L.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '</p>'
    + '<h1 class="pl-titre">' + esc(P.prenom()) + ',<br>votre semaine</h1>'
    + '<p class="pl-chapo">Composée sur votre test de préparation : ' + (disc ? esc(disc.nom === disc.nom.toUpperCase() ? disc.nom : disc.nom.toLowerCase()) + ', ' : '') + W.A.SEA.length + ' séance' + (W.A.SEA.length > 1 ? 's' : '')
    + ', objectif ' + objLib + '. ' + S.poids + ' kg, environ ' + nb(moy.k) + ' kcal et ' + nb(moy.p) + ' g de protéines par jour en moyenne.</p>'
    + '<p class="pl-seul-pdf pl-mention">Estimations indicatives, sans valeur médicale. Besoins calculés avec Mifflin-St Jeor et la dépense de vos séances ; glucides selon la charge du jour, protéines selon l’objectif (repères ACSM et ISSN). Allergies filtrées par mots-clés : vérifiez les étiquettes. Ces repas, dosés et livrés : natty-nutrition.com</p>'
    + '<div class="pl-legende"><span><i class="pl-pt natty"></i>Plat Natty, livré chez vous</span><span><i class="pl-pt app"></i>Recette de l’app, à cuisiner</span><span><i class="pl-pt base"></i>Base simple, à préparer</span></div>'
    + '</header>';
  W.jours.forEach(function (j) {
    var date = new Date(L); date.setDate(L.getDate() + j.d);
    h += '<section class="pl-jour" data-page="jour">'
      + '<div class="pl-jt"><h2>' + JOURS[j.d] + '</h2><span>' + date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '</span></div>'
      + '<p class="pl-jsous">' + esc(seances(j.J)) + '</p>'
      + '<p class="pl-jmac">Objectif du jour ' + mac(j.T) + '</p>'
      + '<div class="pl-grille">' + j.repas.map(carteRepas).join('') + '</div>'
      + '<p class="pl-jtot">Total des repas : ' + mac(j.tot) + '</p>' + complement(j)
      + '</section>';
  });
  h += '<footer class="pl-pied"><p>Estimations indicatives, sans valeur médicale. Besoins : Mifflin-St Jeor et dépense de vos séances (équivalents métaboliques) ; glucides de 3 à 10 g/kg selon la charge du jour, protéines de 1,6 à 2,4 g/kg selon l’objectif (repères ACSM et ISSN). Les valeurs des plats Natty sont calculées depuis nos fiches techniques et restent à valider ; les allergies sont filtrées par mots-clés : vérifiez toujours les étiquettes.'
    + (W.manque ? ' Aucun plat Natty ne correspond à vos préférences : le déjeuner est aussi une recette de l’app.' : '') + '</p>'
    + '<p class="pl-pied-cta">Ces repas, dosés et livrés : <a href="https://www.natty-nutrition.com/">natty-nutrition.com</a></p></footer>';
  return h;
}

/* ─── Le PDF, blanc ou noir ───────────────────────────────────── */
var LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
function charger(src) {
  return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('Chargement impossible')); }; document.head.appendChild(s); });
}
async function pdf(noir, bouton) {
  var lib = bouton.textContent; bouton.disabled = true; bouton.textContent = 'Préparation…';
  var racine = $('plan');
  try {
    if (!window.html2canvas) await charger(LIBS[0]);
    if (!window.jspdf) await charger(LIBS[1]);
    racine.classList.add('pl-pdf'); racine.classList.toggle('pl-noir', !!noir);
    await new Promise(function (r) { setTimeout(r, 120); });
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    var W = 210, H = 297, M = 0, fond = noir ? '#000000' : '#ffffff';
    var pages = racine.querySelectorAll('[data-page]');
    for (var i = 0; i < pages.length; i++) {
      var c = await window.html2canvas(pages[i], { scale: 2, backgroundColor: fond, useCORS: true, logging: false });
      if (i) doc.addPage();
      doc.setFillColor(fond); doc.rect(0, 0, W, H, 'F');
      var w = W - 2 * M, h = c.height * w / c.width;
      if (h > H) { h = H; w = c.width * h / c.height; }
      doc.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', (W - w) / 2, 0, w, h);
    }
    doc.save('natty-plan-semaine' + (noir ? '-noir' : '') + '.pdf');
  } catch (e) {
    alerte('Le PDF n’a pas pu être préparé (' + (e.message || 'erreur') + ').');
  } finally {
    racine.classList.remove('pl-pdf', 'pl-noir'); bouton.disabled = false; bouton.textContent = lib;
  }
}
function alerte(t) { var e = $('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); setTimeout(function () { e.classList.remove('on'); }, 3200); }

/* ─── Les écrans ───────────────────────────────────────────────── */
function ecranPrefs() {
  var pr = prefsLire();
  $('vue').innerHTML = '<section class="pl-prefs">'
    + '<p class="pl-sur">Plan gratuit · une semaine</p><h1 class="pl-titre">Vos préférences</h1>'
    + '<p class="pl-chapo">Votre test de préparation dit ce que vous dépensez. Dites-nous ce que vous mangez.</p>'
    + '<h2 class="pl-lab">Régime</h2><div class="pl-pills" id="regime">' + REGIMES.map(function (r) {
        return '<button type="button" data-v="' + r[0] + '" aria-pressed="' + (pr.regime === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div>'
    + '<h2 class="pl-lab">Allergies et intolérances</h2><div class="pl-pills" id="allergies">' + ALLERGIES.map(function (a) {
        return '<button type="button" data-v="' + a[0] + '" aria-pressed="' + ((pr.allergies || []).indexOf(a[0]) >= 0) + '">' + a[1] + '</button>'; }).join('') + '</div>'
    + '<h2 class="pl-lab">Ce que vous n’aimez pas</h2><input id="refus" class="pl-champ" placeholder="Par exemple : champignons, coriandre" value="' + esc(pr.refus || '') + '">'
    + '<button type="button" class="pl-go" id="composer">Composer ma semaine</button></section>';
  $('regime').addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return; pr.regime = b.getAttribute('data-v');
    [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
  $('allergies').addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return; var v = b.getAttribute('data-v'), i = pr.allergies.indexOf(v);
    if (i >= 0) pr.allergies.splice(i, 1); else pr.allergies.push(v);
    b.setAttribute('aria-pressed', String(i < 0));
  });
  $('composer').addEventListener('click', function () { pr.refus = $('refus').value; pr.fait = true; prefsGarder(pr); ecranPlan(); });
  $('outils').hidden = true;
}
function ecranPlan() {
  var W = composer(prefsLire());
  if (W.vide) { $('vue').innerHTML = '<section class="pl-prefs"><h1 class="pl-titre">Rien ne correspond</h1><p class="pl-chapo">Vos préférences écartent tous nos plats et toutes nos recettes. Assouplissez-en une pour composer votre semaine.</p><button type="button" class="pl-go" id="modif">Modifier mes préférences</button></section>'; $('modif').addEventListener('click', ecranPrefs); return; }
  $('vue').innerHTML = '<div id="plan" class="pl-plan">' + rendre(W) + '</div>';
  $('outils').hidden = false;
  try { window.scrollTo(0, 0); } catch (e) {}
}
function ecranSansTest() {
  $('vue').innerHTML = '<section class="pl-prefs"><p class="pl-sur">Plan gratuit · une semaine</p><h1 class="pl-titre">D’abord, votre préparation</h1>'
    + '<p class="pl-chapo">Votre plan se compose sur ce que vous dépensez : vos séances, votre gabarit, votre objectif. Trois minutes de test, et votre semaine est prête.</p>'
    + '<a class="pl-go" href="preparation.html?suite=plan.html">Faire le test</a></section>';
  $('outils').hidden = true;
}

$('pdfBlanc').addEventListener('click', function () { pdf(false, this); });
$('pdfNoir').addEventListener('click', function () { pdf(true, this); });
$('prefs').addEventListener('click', ecranPrefs);
/* Les réponses du compte passent avant celles de l'appareil
   (assets/prepa-compte.js) : on les attend un instant, jamais plus. */
function demarrer() {
  if (!P || !P.complet()) ecranSansTest();
  else if (!prefsLire().fait) ecranPrefs();
  else ecranPlan();
}
Promise.race([window.NattyPrepaPret || Promise.resolve(), new Promise(function (r) { setTimeout(r, 2000); })]).then(demarrer, demarrer);

/* Exposé pour le banc : la composition sans l'écran. */
window.NattyPlan = { composer: composer, ciblesJour: ciblesJour, interdits: interdits, passe: passe };
})();
