/* ═══════════════════════════════════════════════════════════════
   Natty — le parcours de commande (parcours.html), 30/12/2026.
   Une étape = une fonction de VUES, qui rend { html, monter, ok, msg, cta }.
   Les besoins viennent de NattyPrepa (assets/preparation.js), jamais
   recalculés ici. Le paiement est refait par api/checkout.js.
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var Q = new URLSearchParams(location.search), P = window.NattyPrepa;
var CADRE = window.self !== window.top;
if (CADRE) document.documentElement.classList.add('cadre');

var CAT = window.NATTY_CATALOGUE || { plats: [] };
var PLATS = (CAT.plats || []).filter(function (p) { return p.coherent !== false; });
var PRIX = { classique: (CAT.prix && CAT.prix.abonnement) || 9, madeforme: 12 };
var NOMS = { classique: 'Classique', madeforme: 'Made For Me' };
var MIN = 4, MAX = 10;                       // api/checkout.js : REPAS_MIN, REPAS_MAX
var SEMAINES = [1, 2, 3, 4, 6, 8, 10, 12];
var CRENEAUX = ['11h30 – 13h30', '12h – 14h', '18h – 20h', '19h – 21h'];   // api/_commande.js
var CP_IDF = /^(75|77|78|91|92|93|94|95)\d{3}$/;
var CLE = 'natty_parcours', CLE_PAIE = 'natty_parcours_paiement';
var ETAPES = ['Plats', 'Compte', 'Durée', 'Livraison', 'Récap'];
var RANG = { plats: 0, compte: 1, profil: 1, semaines: 2, adresse: 3, creneau: 3, recap: 4, infos: 4, offre: 4, expert: 4 };

var E = { vue: 'plats', plats: {}, semaines: 1, formule: 'classique', expert: '', invite: false, email: '', cgv: false, rue: '', complement: '', cp: '', ville: '', date: '', creneau: '' };
var EXPERTS = null, V = null;

/* La page du site qui nous affiche : le paiement et login.html y reviennent. */
var RETOUR = (function () {
  var re = /^https:\/\/(www\.)?natty-nutrition\.com\/[\w\/-]*$/, r = Q.get('retour') || '';
  try { if (re.test(r)) sessionStorage.setItem('natty_retour', r); else r = CADRE ? sessionStorage.getItem('natty_retour') || '' : ''; } catch (e) {}
  return re.test(r) ? r : '';
})();

/* ── Outils ─────────────────────────────────────────────────── */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function eur(n) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €'; }
function v1(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }
function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
function garder() { try { sessionStorage.setItem(CLE, JSON.stringify(E)); } catch (e) {} }
function nb() { var t = 0; for (var k in E.plats) t += E.plats[k]; return t; }
function prix(f) { return PRIX[f || E.formule]; }
function total(f) { return nb() * E.semaines * prix(f); }
function pris() { return PLATS.filter(function (p) { return E.plats[p.id]; }); }
var MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function connecte() { return !!(window.Natty && Natty.estConnecte()); }
function toast(t) { var e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 3200); }
function norm(s) { return String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function nombre(v) { return parseFloat(String(v).replace(',', '.')); }

/* ── Ce qui ne va pas avec le régime déclaré ────────────────── */
var VIANDE = /poulet|dinde|boeuf|porc|agneau|veau|canard|volaille|jambon|lard/, POISSON = /thon|truite|saumon|merlu|cabillaud|crevette|poisson/;
var ALLER = { gluten: ['gluten'], lait: ['lait'], oeufs: ['oeufs'], noix: ['fruits_a_coque', 'arachides'], poissons: ['poissons', 'crustaces', 'mollusques'], soja: ['soja'], sesame: ['sesame'] };
function conflit(p) {
  var pr = P.etat().prefs || {}, noms = norm([p.nom].concat((p.ingredients || []).map(function (i) { return i.nom; })).join(' | '));
  var L = [];
  (pr.allergies || []).forEach(function (a) { (ALLER[a] || []).forEach(function (x) { if ((p.allergenes || []).indexOf(x) >= 0) L.push(lib(x)); }); });
  if (L.length) return 'Contient : ' + L.join(', ').toLowerCase();
  if ((pr.regime === 'vege' || pr.regime === 'pesce') && VIANDE.test(noms)) return 'Contient de la viande';
  if (pr.regime === 'vege' && POISSON.test(noms)) return 'Contient du poisson';
  var r = String(pr.refus || '').split(/[,;\n]+/).map(function (m) { return norm(m).trim().replace(/s$/, ''); }).filter(function (m) { return m.length > 2 && noms.indexOf(m) >= 0; });
  return r.length ? 'Contient : ' + r.join(', ') : '';
}
function lib(x) { return (CAT.libelles_allergenes || {})[x] || x; }

/* ── Les dates ──────────────────────────────────────────────────
   ⚠️ RÈGLE J+7, refaite par api/checkout.js et en base. */
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dates() {
  var l = [], d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 7);
  while (l.length < 10) { if (d.getDay() >= 1 && d.getDay() <= 5) l.push(new Date(d)); d.setDate(d.getDate() + 1); }
  return l;
}
function dateOk() { return dates().some(function (d) { return iso(d) === E.date; }); }
function jourLong() { return new Date(E.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); }
function horsZone() { return E.cp.length === 5 && !CP_IDF.test(E.cp); }
function adresseOk() { return E.rue.length > 3 && CP_IDF.test(E.cp) && E.ville.length > 1; }
function adresse() { return [E.rue, E.complement, (E.cp + ' ' + E.ville).trim()].filter(Boolean).join(', '); }

