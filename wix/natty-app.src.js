/* ═══════════════════════════════════════════════════════════════
   Natty — <natty-app>, l'application DANS une page du site Wix

   ⚠️ CE FICHIER EST UN MODÈLE. Le fichier publié est produit par
       node scripts/build-wix.mjs
   qui y injecte la feuille css/natty.css et le menu de nouveau.html.

   POURQUOI. « Mon suivi », « Commander », l'inscription et les conditions
   vivent sur Vercel (l'app). Y envoyer le visiteur, c'était changer de
   site au milieu du parcours : autre adresse, autre menu, plus de retour.
   Ce composant garde le menu du site en haut et pose la page de l'app en
   dessous, en pleine hauteur. Le visiteur ne quitte jamais natty-nutrition.com.

   ATTRIBUTS
     page      la page de l'app à afficher ; sans attribut, elle se déduit de
               l'adresse de la page Wix (/suivi, /commander, /cgv…). Sinon :
               menu.html (défaut, le suivi),
               offre.html, login.html, mes-commandes.html, cgv.html, cgu.html,
               confidentialite.html
     base      racine de l'app, défaut https://natty-suivi.vercel.app/
     lien-*    adresses des pages Wix du menu (voir scripts/wix-composants.mjs)

   CE QUI PASSE DE LA PAGE WIX À L'APP
   · la requête de l'adresse (/suivi?inscription=1&motif=quantites) : un lien
     du site qui veut l'onglet Inscription l'obtient ;
   · ?retour=<cette page> : login.html s'en sert pour Google et Apple, qui
     refusent de s'afficher dans un cadre. La page entière part chez le
     fournisseur et revient ICI avec les jetons dans le fragment ;
   · ces jetons, rendus au cadre (login.html?oauth=1#…) puis effacés de la
     barre d'adresse : la session s'ouvre dans le stockage du cadre, celui
     que l'app relira à chaque visite.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var BALISE = 'natty-app';
  if (customElements.get(BALISE)) return;

  var CSS = /*__CSS__*/ "";
  var MENU = /*__MENU__*/ "";
  var DEFAUTS = /*__DEFAUTS__*/ {};
  var ATTRIBUTS = /*__ATTRIBUTS__*/ [];
  var POLICES = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..700&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400&family=Archivo:wdth,wght@100,900;125,400;125,700;125,800;125,900&display=swap';
  var PAGES = ['menu.html', 'suivi.html', 'parcours.html', 'offre.html', 'login.html', 'mes-commandes.html', 'suivre.html', 'cgv.html', 'cgu.html', 'confidentialite.html'];
  /* La page de l'app se déduit de l'adresse de la page Wix : les attributs
     saisis dans l'éditeur Wix ne sont pas fiables (le « Nom du tag » ne
     tenait pas), l'adresse, elle, est celle qu'on choisit en créant la page. */
  var PAR_ADRESSE = {
    /* « Mon suivi » SUR LE SITE = le récap et l'avancement de ses commandes
       (mes-commandes.html), pas l'application entière : le site n'est pas
       l'app (demande de Pablo, 23/11/2026). */
    'suivi': 'mes-commandes.html', 'mon-suivi': 'mes-commandes.html', 'commander': 'parcours.html',
    'inscription': 'login.html', 'connexion': 'login.html', 'mes-commandes': 'mes-commandes.html',
    'cgv': 'cgv.html', 'cgu': 'cgu.html', 'confidentialite': 'confidentialite.html'
  };

  var CSS_APP = `
:host{ display: block; }
.n-page{ min-height: 0; }
.n-page .nav{ position: relative; top: 0; }
.cadre{
  display: block; width: 100%; border: 0; background: var(--bg);
  height: calc(100vh - var(--hauteur-menu, 70px));
  height: calc(100dvh - var(--hauteur-menu, 70px));
  min-height: 560px;
}
`;

  function chargerPolices() {
    try {
      if (document.querySelector('link[data-natty-polices]')) return;
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = POLICES;
      l.setAttribute('data-natty-polices', '');
      document.head.appendChild(l);
    } catch (e) { /* la pile de secours suffit */ }
  }

  class NattyApp extends HTMLElement {
    static get observedAttributes() { return ATTRIBUTS.concat(['page']); }
    attr(nom) { return this.getAttribute(nom) || DEFAUTS[nom]; }

    /* L'adresse de la page de l'app, avec ce que la page Wix lui transmet. */
    adresseCadre() {
      var base = this.attr('base');
      var dernier = location.pathname.replace(/\/+$/, '').split('/').pop();
      var page = this.getAttribute('page') || PAR_ADRESSE[dernier] || 'mes-commandes.html';
      if (PAGES.indexOf(page.split('?')[0]) < 0) page = 'mes-commandes.html';
      var q = new URLSearchParams(page.split('?')[1] || '');
      new URLSearchParams(location.search).forEach(function (v, k) { q.set(k, v); });
      // Venir d'un lien « Créer mon compte » : l'onglet Inscription, pas l'accueil de l'app.
      if (q.get('inscription') === '1' || q.get('motif')) page = 'login.html';
      /* ⚠️ Wix sert une page VIDE dès que l'adresse porte une requête (`?…`,
         relevé le 23/11/2026) : ce que le site doit transmettre passe donc par
         le FRAGMENT. `#commandes` (« Me connecter » du menu) ouvre
         mes-commandes.html ; `#statut=ok|annule` est le retour de Stripe. */
      var h = location.hash.replace(/^#/, '');
      if (h && !/(^|&)(access_token|error)=/.test(h)) {
        // `#commandes`, `#suivi`, `#suivi?inscription=1&motif=…`, `#statut=ok`
        var nom = h.indexOf('=') < 0 || h.indexOf('?') >= 0 ? h.split('?')[0] : '';
        var params = nom ? (h.split('?')[1] || '') : h;
        if (nom === 'commandes') page = 'mes-commandes.html';
        if (nom === 'suivi') page = 'mes-commandes.html';
        if (nom === 'suivre') page = 'suivre.html';
        new URLSearchParams(params).forEach(function (v, k) {
          if ((k === 'statut' && /^(ok|annule)$/.test(v)) || ((k === 'inscription' || k === 'motif') && /^[\w-]{1,30}$/.test(v))) q.set(k, v);
        });
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
      }
      // Un lien « Créer mon compte » arrivé par le fragment : l'onglet Inscription.
      if (q.get('inscription') === '1' || q.get('motif')) page = 'login.html';
      if (q.get('vue') === 'commandes') { page = 'mes-commandes.html'; q.delete('vue'); }
      q.set('retour', location.origin + location.pathname);
      q.set('theme', this.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

      // Retour de Google ou d'Apple : les jetons sont dans NOTRE fragment.
      var fragment = '';
      if (/(^|[#&])(access_token|error)=/.test(location.hash)) {
        page = 'login.html';
        q.set('oauth', '1');
        fragment = location.hash;
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      }
      var qs = q.toString();
      return base + page.split('?')[0] + (qs ? '?' + qs : '') + fragment;
    }

    connectedCallback() {
      if (this.shadowRoot) return;
      chargerPolices();
      var self = this, racine = this.attachShadow({ mode: 'open' });
      var menu = MENU.replace(/@@([a-z-]+)@@/g, function (m, k) { return self.attr(k) || ''; });
      racine.innerHTML = '<style>' + CSS + CSS_APP + '</style>'
        + '<div class="n-page">' + menu
        + '<iframe class="cadre" title="Natty" allow="camera; microphone; clipboard-write; payment; geolocation; fullscreen"></iframe>'
        + '</div>';
      this.theme(racine);
      racine.querySelector('.cadre').src = this.adresseCadre();
      /* Un lien du menu vers CETTE page (/commander#suivre) ne la recharge pas :
         c'est le cadre qu'on change. */
      window.addEventListener('hashchange', function () {
        if (/^#(commandes|suivi|suivre)$/.test(location.hash)) racine.querySelector('.cadre').src = self.adresseCadre();
      });

      // Le cadre prend toute la hauteur qui reste sous le menu.
      var nav = racine.querySelector('.nav');
      function mesurer() { if (nav) self.style.setProperty('--hauteur-menu', nav.offsetHeight + 'px'); }
      mesurer();
      if (window.ResizeObserver && nav) new ResizeObserver(mesurer).observe(nav);

      /* « Me connecter » → « Mon profil » : même indice que l'accueil
         (#natty-connecte, posé par les pages du compte). */
      try {
        var lc = racine.getElementById('lienCompte');
        if (lc && localStorage.getItem('natty-connecte')) lc.textContent = 'Mon profil';
      } catch (e) {}
    }

    /* Jour / nuit : même mémoire et même règle que l'accueil (nouveau.html). */
    theme(racine) {
      var self = this, m = null, b = racine.getElementById('themeBtn'), page = document.documentElement;
      try { m = matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
      function choix() { try { var v = localStorage.getItem('natty-theme'); return v === 'dark' || v === 'light' ? v : ''; } catch (e) { return ''; } }
      function systeme() { return m && m.matches ? 'dark' : 'light'; }
      function poser(t) {
        self.setAttribute('data-theme', t);
        page.setAttribute('data-natty-theme', t);
        if (b) b.setAttribute('aria-label', t === 'dark' ? 'Passer en mode jour' : 'Passer en mode nuit');
        try { racine.querySelector('.cadre').contentWindow.postMessage({ nattyTheme: t }, '*'); } catch (e) {}
      }
      var st = document.createElement('style');
      st.textContent = 'html[data-natty-theme="dark"],html[data-natty-theme="dark"] body,html[data-natty-theme="dark"] .wixui-page,html[data-natty-theme="dark"] [id^="bgLayers_"] div{background-color:#050506!important}';
      document.head.appendChild(st);
      poser(choix() || systeme());
      if (b) b.addEventListener('click', function () {
        var t = self.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('natty-theme', t); } catch (e) {}
        poser(t);
      });
      if (m && m.addEventListener) m.addEventListener('change', function () { if (!choix()) poser(systeme()); });
    }
  }
  customElements.define(BALISE, NattyApp);
  /* Wix Studio ne garde pas toujours le « Nom du tag » saisi dans l'éditeur
     (constaté le 12/10/2026 : le site publié rendait <wix-default-custom-element>
     alors que l'éditeur affichait le bon nom). Le composant répond donc aussi
     à la balise par défaut de Wix : une page Wix ne charge qu'UN script de
     composant, il n'y a pas de conflit possible. */
  if (!customElements.get('wix-default-custom-element')) customElements.define('wix-default-custom-element', class extends NattyApp {});
})();
