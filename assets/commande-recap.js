/* assets/commande-recap.js — le récap d'une commande, le MÊME dessin que celui
   d'avant le paiement (VUES.recap, assets/parcours.js) : les plats en photo,
   puis adresse, livraison, durée et total. Partagé par commande.html et
   suivre.html ; après data/plats.js, qui donne les photos.
   Il reçoit la commande telle que la rend `vue()` d'api/_commande.js. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var PLATS = (window.NATTY_CATALOGUE && window.NATTY_CATALOGUE.plats) || [];
  function plat(x) { return PLATS.find(function (p) { return p.id === x.id; }) || PLATS.find(function (p) { return norm(p.nom) === norm(x.nom); }) || null; }
  function jour(ymd) { return ymd ? new Date(ymd + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''; }
  var eur = function (n) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €'; };
  var A_FAIRE = '<span style="color:var(--rouge,#B3261E)">à renseigner</span>';
  var ETAPES = ['Reçue', 'Validée', 'En cuisine', 'En livraison', 'Livrée'];

  function fini(l) { return ['livre', 'annule'].indexOf(l.statut) >= 0; }
  function prochaine(V) { return V.livraisons.find(function (l) { return !fini(l); }) || V.livraisons[V.livraisons.length - 1]; }
  /* Où en est la prochaine livraison : les mêmes étapes que mes-commandes.html. */
  function suivi(V) {
    if (V.annulee) return '<p class="nrc-ann">Commande annulée</p>';
    var r = { livre: 4, en_livraison: 3, en_production: 2 }[prochaine(V).statut] || (V.statut === 'confirmee' ? 1 : 0);
    return '<div class="nrc-suivi" role="img" aria-label="Avancement : ' + ETAPES[r] + '">' + ETAPES.map(function (e, i) {
      return (i ? '<div class="tr' + (i <= r ? ' fait' : '') + '"></div>' : '') + '<div class="et ' + (i <= r ? 'fait' : '') + (i === r ? ' ici' : '') + '"><i>' + (i <= r ? '✓' : i + 1) + '</i>' + e + '</div>';
    }).join('') + '</div>';
  }
  function file(l) {
    if (!l.contenu.length) return '<p class="nrc-vide">' + esc(l.nb_repas) + ' repas, choisis par votre nutritionniste</p>';
    return '<div class="nrc-file">' + l.contenu.map(function (x) {
      var p = plat(x);
      return '<div class="fi"><span class="im">' + (p && p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '') + '<i>×' + esc(x.n) + '</i></span><span class="n">' + esc(p ? p.nom : x.nom) + '</span></div>';
    }).join('') + '</div>';
  }
  function html(V) {
    var L = V.livraison, C = V.commande, ligne = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    var P = prochaine(V), plusieurs = V.livraisons.length > 1;
    /* Les semaines qui se ressemblent ne se répètent pas. */
    var cle = function (l) { return JSON.stringify(l.contenu); };
    var pareil = V.livraisons.every(function (l) { return cle(l) === cle(V.livraisons[0]); });
    return '<div class="nrc">' + suivi(V)
      + (pareil ? file(P) : V.livraisons.map(function (l, i) { return '<p class="nrc-sem">Semaine ' + (i + 1) + (l.date ? ' · ' + esc(jour(l.date)) : '') + '</p>' + file(l); }).join(''))
      + '<dl class="nrc-rl">'
      + (C.reference ? ligne('Référence', esc(C.reference)) : '')
      + ligne('Adresse', L.adresse ? esc(L.adresse) + (L.instructions ? '<br>' + esc(L.instructions) : '') : A_FAIRE)
      + (L.tel ? ligne('Téléphone', esc(L.tel)) : '')
      + ligne(plusieurs ? 'Prochaine livraison' : 'Livraison', (P.date || L.date ? esc(jour(P.date || L.date)) : A_FAIRE) + '<br>' + (P.creneau || L.creneau ? esc(P.creneau || L.creneau) : 'créneau ' + A_FAIRE))
      + ligne('Durée', V.livraisons.length + (plusieurs ? ' semaines' : ' semaine') + ' · ' + esc(C.nb_repas) + ' plats par semaine')
      + (C.code ? ligne('Code à donner au livreur', '<b>' + esc(C.code) + '</b>') : '')
      + (C.montant ? '<div class="tot"><dt>Total payé</dt><dd>' + eur(C.montant / 100) + '</dd></div>' : '')
      + '</dl></div>';
  }

  var CSS = '.nrc{color:var(--encre);text-align:left}'
    + '.nrc-suivi{display:flex;align-items:flex-start;margin:26px 0 6px}.nrc-suivi .et{flex:none;width:60px;text-align:center;font-size:.7rem;line-height:1.25;color:var(--t3)}'
    + '.nrc-suivi .et i{display:grid;place-items:center;width:28px;height:28px;margin:0 auto 6px;border-radius:50%;font-style:normal;font-size:.75rem;font-weight:700;border:2px solid var(--filet)}'
    + '.nrc-suivi .fait i{background:var(--encre);border-color:var(--encre);color:var(--sur-encre)}.nrc-suivi .ici{color:var(--encre);font-weight:600}'
    + '.nrc-suivi .tr{flex:1;height:2px;margin:13px -14px 0;background:var(--filet)}.nrc-suivi .tr.fait{background:var(--encre)}'
    + '.nrc-sem{margin:26px 0 0;font-weight:600}.nrc-sem::first-letter{text-transform:uppercase}.nrc-vide,.nrc-ann{margin:26px 0;padding:18px 20px;border-radius:18px;background:var(--plage)}.nrc-ann{color:var(--rouge,#B3261E);font-weight:600}'
    + '.nrc-file{ display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; margin: 22px -16px 0; padding: 12px 16px 10px; scrollbar-width: none; }.nrc-file::-webkit-scrollbar{ display: none; }.nrc-file::before, .nrc-file::after{ content: \'\'; margin: auto; }.nrc .fi{ flex: none; width: 132px; scroll-snap-align: start; text-align: center; }.nrc .fi .im{ position: relative; display: block; aspect-ratio: 1; border-radius: 24px; background: var(--photo); }.nrc .fi img{ width: 100%; height: 100%; object-fit: cover; border-radius: 24px; mix-blend-mode: multiply; }.nrc .fi i{ position: absolute; right: -6px; top: -6px; min-width: 34px; height: 34px; border-radius: 999px; padding: 0 8px; background: var(--encre); color: var(--sur-encre); font-style: normal; font-weight: 700; display: grid; place-items: center; box-shadow: 0 0 0 3px var(--fond); }.nrc .fi span.n{ display: block; margin-top: 10px; font-size: .82rem; line-height: 1.25; }.nrc-rl{ margin: 26px 0 0; }.nrc-rl > div{ display: flex; justify-content: space-between; gap: 24px; padding: 16px 0; border-bottom: 1px solid var(--filet); }.nrc-rl dt{ color: var(--t2); flex: none; }.nrc-rl dd{ margin: 0; text-align: right; font-weight: 500; }.nrc-rl .tot{ border: 0; align-items: baseline; }.nrc-rl .tot dt{ color: var(--encre); font-weight: 700; }.nrc-rl .tot dd{ font-family: Archivo,"Arial Black",sans-serif; font-stretch: 125%; font-weight: 800; letter-spacing: -.05em; font-size: clamp(2.2rem, 8vw, 3.2rem); line-height: 1; }';
  var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  window.NattyRecap = { html: html, jour: jour };
})();