/* ── L'ordre des étapes ─────────────────────────────────────── */
function suite() {
  /* Sans compte, les informations se demandent à la fin, avec l'email. */
  return ['plats', connecte() ? 'profil' : 'compte', 'semaines', 'adresse', 'creneau', 'recap'].concat(connecte() ? [] : ['infos'], E.formule === 'madeforme' ? 'expert' : 'offre');
}
/* La première étape qui n'est pas remplie, au plus loin jusqu'à `voulue` :
   on ne saute jamais une étape en revenant sur la page. */
function permise(voulue) {
  if (voulue === 'offre' || voulue === 'expert' || voulue === 'infos') voulue = 'recap';
  if (voulue === 'compte' || voulue === 'profil') voulue = connecte() ? 'profil' : 'compte';
  if (voulue === 'plats' || nb() < MIN || nb() > MAX) return 'plats';
  if (voulue === 'compte' || voulue === 'profil') return voulue;
  if (connecte() ? !P.complet() : !E.invite) return connecte() ? 'profil' : 'compte';
  if (voulue === 'semaines' || voulue === 'adresse') return voulue;
  if (!adresseOk()) return 'adresse';
  if (voulue === 'creneau' || !dateOk() || !E.creneau) return 'creneau';
  return 'recap';
}
function aller(vue) {
  E.vue = vue; garder();
  V = VUES[vue]();
  $('vue').innerHTML = '<section class="' + (vue === 'plats' ? '' : 'etroit') + '">' + V.html + '</section>';
  if (V.monter) V.monter($('vue').firstElementChild);
  $('pas').innerHTML = ETAPES.map(function (n, i) { return '<li class="' + (i < RANG[vue] ? 'fait' : i === RANG[vue] ? 'ici' : '') + '"' + (i === RANG[vue] ? ' aria-current="step"' : '') + '>' + n + '</li>'; }).join('');
  $('ret').classList.toggle('vide', vue === 'plats');
  window.scrollTo(0, 0);
  var h = $('vue').querySelector('h1'); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) {} }
  bande();
}
/* Se connecter ou se déconnecter pendant l'étape change son nom, pas sa place. */
function place(s) { return s.indexOf(E.vue === 'compte' || E.vue === 'profil' ? s[1] : E.vue); }
function avancer() { var s = suite(), i = place(s); if (i >= 0 && i < s.length - 1) aller(s[i + 1]); }
function reculer() {
  var s = suite(), i = place(s);
  aller(i < 0 ? 'recap' : s[Math.max(0, i - 1)]);
}
function bande() {
  $('bande').hidden = !!V.sansBande;
  if (V.sansBande) return;
  $('mini').innerHTML = pris().slice(0, 4).map(function (p) { return '<span><img src="' + esc(p.photo) + '" alt=""></span>'; }).join('');
  $('mini').hidden = !nb();
  $('bmsg').innerHTML = V.msg ? V.msg() : '<strong>' + eur(total()) + '</strong>' + pl(nb(), 'plat') + ' par semaine · ' + pl(E.semaines, 'semaine');
  $('ok').textContent = V.cta ? V.cta() : 'Continuer';
  $('ok').disabled = V.ok ? !V.ok() : false;
}
$('ret').addEventListener('click', reculer);
$('ok').addEventListener('click', function () { if (V.ok && !V.ok()) return; if (V.agir) V.agir(); else avancer(); });

