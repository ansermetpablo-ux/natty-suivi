/* ═══════════════════════════════════════════════════════════════
   Natty — LA liste des composants Wix, lue par build-wix.mjs (qui les
   fabrique) et par verifier-catalogue.mjs (qui vérifie qu'ils sont
   exactement ce que le générateur produit).

   Une seule liste pour les deux : si le générateur apprenait un
   composant que le vérificateur ignore, ce composant pourrait être
   retouché à la main sans que `npm test` le voie.

   Deux sortes de composants :
   · la CARTE, écrite à la main dans wix/natty-carte.src.js, où l'on
     injecte le catalogue ;
   · les PAGES, qui ne s'écrivent pas : build-wix.mjs transforme les
     pages HTML du site (nouveau.html, entreprises.html,
     mentions-legales.html) en composants. Le site HTML est la source,
     Wix n'en est que l'affichage.
   ═══════════════════════════════════════════════════════════════ */

export const CARTE = { balise: 'natty-carte', modele: 'wix/natty-carte.src.js', sortie: 'wix/natty-carte.js' };

/* L'APPLICATION DANS LE SITE (12/10/2026) : <natty-app> pose le menu du site
   v5 (repris de nouveau.html, pas recopié) et, dessous, une page de l'app
   Vercel en pleine hauteur. Mon suivi, Commander, l'inscription et les
   conditions s'ouvrent ainsi DANS une page Wix, sans changer de site. */
export const APP = { balise: 'natty-app', modele: 'wix/natty-app.src.js', sortie: 'wix/natty-app.js', menu: 'nouveau.html' };

export const PAGES = [
  { balise: 'natty-accueil',     page: 'nouveau.html',          sortie: 'wix/natty-accueil.js',     velo: 'wix/velo-accueil.js' },
  { balise: 'natty-entreprises', page: 'entreprises.html',      sortie: 'wix/natty-entreprises.js', velo: 'wix/velo-entreprises.js' },
  { balise: 'natty-mentions',    page: 'mentions-legales.html', sortie: 'wix/natty-mentions.js',    velo: 'wix/velo-mentions.js' },
];

/* Où mènent les liens d'une page à l'autre une fois dans Wix. Chaque
   composant accepte un attribut du même nom pour les changer depuis
   l'éditeur, sans reconstruire. */
export const LIENS = {
  'nouveau.html':          { attribut: 'lien-accueil',     defaut: '/' },
  'entreprises.html':      { attribut: 'lien-entreprises', defaut: '/entreprises' },
  'mentions-legales.html': { attribut: 'lien-mentions',    defaut: '/mentions-legales' },
  // L'application : chacune de ces pages Vercel a sa page Wix qui l'embarque.
  // ⚠️ « Mon suivi » passe par /commander#suivi : la page Wix /suivi s'affiche
  // vide (23/11/2026). Revenir à '/suivi' une fois republiée dans Wix.
  'https://natty-suivi.vercel.app/login.html':           { attribut: 'lien-suivi',    defaut: '/commander#suivi' },
  'https://natty-suivi.vercel.app/offre.html':           { attribut: 'lien-commande', defaut: '/commander' },
  // Le parcours de commande (30/12/2026), que la page /commander affiche.
  'https://natty-suivi.vercel.app/parcours.html':        { attribut: 'lien-commande', defaut: '/commander', exact: true },
  // « Me connecter » : connexion + toutes ses commandes (mes-commandes.html),
  // servie par la page Wix /commander avec #commandes — aucune page Wix à
  // créer. ⚠️ Un `#` et pas un `?` : Wix sert une page VIDE dès qu'une adresse
  // porte une requête. ⚠️ Pas /suivi : cette page Wix s'affiche vide (23/11/2026).
  'https://natty-suivi.vercel.app/mes-commandes.html':   { attribut: 'lien-commandes', defaut: '/commander#commandes' },
  // « Suivre ma commande » : par référence ou par email, sans compte.
  'https://natty-suivi.vercel.app/suivre.html':          { attribut: 'lien-suivre',   defaut: '/commander#suivre' },
  'https://natty-suivi.vercel.app/cgv.html':             { attribut: 'lien-cgv',      defaut: '/cgv' },
  'https://natty-suivi.vercel.app/cgu.html':             { attribut: 'lien-cgu',      defaut: '/cgu' },
  'https://natty-suivi.vercel.app/confidentialite.html': { attribut: 'lien-confidentialite', defaut: '/confidentialite' },
};

/* Ce que le vérificateur doit copier pour pouvoir tout reconstruire. */
export const SOURCES = ['scripts', 'api', 'wix', 'css', 'package.json', ...PAGES.map(p => p.page)];

/* Tout ce que build-wix.mjs écrit. */
export const SORTIES = [CARTE.sortie, APP.sortie, ...PAGES.flatMap(p => [p.sortie, p.velo])];
