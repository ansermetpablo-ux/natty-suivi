/* ═══════════════════════════════════════════════════════════════
   Natty — le menu du site, sur les pages du compte (05/12/2026)
   Mon profil, la commande Carte / Made For Me et le plan sont servis par
   Vercel, hors de Wix : ils n'avaient qu'un logo, donc aucun moyen de
   revenir au site, à « Mon profil » ou à « Commander ». Ce module pose en
   tête de page la barre noire de l'accueil (nav-noir de nouveau.html).

   · Classes préfixées `nms-` : ces pages ont chacune leur feuille, et des
     noms courts (.nav, .btn, .wordmark) s'y mêleraient (CLAUDE.md §7).
   · La barre DÉFILE avec la page (pas sticky) : carte.html et plan.html
     ont déjà leur propre barre collée en haut, deux barres collées à
     top:0 se recouvriraient.
   · Rien n'est posé dans un cadre : dans Wix, <natty-app> affiche déjà le
     menu du site au-dessus de la page.
   · Les liens vers le site portent l'indice « connecté » (#natty-connecte),
     pour que le menu de Wix dise « Mon profil » lui aussi.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.self !== window.top) return;
  var SITE = 'https://www.natty-nutrition.com';

  function connecte() {
    try { return !!(window.Natty && Natty.estConnecte && Natty.estConnecte()); } catch (e) { return false; }
  }
  function prenom() {
    try { var S = JSON.parse(localStorage.getItem('natty_prepa_v1')) || {}; return String(S.prenom || '').trim().slice(0, 30); } catch (e) { return ''; }
  }
  function versSite(chemin) {
    var u = SITE + chemin;
    return connecte() ? u + '#natty-connecte=' + encodeURIComponent(prenom() || 'moi') : u;
  }

  var CSS = ''
    + '.nms{position:relative;z-index:45;background:#000;border-bottom:1px solid rgba(255,255,255,.08);color:#fff;'
    + 'font-family:"Poppins",system-ui,-apple-system,sans-serif;padding-top:env(safe-area-inset-top,0px)}'
    + '.nms *{box-sizing:border-box}'
    + '.nms-in{display:flex;align-items:center;gap:14px;max-width:1200px;margin:0 auto;padding:0 clamp(16px,4vw,40px);min-height:64px}'
    + '.nms-mot{font-family:"Archivo","Poppins",sans-serif;font-stretch:125%;font-weight:800;letter-spacing:.3em;font-size:1.05rem;'
    + 'color:#fff;text-decoration:none;margin-right:auto}'
    + '.nms-liens{display:flex;gap:4px}'
    + '.nms-liens a{color:rgba(255,255,255,.62);text-decoration:none;font-size:.9rem;font-weight:500;padding:9px 13px;border-radius:999px;white-space:nowrap}'
    + '.nms-liens a:hover,.nms-liens a.on{color:#fff;background:rgba(255,255,255,.08)}'
    + '.nms-cta{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;padding:10px 18px;font-size:.88rem;font-weight:600;'
    + 'text-decoration:none;color:#101013;background:linear-gradient(180deg,#FBFBFC 0%,#E6E6E9 55%,#D6D6DA 100%);'
    + 'box-shadow:0 1px 0 rgba(255,255,255,.8) inset;white-space:nowrap}'
    + '@media (max-width:860px){'
    + '.nms-in{flex-wrap:wrap;row-gap:6px;gap:10px;min-height:0;padding-top:10px}'
    + '.nms-liens{order:3;width:100%;overflow-x:auto;scrollbar-width:none;margin:0 -6px;padding:0 0 8px}'
    + '.nms-liens::-webkit-scrollbar{display:none}'
    + '.nms-liens a{padding:6px 11px;font-size:.86rem}'
    + '.nms-mot{font-size:.95rem}.nms-cta{padding:9px 16px;font-size:.86rem}}';

  function poser() {
    if (document.getElementById('nms')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var ici = location.pathname.split('/').pop() || '';
    var surProfil = ici === 'compte.html';
    var h = document.createElement('header');
    h.className = 'nms'; h.id = 'nms';
    h.innerHTML = '<div class="nms-in">'
      + '<a class="nms-mot" data-site="/" href="' + SITE + '/">NATTY</a>'
      + '<nav class="nms-liens" aria-label="Menu du site">'
      + '<a data-site="/" href="' + SITE + '/">Accueil</a>'
      + '<a data-site="/entreprises" href="' + SITE + '/entreprises">Entreprises</a>'
      + '<a id="nmsCompte" href="compte.html"' + (surProfil ? ' class="on" aria-current="page"' : '') + '>Me connecter</a>'
      + '</nav>'
      + '<a class="nms-cta" href="parcours.html?depart=plats">Commander</a>'
      + '</div>';
    document.body.insertBefore(h, document.body.firstChild);
    majEtat();
  }
  /* La session peut n'être connue qu'après le chargement de core.js : on
     repeint libellé et liens à la fin de la page aussi. */
  function majEtat() {
    var h = document.getElementById('nms'); if (!h) return;
    var c = connecte();
    var a = document.getElementById('nmsCompte');
    if (a) a.textContent = c ? 'Mon profil' : 'Me connecter';
    h.querySelectorAll('[data-site]').forEach(function (l) { l.setAttribute('href', versSite(l.getAttribute('data-site'))); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poser); else poser();
  window.addEventListener('load', majEtat);
  window.NattyMenuSite = { maj: majEtat };
})();