/* ── Les étapes ─────────────────────────────────────────────── */
var VUES = {
  plats: function () {
    var S = P.etat(), connu = P.complet();
    var cat = { seche: 'perte', descendre: 'perte', masse: 'masse', monter: 'masse' }[S.objectif];
    var L = PLATS.map(function (p, i) { return { p: p, c: conflit(p), i: i }; }).sort(function (a, b) {
      return (!!a.c - !!b.c) || ((b.p.categorie === cat) - (a.p.categorie === cat)) || a.i - b.i;
    });
    function carte(x) {
      var p = x.p, n = E.plats[p.id] || 0, m = p.nutrition;
      return '<article class="pl" data-id="' + p.id + '"><div class="im"><img src="' + esc(p.photo) + '" alt="' + esc(p.description || p.nom) + '" loading="lazy">' + (n ? '<i>' + n + '</i>' : '') + '</div>'
        + '<div class="tt"><h2>' + esc(p.nom) + '</h2><p class="kc"><span>' + Math.round(m.kcal) + 'kcal</span></p></div>'
        + '<ul class="mac"><li><b>' + Math.round(m.proteines) + 'g</b>Protéines</li><li><b>' + Math.round(m.glucides) + 'g</b>Glucides</li><li><b>' + Math.round(m.lipides) + 'g</b>Lipides</li></ul>'
        + (x.c ? '<p class="all non">' + esc(x.c) + '</p>' : (p.allergenes || []).length ? '<p class="all">Allergènes : ' + esc(p.allergenes.map(lib).join(', ').toLowerCase()) + '</p>' : '')
        + '<div class="ag">' + (n ? '<div class="cpt"><button type="button" data-s="-1" aria-label="Retirer un ' + esc(p.nom) + '">−</button><b>' + n + '</b><button type="button" data-s="1" aria-label="Ajouter un ' + esc(p.nom) + '">+</button></div>'
          : '<button type="button" class="aj" data-s="1" aria-label="Ajouter ' + esc(p.nom) + '">Ajouter</button>') + '</div></article>';
    }
    return {
      html: '<h1>Choisis tes plats</h1><p class="sous">De ' + MIN + ' à ' + MAX + ' plats par semaine, ' + eur(prix()) + ' le plat.</p>'
        + (connu ? '<p class="dose">Chaque plat sera dosé pour toi : environ <b>' + P.besoins().plat.k + ' kcal</b> et <b>' + P.besoins().plat.p + ' g</b> de protéines</p>' : '')
        + '<div class="plats">' + L.map(carte).join('') + '</div><p class="note">Valeurs estimées pour une portion de référence.' + (connu ? ' Ta portion est ajustée à tes besoins.' : '') + '</p>',
      monter: function (el) {
        el.querySelector('.plats').addEventListener('click', function (e) {
          var b = e.target.closest('[data-s]'); if (!b) return;
          var art = b.closest('.pl'), id = art.getAttribute('data-id'), s = +b.getAttribute('data-s');
          if (s > 0 && nb() >= MAX) return toast(MAX + ' plats par semaine au maximum');
          E.plats[id] = (E.plats[id] || 0) + s; if (E.plats[id] <= 0) delete E.plats[id];
          garder();
          var x = L.filter(function (y) { return y.p.id === id; })[0], d = document.createElement('div');
          d.innerHTML = carte(x);
          /* Seuls le compteur et la pastille changent : la photo ne clignote pas. */
          art.querySelector('.ag').replaceWith(d.querySelector('.ag'));
          var i = art.querySelector('.im i'), j = d.querySelector('.im i');
          if (i) i.remove(); if (j) art.querySelector('.im').appendChild(j);
          var f = art.querySelector('[data-s="' + s + '"]') || art.querySelector('[data-s]'); if (f) f.focus({ preventScroll: true });
          bande();
        });
      },
      ok: function () { return nb() >= MIN; },
      msg: function () {
        var n = nb();
        return '<strong>' + eur(n * prix()) + ' <small>par semaine</small></strong>' + (n < MIN ? (n ? pl(n, 'plat') + ', encore ' + (MIN - n) + ' à choisir' : 'Choisis au moins ' + MIN + ' plats') : pl(n, 'plat') + (n > 1 ? ' choisis' : ' choisi'));
      }
    };
  },

  compte: function () {
    var s = encodeURIComponent('parcours.html?etape=profil'), r = RETOUR ? '&retour=' + encodeURIComponent(RETOUR) : '';
    return {
      sansBande: true,
      html: '<h1>On garde tes choix ?</h1><p class="sous">Avec un compte, tu retrouves tes commandes, tes besoins et ton suivi.</p><div class="pile">'
        + '<a class="noir" href="login.html?suite=' + s + r + '">Me connecter</a>'
        + '<a class="clair" href="login.html?inscription=1&suite=' + s + r + '">Créer un compte</a>'
        + '<button type="button" class="clair" id="sans">Continuer sans compte</button></div>'
        + '<p class="note">Sans compte, tout se passe par email : la confirmation, la livraison, une modification.</p>',
      monter: function (el) { el.querySelector('#sans').addEventListener('click', function () { E.invite = true; avancer(); }); }
    };
  },

  profil: function () { return ficheProfil(false); },
  infos: function () { return ficheProfil(true); },

  semaines: function () {
    var S = P.etat(), connu = !!S.but, X = { poids: connu ? S.poids : null, vise: null };
    function champ(k, l) { return '<label><span class="l">' + l + '</span><span class="in"><input data-k="' + k + '" inputmode="decimal"><em>kg</em></span></label>'; }
    return {
      html: '<h1>Combien de semaines ?</h1><p class="sous">Tes plats arrivent chaque semaine.</p><div class="sems">' + SEMAINES.map(function (n) {
          return '<button type="button" class="sem" data-n="' + n + '" aria-pressed="' + (E.semaines === n) + '"><b>' + n + '</b><span>semaine' + (n > 1 ? 's' : '') + '</span></button>'; }).join('') + '</div>'
        + (connu ? '' : '<p class="t2">Et ton objectif ? <span style="font-weight:400;color:var(--gris-2)">(facultatif)</span></p><div class="ch" style="margin-top:0">' + champ('poids', 'Ton poids') + champ('vise', 'Ton poids visé') + '</div>')
        + '<div id="gr"></div><p class="note" id="regl"></p>',
      monter: function (el) {
        function peindre() {
          el.querySelector('#gr').innerHTML = graphique();
          el.querySelector('#regl').textContent = 'Réglé aujourd’hui pour ' + pl(E.semaines, 'semaine') + ', puis renouvelé ' + (E.semaines > 1 ? 'toutes les ' + E.semaines + ' semaines' : 'chaque semaine') + '. Résiliable à tout moment.';
        }
        el.querySelector('.sems').addEventListener('click', function (e) {
          var b = e.target.closest('.sem'); if (!b) return;
          E.semaines = +b.getAttribute('data-n'); garder();
          el.querySelectorAll('.sem').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
          peindre(); bande();
        });
        el.querySelectorAll('input[data-k]').forEach(function (i) {
          i.addEventListener('input', function () {
            X[i.getAttribute('data-k')] = nombre(i.value);
            var ok = function (x) { return x >= 35 && x <= 250; };
            if (ok(X.poids) && ok(X.vise) && X.poids !== X.vise) { S.poids = X.poids; poserBut(X.vise < X.poids ? 'perdre' : 'prendre', X.vise); peindre(); }
          });
        });
        peindre();
      }
    };
  },

  adresse: function () {
    function champ(k, l, a, plein) { return '<label class="' + (plein ? 'plein' : '') + '"><span class="l">' + l + '</span><span class="in"><input data-k="' + k + '" ' + a + ' value="' + esc(E[k]) + '"></span></label>'; }
    return {
      html: '<h1>Où on te livre ?</h1><p class="sous">À Paris et en Île-de-France.</p><div class="ch">'
        + champ('rue', 'Adresse', 'autocomplete="address-line1" placeholder="12 rue de la Paix" maxlength="120"', 1)
        + champ('complement', 'Complément (facultatif)', 'autocomplete="address-line2" placeholder="Étage, code, entreprise" maxlength="120"', 1)
        + champ('cp', 'Code postal', 'autocomplete="postal-code" inputmode="numeric" maxlength="5"') + champ('ville', 'Ville', 'autocomplete="address-level2" maxlength="60"')
        + '</div><p class="err" id="zone" role="alert"></p>',
      monter: function (el) {
        function zone() { el.querySelector('[data-k="cp"]').setAttribute('aria-invalid', horsZone()); var t = horsZone() ? 'Nous livrons uniquement en Île-de-France (75, 77, 78, 91 à 95).' : ''; if (el.querySelector('#zone').textContent !== t) el.querySelector('#zone').textContent = t; }
        el.querySelectorAll('input').forEach(function (i) {
          i.addEventListener('input', function () { var k = i.getAttribute('data-k'); if (k === 'cp') i.value = i.value.replace(/\D/g, ''); E[k] = i.value.trim(); garder(); zone(); bande(); });
        });
        zone();
      },
      ok: adresseOk
    };
  },

  creneau: function () {
    return {
      html: '<h1>Quel jour, quelle heure ?</h1><p class="sous">Première livraison à partir de 7 jours, puis le même jour chaque semaine.</p><p class="t2">Jour</p><div class="jours">' + dates().map(function (d) {
          return '<button type="button" class="jr" data-d="' + iso(d) + '" aria-pressed="' + (E.date === iso(d)) + '">' + d.toLocaleDateString('fr-FR', { weekday: 'short' }) + '<b>' + d.getDate() + '</b>' + d.toLocaleDateString('fr-FR', { month: 'short' }) + '</button>'; }).join('')
        + '</div><p class="t2">Créneau</p><div class="crs">' + CRENEAUX.map(function (c) { return '<button type="button" class="opt" data-c="' + c + '" aria-pressed="' + (E.creneau === c) + '">' + c + '</button>'; }).join('') + '</div>',
      monter: function (el) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-d],[data-c]'); if (!b || E.vue !== 'creneau') return;
          if (b.hasAttribute('data-d')) E.date = b.getAttribute('data-d'); else E.creneau = b.getAttribute('data-c');
          garder();
          [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', x === b); });
          bande();
        });
      },
      ok: function () { return dateOk() && !!E.creneau; }
    };
  },

  recap: function () {
    return {
      html: '<h1>' + NOMS[E.formule] + '</h1>' + recapCommande('Total')
        + '<p class="note" style="text-align:left;margin:0">Abonnement renouvelé ' + (E.semaines > 1 ? 'toutes les ' + E.semaines + ' semaines' : 'chaque semaine') + ' au même montant, résiliable à tout moment.</p>'
        + '<label class="cgv"><input type="checkbox" id="cgv"' + (E.cgv ? ' checked' : '') + '><span>J’accepte les <a href="cgv.html" target="_blank" rel="noopener">conditions de vente</a>.</span></label>',
      monter: function (el) { el.querySelector('#cgv').addEventListener('change', function () { E.cgv = this.checked; garder(); bande(); }); },
      ok: function () { return E.cgv; }
    };
  },

  offre: function () {
    var plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    return {
      sansBande: true,
      html: '<h1>Made For Me</h1><p class="sous">Un programme créé pour toi par un expert de la nutrition, avec son suivi et des repas calibrés sur tes besoins.</p>'
        + '<div class="mfm"><img src="img/accueil/madeforme-clair.webp" alt="" width="904" height="648"><p class="px">12 € <small>par repas</small></p><ul>'
        + ['Ton expert compose ton programme, repas après repas', 'Il te suit et l’ajuste à tes résultats', 'Chaque repas est calibré sur ton objectif et tes entraînements'].map(function (t) { return '<li>' + plus + '<span>' + t + '</span></li>'; }).join('') + '</ul></div>'
        + '<div class="pile"><button type="button" class="noir" id="passer">Passer à Made For Me · ' + eur(total('madeforme')) + '</button><button type="button" class="clair" id="rester">Continuer ma commande · ' + eur(total('classique')) + '</button></div>'
        + '<p class="note">Paiement sécurisé par Stripe. Au même rythme : ' + pl(E.semaines, 'semaine') + ', ' + nb() + ' plats par semaine.</p>',
      monter: function (el) {
        el.querySelector('#rester').addEventListener('click', function () { payer(this); });
        el.querySelector('#passer').addEventListener('click', function () { E.formule = 'madeforme'; aller('expert'); });
      }
    };
  },

  expert: function () {
    return {
      html: '<h1>Ton expert</h1><p class="sous">Choisis qui te suit, ou laisse-nous te l’attribuer.</p><div class="exps" id="exps"></div>'
        + '<p class="note" style="margin-top:22px"><button type="button" id="classique" style="text-decoration:underline;text-underline-offset:4px;min-height:44px">Revenir à la formule Classique</button></p>',
      monter: function (el) {
        var h = el.querySelector('#exps');
        function peindre() {
          h.innerHTML = (EXPERTS || []).concat([{ id: '', nom: 'Attribuez-moi un expert', specialites: 'Selon ton objectif' }]).map(function (n) {
            return '<button type="button" class="exp" data-id="' + esc(n.id) + '" aria-pressed="' + (E.expert === String(n.id)) + '"><b>' + esc(n.nom) + '</b><span>' + esc([].concat(n.specialites || []).join(' · ')) + '</span></button>'; }).join('');
        }
        h.addEventListener('click', function (e) { var b = e.target.closest('.exp'); if (!b) return; E.expert = b.getAttribute('data-id'); garder(); peindre(); });
        el.querySelector('#classique').addEventListener('click', function () { E.formule = 'classique'; aller('recap'); });
        peindre();
        if (!EXPERTS && connecte()) Natty.sbFetch('nutritionnistes?actif=eq.true&select=id,nom,specialites&order=nom').then(function (l) { if (Array.isArray(l) && l.length) { EXPERTS = l; if (E.vue === 'expert') peindre(); } }).catch(function () {});
      },
      cta: function () { return 'Payer ' + eur(total()); },
      agir: function () { payer($('ok')); }
    };
  }
};

/* Le récap, avant de payer puis sur la page Merci. assets/commande-recap.js en
   reprend le dessin pour une commande relue plus tard. */
function recapCommande(tot) {
  return '<div class="file">' + pris().map(function (p) {
      return '<div class="fi"><span class="im"><img src="' + esc(p.photo) + '" alt=""><i>×' + E.plats[p.id] + '</i></span><span class="n">' + esc(p.nom) + '</span></div>'; }).join('') + '</div>'
    + '<dl class="rl"><div><dt>Adresse</dt><dd>' + esc(adresse()) + '</dd></div>'
    + '<div><dt>Livraison</dt><dd>' + esc(jourLong()) + '<br>' + esc(E.creneau) + '</dd></div>'
    + '<div><dt>Durée</dt><dd>' + pl(E.semaines, 'semaine') + ' · ' + nb() + ' plats par semaine</dd></div>'
    + '<div class="tot"><dt>' + tot + '</dt><dd>' + eur(total()) + '</dd></div></dl>';
}

/* Le profil : validé en tête par un membre, donné à la fin par un invité —
   avec son email — juste avant de payer. Les macros s'affichent en direct. */
function ficheProfil(invite) {
  var S = P.etat(), B = [['perdre', 'Perdre du poids'], ['prendre', 'Prendre du muscle'], ['perf', 'Performance'], ['forme', 'Être en forme']];
  var X = { prenom: S.prenom || '', age: S.age, taille: S.taille, poids: S.poids, sexe: S.sexe, but: S.but, vise: S.poidsCible, email: E.email };
  function champ(k, l, u, plein) { return '<label class="' + (plein ? 'plein' : '') + '"><span class="l">' + l + '</span><span class="in"><input data-k="' + k + '" ' + (u ? 'inputmode="decimal"' : 'autocomplete="given-name" maxlength="30"') + ' value="' + esc(u ? (X[k] ? v1(X[k]) : '') : X[k]) + '">' + (u ? '<em>' + u + '</em>' : '') + '</span></label>'; }
  var CHAMP_MAIL = '<label class="plein"><span class="l">Email</span><span class="in"><input data-k="email" type="email" inputmode="email" autocomplete="email" maxlength="120" value="' + esc(X.email) + '"></span></label>';
  function boutons(k, l, o) { return '<fieldset class="plein"><legend>' + l + '</legend><div class="opts" data-g="' + k + '">' + o.map(function (x) { return '<button type="button" class="opt" data-v="' + x[0] + '" aria-pressed="' + (X[k] === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></fieldset>'; }
  function dePoids() { return X.but === 'perdre' || X.but === 'prendre'; }
  function erreur() {
    if (!X.prenom.trim()) return 'Il manque ton prénom.';
    if (invite && !MAIL.test(X.email.trim())) return 'Vérifie ton email : c’est lui qui te fera retrouver ta commande.';
    return erreurCorps();
  }
  function erreurCorps() {
    if (!(X.age >= 14 && X.age <= 100)) return 'Vérifie ton âge.';
    if (!(X.taille >= 120 && X.taille <= 230)) return 'Vérifie ta taille, en centimètres.';
    if (!(X.poids >= 35 && X.poids <= 250)) return 'Vérifie ton poids.';
    if (!X.sexe) return 'Indique ton sexe : il change le calcul de tes besoins.';
    if (!X.but) return 'Choisis ton objectif.';
    if (dePoids() && !(X.vise >= 35 && X.vise <= 250)) return 'Indique ton poids visé.';
    if (X.but === 'perdre' && X.vise >= X.poids) return 'Pour perdre du poids, vise moins que ton poids actuel.';
    if (X.but === 'prendre' && X.vise <= X.poids) return 'Pour prendre du muscle, vise plus que ton poids actuel.';
    return '';
  }
  function ranger() {
    if (X.prenom.trim()) S.prenom = X.prenom.trim();
    S.age = Math.round(X.age); S.taille = Math.round(X.taille); S.poids = X.poids; S.sexe = X.sexe;
    poserBut(X.but, dePoids() ? X.vise : null);
  }
  /* Les macros d'un plat, dès que le profil suffit à les calculer. */
  function macros(el) {
    var m = el.querySelector('#macros'); if (erreurCorps()) { m.innerHTML = ''; return; }
    ranger();
    var b = P.besoins().plat;
    m.innerHTML = '<div class="dosage"><p>Chaque plat dosé pour toi</p><div><b>' + b.k + '</b><span>kcal</span></div><div><b>' + b.p + ' g</b><span>protéines</span></div><div><b>' + b.g + ' g</b><span>glucides</span></div><div><b>' + b.l + ' g</b><span>lipides</span></div></div>';
  }
  return {
    html: (invite ? '<h1>On dose tes plats</h1><p class="sous">Tes informations calculent tes macros, ton email te fait retrouver ta commande.</p>' : '<h1>C’est toujours toi ?</h1><p class="sous">Vérifie tes informations : tes plats sont dosés dessus.</p>') + '<div class="ch">'
      + champ('prenom', 'Prénom', '', 1) + (invite ? CHAMP_MAIL : '') + champ('age', 'Âge', 'ans') + champ('taille', 'Taille', 'cm') + champ('poids', 'Poids actuel', 'kg')
      + '<div id="bv">' + champ('vise', 'Poids visé', 'kg') + '</div>' + boutons('but', 'Objectif', B)
      + (S.sexe && !invite ? '' : boutons('sexe', 'Tu es', [['homme', 'Homme'], ['femme', 'Femme'], ['autre', 'Je préfère ne pas le dire']])) + '</div><div id="macros" aria-live="polite"></div><p class="err" id="err" role="alert"></p>'
      + (invite ? '<p class="note">Elles servent à préparer et suivre ta commande. <a href="confidentialite.html" target="_blank" rel="noopener">Confidentialité</a></p>' : ''),
    monter: function (el) {
      function voir() { el.querySelector('#bv').hidden = !dePoids(); macros(el); bande(); }
      el.querySelectorAll('input[data-k]').forEach(function (i) {
        i.addEventListener('input', function () { var k = i.getAttribute('data-k'); X[k] = k === 'prenom' || k === 'email' ? i.value : nombre(i.value); el.querySelector('#err').textContent = ''; macros(el); });
      });
      el.querySelectorAll('[data-g]').forEach(function (g) {
        g.addEventListener('click', function (e) {
          var b = e.target.closest('.opt'); if (!b) return;
          X[g.getAttribute('data-g')] = b.getAttribute('data-v');
          g.querySelectorAll('.opt').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
          el.querySelector('#err').textContent = ''; voir();
        });
      });
      voir();
    },
    msg: function () { return '<strong>' + eur(nb() * prix()) + ' <small>par semaine</small></strong>' + pl(nb(), 'plat'); },
    cta: function () { return invite ? 'Continuer' : 'Valider'; },
    agir: function () {
      var m = erreur(); if (m) { $('err').textContent = m; $('err').scrollIntoView({ block: 'center' }); return; }
      ranger();
      if (invite) { E.email = X.email.trim().toLowerCase(); garder(); }
      if (window.NattyPrepaEnvoyer) window.NattyPrepaEnvoyer();
      avancer();
    }
  };
}

/* L'objectif, dans la forme du questionnaire. */
function poserBut(but, vise) {
  var S = P.etat(), b = P.BUTS.filter(function (x) { return x.id === but; })[0];
  if (S.but !== but || !S.objectif) { S.objectif = b.obj || 'perf'; S.competition = but === 'perf' ? S.competition : ''; }
  S.but = but; if (vise) S.poidsCible = Math.round(vise * 10) / 10; else if (!P.objPoids()) S.poidsCible = null;
  P.majDuree(); P.garder();
}

/* ── Le graphique : la trajectoire, et ce que couvre la durée choisie ── */
function graphique() {
  var S = P.etat(); if (!S.but) return '';
  var kg = P.objPoids() && S.poidsCible ? S.poidsCible - S.poids : 0;
  P.majDuree();
  var N = S.duree, n = E.semaines, W = 560, H = 190, x0 = 10, x1 = W - 14, haut = 34, bas = H - 34;
  /* La progression ralentit vers la fin, à la hausse comme à la baisse. */
  function f(t) { t = Math.min(1, t); return 1 - Math.pow(1 - t, 1.6); }
  function X(s) { return x0 + (x1 - x0) * Math.min(1, s / N); }
  function Y(s) { var p = f(s / N); return kg < 0 ? haut + (bas - haut) * p : bas - (bas - haut) * p; }
  function trace(fin) { var d = '', k = 40; for (var i = 0; i <= k; i++) { var s = fin * i / k; d += (i ? 'L' : 'M') + X(s).toFixed(1) + ' ' + Y(s).toFixed(1); } return d; }
  var fin = Math.min(n, N), px = X(fin), py = Y(fin), presque = fin >= N;
  var ici = kg ? '≈ ' + v1(S.poids + kg * f(fin / N)) + ' kg' : pl(n, 'semaine');
  var tx = Math.max(38, Math.min(W - 46, px)), ty = py - 16;
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (kg ? 'De ' + v1(S.poids) + ' à ' + v1(S.poidsCible) + ' kg en environ ' + N + ' semaines' : 'Progression sur ' + N + ' semaines') + '">'
    + '<path d="' + trace(fin) + 'L' + px.toFixed(1) + ' ' + (H - 24) + 'L' + x0 + ' ' + (H - 24) + 'Z" fill="rgba(190,142,44,.16)"/>'
    + '<path d="' + trace(N) + '" fill="none" stroke="var(--gris-2)" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>'
    + '<path d="' + trace(fin) + '" fill="none" stroke="var(--encre)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<circle cx="' + x1 + '" cy="' + Y(N) + '" r="6" fill="var(--sable)" stroke="var(--or)" stroke-width="3"/>'
    + '<circle cx="' + px + '" cy="' + py + '" r="8" fill="var(--encre)" stroke="var(--sable)" stroke-width="3"/>'
    + '<text class="f" x="' + tx + '" y="' + ty + '" text-anchor="middle">' + ici + '</text>'
    + (kg && !presque && x1 - px > 110 ? '<text x="' + W + '" y="' + (Y(N) - 16) + '" text-anchor="end">' + v1(S.poidsCible) + ' kg</text>' : '')
    + '<text x="0" y="' + (H - 4) + '">Aujourd’hui</text><text x="' + W + '" y="' + (H - 4) + '" text-anchor="end">' + N + ' semaines</text></svg>';
  return '<div class="graph">' + svg + '</div><p class="atteint">' + (kg ? 'Ton objectif sera atteint en environ ' + N + ' semaines' : 'Compte environ ' + N + ' semaines pour une préparation complète') + '</p><p class="note">Estimation à un rythme tenable, sans valeur médicale.</p>';
}

/* ── Le paiement ────────────────────────────────────────────────
   Stripe ne s'affiche pas dans un cadre : c'est la page entière qui part. */
async function payer(btn) {
  if (payer.ici) return;
  if (!connecte() && !MAIL.test(E.email)) return aller('infos');
  payer.ici = true;
  var txt = btn.textContent; btn.disabled = true; btn.textContent = 'Redirection…';
  var S = P.etat(), profil = Natty.profil() || {}, uid = connecte() ? (profil.sub || Natty.USER_ID || '') : '';
  try {
    if (uid) {
      if (E.formule === 'madeforme' && E.expert) S.nutritionniste = E.expert;
      P.garder(); if (window.NattyPrepaEnvoyer) await Promise.race([window.NattyPrepaEnvoyer(), new Promise(function (r) { setTimeout(r, 4000); })]);
    }
  } catch (e) { /* le paiement n'en dépend pas */ }
  var d = new Date(E.date + 'T12:00:00');
  try {
    var r = await fetch(Natty.API + '/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      mode: 'abonnement', repas: nb(), quantite: nb(), semaines: E.semaines, formule: E.formule,
      plats: Object.keys(E.plats).map(function (id) { return { id: id, n: E.plats[id] }; }),
      jourLivraison: d.toLocaleDateString('fr-FR', { weekday: 'long' }), dateLivraison: E.date, creneau: E.creneau, adresse: adresse(),
      userId: uid, invite: !uid, email: uid ? '' : E.email, plateforme: 'web', depuis: 'parcours', retour: RETOUR
    }) });
    var j = await r.json();
    if (!j.url) throw new Error(j.error || 'Paiement indisponible');
    try { localStorage.setItem(CLE_PAIE, JSON.stringify({ id: j.id || '', invite: !uid, email: uid ? '' : E.email })); } catch (e) {}
    btn.outerHTML = '<a class="noir" target="_top" href="' + esc(j.url) + '">Ouvrir le paiement</a>';
    try { (CADRE ? window.top : window).location.href = j.url; } catch (e) { /* le lien ci-dessus prend le relais */ }
  } catch (e) { toast(e.message || 'Erreur réseau'); btn.disabled = false; btn.textContent = txt; }
  payer.ici = false;
}

/* ── Le retour de Stripe ────────────────────────────────────── */
function paiement(v) {
  try {
    if (v === null) localStorage.removeItem(CLE_PAIE); else if (v) localStorage.setItem(CLE_PAIE, JSON.stringify(v));
    return JSON.parse(localStorage.getItem(CLE_PAIE) || '{}') || {};
  } catch (e) { return {}; }
}
/* Sans compte : ses informations (besoins, allergies) rejoignent la commande
   une fois payée, jamais avant. On garde de quoi réessayer tant que le serveur
   ne les a pas : c'est tout ce que l'équipe saura de ce client. */
async function envoyerInvite() {
  var p = paiement(), S = P.etat(), c = p.invite && p.paye && p.id && S.sexe && window.NattyPrepaColonnes ? window.NattyPrepaColonnes(S) : null;
  if (!c) return;
  for (var k = 0; k < 3; k++) {
    try {
      var r = await fetch(Natty.API + '/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'invite_profil', session: p.id, profil: c }) });
      if (r.ok) return paiement(null);
    } catch (e) {}
    await new Promise(function (f) { setTimeout(f, 2500); });
  }
}
function merci() {
  var p = paiement(), S = P.etat(), recap = nb() && E.date && E.rue ? recapCommande('Total payé') : '';
  try { sessionStorage.removeItem(CLE); sessionStorage.removeItem('natty_rattache'); } catch (e) {}
  if (p.invite) { p.paye = 1; paiement(p); envoyerInvite(); } else paiement(null);
  $('haut').hidden = true; $('bande').hidden = true; E.plats = {};
  var tete = '<section class="etroit" style="text-align:center;padding-top:6vh"><h1>Merci, c’est commandé</h1>', pied = '<p class="note">Une question, une modification, une résiliation : <a href="mailto:contact@natty-nutrition.com">contact@natty-nutrition.com</a></p></section>';
  if (connecte() || !p.email) {
    $('vue').innerHTML = tete + '<p class="sous">Tu reçois un email avec le détail et le lien pour confirmer ou modifier ta livraison.</p>' + recap + '<div class="pile">'
      + (connecte() ? '<a class="noir" href="mes-commandes.html?nouvelle=1&type=abonnement">Voir mes commandes</a>' : '<a class="noir" href="login.html?inscription=1&suite=mes-commandes.html">Créer un compte</a>') + '</div>' + pied;
    return;
  }
  /* Le compte se crée ici, avec l'email de la commande : elle y est rattachée à
     la première connexion (action invite_rattacher, api/checkout.js). */
  $('vue').innerHTML = tete + '<p class="sous">Dernière étape : crée ton compte pour retrouver ta commande, tes macros et ton suivi.</p><form id="fc" class="ch" style="text-align:left">'
    + '<label class="plein"><span class="l">Email</span><span class="in"><input id="cm" type="email" autocomplete="username" readonly value="' + esc(p.email) + '"></span></label>'
    + '<label class="plein"><span class="l">Choisis un mot de passe</span><span class="in"><input id="cp" type="password" autocomplete="new-password" minlength="8" placeholder="8 caractères minimum"></span></label></form>'
    + '<p class="err" id="err" role="alert"></p><div class="pile"><button type="submit" form="fc" class="noir" id="cc">Créer mon compte</button><a class="clair" href="login.html?suite=mes-commandes.html' + (RETOUR ? '&retour=' + encodeURIComponent(RETOUR) : '') + '">J’ai déjà un compte</a></div>' + (recap ? '<h2 class="h2">Ta commande</h2>' + recap : '') + pied;
  $('fc').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var mdp = $('cp').value, b = $('cc'); $('err').textContent = '';
    if (mdp.length < 8) { $('err').textContent = 'Il faut au moins 8 caractères.'; return; }
    b.disabled = true; b.textContent = 'Création…';
    try {
      var r = await fetch(Natty.SB_URL + '/auth/v1/signup?redirect_to=' + encodeURIComponent('https://natty-suivi.vercel.app/login.html?oauth=1&suite=mes-commandes.html'), {
        method: 'POST', headers: { apikey: Natty.SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: p.email, password: mdp, data: { prenom: S.prenom || '' } })
      });
      var d = await r.json();
      if (!r.ok) throw new Error(r.status === 429 ? 'Trop d’essais, réessaie dans quelques minutes.' : d.msg || 'Création impossible, réessaie.');
      if (d.access_token) { Natty.ouvrirSession(d); location.href = 'mes-commandes.html?nouvelle=1&type=abonnement'; return; }
      /* Supabase ne dit pas qu'un compte existe : il rend une identité vide. */
      if (Array.isArray(d.identities) && !d.identities.length) throw new Error('Tu as déjà un compte avec cet email : connecte-toi, ta commande t’y attend.');
      $('vue').innerHTML = tete.replace('Merci, c’est commandé', 'Vérifie tes emails') + '<p class="sous">On t’a écrit à <b>' + esc(p.email) + '</b>. Ouvre le lien pour activer ton compte : ta commande y sera.</p>' + pied;
      window.scrollTo(0, 0);
    } catch (e) { $('err').textContent = e.message || 'Erreur réseau'; b.disabled = false; b.textContent = 'Créer mon compte'; }
  });
}

/* ── Démarrage ──────────────────────────────────────────────── */
(async function () {
  if (CADRE) try { window.parent.postMessage('natty:commande', '*'); } catch (e) {}
  try { var s = JSON.parse(sessionStorage.getItem(CLE) || 'null'); if (s) E = Object.assign(E, s); } catch (e) {}
  /* Un plat retiré du catalogue ne reste pas dans une sélection gardée. */
  Object.keys(E.plats).forEach(function (id) { if (!PLATS.some(function (p) { return p.id === id; })) delete E.plats[id]; });
  if (RETOUR) $('lienAccueil').href = RETOUR.replace(/commander\/?$/, '');
  try { await Promise.race([window.NattyPrepaPret, new Promise(function (r) { setTimeout(r, 2500); })]); } catch (e) {}
  var statut = Q.get('statut'), dep = Q.get('depart');
  if (dep) E.formule = Q.get('formule') === 'madeforme' ? 'madeforme' : 'classique';
  if (SEMAINES.indexOf(+Q.get('semaines')) >= 0) E.semaines = +Q.get('semaines');
  if (location.search) try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (statut === 'ok') return merci();
  envoyerInvite();
  if (statut === 'annule') toast('Paiement annulé, ta commande est gardée');
  aller(permise(dep ? 'plats' : Q.get('etape') || E.vue));
})();
})();
