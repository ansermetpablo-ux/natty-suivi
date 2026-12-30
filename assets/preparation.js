/* ═══════════════════════════════════════════════════════════════
   Natty — le test de préparation (preparation.html), 25/11/2026.

   Trois parties, dans cet ordre :
     1. les DONNÉES : disciplines, compétitions, séances, exercices,
        repas types, ingrédients ;
     2. le MOTEUR des scènes : une scène = une question, le parcours se
        recalcule à chaque pas, les transitions sont faites en CSS ;
     3. l'ANALYSE : besoins, notes, temps probable, conseils.

   ⚠️ Tout ici est une ESTIMATION, et l'écran le dit. Les repas sont des
   portions types, pas une pesée. Les règles viennent de repères publiés
   (ACSM / ISSN) : glucides 3 à 10 g/kg/j selon la charge, protéines
   1,6 à 2,2 g/kg/j, environ 0,3 g/kg par repas, ≈ 1 g/kg de glucides
   autour d'une séance exigeante.
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* ─── Icônes au trait (boîte de 24, currentColor) ─────────────── */
var I = {
  course: '<path d="M13 4.5a1.5 1.5 0 1 0 0 .01"/><path d="M7 21l3-6 3 2v4"/><path d="M6 12l3-3 4 1 3 3 3-1"/><path d="M10 15l1-5"/>',
  velo: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7h-7"/><path d="M14 6h2"/>',
  tri: '<path d="M3 18c2 0 2-1.5 4-1.5S9 18 11 18s2-1.5 4-1.5 2 1.5 4 1.5"/><circle cx="16" cy="6" r="1.6"/><path d="M8 13l3-4 4 2"/>',
  hyrox: '<rect x="3" y="10" width="4" height="4" rx="1"/><rect x="17" y="10" width="4" height="4" rx="1"/><path d="M7 12h10"/><path d="M12 4v4M12 16v4"/>',
  crossfit: '<path d="M8 6h8l-1.5 3h-5z"/><circle cx="12" cy="15" r="5"/>',
  combat: '<path d="M7 10V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6a5 5 0 0 1-5 5h-1a4 4 0 0 1-4-4z"/><path d="M7 11h6"/>',
  muscu: '<path d="M2 12h20"/><rect x="4" y="8" width="3" height="8" rx="1"/><rect x="17" y="8" width="3" height="8" rx="1"/>',
  natation: '<path d="M3 17c2 0 2-1.5 4-1.5S9 17 11 17s2-1.5 4-1.5 2 1.5 4 1.5"/><path d="M6 13l5-5 3 3 3-2"/><circle cx="17" cy="6" r="1.5"/>',
  collectif: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
  aucune: '<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>',
  homme: '<circle cx="10" cy="14" r="5"/><path d="M14 10l6-6M15 4h5v5"/>',
  femme: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>',
  autre: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4"/>',
  endurance: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  intervalles: '<path d="M3 17V7M8 17v-6M13 17V5M18 17v-8"/>',
  force: '<path d="M2 12h20"/><rect x="4" y="8" width="3" height="8" rx="1"/><rect x="17" y="8" width="3" height="8" rx="1"/>',
  hybride: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  technique: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  recup: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
  chrono: '<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>',
  drapeau: '<path d="M5 21V4h12l-2 4 2 4H5"/>',
  fleche: '<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>',
  balance: '<path d="M12 4v16M5 20h14M5 8h14M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z"/>',
  feu: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6z"/>',
  graine: '<path d="M12 21V11"/><path d="M12 11c0-4 3-7 7-7 0 4-3 7-7 7zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
  coeur: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>'
};
function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || I.aucune) + '</svg>'; }

/* ─── Disciplines ───────────────────────────────────────────── */
var DISCIPLINES = [
  { id: 'course',    nom: 'Course à pied',   sous: 'Route, trail',          fam: 'cardio' },
  { id: 'velo',      nom: 'Vélo',            sous: 'Route, gravel, VTT',    fam: 'cardio' },
  { id: 'triathlon', nom: 'Triathlon',       sous: 'Nager, rouler, courir', fam: 'cardio', ico: 'tri' },
  { id: 'hyrox',     nom: 'HYROX',           sous: 'Course et ateliers',    fam: 'hybride' },
  { id: 'crossfit',  nom: 'CrossFit',        sous: 'WOD, haltéro',          fam: 'hybride' },
  { id: 'combat',    nom: 'Sports de combat', sous: 'Boxe, MMA, judo…',     fam: 'combat' },
  { id: 'muscu',     nom: 'Musculation',     sous: 'Force, physique',       fam: 'force' },
  { id: 'natation',  nom: 'Natation',        sous: 'Bassin, eau libre',     fam: 'cardio' },
  { id: 'collectif', nom: 'Sport collectif', sous: 'Foot, rugby, basket…',  fam: 'collectif' },
  { id: 'autre',     nom: 'Salle, fitness, autre', sous: 'Cours, cardio, sport loisir', fam: 'hybride', ico: 'hybride' }
];

/* ─── Compétitions ──────────────────────────────────────────────
   Un badge dessiné par nous, jamais le logo officiel de l'épreuve.
   `base` : temps d'un finisseur médian, en minutes (hommes / femmes),
   ordre de grandeur public des classements — un repère, pas un record.
   `ref` : volume hebdomadaire d'entraînement qui correspond à ce temps. */
var COMPETITIONS = [
  { id: 'hyrox-paris-26', d: 'hyrox', nom: 'HYROX Paris', an: '2026', sous: 'Open · 8 × 1 km + 8 ateliers', type: 'chrono', base: [88, 100], ref: 300 },
  { id: 'hyrox-paris-27', d: 'hyrox', nom: 'HYROX Paris', an: '2027', sous: 'Open · 8 × 1 km + 8 ateliers', type: 'chrono', base: [88, 100], ref: 300 },
  { id: 'hyrox-autre',    d: 'hyrox', nom: 'Une autre course HYROX', an: '—', sous: 'Open, Pro ou Doubles', type: 'chrono', base: [88, 100], ref: 300 },
  { id: 'marathon-26',    d: 'course', nom: 'Marathon de Paris', an: '2026', sous: '42,195 km', type: 'chrono', base: [245, 275], ref: 300 },
  { id: 'marathon-27',    d: 'course', nom: 'Marathon de Paris', an: '2027', sous: '42,195 km', type: 'chrono', base: [245, 275], ref: 300 },
  { id: 'semi-26',        d: 'course', nom: 'Semi de Paris', an: '2026', sous: '21,1 km', type: 'chrono', base: [118, 132], ref: 220 },
  { id: '20km',           d: 'course', nom: '20 km de Paris', an: '2026', sous: '20 km', type: 'chrono', base: [112, 126], ref: 210 },
  { id: '10km',           d: 'course', nom: 'Un 10 km', an: '—', sous: 'Sur route', type: 'chrono', base: [54, 62], ref: 150 },
  { id: 'trail',          d: 'course', nom: 'Un trail', an: '—', sous: 'Dénivelé, nature', type: 'finir', ref: 300 },
  { id: 'etape',          d: 'velo', nom: "L'Étape du Tour", an: '2026', sous: 'Une étape du Tour, en cyclosportive', type: 'chrono', base: [540, 630], ref: 480 },
  { id: 'cyclo',          d: 'velo', nom: 'Une cyclosportive', an: '—', sous: '100 à 150 km', type: 'chrono', base: [330, 380], ref: 360 },
  { id: 'ironman',        d: 'triathlon', nom: 'IRONMAN', an: '2026', sous: '3,8 / 180 / 42,2 km', type: 'chrono', base: [765, 825], ref: 600 },
  { id: 'ironman-703',    d: 'triathlon', nom: 'IRONMAN 70.3', an: '2026', sous: '1,9 / 90 / 21,1 km', type: 'chrono', base: [370, 405], ref: 420 },
  { id: 'olympique',      d: 'triathlon', nom: 'Distance olympique', an: '—', sous: '1,5 / 40 / 10 km', type: 'chrono', base: [165, 185], ref: 300 },
  { id: 'eau-libre',      d: 'natation', nom: 'Eau libre 5 km', an: '—', sous: 'Traversée', type: 'chrono', base: [105, 115], ref: 240 },
  { id: 'bassin',         d: 'natation', nom: 'Compétition en bassin', an: '—', sous: 'Interclubs, championnats', type: 'perf' },
  { id: 'open',           d: 'crossfit', nom: 'CrossFit Open', an: '2026', sous: 'Trois semaines, trois WOD', type: 'perf' },
  { id: 'equipe',         d: 'crossfit', nom: 'Compétition par équipe', an: '—', sous: 'Fitness, functional', type: 'perf' },
  { id: 'france',         d: 'combat', nom: 'Championnat de France', an: '2026', sous: 'Fédéral', type: 'combat' },
  { id: 'gala',           d: 'combat', nom: 'Un combat, un gala', an: '—', sous: 'Amateur ou pro', type: 'combat' },
  { id: 'regional',       d: 'combat', nom: 'Compétition régionale', an: '—', sous: 'Tournoi, open', type: 'combat' },
  { id: 'force',          d: 'muscu', nom: 'Force athlétique', an: '—', sous: 'Squat, développé couché, soulevé de terre', type: 'force' },
  { id: 'physique',       d: 'muscu', nom: 'Compétition de physique', an: '—', sous: 'Bodybuilding, men’s physique', type: 'physique' },
  { id: 'saison',         d: 'collectif', nom: 'Ma saison', an: '2026', sous: 'Championnat, matchs chaque semaine', type: 'perf' },
  { id: 'tournoi',        d: 'collectif', nom: 'Un tournoi, des phases finales', an: '—', sous: 'Plusieurs matchs rapprochés', type: 'perf' }
];

var OBJECTIFS = {
  chrono:   [ { id: 'temps', nom: 'Faire un temps', sous: 'J’ai un chrono en tête', ico: 'chrono' },
              { id: 'finir', nom: 'La finir, et bien', sous: 'Arriver au bout sans exploser', ico: 'drapeau' },
              { id: 'progres', nom: 'Faire mieux que la dernière fois', sous: 'Progresser', ico: 'fleche' } ],
  finir:    [ { id: 'finir', nom: 'La finir, et bien', sous: 'Arriver au bout sans exploser', ico: 'drapeau' },
              { id: 'progres', nom: 'Progresser', sous: 'Être plus fort qu’avant', ico: 'fleche' } ],
  combat:   [ { id: 'gagner', nom: 'Gagner mes combats', sous: 'Être au top le jour J', ico: 'feu' },
              { id: 'descendre', nom: 'Descendre de catégorie', sous: 'Perdre du poids sans perdre de force', ico: 'balance' },
              { id: 'monter', nom: 'Monter de catégorie', sous: 'Prendre de la masse', ico: 'muscu' },
              { id: 'cardio', nom: 'Tenir tous les rounds', sous: 'Le cardio jusqu’au bout', ico: 'endurance' } ],
  force:    [ { id: 'total', nom: 'Augmenter mon total', sous: 'Plus lourd sur les trois mouvements', ico: 'force' },
              { id: 'masse', nom: 'Prendre de la masse', sous: 'Du muscle, proprement', ico: 'muscu' },
              { id: 'seche', nom: 'Sécher en gardant ma force', sous: 'Perdre du gras', ico: 'feu' } ],
  physique: [ { id: 'seche', nom: 'Sécher pour la scène', sous: 'Le plus sec possible, le muscle gardé', ico: 'feu' },
              { id: 'masse', nom: 'Prendre de la masse', sous: 'Saison de construction', ico: 'muscu' } ],
  perf:     [ { id: 'perf', nom: 'Performer le jour J', sous: 'Être au maximum quand ça compte', ico: 'feu' },
              { id: 'recup', nom: 'Mieux récupérer', sous: 'Enchaîner sans m’user', ico: 'recup' },
              { id: 'compo', nom: 'Affiner ma composition', sous: 'Moins de gras, plus de muscle', ico: 'balance' } ],
  libre:    [ { id: 'perf', nom: 'Être plus performant', sous: 'Plus fort, plus vite, plus longtemps', ico: 'fleche' },
              { id: 'cardio', nom: 'Gagner en endurance', sous: 'Tenir l’effort jusqu’au bout', ico: 'endurance' },
              { id: 'recup', nom: 'Mieux récupérer', sous: 'Enchaîner les séances sans m’user', ico: 'recup' } ],
  aucune:   [ { id: 'seche', nom: 'Perdre du gras', sous: 'Sans perdre de muscle', ico: 'feu' },
              { id: 'masse', nom: 'Prendre du muscle', sous: 'Construire', ico: 'muscu' },
              { id: 'perf', nom: 'Améliorer mes performances', sous: 'Plus fort, plus endurant', ico: 'fleche' },
              { id: 'forme', nom: 'Être en forme et bien récupérer', sous: 'Durer', ico: 'coeur' } ]
};

/* ─── Séances : type, MET, part de glucides de la dépense ───────── */
var TYPES = [
  { id: 'endurance',   nom: 'Cardio, endurance',  sous: 'Footing, sortie longue',       met: 7.5,  glu: .55 },
  { id: 'intervalles', nom: 'Intervalles, seuil', sous: 'Fractionné, VMA, tempo',       met: 10.5, glu: .75 },
  { id: 'force',       nom: 'Force',              sous: 'Charges, musculation',          met: 5.0,  glu: .45 },
  { id: 'hybride',     nom: 'Hybride, HIIT',      sous: 'Ateliers, circuits, WOD',       met: 9.0,  glu: .70 },
  { id: 'technique',   nom: 'Technique, sport',   sous: 'Sparring, match, éducatifs',    met: 8.0,  glu: .60 },
  { id: 'recup',       nom: 'Récupération',       sous: 'Mobilité, yoga, marche',        met: 3.0,  glu: .30 }
];
function typeDe(id) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i]; return TYPES[0]; }

/* ─── Exercices, DISCIPLINE PAR DISCIPLINE (refonte du 29/11/2026) ──────
   Avant : une seule liste par type de séance, la même pour tout le monde —
   un nageur voyait du squat et du développé couché sous « endurance ». Les
   séances types viennent des plans d'entraînement usuels de chaque sport
   (fédérations, plans marathon, triathlon, HYROX, préparation physique du
   combat et des sports collectifs).
   Chaque ligne : [id, nom, g, comp] — `g` sollicitation du glycogène
   (1 faible · 2 modérée · 3 élevée), `comp` vrai si c'est un travail
   COMPLÉMENTAIRE (renforcement, prévention) et non le geste du sport.
   `TYPES_D` : les types de séance qui existent dans ce sport, et ce que
   chacun y veut dire. */
var TYPES_D = {
  course:    { endurance: 'Footing, sortie longue', intervalles: 'VMA, seuil, côtes', technique: 'Gammes, éducatifs', force: 'Renforcement du coureur', recup: 'Récupération active' },
  velo:      { endurance: 'Sortie longue, foncier', intervalles: 'PMA, seuil, sprints', technique: 'Vélocité, pilotage', force: 'Renforcement, gainage', recup: 'Sortie souple' },
  triathlon: { endurance: 'Nage, vélo ou course longs', intervalles: 'Fractionné dans une discipline', technique: 'Technique, enchaînements', force: 'Renforcement', recup: 'Récupération' },
  natation:  { endurance: 'Nage continue, séries longues', intervalles: 'Séries courtes, sprints', technique: 'Éducatifs, virages', force: 'Préparation à sec', recup: 'Nage souple' },
  hyrox:     { hybride: 'Ateliers HYROX, simulation', endurance: 'Course, rameur longs', intervalles: 'Course fractionnée', force: 'Force, charges', recup: 'Récupération' },
  crossfit:  { hybride: 'WOD, metcon', force: 'Force, haltérophilie', technique: 'Gymnastique, technique', intervalles: 'Cardio intense', endurance: 'Cardio long', recup: 'Mobilité' },
  combat:    { technique: 'Technique, sparring', intervalles: 'Rounds, haute intensité', force: 'Préparation physique', endurance: 'Foncier, corde', recup: 'Récupération' },
  muscu:     { force: 'Séance de musculation', intervalles: 'HIIT, cardio court', endurance: 'Cardio long', recup: 'Mobilité, étirements' },
  natation_: {},
  collectif: { technique: 'Entraînement, match', intervalles: 'Sprints répétés, intermittent', force: 'Renforcement, prévention', endurance: 'Foncier', recup: 'Récupération' },
  autre:     { endurance: 'Cardio long', intervalles: 'Fractionné, HIIT', force: 'Musculation', hybride: 'Circuit, cross-training', technique: 'Cours, sport', recup: 'Mobilité, yoga' }
};
var EXOS_D = {
  course: {
    endurance: [['footing', 'Footing en endurance fondamentale', 2], ['sortie-longue', 'Sortie longue', 3], ['fartlek', 'Fartlek', 2], ['footing-tapis', 'Footing sur tapis', 2], ['trail', 'Trail, dénivelé', 3]],
    intervalles: [['vma-courte', 'VMA courte (30/30, 200 m)', 3], ['vma-longue', 'VMA longue (800 m à 1 000 m)', 3], ['seuil', 'Seuil (2 × 15 min)', 3], ['allure', 'Allure spécifique course', 3], ['cotes', 'Côtes', 3]],
    technique: [['gammes', 'Gammes, éducatifs', 1], ['lignes', 'Lignes droites', 1], ['foulee', 'Travail de foulée, cadence', 1]],
    force: [['squat', 'Squat', 2, 1], ['fentes', 'Fentes', 2, 1], ['mollets', 'Mollets, pieds', 1, 1], ['gainage', 'Gainage', 1, 1], ['plio', 'Pliométrie, sauts', 2, 1], ['hip-thrust', 'Hip thrust', 1, 1]],
    recup: [['footing-lent', 'Footing très lent', 1], ['mobilite', 'Mobilité', 1, 1], ['etirements', 'Étirements', 1, 1]]
  },
  velo: {
    endurance: [['sortie-z2', 'Sortie longue en endurance', 3], ['vallonnee', 'Sortie vallonnée', 3], ['ht-endurance', 'Home trainer, endurance', 2], ['gravel', 'Gravel, VTT', 3]],
    intervalles: [['pma', 'PMA (30/30, 3 min)', 3], ['ftp', 'Seuil, FTP (2 × 20 min)', 3], ['sweet-spot', 'Sweet spot', 3], ['sprints-velo', 'Sprints', 2], ['force-velo', 'Force, cadence basse en côte', 3]],
    technique: [['velocite', 'Vélocité, haute cadence', 1], ['pilotage', 'Pilotage, descentes', 1], ['groupe', 'Rouler en groupe, relais', 2]],
    force: [['squat', 'Squat', 2, 1], ['presse', 'Presse à cuisses', 2, 1], ['fentes', 'Fentes', 2, 1], ['sdt-roumain', 'Soulevé de terre jambes tendues', 1, 1], ['gainage', 'Gainage', 1, 1]],
    recup: [['velo-souple', 'Sortie souple', 1], ['mobilite', 'Mobilité', 1, 1], ['etirements', 'Étirements', 1, 1]]
  },
  triathlon: {
    endurance: [['tri-nage-longue', 'Nage longue, eau libre', 2], ['tri-velo-long', 'Sortie vélo longue', 3], ['tri-course-longue', 'Course longue', 3], ['tri-ht', 'Home trainer, endurance', 2]],
    intervalles: [['tri-series-nage', 'Séries de nage (10 × 100 m)', 3], ['tri-pma', 'PMA, seuil à vélo', 3], ['tri-vma', 'VMA, seuil en course', 3], ['tri-allure', 'Allure course spécifique', 3]],
    technique: [['brick', 'Enchaînement vélo-course', 3], ['transitions', 'Transitions', 1], ['tri-educatifs', 'Éducatifs de nage', 1], ['combinaison', 'Nage en combinaison, orientation', 2]],
    force: [['tri-elastiques', 'Élastiques, tirage (épaules)', 1, 1], ['squat', 'Squat', 2, 1], ['fentes', 'Fentes', 2, 1], ['gainage', 'Gainage', 1, 1]],
    recup: [['nage-souple', 'Nage souple', 1], ['velo-souple', 'Vélo souple', 1], ['mobilite', 'Mobilité', 1, 1]]
  },
  natation: {
    endurance: [['crawl-continu', 'Crawl en continu', 2], ['series-longues', 'Séries longues (400 à 800 m)', 2], ['pull-buoy', 'Pull-buoy, plaquettes', 2], ['eau-libre', 'Eau libre', 2], ['4-nages', 'Quatre nages, enchaîné', 2]],
    intervalles: [['series-100', 'Séries de 100 m (10 × 100)', 3], ['series-50', 'Séries de 50 m (20 × 50)', 3], ['sprints-25', 'Sprints 25 m', 2], ['seuil-css', 'Séries au seuil (CSS)', 3], ['hypoxie', 'Travail en hypoxie', 2]],
    technique: [['educatifs-nage', 'Éducatifs (rattrapé, poing fermé)', 1], ['battements', 'Battements, planche', 2], ['virages', 'Virages, coulées', 1], ['respiration', 'Respiration bilatérale', 1], ['departs', 'Départs plongés', 1]],
    force: [['elastiques', 'Élastiques, tirage (épaules)', 1, 1], ['tractions', 'Tractions', 1, 1], ['gainage', 'Gainage', 1, 1], ['rotations', 'Rotateurs d’épaule', 1, 1], ['medecine-ball', 'Médecine-ball, lancers', 2, 1]],
    recup: [['nage-souple', 'Nage souple', 1], ['dos-souple', 'Dos crawlé souple', 1], ['etirements-epaules', 'Étirements des épaules', 1, 1]]
  },
  hyrox: {
    hybride: [['simulation', 'Simulation de course HYROX', 3], ['skierg', 'SkiErg', 3], ['sled-push', 'Sled push', 3], ['sled-pull', 'Sled pull', 3], ['burpee-broad', 'Burpee broad jumps', 3], ['rameur', 'Rameur', 3], ['farmers', 'Farmers carry', 2], ['sandbag', 'Sandbag lunges', 2], ['wall-balls', 'Wall balls', 3]],
    endurance: [['footing', 'Footing', 2], ['rameur-long', 'Rameur, long', 2], ['ski-long', 'SkiErg, long', 2]],
    intervalles: [['km-repetes', '1 km répétés', 3], ['compromised', 'Compromised running', 3], ['tempo', 'Tempo, allure course', 3]],
    force: [['squat', 'Squat', 2, 1], ['souleve', 'Soulevé de terre', 2, 1], ['fentes', 'Fentes', 2, 1], ['tirage-bas', 'Tirage horizontal', 1, 1], ['gainage', 'Gainage', 1, 1]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['footing-lent', 'Footing très lent', 1]]
  },
  crossfit: {
    hybride: [['metcon', 'WOD, metcon', 3], ['thrusters', 'Thrusters', 3], ['wall-balls', 'Wall balls', 3], ['box-jumps', 'Box jumps', 2], ['double-unders', 'Double unders', 2], ['kb-swings', 'Kettlebell swings', 2], ['burpees', 'Burpees', 3]],
    force: [['back-squat', 'Back squat, front squat', 2], ['souleve', 'Soulevé de terre', 2], ['press', 'Strict press, push press', 1], ['arrache', 'Arraché', 2], ['epaule-jete', 'Épaulé-jeté', 2]],
    technique: [['tractions-gym', 'Tractions, kipping', 1], ['muscle-up', 'Muscle-up', 1], ['hspu', 'Handstand push-ups', 1], ['toes-to-bar', 'Toes to bar', 1], ['technique-halt', 'Technique d’haltérophilie', 1]],
    intervalles: [['assault', 'Assault bike', 3], ['rameur-int', 'Rameur, fractionné', 3], ['emom', 'EMOM, intervalles', 3]],
    endurance: [['rameur-long', 'Rameur, long', 2], ['footing', 'Footing', 2]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['yoga', 'Yoga', 1, 1]]
  },
  combat: {
    technique: [['sac', 'Sac de frappe', 2], ['shadow', 'Shadow boxing', 1], ['paos', 'Paos, pattes d’ours', 3], ['sparring', 'Sparring', 3], ['grappling', 'Lutte, grappling', 3], ['randori', 'Randori', 3], ['technique-combat', 'Technique au partenaire', 1]],
    intervalles: [['rounds-sac', 'Rounds au sac, haute intensité', 3], ['assault-combat', 'Assault bike, intervalles', 3], ['corde-int', 'Corde à sauter, fractionné', 2], ['circuit-combat', 'Circuit au poids du corps', 2]],
    force: [['tractions', 'Tractions', 1, 1], ['pompes', 'Pompes', 1, 1], ['kb-swings', 'Kettlebell swings', 2, 1], ['medecine-ball', 'Médecine-ball, lancers', 2, 1], ['gainage', 'Gainage', 1, 1], ['squat', 'Squat', 2, 1]],
    endurance: [['footing', 'Footing', 2], ['corde-longue', 'Corde à sauter, long', 2]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['etirements', 'Étirements', 1, 1]]
  },
  muscu: {
    force: [['squat', 'Squat', 2], ['souleve', 'Soulevé de terre', 2], ['dc', 'Développé couché', 1], ['militaire', 'Développé militaire', 1], ['tractions', 'Tractions', 1], ['rowing', 'Rowing barre', 1], ['dips', 'Dips', 1], ['fentes', 'Fentes', 2], ['hip-thrust', 'Hip thrust', 1], ['presse', 'Presse à cuisses', 2], ['tirage', 'Tirage vertical', 1], ['leg-curl', 'Leg curl', 1], ['elevations', 'Élévations latérales', 1], ['curl', 'Curl biceps', 1], ['triceps', 'Extensions triceps', 1], ['mollets', 'Mollets', 1]],
    intervalles: [['hiit-velo', 'HIIT vélo ou rameur', 3], ['circuit', 'Circuit training', 2]],
    endurance: [['tapis-incline', 'Tapis incliné', 1], ['velo-cardio', 'Vélo, elliptique', 2]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['etirements', 'Étirements', 1, 1]]
  },
  collectif: {
    technique: [['entrainement-co', 'Entraînement collectif', 2], ['match', 'Match', 3], ['jeu-reduit', 'Jeu réduit', 3], ['technique-balle', 'Technique avec ballon', 1], ['tactique', 'Mise en place tactique', 1]],
    intervalles: [['sprints-rep', 'Sprints répétés', 2], ['intermittent', 'Intermittent 15/15', 3], ['agilite', 'Agilité, changements de direction', 2]],
    force: [['squat', 'Squat', 2, 1], ['fentes', 'Fentes', 2, 1], ['nordic', 'Nordic curls (ischios)', 1, 1], ['plio', 'Pliométrie', 2, 1], ['gainage', 'Gainage', 1, 1], ['proprio', 'Proprioception, prévention', 1, 1]],
    endurance: [['footing', 'Footing', 2], ['fractionne-long', 'Course continue, foncier', 2]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['etirements', 'Étirements', 1, 1]]
  },
  autre: {
    endurance: [['footing', 'Footing', 2], ['velo-cardio', 'Vélo, elliptique', 2], ['natation-loisir', 'Natation', 2], ['marche-rapide', 'Marche rapide', 1]],
    intervalles: [['hiit', 'HIIT', 3], ['fractionne', 'Fractionné', 3]],
    force: [['squat', 'Squat', 2], ['souleve', 'Soulevé de terre', 2], ['dc', 'Développé couché', 1], ['tractions', 'Tractions', 1], ['machines', 'Machines guidées', 1]],
    hybride: [['circuit', 'Circuit training', 2], ['cross-training', 'Cross-training', 3]],
    technique: [['cours', 'Cours collectif (danse, pilates…)', 2], ['sport-raquette', 'Sport de raquette', 2], ['escalade', 'Escalade', 2]],
    recup: [['mobilite', 'Mobilité', 1, 1], ['yoga', 'Yoga', 1, 1], ['marche', 'Marche', 1]]
  }
};
delete TYPES_D.natation_;
/* EXO[id] porte la discipline : un même geste (squat) a une fiche par sport,
   pour que la note « spécifique / complémentaire » parle du bon sport. */
var EXO = {}, EXOS = {};
Object.keys(EXOS_D).forEach(function (d) {
  Object.keys(EXOS_D[d]).forEach(function (t) {
    EXOS_D[d][t] = EXOS_D[d][t].map(function (e) {
      var o = { id: d + '-' + e[0], nom: e[1], g: e[2], type: t, d: e[3] ? ['_comp'] : [d], disc: d };
      EXO[o.id] = o; (EXOS[t] = EXOS[t] || []).push(o);
      return o;
    });
  });
});

/* ─── Repas types ──────────────────────────────────────────────
   Une portion courante, ses macros estimées (kcal, protéines, glucides,
   lipides) et une note de qualité sur 100 (densité, transformation, fibres,
   type de gras). Un repas « rien » est un repas sauté. */
var REPAS = [
  { id: 'rien-pdj',  c: 'pdj', e: '☕', nom: 'Rien, un café',                       k: 5,    p: 0,  g: 1,   l: 0,  q: null },
  { id: 'tartines',  c: 'pdj', e: '🍞', nom: 'Tartines beurre-confiture',          k: 420,  p: 9,  g: 62,  l: 15, q: 45 },
  { id: 'cereales',  c: 'pdj', e: '🥣', nom: 'Céréales et lait',                    k: 380,  p: 13, g: 62,  l: 8,  q: 45 },
  { id: 'porridge',  c: 'pdj', e: '🥣', nom: 'Porridge d’avoine, banane',           k: 450,  p: 15, g: 75,  l: 9,  q: 88 },
  { id: 'oeufs',     c: 'pdj', e: '🍳', nom: 'Œufs, pain complet',                  k: 430,  p: 26, g: 34,  l: 20, q: 85 },
  { id: 'skyr',      c: 'pdj', e: '🫐', nom: 'Skyr, muesli, fruits rouges',         k: 400,  p: 30, g: 52,  l: 7,  q: 90 },
  { id: 'viennois',  c: 'pdj', e: '🥐', nom: 'Viennoiserie et jus',                 k: 480,  p: 7,  g: 58,  l: 24, q: 25 },
  { id: 'smoothie',  c: 'pdj', e: '🥤', nom: 'Smoothie protéiné',                   k: 380,  p: 32, g: 50,  l: 6,  q: 75 },
  { id: 'pancakes',  c: 'pdj', e: '🥞', nom: 'Pancakes, sirop',                     k: 520,  p: 12, g: 88,  l: 13, q: 40 },
  { id: 'rien',      c: 'rep', e: '⏭️', nom: 'Rien, je saute',                      k: 0,    p: 0,  g: 0,   l: 0,  q: null },
  { id: 'riz-poulet', c: 'rep', e: '🍗', nom: 'Riz, poulet, légumes',               k: 650,  p: 45, g: 85,  l: 12, q: 90 },
  { id: 'poisson',   c: 'rep', e: '🐟', nom: 'Poisson, riz, légumes',               k: 600,  p: 40, g: 75,  l: 13, q: 92 },
  { id: 'pates',     c: 'rep', e: '🍝', nom: 'Pâtes bolognaise',                    k: 720,  p: 32, g: 95,  l: 22, q: 65 },
  { id: 'salade',    c: 'rep', e: '🥗', nom: 'Salade composée au poulet',           k: 480,  p: 38, g: 25,  l: 24, q: 80 },
  { id: 'bowl',      c: 'rep', e: '🥙', nom: 'Bowl quinoa, légumes, avocat',        k: 580,  p: 18, g: 65,  l: 27, q: 85 },
  { id: 'chili',     c: 'rep', e: '🫘', nom: 'Chili, lentilles',                    k: 600,  p: 32, g: 80,  l: 14, q: 86 },
  { id: 'omelette',  c: 'rep', e: '🍳', nom: 'Omelette, salade, pain',              k: 520,  p: 30, g: 30,  l: 30, q: 70 },
  { id: 'sushi',     c: 'rep', e: '🍣', nom: 'Sushis, makis',                       k: 620,  p: 28, g: 95,  l: 12, q: 65 },
  { id: 'steak',     c: 'rep', e: '🥩', nom: 'Steak frites',                        k: 850,  p: 45, g: 70,  l: 42, q: 45 },
  { id: 'sandwich',  c: 'rep', e: '🥪', nom: 'Sandwich jambon-beurre',              k: 520,  p: 24, g: 55,  l: 22, q: 40 },
  { id: 'soupe',     c: 'rep', e: '🍲', nom: 'Soupe, pain, fromage',                k: 450,  p: 18, g: 50,  l: 18, q: 60 },
  { id: 'prepare',   c: 'rep', e: '📦', nom: 'Plat préparé du commerce',            k: 500,  p: 20, g: 55,  l: 20, q: 35 },
  { id: 'burger',    c: 'rep', e: '🍔', nom: 'Burger frites',                       k: 1050, p: 38, g: 100, l: 55, q: 20 },
  { id: 'pizza',     c: 'rep', e: '🍕', nom: 'Pizza',                               k: 900,  p: 36, g: 105, l: 35, q: 25 },
  { id: 'kebab',     c: 'rep', e: '🌯', nom: 'Kebab frites',                        k: 1100, p: 45, g: 110, l: 50, q: 20 },
  { id: 'natty',     c: 'rep', e: '🍱', nom: 'Un plat Natty',                       k: 650,  p: 45, g: 75,  l: 16, q: 95 },
  /* Les repas « moyens » de la version courte du questionnaire : on ne
     sait pas ce qu'il y a dans l'assiette, seulement s'il est équilibré. */
  { id: 'syn-pdj',    c: 'syn', e: '🥣', nom: 'Petit-déjeuner courant',   k: 400, p: 14, g: 58, l: 12, q: 55 },
  { id: 'syn-pdj-eq', c: 'syn', e: '🫐', nom: 'Petit-déjeuner équilibré', k: 420, p: 26, g: 55, l: 9,  q: 85 },
  { id: 'syn-cour',   c: 'syn', e: '🍽️', nom: 'Repas courant',            k: 720, p: 28, g: 80, l: 30, q: 48 },
  { id: 'syn-eq',     c: 'syn', e: '🥗', nom: 'Repas équilibré',          k: 640, p: 42, g: 78, l: 15, q: 88 },
  { id: 'syn-col',    c: 'syn', e: '🍎', nom: 'Collation',                k: 250, p: 10, g: 32, l: 9,  q: 55 }
];
var REP = {}; REPAS.forEach(function (r) { REP[r.id] = r; });

/* ─── Ingrédients ─────────────────────────────────────────────── */
var INGREDIENTS = [
  ['poulet', '🍗', 'Poulet, dinde', 'ex', 'Protéines maigres, idéales en récupération'],
  ['oeufs', '🥚', 'Œufs', 'ex', 'Protéines complètes, très bon rapport qualité'],
  ['poisson', '🐟', 'Poisson blanc', 'ex', 'Protéines maigres, digestes'],
  ['saumon', '🍣', 'Saumon, poissons gras', 'ex', 'Protéines et oméga-3, utiles à la récupération'],
  ['boeuf', '🥩', 'Bœuf, viande rouge', 'b', 'Protéines et fer ; plus gras, à doser'],
  ['charcuterie', '🥓', 'Charcuterie', 'm', 'Salée et grasse : des protéines de mauvaise qualité'],
  ['skyr', '🥛', 'Skyr, fromage blanc', 'ex', 'Protéines lentes, peu de gras'],
  ['fromage', '🧀', 'Fromage', 'b', 'Calcium et protéines, mais dense en gras'],
  ['legumineuses', '🫘', 'Lentilles, pois chiches', 'ex', 'Glucides lents, fibres et protéines'],
  ['tofu', '🌱', 'Tofu, tempeh', 'tb', 'Protéines végétales complètes'],
  ['riz', '🍚', 'Riz blanc', 'tb', 'Glucides rapides : parfaits autour des séances'],
  ['riz-complet', '🍙', 'Riz complet', 'ex', 'Glucides et fibres, l’énergie qui dure'],
  ['pates', '🍝', 'Pâtes', 'tb', 'La recharge en glycogène la plus simple'],
  ['semoule', '🥘', 'Semoule, couscous, boulgour', 'tb', 'Glucides simples à doser, digestes'],
  ['cereales', '🥣', 'Céréales du petit-déjeuner', 'm', 'Souvent sucrées : de l’énergie rapide mais peu de fibres'],
  ['sucre', '🍬', 'Sucre, sucreries, pâtisseries', 'ma', 'Des sucres rapides sans fibres ni protéines, hors effort'],
  ['avoine', '🌾', 'Flocons d’avoine', 'ex', 'Glucides lents et fibres, le petit-déjeuner d’endurance'],
  ['pain-blanc', '🥖', 'Pain blanc', 'm', 'Rapide mais pauvre en fibres hors séance'],
  ['pain-complet', '🍞', 'Pain complet', 'tb', 'Plus de fibres, une énergie plus stable'],
  ['patate-douce', '🍠', 'Patate douce, pommes de terre', 'ex', 'Glucides, potassium, très digeste'],
  ['quinoa', '🌾', 'Quinoa', 'ex', 'Glucides et protéines complètes'],
  ['banane', '🍌', 'Banane', 'ex', 'Le glucide pratique avant ou pendant l’effort'],
  ['fruits', '🍎', 'Fruits', 'ex', 'Vitamines, antioxydants, hydratation'],
  ['legumes', '🥦', 'Légumes verts', 'ex', 'Micronutriments et fibres, la base de la récupération'],
  ['avocat', '🥑', 'Avocat', 'tb', 'Bons gras, à doser loin des séances'],
  ['oleagineux', '🥜', 'Noix, amandes', 'tb', 'Bons gras et magnésium, très caloriques'],
  ['huile-olive', '🫒', 'Huile d’olive', 'tb', 'Gras insaturés de qualité'],
  ['beurre', '🧈', 'Beurre, crème', 'm', 'Gras saturés, à limiter'],
  ['whey', '🥤', 'Whey, protéine en poudre', 'tb', 'Pratique après la séance, ne remplace pas un repas'],
  ['chocolat', '🍫', 'Chocolat', 'b', 'Noir : du magnésium ; au lait : surtout du sucre'],
  ['biscuits', '🍪', 'Biscuits, gâteaux', 'ma', 'Sucres et gras raffinés, peu de nutriments'],
  ['sodas', '🥤', 'Sodas, jus sucrés', 'ma', 'Du sucre sans rien d’autre, hors effort'],
  ['fritures', '🍟', 'Frites, fritures', 'ma', 'Gras cuits, digestion lente avant l’effort'],
  ['fast-food', '🍔', 'Fast-food', 'ma', 'Dense, salé, pauvre en micronutriments'],
  ['alcool', '🍷', 'Alcool', 'ma', 'Freine la synthèse protéique et la récupération']
].map(function (x) { return { id: x[0], e: x[1], nom: x[2], n: x[3], pourquoi: x[4] }; });
var NOTE_ING = { ex: 95, tb: 80, b: 62, m: 42, ma: 18 };
function ing(id) { for (var i = 0; i < INGREDIENTS.length; i++) if (INGREDIENTS[i].id === id) return INGREDIENTS[i]; return null; }
/* Les glucides qu'on peut cocher (une question = une scène). */
var GLUCIDES = ['pates', 'riz', 'riz-complet', 'semoule', 'pain-blanc', 'pain-complet', 'cereales', 'avoine', 'patate-douce', 'quinoa', 'legumineuses', 'banane', 'fruits', 'sucre', 'biscuits', 'sodas'];

/* ─── Le but, d'abord (refonte du 29/11/2026) ───────────────────
   Il commande la suite : une compétition demande la discipline et
   l'épreuve, un objectif de poids demande le poids visé. */
var BUTS = [
  { id: 'perdre',  nom: 'Perdre du poids',            sous: 'Perdre du gras, garder le muscle', ico: 'feu',    obj: 'seche' },
  { id: 'prendre', nom: 'Prendre du muscle',          sous: 'Construire, proprement',           ico: 'muscu',  obj: 'masse' },
  { id: 'perf',    nom: 'Préparer une compétition',   sous: 'Ou progresser dans mon sport',     ico: 'chrono', obj: '' },
  { id: 'forme',   nom: 'Être en forme',              sous: 'Manger mieux, bien récupérer',     ico: 'coeur',  obj: 'forme' }
];
/* « Pas de régime particulier » n'est pas une case : c'est le bouton du bas
   tant que rien n'est touché ('tout' en mémoire). « Sans gluten » se range
   dans les allergies, que le plan et la carte savent déjà lire. */
var REGIMES = [['vege', 'Végétarien', 'Ni viande ni poisson'], ['pesce', 'Pescétarien', 'Du poisson, pas de viande'], ['gluten', 'Sans gluten', 'Intolérance ou choix']];
var ALLERGIES = [['gluten', 'Gluten'], ['lait', 'Lait'], ['oeufs', 'Œufs'], ['noix', 'Fruits à coque, arachide'],
                 ['poissons', 'Poissons, crustacés'], ['soja', 'Soja'], ['sesame', 'Sésame']];

var JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
var J1 = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
var CRENEAUX = [['m', 'Matin'], ['j', 'Journée'], ['s', 'Soir']];
var SLOTS = [['pdj', 'Petit-déjeuner'], ['dej', 'Déjeuner'], ['din', 'Dîner']];

/* ═══════════════════════════════════════════════════════════════
   2. LE MOTEUR
   ═══════════════════════════════════════════════════════════════ */
var CLE = 'natty_prepa_v1';
var S = lire() || neuf();
function neuf() {
  return { prenom: '', taille: 175, poids: 72, sexe: '', age: 28, but: '', discipline: '', competition: '', objectif: '',
           cible: null, poidsCible: null, duree: 12, programme: '', creneaux: {}, seances: {},
           diete: '', repas: {}, nbRepas: 3, sautes: null, joursSautes: [], equilibres: null, glucides: [], ingredients: [],
           prefs: { regime: '', allergies: [], refus: '' }, pas: 0, maj: 0, bilan: 0 };
}
/* Une réponse d'avant la refonte se relit : on en déduit le but, et le
   fait qu'un programme ou une diète ait été décrit. */
function completer(o) {
  var n = neuf();
  Object.keys(n).forEach(function (k) { if (o[k] === undefined) o[k] = n[k]; });
  if (!o.prefs || typeof o.prefs !== 'object') o.prefs = n.prefs;
  if (!o.but && o.objectif) o.but = (o.competition && o.competition !== 'aucune') ? 'perf' : o.objectif === 'seche' ? 'perdre' : o.objectif === 'masse' ? 'prendre' : o.objectif === 'forme' ? 'forme' : 'perf';
  /* Les repas sautés ne se demandent plus (30/12/2026) : une vieille réponse
     pèserait sur l'analyse sans pouvoir être corrigée. */
  o.sautes = null; o.joursSautes = [];
  if (!o.programme && o.creneaux && Object.keys(o.creneaux).length) o.programme = 'oui';
  if (!o.diete && o.repas && Object.keys(o.repas).length) o.diete = 'oui';
  return o;
}
function lire() { try { var o = JSON.parse(localStorage.getItem(CLE)); return o && typeof o === 'object' ? completer(o) : null; } catch (e) { return null; } }
function garder() {
  S.maj = Date.now();
  try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {}
  /* Les préférences servent aussi au plan gratuit (assets/plan.js) : même
     clé, mêmes valeurs, pour qu'il ne les redemande pas. */
  if (S.prefs && S.prefs.regime) try { localStorage.setItem('natty_plan_prefs', JSON.stringify({ regime: S.prefs.regime, allergies: S.prefs.allergies || [], refus: S.prefs.refus || '', fait: true })); } catch (e) {}
  if (window.NattyPrepaSurChange) try { window.NattyPrepaSurChange(S); } catch (e) {}
}

function disc() { for (var i = 0; i < DISCIPLINES.length; i++) if (DISCIPLINES[i].id === S.discipline) return DISCIPLINES[i]; return null; }
function comp() { for (var i = 0; i < COMPETITIONS.length; i++) if (COMPETITIONS[i].id === S.competition) return COMPETITIONS[i]; return null; }
function typeComp() { var c = comp(); return c ? c.type : 'aucune'; }
function sessions() {
  var l = [];
  for (var d = 0; d < 7; d++) CRENEAUX.forEach(function (c) { if (S.creneaux[d + c[0]]) l.push(d + c[0]); });
  return l;
}
function nomSession(k) { var d = +k[0], c = k[1]; return JOURS[d] + ' ' + (c === 'm' ? 'matin' : c === 'j' ? 'en journée' : 'soir'); }
function seance(k) { return S.seances[k] || (S.seances[k] = { type: '', exos: [], intensite: 6, duree: 60, copie: '' }); }

/* COMMANDE : le questionnaire ouvert par un des trois objectifs de l'accueil
   ou par « Commencer ». Il finit sur un plan simple puis rejoint la commande
   (parcours.html). Sans ce paramètre, c'est l'analyse notée, indépendante
   (« Recevoir mon plan gratuit »). */
var COMMANDE = false, BUT0 = '';
/* La durée réaliste d'un objectif de poids (assets/core.js : 2 semaines par
   kilo à perdre, 4 par kilo à prendre) ; 12 semaines de préparation sinon. */
function majDuree() {
  var kg = objPoids() && S.poidsCible ? S.poidsCible - S.poids : 0;
  S.duree = (kg && window.Natty && Natty.dureeConseillee ? Natty.dureeConseillee(kg) : 0) || 12;
}
/* Les besoins du jour et ce que porte UN plat : 45 % de la journée, la règle
   de la production (cibleClient, assets/admin-production.js). */
function besoins() {
  var A = analyser();
  var kcal = A.JRS.reduce(function (a, j) { return a + j.besoin; }, 0) / 7;
  var glu = A.JRS.reduce(function (a, j) { return a + j.gluCible; }, 0) / 7 * S.poids;
  var pro = S.poids * (A.protCible[0] + A.protCible[1]) / 2;
  var lip = Math.max(.8 * S.poids, (kcal - 4 * pro - 4 * glu) / 9);
  glu = Math.max(0, (kcal - 4 * pro - 9 * lip) / 4);
  return { kcal: kcal, p: pro, g: glu, l: lip, plat: { k: Math.round(kcal * .45 / 10) * 10, p: Math.round(pro * .45), g: Math.round(glu * .45), l: Math.round(lip * .45) } };
}

/* Le parcours, recalculé à chaque pas. */
function objPoids() { return ['seche', 'descendre', 'masse', 'monter'].indexOf(S.objectif) >= 0; }
function parcours() {
  /* 1. Le profil. */
  var l = ['prenom', 'taille', 'poids', 'sexe', 'age'];
  /* L'objectif a été touché sur l'accueil : on ne le redemande pas. */
  if (!BUT0) l.push('but');
  /* 2. L'objectif, précis. */
  if (S.but === 'perf') {
    l.push('discipline', 'competition', 'objectif');
    if (S.objectif === 'temps' && comp() && comp().base) l.push('cible');
  }
  if (objPoids()) l.push('poidsCible');
  /* La durée ne se demande plus ici : elle se choisit à la commande
     (parcours.html). Celle du calcul se déduit de l'objectif, majDuree(). */
  /* 3. L'entraînement : détaillé, ou un écran qui dit ce qu'on y perd. */
  l.push('programme');
  if (S.programme === 'oui') {
    if (S.but !== 'perf') l.push('discipline');
    l.push('semaine');
    sessions().forEach(function (k) {
      l.push('type:' + k);
      if (!seance(k).copie) { l.push('exos:' + k); l.push('intensite:' + k); }
    });
  } else if (S.programme === 'non') l.push('sansProgramme');
  /* 4. L'alimentation : les habitudes seulement. */
  l.push('diete');
  if (S.diete === 'oui') l.push('repas');
  else if (S.diete === 'non' || S.diete === 'simple') l.push('nbRepas');
  else if (S.diete === 'passer' && !COMMANDE) l.push('sansAlim');
  /* 5. L'app, puis les préférences. */
  if (!COMMANDE) l.push('introAnalyse');
  l.push('regime', 'allergies', 'calcul', 'resultat');
  return l;
}
/* Les sections du questionnaire, pour y revenir depuis le compte. */
var SECTIONS = { profil: 'prenom', objectif: 'but', entrainement: 'programme', alimentation: 'diete', preferences: 'regime', bilan: 'resultat' };
function etatSections() {
  return {
    profil: !!(S.prenom && S.sexe && S.poids && S.taille && S.age),
    objectif: !!(S.but && S.objectif && (!objPoids() || S.poidsCible)),
    entrainement: S.programme === 'oui' && sessions().length > 0 && sessions().every(function (k) { var s = seance(k); return s.type && (s.copie || s.exos.length); }),
    alimentation: S.diete === 'oui' ? [0, 1, 2, 3, 4, 5, 6].every(function (d) { var r = S.repas[d]; return r && r.pdj && r.dej && r.din; })
      : (S.diete === 'non' || S.diete === 'simple') ? !!S.nbRepas : false,
    preferences: !!(S.prefs && S.prefs.regime)
  };
}

/* Le plan gratuit (plan.html) relit les réponses et l'analyse SANS les
   scènes : il charge ce fichier avec NATTY_PREPA_SANS_SCENE. Une seule
   analyse pour les deux pages — la recopier, c'était deux calculs de besoins
   qui divergent (CLAUDE.md, règle 44). */
window.NattyPrepa = {
  etat: function () { return S; }, analyser: analyser, besoins: besoins, majDuree: majDuree, objPoids: objPoids, sessions: sessions, nomSession: nomSession,
  typeDe: typeDe, discipline: disc, competition: comp, prenom: prenomCourt, JOURS: JOURS,
  /* Le profil et l'objectif sont-ils là ? C'est ce qu'exigent les deux
     commandes, et ce qui suffit à composer une semaine. */
  complet: function () { var e = etatSections(); return e.profil && e.objectif; },
  sections: etatSections, SECTIONS: SECTIONS, BUTS: BUTS,
  /* L'état venu du compte (assets/prepa-compte.js) remplace celui de
     l'appareil quand il est plus récent. */
  remplacer: function (o) { if (o && typeof o === 'object') { S = completer(o); try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} } },
  garder: garder
};
if (window.NATTY_PREPA_SANS_SCENE) return;

var SUITE = (function () {
  var v = new URLSearchParams(location.search).get('suite') || '';
  var ok = /^(parcours|carte|compte|plan|offre|madeforme)\.html([?#][\w=&%.\-]*)?$/.test(v);
  try { if (ok) sessionStorage.setItem('natty_prepa_suite', v); else v = sessionStorage.getItem('natty_prepa_suite') || ''; } catch (e) {}
  return /^(parcours|carte|compte|plan|offre|madeforme)\.html/.test(v) ? v : '';
})();
(function () {
  var q = new URLSearchParams(location.search);
  COMMANDE = q.get('parcours') === 'commande';
  if (COMMANDE && BUTS.some(function (b) { return b.id === q.get('but'); })) BUT0 = q.get('but');
  /* La page du site qui nous affiche : login.html et le paiement y reviennent. */
  var r = q.get('retour') || '';
  if (/^https:\/\/(www\.)?natty-nutrition\.com\/[\w\/-]*$/.test(r)) try { sessionStorage.setItem('natty_retour', r); } catch (e) {}
  if (window.self !== window.top) document.documentElement.classList.add('cadre');
})();
var zone = document.getElementById('zone');
var cta = document.getElementById('cta'), ctaTxt = document.getElementById('ctaTxt');
var retour = document.getElementById('retour');
var etape = document.getElementById('etape'), progres = document.getElementById('progres');
var aura = document.getElementById('aura'), numero = document.getElementById('numero');
var quitter = null, courante = null, sceneEl = null, valide = function () { return true; };

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
/* Le titre : chaque mot dans un masque, pour qu'il en sorte. */
function titre(t) {
  var i = 0;
  return '<h1 class="q">' + t.split(' ').map(function (m) {
    return '<span class="m"><span class="w" style="--i:' + (i++) + '">' + m + '</span></span>';
  }).join(' ') + '</h1>';
}
function aide(t, c) { return '<p class="aide" data-c style="--c:' + (c || 1) + '">' + t + '</p>'; }

function aller(pas, sens) {
  var l = parcours();
  pas = Math.max(0, Math.min(l.length - 1, pas));
  S.pas = pas; garder();
  var id = l[pas];
  var ancien = sceneEl;
  if (ancien) {
    ancien.classList.remove('entre', 'pret', 'arriere');
    ancien.classList.add('sort');
    if (sens < 0) ancien.classList.add('arriere');
    setTimeout(function () { if (ancien.parentNode) ancien.parentNode.removeChild(ancien); }, 620);
  }
  numero.classList.add('sort');
  var nouv = document.createElement('section');
  nouv.className = 'scene';
  var rendu = SCENES[id.split(':')[0]](id.split(':')[1]);
  nouv.innerHTML = '<div class="scene-in">' + rendu.html + '</div>';
  if (rendu.classe) nouv.className += ' ' + rendu.classe;
  courante = id; sceneEl = nouv;
  valide = rendu.valide || function () { return true; };
  quitter = rendu.quitter || null;
  setTimeout(function () {
    zone.appendChild(nouv);
    nouv.classList.add('entre');
    if (sens < 0) nouv.classList.add('arriere');
    if (rendu.monter) rendu.monter(nouv);
    setTimeout(function () { nouv.classList.add('pret'); }, 1700);
    numero.textContent = String(pas + 1).padStart(2, '0');
    numero.classList.remove('sort');
  }, ancien ? 260 : 0);

  /* La continuité : la barre de progression et l'aura bougent ensemble. */
  var total = l.indexOf('calcul');
  progres.style.transform = 'scaleX(' + Math.min(1, pas / Math.max(1, total)) + ')';
  etape.textContent = pas < total ? (pas + 1) + '/' + total : '';
  var a = (pas * 47) % 360;
  aura.style.setProperty('--ax', (-50 + Math.cos(a * Math.PI / 180) * 22) + '%');
  aura.style.setProperty('--ay', (-50 + Math.sin(a * Math.PI / 180) * 16) + '%');
  aura.style.setProperty('--as', (0.85 + (pas % 3) * 0.12).toFixed(2));
  retour.hidden = pas === 0 || id === 'calcul';
  cta.classList.toggle('cache', !!rendu.sansCta);
  ctaTxt.textContent = rendu.cta || 'Continuer';
  verifier();
}
function verifier() { cta.disabled = !valide(); }
/* Un verrou court : un choix qui avance tout seul et un tap sur
   « Continuer » dans la même demi-seconde ne doivent pas sauter une scène. */
var verrou = 0;
function suivant() { if (Date.now() < verrou || !valide()) return; verrou = Date.now() + 450; if (quitter) quitter(); aller(S.pas + 1, 1); }
function precedent() { if (Date.now() < verrou) return; verrou = Date.now() + 450; aller(S.pas - (parcours()[S.pas - 1] === 'calcul' ? 2 : 1), -1); }
cta.addEventListener('click', suivant);
retour.addEventListener('click', precedent);
document.addEventListener('keydown', function (e) {
  var bt = e.target && e.target.closest && e.target.closest('button');
  if (bt && bt !== cta) return;
  if (e.key === 'Enter' && !cta.disabled && !cta.classList.contains('cache')) { e.preventDefault(); suivant(); }
});

/* Une sélection unique : cartes [data-v] dans un conteneur. */
function choixUnique(el, sel, cle, apres) {
  el.querySelectorAll(sel).forEach(function (b) {
    b.addEventListener('click', function () {
      el.querySelectorAll(sel).forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      apres(b.getAttribute('data-v'));
      garder(); verifier();
    });
  });
}

/* ─── Le réglage d'un nombre ───────────────────────────────────
   Un clic sur − ou + change d'un cran ; RESTER APPUYÉ fait défiler, de plus
   en plus vite. Le nombre se tape aussi au clavier. Plus rien à glisser
   (demande de Pablo, 30/12/2026).
   o : { id, val, min, max, pas, unite, dire } — dire(v) pour un affichage
   qui n'est pas un simple nombre (« 3 h 45 »), alors non modifiable. */
function reglage(o) {
  var v = o.dire ? '<output class="rg-v" id="' + o.id + '">' + o.dire(o.val) + '</output>'
    : '<label class="rg-v"><input id="' + o.id + '" type="text" inputmode="' + (o.pas % 1 ? 'decimal' : 'numeric') + '" value="' + virgule(o.val) + '" aria-label="' + esc(o.nom || 'Valeur') + '"><small>' + (o.unite || '') + '</small></label>';
  return '<div class="ctrl rg" data-c style="--c:2" data-rg="' + o.id + '"><button type="button" class="rg-b" data-sens="-1" aria-label="Moins">−</button>' + v
    + '<button type="button" class="rg-b" data-sens="1" aria-label="Plus">+</button></div><p class="rg-aide" data-c style="--c:3">Reste appuyé pour aller plus vite.</p>';
}
function virgule(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
function brancherReglage(el, o, surChange) {
  var bloc = el.querySelector('[data-rg="' + o.id + '"]'), champ = bloc.querySelector('#' + o.id), val = o.val, attente = 0, tenu = 0;
  function ecrire() { if (o.dire) champ.textContent = o.dire(val); else { champ.value = virgule(val); largeur(); } }
  function largeur() { if (!o.dire) champ.style.width = Math.max(2, champ.value.length) + 'ch'; }
  function poser(v) { v = Math.round(clamp(v, o.min, o.max) * 10) / 10; if (v === val) return false; val = v; ecrire(); surChange(val); return true; }
  function cran(sens) { var g = tenu > 26 && !(o.pas % 1) ? 5 : tenu > 26 ? 4 : 1; return poser(val + sens * o.pas * g); }
  function lacher() { clearTimeout(attente); attente = 0; tenu = 0; bloc.classList.remove('tenu'); }
  function tenir(sens) { tenu++; if (!cran(sens)) return lacher(); attente = setTimeout(function () { tenir(sens); }, tenu < 6 ? 130 : 65); }
  bloc.querySelectorAll('.rg-b').forEach(function (b) {
    var sens = +b.getAttribute('data-sens');
    b.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      lacher(); cran(sens); bloc.classList.add('tenu');
      attente = setTimeout(function () { tenir(sens); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { b.addEventListener(t, lacher); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* Clavier et lecteurs d'écran : un clic sans pointeur (detail 0). */
    b.addEventListener('click', function (e) { if (!e.detail) cran(sens); });
  });
  window.addEventListener('blur', lacher);
  if (!o.dire) {
    largeur();
    champ.addEventListener('focus', function () { champ.select(); });
    champ.addEventListener('input', function () {
      largeur();
      var v = parseFloat(champ.value.replace(',', '.'));
      if (v >= o.min && v <= o.max) { val = Math.round(v * 10) / 10; surChange(val); }
    });
    champ.addEventListener('blur', ecrire);
  }
}
function plage(a, b, f) { var l = []; for (var i = a; i <= b; i++) l.push(f ? f(i) : i); return l; }
function deux(n) { return (n < 10 ? '0' : '') + n; }

/* ─── Les scènes ────────────────────────────────────────────── */
var SCENES = {
  prenom: function () {
    return {
      html: titre('Comment tu t’appelles ?') + aide('On commence par faire connaissance.')
        + '<div class="ctrl" data-c style="--c:2"><input class="champ" id="fPrenom" type="text" autocomplete="given-name" autocapitalize="words" placeholder="Ton prénom" maxlength="30" value="' + esc(S.prenom) + '"></div>',
      valide: function () { return S.prenom.trim().length > 0; },
      monter: function (el) {
        var f = el.querySelector('#fPrenom');
        f.addEventListener('input', function () { S.prenom = f.value; garder(); verifier(); });
        setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 700);
      }
    };
  },
  taille: function () {
    var o = { id: 'vTaille', nom: 'Taille', val: S.taille, min: 130, max: 215, pas: 1, unite: 'cm' };
    return { html: titre(esc(prenomCourt()) + ', tu mesures combien ?') + reglage(o),
      monter: function (el) { brancherReglage(el, o, function (v) { S.taille = Math.round(v); garder(); }); } };
  },
  poids: function () {
    var o = { id: 'vPoids', nom: 'Poids', val: S.poids, min: 35, max: 180, pas: .5, unite: 'kg' };
    return { html: titre('Et ton poids ?') + reglage(o),
      monter: function (el) { brancherReglage(el, o, function (v) { S.poids = v; garder(); }); } };
  },
  sexe: function () {
    var o = [['homme', 'Homme'], ['femme', 'Femme'], ['autre', 'Je préfère ne pas le dire']];
    return {
      html: titre('Tu es…') + aide('Ça change le calcul de tes besoins.')
        + '<div class="ctrl choix" data-c style="--c:2">' + o.map(function (x) {
          return '<button type="button" class="carte' + (S.sexe === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + ico(x[0]) + '<b>' + x[1] + '</b></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.sexe; },
      monter: function (el) { choixUnique(el, '.carte', 'sexe', function (v) { S.sexe = v; setTimeout(suivant, 380); }); }
    };
  },
  age: function () {
    var o = { id: 'vAge', nom: 'Âge', val: S.age, min: 14, max: 80, pas: 1, unite: 'ans' };
    return { html: titre('Quel âge as-tu ?') + reglage(o),
      monter: function (el) { brancherReglage(el, o, function (v) { S.age = Math.round(v); garder(); }); } };
  },
  discipline: function () {
    return {
      classe: 'large',
      html: titre('Quelle est ta discipline ?')
        + '<div class="ctrl choix grille" data-c style="--c:2">' + DISCIPLINES.map(function (d) {
          return '<button type="button" class="carte grand' + (S.discipline === d.id ? ' on' : '') + '" data-v="' + d.id + '">' + ico(d.ico || d.id) + '<div><b>' + d.nom + '</b><br><span>' + d.sous + '</span></div></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.discipline; },
      monter: function (el) {
        choixUnique(el, '.carte', 'discipline', function (v) {
          if (S.discipline !== v && S.but === 'perf') { S.competition = ''; S.objectif = ''; S.cible = null; }
          if (S.discipline !== v) S.seances = {};
          S.discipline = v; setTimeout(suivant, 420);
        });
      }
    };
  },
  competition: function () {
    var d = disc();
    var l = COMPETITIONS.filter(function (c) { return c.d === S.discipline; });
    return {
      classe: 'large',
      html: titre('Tu prépares une compétition ?') + aide('Choisis-la : on adapte toute l’analyse à son effort.')
        + '<div class="ctrl badges" data-c style="--c:2">' + l.map(function (c) {
          return '<button type="button" class="badge' + (S.competition === c.id ? ' on' : '') + '" data-v="' + c.id + '"><span class="embleme">' + ico(d.ico || d.id) + '</span><span class="an">' + c.an + '</span><div><b>' + c.nom + '</b><br><span>' + c.sous + '</span></div></button>';
        }).join('') + '<button type="button" class="badge aucune' + (S.competition === 'aucune' ? ' on' : '') + '" data-v="aucune"><b>Pas de compétition prévue</b><span>Je m’entraîne pour un objectif physique</span></button></div>',
      valide: function () { return !!S.competition; },
      monter: function (el) {
        choixUnique(el, '.badge', 'competition', function (v) {
          if (S.competition !== v) { S.objectif = ''; S.cible = null; }
          S.competition = v; setTimeout(suivant, 420);
        });
      }
    };
  },
  objectif: function () {
    /* Performance sans épreuve : des objectifs de sport, pas de poids. */
    var c = comp(), l = !c && S.but === 'perf' ? OBJECTIFS.libre : OBJECTIFS[typeComp()] || OBJECTIFS.aucune;
    var t = c ? 'Ton objectif pour ' + (c.nom.indexOf('Un') === 0 ? 'cette épreuve' : c.nom) + ' ?' : 'Quel est ton objectif ?';
    return {
      html: titre(esc(t))
        + '<div class="ctrl choix" data-c style="--c:2">' + l.map(function (o) {
          return '<button type="button" class="carte' + (S.objectif === o.id ? ' on' : '') + '" data-v="' + o.id + '">' + ico(o.ico) + '<b>' + o.nom + '</b><span>' + o.sous + '</span></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.objectif; },
      monter: function (el) { choixUnique(el, '.carte', 'objectif', function (v) { S.objectif = v; setTimeout(suivant, 420); }); }
    };
  },
  cible: function () {
    var c = comp(), base = c.base[S.sexe === 'femme' ? 1 : 0];
    if (S.cible == null) S.cible = Math.round(base * 0.92 / 5) * 5;
    var o = { id: 'vCible', val: S.cible, min: 10, max: Math.round(base * 2 / 5) * 5, pas: base > 120 ? 5 : 1, dire: hm };
    return {
      html: titre('Quel temps vises-tu ?') + aide(esc(c.nom) + ' · ' + esc(c.sous)) + reglage(o),
      monter: function (el) { brancherReglage(el, o, function (v) { S.cible = Math.round(v); garder(); verifier(); }); },
      valide: function () { return S.cible > 0; }
    };
  },
  poidsCible: function () {
    var baisse = S.objectif === 'descendre' || S.objectif === 'seche';
    if (S.poidsCible == null || (baisse ? S.poidsCible >= S.poids : S.poidsCible <= S.poids)) S.poidsCible = Math.round(baisse ? S.poids - 4 : S.poids + 3);
    majDuree(); garder();
    var txt = S.objectif === 'descendre' ? 'La limite de la catégorie que tu vises.' : S.objectif === 'monter' ? 'Le poids de ta prochaine catégorie.'
      : 'Aujourd’hui : ' + virgule(S.poids) + ' kg.';
    /* Le poids visé reste du bon côté du poids actuel. */
    var o = { id: 'vPc', nom: 'Poids visé', val: S.poidsCible, min: baisse ? Math.min(40, S.poids - 1) : S.poids + .5, max: baisse ? S.poids - .5 : 160, pas: .5, unite: 'kg' };
    return {
      html: titre('Quel est ton poids visé ?') + aide(txt) + reglage(o) + '<p class="compte" data-c style="--c:4" id="ecartPc"></p>',
      monter: function (el) {
        var e = el.querySelector('#ecartPc');
        function dire() { e.innerHTML = 'Soit <b>' + (baisse ? '−' : '+') + ' ' + virgule(Math.abs(S.poidsCible - S.poids)) + ' kg</b>'; }
        brancherReglage(el, o, function (v) { S.poidsCible = v; majDuree(); garder(); dire(); });
        dire();
      }
    };
  },
  semaine: function () {
    var h = '<div class="semaine" data-c style="--c:2"><span></span>' + J1.map(function (j) { return '<span class="jour">' + j + '</span>'; }).join('');
    CRENEAUX.forEach(function (c) {
      h += '<span class="cren">' + c[1] + '</span>';
      for (var d = 0; d < 7; d++) h += '<button type="button" class="bloc' + (S.creneaux[d + c[0]] ? ' on' : '') + '" data-k="' + d + c[0] + '" aria-label="' + JOURS[d] + ' ' + c[1] + '" aria-pressed="' + !!S.creneaux[d + c[0]] + '"></button>';
    });
    h += '</div>';
    return {
      classe: 'large',
      html: titre('Quand t’entraînes-tu ?') + aide('Touche chaque créneau où tu as une séance, sur une semaine type.')
        + '<div class="ctrl">' + h + '<p class="compte" data-c style="--c:3" id="nbS"></p></div>',
      valide: function () { return sessions().length > 0; },
      monter: function (el) {
        var n = el.querySelector('#nbS');
        function compter() { var x = sessions().length; n.innerHTML = x ? '<b>' + x + ' séance' + (x > 1 ? 's' : '') + '</b> par semaine' : 'Aucune séance pour l’instant'; }
        el.querySelectorAll('.bloc').forEach(function (b) {
          b.addEventListener('click', function () {
            var k = b.getAttribute('data-k'); S.creneaux[k] = !S.creneaux[k];
            if (!S.creneaux[k]) delete S.creneaux[k];
            b.classList.toggle('on', !!S.creneaux[k]); b.setAttribute('aria-pressed', !!S.creneaux[k]);
            compter(); garder(); verifier();
          });
        });
        compter();
      }
    };
  },
  type: function (k) {
    var s = seance(k), ls = sessions(), avant = ls.slice(0, ls.indexOf(k)).filter(function (x) { return S.seances[x] && S.seances[x].type && !S.seances[x].copie; }).pop();
    /* Seulement les séances qui existent dans CE sport, nommées comme on les
       nomme dans ce sport : un nageur ne choisit pas entre « footing » et
       « charges ». */
    var TD = TYPES_D[S.discipline] || TYPES_D.autre;
    var ordre = Object.keys(TD).map(typeDe);
    return {
      html: titre(esc(nomSession(k)) + ', c’est quoi ?')
        + '<div class="ctrl choix deux" data-c style="--c:2">' + ordre.map(function (t) {
          return '<button type="button" class="carte' + (s.type === t.id && !s.copie ? ' on' : '') + '" data-v="' + t.id + '">' + ico(t.id) + '<b>' + t.nom + '</b><span>' + TD[t.id] + '</span></button>';
        }).join('') + '</div>'
        + (avant ? '<button type="button" class="raccourci" data-c style="--c:3" id="copie">La même séance que ' + esc(nomSession(avant)) + '</button>' : ''),
      valide: function () { return !!s.type; },
      monter: function (el) {
        choixUnique(el, '.carte', 'type', function (v) {
          if (s.type !== v) s.exos = [];
          s.type = v; s.copie = ''; setTimeout(suivant, 380);
        });
        var c = el.querySelector('#copie');
        if (c) c.addEventListener('click', function () {
          var a = S.seances[avant];
          S.seances[k] = { type: a.type, exos: a.exos.slice(), intensite: a.intensite, duree: a.duree, copie: avant };
          garder(); suivant();
        });
      }
    };
  },
  exos: function (k) {
    var s = seance(k), d = EXOS_D[S.discipline] ? S.discipline : 'autre';
    var liste = EXOS_D[d][s.type] || [];
    var spec = liste.filter(function (e) { return e.d.indexOf(d) >= 0; });
    var autres = liste.filter(function (e) { return e.d.indexOf(d) < 0; });
    function puces(l) {
      return '<div class="puces">' + l.map(function (e) {
        return '<button type="button" class="puce' + (s.exos.indexOf(e.id) >= 0 ? ' on' : '') + '" data-v="' + e.id + '">' + e.nom + '</button>';
      }).join('') + '</div>';
    }
    return {
      classe: 'large haut',
      html: titre('Qu’est-ce que tu fais ' + esc(nomSession(k).toLowerCase()) + ' ?') + aide('Touche tous les exercices de la séance.')
        + '<div class="ctrl" data-c style="--c:2">'
        + (spec.length ? '<div class="groupe"><h3>' + (d === 'autre' ? 'Exercices' : 'Spécifique ' + esc(disc().nom)) + '</h3>' + puces(spec) + '</div>' : '')
        + (autres.length ? '<div class="groupe"><h3>' + (spec.length ? 'Complémentaire' : 'Exercices') + '</h3>' + puces(autres) + '</div>' : '')
        + '</div>',
      valide: function () { return s.exos.length > 0; },
      monter: function (el) {
        el.querySelectorAll('.puce').forEach(function (b) {
          b.addEventListener('click', function () {
            var v = b.getAttribute('data-v'), i = s.exos.indexOf(v);
            if (i >= 0) s.exos.splice(i, 1); else s.exos.push(v);
            b.classList.toggle('on', i < 0); garder(); verifier();
          });
        });
      }
    };
  },
  intensite: function (k) {
    var s = seance(k);
    var MOTS = ['', 'Très facile', 'Facile', 'Facile', 'Modérée', 'Modérée', 'Soutenue', 'Difficile', 'Très difficile', 'Presque maximale', 'Maximale'];
    var DUREES = [30, 45, 60, 75, 90, 120, 150];
    var o = { id: 'vI', nom: 'Intensité', val: s.intensite, min: 1, max: 10, pas: 1, unite: '/ 10' };
    return {
      html: titre('Quelle intensité ' + esc(nomSession(k).toLowerCase()) + ' ?') + aide('Ton ressenti d’effort, de 1 à 10.')
        + reglage(o) + '<p class="mot" id="mI" data-c style="--c:3">' + MOTS[s.intensite] + '</p>'
        + '<p class="sous-q" data-c style="--c:3">Combien de temps ?</p><div class="puces" data-c style="--c:4" id="dur">' + DUREES.map(function (d) {
          return '<button type="button" class="puce' + (s.duree === d ? ' on' : '') + '" data-v="' + d + '">' + (d < 60 ? d + ' min' : Math.floor(d / 60) + ' h' + (d % 60 ? ' ' + d % 60 : '')) + '</button>';
        }).join('') + '</div>',
      monter: function (el) {
        var m = el.querySelector('#mI');
        brancherReglage(el, o, function (v) { s.intensite = Math.round(v); m.textContent = MOTS[s.intensite]; garder(); });
        choixUnique(el.querySelector('#dur'), '.puce', 'duree', function (x) { s.duree = +x; });
      }
    };
  },
  repas: function () {
    var jour = 0;
    function pret(d) { var r = S.repas[d]; return r && r.pdj && r.dej && r.din; }
    /* Une journée complète se reporte sur les suivantes encore vides :
       on décrit SA semaine type une fois, puis on corrige les jours qui
       diffèrent. Le report est dit à l'écran (« Repris de lundi »). */
    function propager() {
      for (var d = 1; d < 7; d++) if (!pret(d) && pret(d - 1)) {
        S.repas[d] = { pdj: S.repas[d - 1].pdj, dej: S.repas[d - 1].dej, din: S.repas[d - 1].din, repris: 1 };
      }
    }
    function corps() {
      var r = S.repas[jour] || (S.repas[jour] = {});
      return '<p class="repris">' + (r.repris ? 'Repris de ' + JOURS[jour - 1].toLowerCase() + ' : touche ce qui change.' : '') + '</p>'
        + SLOTS.map(function (sl) {
          var l = REPAS.filter(function (x) { return x.c === (sl[0] === 'pdj' ? 'pdj' : 'rep'); });
          return '<div class="groupe"><h3>' + sl[1] + '</h3><div class="rangee">' + l.map(function (x) {
            return '<button type="button" class="puce' + (r[sl[0]] === x.id ? ' on' : '') + '" data-s="' + sl[0] + '" data-v="' + x.id + '"><span class="e">' + x.e + '</span>' + x.nom + '</button>';
          }).join('') + '</div></div>';
        }).join('');
    }
    return {
      classe: 'large haut',
      html: titre('Et tes repas ?') + aide('Jour par jour, touche ce que tu manges d’habitude.')
        + '<div class="ctrl" data-c style="--c:2"><div class="onglets" id="ong">' + J1.map(function (j, d) { return '<button type="button" class="onglet" data-d="' + d + '">' + j + '</button>'; }).join('') + '</div><div id="corpsR"></div>'
        + '<button type="button" class="raccourci" id="court">Trop long ? Répondre en version courte</button></div>',
      valide: function () { for (var d = 0; d < 7; d++) if (!pret(d)) return false; return true; },
      cta: 'Continuer',
      monter: function (el) {
        el.querySelector('#court').addEventListener('click', function () { S.diete = 'simple'; garder(); aller(S.pas, 1); });
        var ong = el.querySelector('#ong'), c = el.querySelector('#corpsR');
        function peindre() {
          if (S.repas[jour]) S.repas[jour].vu = 1;
          ong.querySelectorAll('.onglet').forEach(function (b, d) { b.classList.toggle('on', d === jour); b.classList.toggle('fait', !!pret(d)); });
          c.innerHTML = corps();
          c.querySelectorAll('.puce').forEach(function (b) {
            b.addEventListener('click', function () {
              var r = S.repas[jour]; r[b.getAttribute('data-s')] = b.getAttribute('data-v'); delete r.repris;
              c.querySelectorAll('.puce[data-s="' + b.getAttribute('data-s') + '"]').forEach(function (x) { x.classList.toggle('on', x === b); });
              var rp = c.querySelector('.repris'); if (rp) rp.textContent = '';
              propager();
              ong.querySelectorAll('.onglet').forEach(function (o, d) { o.classList.toggle('fait', !!pret(d)); });
              garder(); verifier();
              /* Le jour est complet : on passe au suivant, de lui-même. */
              if (pret(jour) && jour < 6 && b.getAttribute('data-s') === 'din' && S.repas[jour + 1] && !S.repas[jour + 1].vu) setTimeout(function () { jour++; peindre(); verifier(); }, 450);
            });
          });
        }
        ong.addEventListener('click', function (e) { var b = e.target.closest('.onglet'); if (!b) return; jour = +b.getAttribute('data-d'); peindre(); verifier(); });
        propager(); peindre();
      }
    };
  },
  ingredients: function () {
    return {
      classe: 'large haut',
      html: titre('Ce que tu manges le plus ?') + aide('Touche les ingrédients que tu retrouves souvent dans ton assiette.')
        + '<div class="ctrl puces" data-c style="--c:2">' + INGREDIENTS.map(function (x) {
          return '<button type="button" class="puce' + (S.ingredients.indexOf(x.id) >= 0 ? ' on' : '') + '" data-v="' + x.id + '"><span class="e">' + x.e + '</span>' + x.nom + '</button>';
        }).join('') + '</div>',
      valide: function () { return S.ingredients.length > 0; },
      cta: 'Voir mon analyse',
      monter: function (el) {
        el.querySelectorAll('.puce').forEach(function (b) {
          b.addEventListener('click', function () {
            var v = b.getAttribute('data-v'), i = S.ingredients.indexOf(v);
            if (i >= 0) S.ingredients.splice(i, 1); else S.ingredients.push(v);
            b.classList.toggle('on', i < 0); garder(); verifier();
          });
        });
      }
    };
  },
  /* Les panneaux de l'accueil (css/objectifs.css). Souris : survoler ouvre,
     cliquer choisit et avance. Doigt : un tap choisit et ouvre, un second (ou
     « Continuer ») avance. */
  but: function () {
    var P = [
      ['prendre', 'masse', 'Prise de<br>masse', 'Ultra protéiné', 'Assez de calories et de protéines pour construire du muscle, sans compter ni cuisiner.', 'Prendre du muscle'],
      ['perf', 'performance', 'Performance', 'Compétition ou sport', 'Les glucides avant l’effort, les protéines après : tout se cale sur ton entraînement.', 'Préparer ma performance'],
      ['perdre', 'perte', 'Perte de<br>poids', 'Garder le muscle', 'Un déficit mesuré, des assiettes qui rassasient, assez de protéines pour garder ton muscle.', 'Perdre du poids']
    ];
    return {
      classe: 'objectifs',
      html: titre('Quel est ton objectif ?') + aide('Tout le reste se règle là-dessus.')
        + '<div class="obj" data-c style="--c:2" role="group" aria-label="Ton objectif">' + P.map(function (x, i) {
          return '<button type="button" class="obj-p obj-' + i + '" data-v="' + x[0] + '" aria-pressed="' + (S.but === x[0]) + '"><img class="obj-fond" src="img/accueil/fond-' + x[1] + '.webp" alt="">'
            + '<span class="obj-sujet"><img src="img/accueil/corps-' + x[1] + '.webp" alt=""></span><span class="obj-nom"><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></span>'
            + '<span class="obj-desc"><span><p>' + x[4] + '</p><span class="obj-cta">' + x[5] + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span></span></span></button>';
        }).join('') + '</div><button type="button" class="forme' + (S.but === 'forme' ? ' on' : '') + '" data-c style="--c:3" data-v="forme" aria-pressed="' + (S.but === 'forme') + '">' + ico('coeur') + 'Être en forme, manger mieux</button>',
      valide: function () { return !!S.but; },
      monter: function (el) {
        var sec = el.querySelector('.obj'), p = [].slice.call(sec.querySelectorAll('.obj-p')), forme = el.querySelector('.forme'), attente = 0, doigt = false;
        function choisi() { return p.map(function (e) { return e.getAttribute('data-v'); }).indexOf(S.but); }
        function ouvrir(i) {
          clearTimeout(attente);
          if (i < 0) sec.removeAttribute('data-on'); else sec.setAttribute('data-on', i);
          p.forEach(function (e, k) { e.classList.toggle('on', k === i); });
        }
        function choisir(v) {
          var b = BUTS.filter(function (x) { return x.id === v; })[0];
          if (S.but !== v) { S.poidsCible = null; S.cible = null; S.competition = ''; S.objectif = b.obj; }
          S.but = v; garder(); verifier();
          p.concat(forme).forEach(function (e) { e.setAttribute('aria-pressed', e.getAttribute('data-v') === v); });
          forme.classList.toggle('on', v === 'forme'); ouvrir(choisi());
        }
        p.forEach(function (e, i) {
          e.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse' && !e.classList.contains('on')) { clearTimeout(attente); attente = setTimeout(function () { ouvrir(i); }, 110); } });
          e.addEventListener('pointerdown', function (ev) { doigt = ev.pointerType !== 'mouse'; });
          e.addEventListener('focus', function () { var v = true; try { v = e.matches(':focus-visible'); } catch (x) {} if (v && !doigt) ouvrir(i); });
          e.addEventListener('click', function () {
            var deja = S.but === e.getAttribute('data-v') && e.classList.contains('on');
            choisir(e.getAttribute('data-v'));
            if (!doigt || deja) setTimeout(suivant, 420);
            doigt = false;
          });
        });
        sec.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') { clearTimeout(attente); attente = setTimeout(function () { ouvrir(choisi()); }, 260); } });
        forme.addEventListener('click', function () { choisir('forme'); setTimeout(suivant, 420); });
        ouvrir(choisi());
      }
    };
  },
  programme: function () {
    var o = [['oui', 'Oui, je le détaille', 'Mes séances de la semaine', 'semaineI'], ['non', 'Non, pas maintenant', 'On estimera ta dépense', 'aucune']];
    return {
      html: titre('Tu suis un programme d’entraînement ?') + aide('Tes séances changent tes besoins, jour par jour.')
        + '<div class="ctrl choix" data-c style="--c:2">' + o.map(function (x) {
          return '<button type="button" class="carte' + (S.programme === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + ico(x[0] === 'oui' ? 'endurance' : 'aucune') + '<b>' + x[1] + '</b><span>' + x[2] + '</span></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.programme; },
      monter: function (el) { choixUnique(el, '.carte', 'programme', function (v) { S.programme = v; setTimeout(suivant, 420); }); }
    };
  },
  sansProgramme: function () {
    return {
      html: titre(COMMANDE ? 'Ton plan sera moins précis' : 'Ton analyse sera moins précise')
        + aide('Sans tes séances, on estime ta dépense au lieu de la calculer, et on ne peut pas placer tes glucides autour de tes efforts.')
        + aide('Tu pourras détailler ton programme à tout moment depuis ton compte, dans <b>Mon profil</b>.', 2)
        + '<button type="button" class="raccourci" data-c style="--c:3" id="finalement">Finalement, je le détaille maintenant</button>',
      cta: 'Continuer sans',
      monter: function (el) {
        el.querySelector('#finalement').addEventListener('click', function () { S.programme = 'oui'; garder(); aller(S.pas, 1); });
      }
    };
  },
  diete: function () {
    var o = [['oui', 'Oui, je la décris', 'Repas par repas, sur une semaine type'], ['non', 'Non, je mange au feeling', 'Quelques questions sur tes habitudes'], ['passer', 'Passer cette partie', 'Je la remplirai plus tard']];
    return {
      html: titre('Tu suis une alimentation précise ?') + aide('Les mêmes repas d’une semaine à l’autre, ou presque.')
        + '<div class="ctrl choix" data-c style="--c:2">' + o.map(function (x) {
          return '<button type="button" class="carte' + (S.diete === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + ico(x[0] === 'oui' ? 'balance' : x[0] === 'non' ? 'coeur' : 'aucune') + '<b>' + x[1] + '</b><span>' + x[2] + '</span></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.diete; },
      monter: function (el) { choixUnique(el, '.carte', 'diete', function (v) { S.diete = v; setTimeout(suivant, 420); }); }
    };
  },
  sansAlim: function () {
    return {
      html: titre('Ton analyse sera moins précise')
        + aide('Sans tes repas, on part d’une alimentation moyenne : tes notes et tes conseils ne parleront pas vraiment de toi.')
        + aide('Tu pourras la compléter à tout moment depuis ton compte, dans <b>Mon profil</b>.', 2)
        + '<button type="button" class="raccourci" data-c style="--c:3" id="court">Répondre en version courte (1 question)</button>',
      cta: 'Continuer sans',
      monter: function (el) {
        el.querySelector('#court').addEventListener('click', function () { S.diete = 'simple'; garder(); aller(S.pas, 1); });
      }
    };
  },
  nbRepas: function () {
    var o = [[2, '2 repas', 'Je saute souvent le petit-déjeuner'], [3, '3 repas', 'Petit-déjeuner, déjeuner, dîner'], [4, '3 repas et une collation', 'Un goûter, un en-cas'], [5, 'Plus, en petites prises', 'Je mange souvent, en petites quantités']];
    return {
      html: titre('Combien de repas par jour ?') + aide('Une journée habituelle.')
        + '<div class="ctrl choix" data-c style="--c:2">' + o.map(function (x) {
          return '<button type="button" class="carte' + (S.nbRepas === x[0] ? ' on' : '') + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>';
        }).join('') + '</div>',
      valide: function () { return !!S.nbRepas; },
      monter: function (el) { choixUnique(el, '.carte', 'nbRepas', function (v) { S.nbRepas = +v; setTimeout(suivant, 420); }); }
    };
  },
  introAnalyse: function () {
    return {
      html: '<div class="intro-scan" data-c style="--c:0"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="30"/>'
        + '<path class="sc" d="M14 60h92"/><path d="M48 52c4-6 20-6 24 0M44 68c6 6 26 6 32 0"/></svg></div>'
        + titre('Dans l’app, une photo suffit')
        + aide('Natty reconnaît chaque ingrédient de ton assiette, estime son poids et calcule la vraie composition du plat : protéines, glucides, lipides.')
        + aide('Pas de portions types comme ici : ce que tu manges vraiment, repas après repas.', 2),
      cta: 'Dernières questions'
    };
  },
  regime: function () {
    var p = S.prefs;
    function pris(v) { return v === 'gluten' ? p.allergies.indexOf('gluten') >= 0 : p.regime === v; }
    function un() { return REGIMES.some(function (x) { return pris(x[0]); }); }
    function lib() { return un() ? 'Valider les régimes' : 'Pas de régime particulier'; }
    return {
      html: titre('Un régime à respecter ?') + aide('Tu peux en choisir plusieurs.')
        + '<div class="ctrl choix" data-c style="--c:2">' + REGIMES.map(function (x) {
          return '<button type="button" class="carte" aria-pressed="' + pris(x[0]) + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>';
        }).join('') + '</div>',
      cta: lib(),
      quitter: function () { if (p.regime !== 'vege' && p.regime !== 'pesce') p.regime = 'tout'; garder(); },
      monter: function (el) {
        var l = [].slice.call(el.querySelectorAll('.carte'));
        function peindre() { l.forEach(function (b) { var on = pris(b.getAttribute('data-v')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); ctaTxt.textContent = lib(); }
        l.forEach(function (b) {
          b.addEventListener('click', function () {
            var v = b.getAttribute('data-v'), i = p.allergies.indexOf('gluten');
            if (v === 'gluten') { if (i >= 0) p.allergies.splice(i, 1); else p.allergies.push('gluten'); }
            /* Végétarien et pescétarien s'excluent : l'un remplace l'autre. */
            else p.regime = p.regime === v ? 'tout' : v;
            garder(); peindre();
          });
        });
        peindre();
      }
    };
  },
  allergies: function () {
    /* La dernière question : le bouton annonce la suite. */
    var fin = COMMANDE ? 'Voir mon plan' : 'Voir mon analyse';
    return {
      html: titre('Des allergies ou intolérances ?') + aide('Touche-les. Aucune ? Passe à la suite.')
        + '<div class="ctrl puces" data-c style="--c:2">' + ALLERGIES.map(function (x) {
          return '<button type="button" class="puce' + (S.prefs.allergies.indexOf(x[0]) >= 0 ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>';
        }).join('') + '</div>',
      cta: fin,
      monter: function (el) {
        el.querySelectorAll('.puce').forEach(function (b) {
          b.addEventListener('click', function () {
            var v = b.getAttribute('data-v'), i = S.prefs.allergies.indexOf(v);
            if (i >= 0) S.prefs.allergies.splice(i, 1); else S.prefs.allergies.push(v);
            b.classList.toggle('on', i < 0); garder();
          });
        });
      }
    };
  },
  calcul: function () {
    var L = ['On additionne tes séances…', 'On calcule ta dépense, jour par jour…', 'On place tes glucides autour des efforts…', 'On regarde ta récupération…', comp() ? 'On estime ton temps…' : 'On met tout ensemble…'];
    if (COMMANDE) L = ['On calcule ta dépense…', 'On place tes protéines, tes glucides, tes lipides…', 'On règle tes plats dessus…'];
    return {
      sansCta: true,
      html: '<div class="calcul">' + '<svg class="anneau" viewBox="0 0 120 120" data-c style="--c:0"><circle class="fond" cx="60" cy="60" r="54"/><circle class="arc" cx="60" cy="60" r="54"/></svg>'
        + titre(COMMANDE ? 'On compose ton plan' : 'Analyse de ta préparation') + '<p class="ligne" id="ligneC" data-c style="--c:2">' + L[0] + '</p></div>',
      monter: function (el) {
        var l = el.querySelector('#ligneC'), i = 0;
        var t = setInterval(function () {
          i++; if (i >= L.length) { clearInterval(t); setTimeout(suivant, 450); return; }
          l.style.opacity = 0; setTimeout(function () { l.textContent = L[i]; l.style.opacity = 1; }, 250);
        }, 700);
      }
    };
  },
  resultat: function () {
    majDuree(); garder();
    if (COMMANDE) return { classe: 'plan', cta: 'Choisir mes plats', html: rendrePlan(), monter: brancherPlan, quitter: function () { versPlats(0); } };
    var A = analyser();
    /* Le compte affiche « Voir mon bilan » dès qu'il a été vu une fois. */
    if (!S.bilan) { S.bilan = Date.now(); garder(); }
    return { classe: 'large haut', sansCta: true, html: rendreResultat(A), monter: function (el) { brancherResultat(el); } };
  }
};

function prenomCourt() { var p = (S.prenom || '').trim(); return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Toi'; }
/* Quel type de séance est le plus pertinent pour cette discipline. */
function pertinence(t) {
  var f = (disc() || {}).fam;
  var P = {
    cardio:    { endurance: 6, intervalles: 5, force: 3, technique: 2, hybride: 2, recup: 1 },
    hybride:   { hybride: 6, endurance: 5, force: 4, intervalles: 3, technique: 2, recup: 1 },
    combat:    { technique: 6, intervalles: 5, force: 4, hybride: 3, endurance: 2, recup: 1 },
    force:     { force: 6, hybride: 3, endurance: 2, intervalles: 2, technique: 1, recup: 1 },
    collectif: { technique: 6, intervalles: 5, force: 4, endurance: 3, hybride: 2, recup: 1 }
  };
  return ((P[f] || P.cardio)[t]) || 0;
}

/* ═══════════════════════════════════════════════════════════════
   3. L'ANALYSE
   ═══════════════════════════════════════════════════════════════ */
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
/* Une note qui vaut 100 dans [lo, hi] et décroît en dehors. */
function dansBornes(x, lo, hi, pente) {
  if (x >= lo && x <= hi) return 100;
  var e = x < lo ? (lo - x) / lo : (x - hi) / hi;
  return clamp(100 - e * (pente || 160), 0, 100);
}
function lettre(n) {
  if (n >= 85) return ['Excellent', 'g-ex'];
  if (n >= 72) return ['Très bien', 'g-tb'];
  if (n >= 58) return ['Bien', 'g-b'];
  if (n >= 42) return ['Moyen', 'g-m'];
  return ['Mauvais', 'g-ma'];
}
function pill(n) { var l = lettre(n); return '<span class="pill ' + l[1] + '">' + l[0] + '</span>'; }
function hm(min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return h ? h + ' h ' + deux(m) : m + ' min'; }

/* Les repas de la semaine. Décrits, on les prend tels quels ; sinon on les
   compose depuis les habitudes (nombre de repas, repas sautés, repas
   équilibrés) avec des repas « moyens » — et l'écran dit que c'est moins
   précis. */
function repasSemaine() {
  if (S.diete === 'oui') return [0, 1, 2, 3, 4, 5, 6].map(function (d) { return S.repas[d] || {}; });
  var passe = S.diete !== 'non' && S.diete !== 'simple';
  var nb = passe ? 3 : (S.nbRepas || 3);
  var sau = passe ? 1 : (S.sautes || 0);
  var eq = passe ? 10 : (S.equilibres == null ? Math.round(nb * 3.5) : S.equilibres);
  var R = [];
  for (var d = 0; d < 7; d++) R.push({ pdj: nb >= 3 ? 'syn-pdj' : 'rien-pdj', dej: 'syn-cour', din: 'syn-cour', col: Math.max(0, nb - 3) });
  var jours = S.joursSautes && S.joursSautes.length ? S.joursSautes.slice().sort() : [0, 1, 2, 3, 4, 5, 6];
  var ordre = nb >= 3 ? ['pdj', 'dej', 'din'] : ['dej', 'din'];
  for (var i = 0; i < sau; i++) {
    var j = R[jours[i % jours.length]];
    for (var o = 0; o < ordre.length; o++) { var sl = ordre[o]; if (j[sl] !== 'rien' && j[sl] !== 'rien-pdj') { j[sl] = sl === 'pdj' ? 'rien-pdj' : 'rien'; break; } }
  }
  /* Les repas équilibrés : les déjeuners et dîners d'abord, puis les
     petits-déjeuners, réparties sur la semaine. */
  ['dej', 'din', 'pdj'].forEach(function (sl) {
    for (var d = 0; d < 7 && eq > 0; d++) {
      var x = R[d][sl];
      if (x === 'syn-cour') { R[d][sl] = 'syn-eq'; eq--; } else if (x === 'syn-pdj') { R[d][sl] = 'syn-pdj-eq'; eq--; }
    }
  });
  return R;
}
function listeGlucides() { return (S.glucides && S.glucides.length ? S.glucides : S.ingredients || []).filter(ing); }

function analyser() {
  var P = S.poids, H = S.taille, A = S.age;
  var SEM = repasSemaine();
  var bmrH = 10 * P + 6.25 * H - 5 * A + 5, bmrF = 10 * P + 6.25 * H - 5 * A - 161;
  var bmr = S.sexe === 'homme' ? bmrH : S.sexe === 'femme' ? bmrF : (bmrH + bmrF) / 2;
  var obj = S.objectif;
  var ajust = (obj === 'seche' || obj === 'descendre') ? 0.88 : (obj === 'masse' || obj === 'monter') ? 1.1 : 1;
  var protCible = (obj === 'seche' || obj === 'descendre') ? [2.0, 2.4] : [1.6, 2.2];
  /* Un poids visé en N semaines : l'écart de chaque jour, borné pour
     rester tenable (−900 à +450 kcal). */
  var ajKcal = (objPoids() && S.poidsCible && S.duree) ? clamp((S.poidsCible - P) * 7700 / (S.duree * 7), -900, 450) : null;

  /* Chaque séance : sa dépense, ses glucides consommés, ses repas avant/après. */
  var SEA = sessions().map(function (k) {
    var s = seance(k), t = typeDe(s.type);
    var met = t.met * (0.55 + 0.075 * s.intensite);
    var kcal = Math.max(0, (met - 1) * P * s.duree / 60);
    var glu = kcal * (t.glu + (s.intensite - 5) * 0.03) / 4;
    var d = +k[0], c = k[1];
    var avant = c === 'm' ? 'pdj' : 'dej', apres = c === 'm' ? 'dej' : 'din';
    var exig = s.duree >= 45 && s.intensite >= 6 && s.type !== 'recup' && s.type !== 'force';
    return { k: k, d: d, c: c, s: s, t: t, kcal: kcal, glu: glu, avant: avant, apres: apres, exig: exig };
  });

  var JRS = [];
  for (var d = 0; d < 7; d++) {
    var r = SEM[d] || {};
    var ses = SEA.filter(function (x) { return x.d === d; });
    var dep = ses.reduce(function (a, x) { return a + x.kcal; }, 0);
    var heq = ses.reduce(function (a, x) { return a + x.s.duree / 60 * (x.s.intensite / 7) * (x.s.type === 'recup' ? .3 : x.s.type === 'force' ? .6 : 1); }, 0);
    var maint = bmr * 1.4 + dep;
    var besoin = ajKcal != null ? maint + ajKcal : maint * ajust;
    var gluCible = clamp(3.5 + 2.6 * heq, 3, 10);
    var rp = SLOTS.map(function (sl) { return REP[r[sl[0]]] || REP[sl[0] === 'pdj' ? 'rien-pdj' : 'rien']; });
    for (var cc = 0; cc < (r.col || 0); cc++) rp.push(REP['syn-col']);
    var tot = rp.reduce(function (a, x) { return { k: a.k + x.k, p: a.p + x.p, g: a.g + x.g, l: a.l + x.l }; }, { k: 0, p: 0, g: 0, l: 0 });

    var quant = dansBornes(tot.k / besoin, .92, 1.08, 220);
    var gkg = tot.g / P, pkg = tot.p / P;
    var gJour = dansBornes(gkg, gluCible - .8, gluCible + 1.2, 140);
    /* Les phases : avant une séance exigeante ≈ 1 g/kg de glucides, après aussi. */
    var phases = [];
    ses.forEach(function (x) {
      if (!x.exig) return;
      var av = REP[r[x.avant]] || {}, ap = REP[r[x.apres]] || {};
      phases.push(clamp((av.g || 0) / P * 100, 0, 100));
      phases.push(clamp((ap.g || 0) / P * 100, 0, 100));
    });
    var gPhase = phases.length ? phases.reduce(function (a, b) { return a + b; }, 0) / phases.length : 100;
    var glucides = .6 * gJour + .4 * gPhase;

    var pJour = dansBornes(pkg, protCible[0], protCible[1] + .4, 150);
    var recs = ses.filter(function (x) { return x.s.type !== 'recup'; }).map(function (x) {
      var ap = REP[r[x.apres]] || {}; return clamp((ap.p || 0) / Math.max(20, .3 * P) * 100, 0, 100);
    });
    var pRec = recs.length ? recs.reduce(function (a, b) { return a + b; }, 0) / recs.length : pJour;
    var proteines = .5 * pJour + .5 * pRec;

    var sautes = rp.filter(function (x) { return x.k < 50; }).length;
    var doses = rp.filter(function (x) { return x.p >= Math.max(20, .3 * P) * .85; }).length;
    var maxPart = tot.k ? Math.max.apply(null, rp.map(function (x) { return x.k / tot.k; })) : 1;
    var repart = clamp(100 - sautes * 22 - Math.max(0, 3 - doses) * 12 - Math.max(0, maxPart - .5) * 120, 0, 100);

    var qk = rp.filter(function (x) { return x.q != null && x.k > 0; });
    var qual = qk.length ? qk.reduce(function (a, x) { return a + x.q * x.k; }, 0) / qk.reduce(function (a, x) { return a + x.k; }, 0) : 30;

    var note = .2 * quant + .25 * glucides + .2 * proteines + .15 * repart + .2 * qual;
    JRS.push({ d: d, ses: ses, dep: dep, besoin: besoin, maint: maint, tot: tot, gkg: gkg, pkg: pkg, gluCible: gluCible, rp: rp, r: r,
      quant: quant, glucides: glucides, gPhase: gPhase, proteines: proteines, pRec: pRec, repart: repart, qual: qual, note: note, sautes: sautes });
  }

  var moy = function (f) { var s = 0, w = 0; JRS.forEach(function (j) { var p = j.ses.length ? 1.3 : 1; s += f(j) * p; w += p; }); return s / w; };
  var LG = listeGlucides();
  var ingQ = LG.length ? LG.reduce(function (a, id) { return a + NOTE_ING[ing(id).n]; }, 0) / LG.length : 60;
  var C = {
    repart: moy(function (j) { return j.repart; }),
    qual: .7 * moy(function (j) { return j.qual; }) + .3 * ingQ,
    quant: moy(function (j) { return j.quant; }),
    glucides: moy(function (j) { return j.glucides; }),
    proteines: moy(function (j) { return j.proteines; })
  };
  var N = .15 * C.repart + .2 * C.qual + .2 * C.quant + .25 * C.glucides + .2 * C.proteines;

  /* L'entraînement : volume, intensité, spécificité. */
  var minEnd = SEA.filter(function (x) { return ['endurance', 'intervalles', 'hybride', 'technique'].indexOf(x.s.type) >= 0; }).reduce(function (a, x) { return a + x.s.duree; }, 0);
  var minTot = SEA.reduce(function (a, x) { return a + x.s.duree; }, 0);
  var iMoy = SEA.length ? SEA.reduce(function (a, x) { return a + x.s.intensite; }, 0) / SEA.length : 0;
  var tousExos = []; SEA.forEach(function (x) { x.s.exos.forEach(function (e) { if (EXO[e]) tousExos.push(EXO[e]); }); });
  var spec = tousExos.length ? tousExos.filter(function (e) { return e.d.indexOf(S.discipline) >= 0; }).length / tousExos.length : 0;
  var c = comp(), ref = (c && c.ref) || 300;
  var vol = clamp((disc() && disc().fam === 'force' ? minTot : minEnd) / ref, 0, 1.25);
  var F = clamp(.55 * Math.min(vol, 1.2) + .2 * (iMoy / 10) + .25 * spec, 0, 1.1);
  /* Sans programme, on ne sait rien de l'entraînement : une préparation
     moyenne, plutôt qu'une note nulle qui accuserait à tort. */
  if (!SEA.length) F = .55;

  /* Le temps probable : un finisseur médian, corrigé par la préparation. */
  var temps = null;
  if (c && c.base) {
    var base = c.base[S.sexe === 'femme' ? 1 : S.sexe === 'homme' ? 0 : 0] * (S.sexe === 'autre' ? 1.06 : 1);
    var fAge = 1 + Math.max(0, A - 35) * .006 + Math.max(0, 20 - A) * .004;
    var imc = P / Math.pow(H / 100, 2);
    var fImc = 1 + Math.max(0, imc - 25) * .012 + Math.max(0, 19 - imc) * .01;
    var fNut = function (n) { return 1 + (.7 - n / 100) * .10; };
    var t = base * (1.22 - .40 * F) * fAge * fImc;
    temps = { val: t * fNut(N), bas: t * fNut(N) * .965, haut: t * fNut(N) * 1.035, aligne: t * fNut(92) };
  }

  /* Bilan énergétique, pour les objectifs de poids. */
  var bilan = JRS.reduce(function (a, j) { return a + (j.tot.k - j.maint); }, 0);
  var precis = { ent: S.programme === 'oui' && SEA.length > 0, alim: S.diete === 'oui' };
  return { JRS: JRS, SEA: SEA, C: C, N: N, F: F, temps: temps, bilan: bilan, spec: spec, minTot: minTot, iMoy: iMoy, protCible: protCible, precis: precis, ajKcal: ajKcal };
}

/* ─── Le plan, ultra simplifié (parcours de commande) ─────────────
   Une durée, et ce que porte un plat. Ni note, ni détail. */
function rendrePlan() {
  var B = besoins().plat, c = comp();
  var but = objPoids() && S.poidsCible ? virgule(S.poids) + ' → ' + virgule(S.poidsCible) + ' kg' : c ? esc(c.nom) : ({ perf: 'Performance', forme: 'Être en forme' }[S.but] || 'Ton objectif');
  function m(v, u, n) { return '<div><b>' + v + '<small>' + u + '</small></b><span>' + n + '</span></div>'; }
  return '<p class="pn-sur" data-c style="--c:0">' + esc(prenomCourt()) + ', ton plan</p>' + titre(S.duree + ' semaines')
    + '<div class="pn" data-c style="--c:2"><div class="pn-t"><span>' + but + '</span><button type="button" id="essayer">Essayer</button></div>'
    + '<div class="pn-k"><b>' + B.k.toLocaleString('fr-FR') + '</b><span>kcal par plat</span></div>'
    + '<div class="pn-m">' + m(B.p, 'g', 'Protéines') + m(B.g, 'g', 'Glucides') + m(B.l, 'g', 'Lipides') + '</div></div>'
    + '<p class="pn-note" data-c style="--c:3">Essayer : on démarre par une semaine, renouvelée chaque semaine, résiliable à tout moment. Estimation indicative, sans valeur médicale.</p>';
}
function versPlats(semaines) { location.href = 'parcours.html?depart=plats' + (semaines ? '&semaines=' + semaines : ''); }
function brancherPlan(el) { el.querySelector('#essayer').addEventListener('click', function () { versPlats(1); }); }

/* ─── Le rendu des résultats ─────────────────────────────────── */
function rendreResultat(A) {
  var c = comp(), h = '';
  var gain = A.temps ? A.temps.val - A.temps.aligne : 0;
  h += '<div class="res-hero">';
  if (A.temps) {
    h += '<p class="label" data-c style="--c:0">' + esc(prenomCourt()) + ', ton temps probable · ' + esc(c.nom) + (c.an !== '—' ? ' ' + c.an : '') + '</p>'
      + titreRes(hm(A.temps.val))
      + '<p class="fourchette" data-c style="--c:2">entre ' + hm(A.temps.bas) + ' et ' + hm(A.temps.haut) + '</p>';
    if (S.objectif === 'temps' && S.cible) {
      var e = A.temps.val - S.cible;
      h += '<p class="ecart" data-c style="--c:3">' + (e > 0
        ? 'Il te manque environ <b>' + hm(e) + '</b> sur ton objectif de ' + hm(S.cible) + '.' + (gain >= 1 ? ' Une alimentation alignée sur tes séances t’en ferait gagner près de <b>' + hm(gain) + '</b>.' : '')
        : 'Tu es dans le temps de ton objectif de ' + hm(S.cible) + ', avec environ <b>' + hm(-e) + '</b> de marge.') + '</p>';
    } else if (gain >= 1) {
      h += '<p class="ecart" data-c style="--c:3">Une alimentation alignée sur tes séances te ferait gagner près de <b>' + hm(gain) + '</b>.</p>';
    }
  } else {
    var ind = Math.round(100 * (.6 * Math.min(1, A.F) + .4 * A.N / 100));
    h += '<p class="label" data-c style="--c:0">' + esc(prenomCourt()) + ', ta préparation' + (c ? ' · ' + esc(c.nom) : '') + '</p>'
      + titreRes(ind + '<span style="font-size:.4em;color:var(--muted)"> / 100</span>');
    var kgSem = A.bilan / 7700;
    if (S.objectif === 'descendre' || S.objectif === 'monter' || S.objectif === 'seche' || S.objectif === 'masse') {
      h += '<p class="ecart" data-c style="--c:3">À ce rythme, ton poids évolue d’environ <b>' + (kgSem >= 0 ? '+' : '−') + Math.abs(kgSem).toFixed(1).replace('.', ',') + ' kg par semaine</b>'
        + (S.poidsCible ? ' ; il te faudrait <b>' + Math.max(0, Math.ceil(Math.abs(S.poidsCible - S.poids) / Math.max(.05, Math.abs(kgSem)))) + ' semaines</b> pour atteindre ' + S.poidsCible + ' kg' + ((S.poidsCible - S.poids) * kgSem < 0 ? ', mais dans le mauvais sens' : '') : '') + '.</p>';
    } else {
      h += '<p class="ecart" data-c style="--c:3">Ton entraînement compte pour 60 % de cet indice, ton alimentation pour 40 %.</p>';
    }
  }
  if (objPoids() && S.poidsCible && S.duree) {
    h += '<p class="ecart" data-c style="--c:4">Ton objectif : <b>' + String(S.poids).replace('.', ',') + ' → ' + S.poidsCible + ' kg en ' + S.duree + ' semaines</b>, soit environ ' + Math.round(Math.abs(A.ajKcal)) + ' kcal ' + (A.ajKcal < 0 ? 'de moins' : 'de plus') + ' que ta dépense chaque jour.</p>';
  }
  h += '</div>';

  /* Ce que l'analyse ne sait pas, dit avant la note. */
  if (!A.precis.ent || !A.precis.alim) {
    var manque = [!A.precis.ent ? 'ton programme d’entraînement' : '', !A.precis.alim ? 'tes repas, jour par jour' : ''].filter(Boolean);
    h += '<div class="precis" data-c style="--c:4"><b>Analyse moins précise</b><p>Il nous manque ' + manque.join(' et ') + ' : ' + (!A.precis.alim ? 'tes repas sont comptés comme des repas moyens' : 'ta dépense est estimée')
      + '. Tu peux compléter depuis ton compte, dans Mon profil.</p><a href="compte.html">Compléter mon profil</a></div>';
  }

  /* La note */
  var CR = [
    ['repart', 'Répartition des repas', 'Des repas réguliers, des protéines à chacun.'],
    ['qual', 'Qualité', 'Des aliments peu transformés, denses en nutriments.'],
    ['quant', 'Quantité', 'Ce que tu manges face à ce que tu dépenses, jour par jour.'],
    ['glucides', 'Glucides et phases d’effort', 'Assez de glucides, et au bon moment autour des séances.'],
    ['proteines', 'Protéines et récupération', 'La dose du jour, et le repas qui suit chaque séance.']
  ];
  h += '<section class="res-section"><h2>Ta note</h2><div class="note-globale"><b>' + Math.round(A.N) + '</b><span>/ 100 · ' + lettre(A.N)[0] + '</span></div>'
    + CR.map(function (x) { var v = Math.round(A.C[x[0]]); return '<div class="critere"><b>' + x[1] + '</b><em>' + v + '</em><div class="jauge"><i style="--v:' + v + '%"></i></div><p>' + x[2] + '</p></div>'; }).join('') + '</section>';

  /* Par jour */
  h += '<section class="res-section"><h2>Par jour</h2><div class="jours">' + A.JRS.map(function (j, i) {
    return '<div class="col"><span class="n">' + Math.round(j.note) + '</span><div class="barre-j' + (j.ses.length ? '' : ' repos') + '" style="--h:' + Math.max(8, j.note) + '%;--i:' + i + '"></div><span class="j">' + J1[i] + '</span></div>';
  }).join('') + '</div><div class="detail-jours">' + A.JRS.map(function (j) {
    return '<div class="ligne-j"><span class="nom">' + JOURS[j.d].slice(0, 3) + '.</span><span class="chiffres"><b>' + Math.round(j.tot.k) + '</b> / ' + Math.round(j.besoin) + ' kcal · glucides <b>' + j.gkg.toFixed(1).replace('.', ',') + '</b> / ' + j.gluCible.toFixed(1).replace('.', ',') + ' g/kg · protéines <b>' + Math.round(j.tot.p) + '</b> g'
      + (j.ses.length ? ' · ' + j.ses.length + ' séance' + (j.ses.length > 1 ? 's' : '') : ' · repos') + '</span>' + pill(j.note) + '</div>';
  }).join('') + '</div></section>';

  /* Par séance et par exercice */
  if (A.SEA.length) h += '<section class="res-section"><h2>Par séance et par exercice</h2>' + A.SEA.map(function (x) {
    var j = A.JRS[x.d], r = j.r;
    var av = REP[r[x.avant]] || {}, ap = REP[r[x.apres]] || {};
    var carbu = clamp(Math.round(j.tot.g / Math.max(1, j.gluCible * S.poids) * 100), 0, 140);
    var recup = clamp(Math.round((ap.p || 0) / Math.max(20, .3 * S.poids) * 100), 0, 140);
    var exos = x.s.exos.map(function (id) {
      var e = EXO[id]; if (!e) return '';
      var sp = e.d.indexOf(S.discipline) >= 0 ? 100 : e.d.length ? 68 : 55;
      var fuel = e.g === 3 ? Math.min(100, carbu) : e.g === 2 ? Math.min(100, (carbu + 100) / 2) : 95;
      var rc = Math.min(100, recup);
      /* Une moyenne GÉOMÉTRIQUE : un exercice très spécifique mal nourri
         n'est pas bien préparé. Une moyenne arithmétique le cachait (« Très
         bien » avec 27 % du carburant du jour, vu au banc). */
      var n = Math.pow(Math.max(5, sp), .2) * Math.pow(Math.max(5, fuel), .5) * Math.pow(Math.max(5, rc), .3);
      var dem = e.g === 3 ? 'glycogène très sollicité' : e.g === 2 ? 'glycogène sollicité' : 'peu de glycogène';
      return '<div class="exo"><b>' + e.nom + '</b>' + pill(n) + '<p>' + (sp === 100 ? (disc() && S.discipline !== 'autre' ? 'Spécifique ' + esc(disc().nom) : 'Exercice') : 'Complémentaire') + ' · ' + dem + (e.g === 3 ? ' · carburant du jour ' + Math.min(100, carbu) + ' %' : '') + '</p></div>';
    }).join('');
    return '<div class="carte-res"><div class="tete"><b>' + nomSession(x.k) + ' · ' + x.t.nom + '</b><span>' + hm(x.s.duree) + ' · ' + x.s.intensite + '/10 · ~' + Math.round(x.kcal) + ' kcal</span></div>'
      + '<p class="info">Avant : ' + esc((av.nom || '—').toLowerCase()) + ' · après : ' + esc((ap.nom || '—').toLowerCase()) + ' (' + (ap.p || 0) + ' g de protéines)</p>' + exos + '</div>';
  }).join('') + '</section>';

  /* Par repas */
  var vus = {};
  A.JRS.forEach(function (j) { SLOTS.forEach(function (sl) { var id = j.r[sl[0]]; if (id) (vus[id] = vus[id] || { n: 0, apres: 0, avant: 0 }).n++; }); });
  A.SEA.forEach(function (x) { var r = A.JRS[x.d].r; if (vus[r[x.apres]]) vus[r[x.apres]].apres++; if (vus[r[x.avant]]) vus[r[x.avant]].avant++; });
  var dose = Math.max(20, .3 * S.poids);
  var lr = Object.keys(vus).map(function (id) {
    var m = REP[id], v = vus[id];
    if (!m || m.q == null) return { m: m, v: v, n: 20, txt: 'Repas sauté ' + v.n + ' fois : une dose de protéines et d’énergie en moins.' };
    var pA = clamp(m.p / dose * 100, 0, 100);
    var role = v.apres ? (m.p >= dose * .85 ? 100 : 55) : v.avant ? (m.g / S.poids >= .9 ? 100 : 60) : 85;
    var n = .5 * m.q + .3 * pA + .2 * role;
    var txt = m.p + ' g de protéines, ' + m.g + ' g de glucides, ~' + m.k + ' kcal';
    if (v.apres && m.p < dose * .85) txt += ' · après séance, il manque ' + Math.round(dose - m.p) + ' g de protéines';
    else if (v.avant && m.g / S.poids < .9) txt += ' · un peu léger en glucides avant l’effort';
    return { m: m, v: v, n: n, txt: txt };
  }).sort(function (a, b) { return b.v.n - a.v.n; });
  if (A.precis.alim) h += '<section class="res-section"><h2>Par repas</h2>' + lr.map(function (x) {
    return '<div class="elem"><span class="e">' + x.m.e + '</span><b>' + x.m.nom + ' <span style="color:var(--muted);font-weight:300">· ' + x.v.n + '×</span></b>' + pill(x.n) + '<p>' + x.txt + '</p></div>';
  }).join('') + '</section>';

  /* Par ingrédient */
  var LG = listeGlucides();
  if (LG.length) h += '<section class="res-section"><h2>' + (S.glucides && S.glucides.length ? 'Tes glucides' : 'Par ingrédient') + '</h2>' + LG.map(function (id) {
    var x = ing(id);
    return '<div class="elem"><span class="e">' + x.e + '</span><b>' + x.nom + '</b>' + pill(NOTE_ING[x.n]) + '<p>' + x.pourquoi + '</p></div>';
  }).join('') + '</section>';

  /* Conseils */
  h += '<section class="res-section"><h2>Nos conseils</h2><ol class="conseils">' + conseils(A).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol></section>';

  h += '<div class="fin"><h2>Made For Me</h2><p>Natty calcule ces apports pour toi, séance par séance, et les cuisine. Tes plats arrivent dosés sur ta préparation.</p>'
    + '<div class="liens">' + (SUITE ? '<a class="btn-noir" href="' + esc(SUITE) + '">Continuer ma commande</a>' : '') + '<a class="btn-noir" href="plan.html">Recevoir mon plan de la semaine</a><a class="btn-noir" href="https://www.natty-nutrition.com/#made">Découvrir Made For Me</a><button type="button" class="lien-gris" id="recommencer">Refaire le test</button></div>'
    + '<p class="mention">Estimation indicative, sans valeur médicale. Les repas sont comptés en portions types et les besoins calculés avec la formule de Mifflin-St Jeor, les dépenses de tes séances (équivalents métaboliques) et les repères de l’ACSM et de l’ISSN pour les sportifs. Le temps probable part du temps d’un finisseur médian de l’épreuve, corrigé par ton volume, ton intensité, la spécificité de tes séances, ton âge, ton gabarit et ton alimentation. ' + (window.Natty && Natty.estConnecte && Natty.estConnecte() ? 'Tes réponses sont enregistrées dans ton compte.' : 'Sans compte, tes réponses restent sur cet appareil.') + '</p></div>';
  return h;
}
function titreRes(t) { return '<div class="grand" data-c style="--c:1">' + t + '</div>'; }

function conseils(A) {
  var L = [], P = S.poids;
  var jE = A.JRS.filter(function (j) { return j.ses.some(function (x) { return x.exig; }); });
  var gMoy = jE.length ? jE.reduce(function (a, j) { return a + j.gkg; }, 0) / jE.length : 0;
  var gCib = jE.length ? jE.reduce(function (a, j) { return a + j.gluCible; }, 0) / jE.length : 0;
  if (jE.length && gMoy < gCib - .8) {
    L.push({ p: 10, t: 'Avec ton taux de glucides (' + gMoy.toFixed(1).replace('.', ',') + ' g/kg pour environ ' + gCib.toFixed(1).replace('.', ',') + ' visés les jours d’entraînement), tes phases de récupération seront moins efficaces et tes séances intenses démarreront avec des réserves basses. Ajoute une portion de féculents au repas qui précède et à celui qui suit chaque grosse séance.' });
  }
  var post = A.SEA.filter(function (x) { var ap = REP[A.JRS[x.d].r[x.apres]] || {}; return x.s.type !== 'recup' && (ap.p || 0) < Math.max(20, .3 * P) * .85; });
  if (post.length) {
    var x = post[0], ap = REP[A.JRS[x.d].r[x.apres]] || { p: 0, nom: 'rien' };
    L.push({ p: 9, t: 'Après ta séance du ' + nomSession(x.k).toLowerCase() + ', ton repas (' + ap.nom.toLowerCase() + ') apporte ' + ap.p + ' g de protéines : vise ' + Math.round(Math.max(25, .3 * P)) + ' à ' + Math.round(Math.max(35, .4 * P)) + ' g pour lancer la récupération.' + (post.length > 1 ? ' C’est le cas pour ' + post.length + ' séances dans ta semaine.' : '') });
  }
  var sansPdj = A.SEA.filter(function (x) { return x.c === 'm' && x.exig && (REP[A.JRS[x.d].r.pdj] || {}).k < 50; });
  if (sansPdj.length) L.push({ p: 8, t: 'Tu t’entraînes le matin sans petit-déjeuner. Pour une séance courte et facile, ça passe ; pour une séance intense, une banane ou un porridge 60 à 90 minutes avant fait une vraie différence.' });
  var pMoy = A.JRS.reduce(function (a, j) { return a + j.pkg; }, 0) / 7;
  if (pMoy < A.protCible[0] - .1) L.push({ p: 7, t: 'Tes protéines tournent autour de ' + pMoy.toFixed(1).replace('.', ',') + ' g/kg par jour, sous les ' + A.protCible[0].toFixed(1).replace('.', ',') + ' recommandés pour ton objectif. Répartis-les sur trois repas plutôt que de tout miser sur le dîner.' });
  var def = A.JRS.filter(function (j) { return j.tot.k < j.besoin * .85; }).length, exc = A.JRS.filter(function (j) { return j.tot.k > j.besoin * 1.15; }).length;
  if (def >= 3) L.push({ p: 6, t: def + ' jours sur 7, tu manges nettement moins que ce que tu dépenses. Sur la durée, c’est la récupération et la progression qui trinquent avant la balance.' });
  if (exc >= 3) L.push({ p: 6, t: exc + ' jours sur 7, tes apports dépassent largement ta dépense. Garde les portions copieuses pour les jours de grosses séances.' });
  var mauvais = REPAS.filter(function (m) { return m.q != null && m.q < 35; }).map(function (m) { return m.id; });
  var nbM = 0; A.JRS.forEach(function (j) { SLOTS.forEach(function (sl) { if (mauvais.indexOf(j.r[sl[0]]) >= 0) nbM++; }); });
  if (nbM >= 3) L.push({ p: 5, t: nbM + ' repas par semaine sont très transformés (fast-food, viennoiseries, plats préparés). Remplacer la moitié d’entre eux suffit à remonter ta note de qualité.' });
  var ingM = listeGlucides().map(ing).filter(function (x) { return x.n === 'ma'; });
  if (ingM.length) L.push({ p: 4, t: 'Côté ingrédients, ' + ingM.map(function (x) { return x.nom.toLowerCase(); }).join(', ') + ' : ' + ingM[0].pourquoi.charAt(0).toLowerCase() + ingM[0].pourquoi.slice(1) + '. Garde-les pour l’exception.' });
  var sautes = A.JRS.reduce(function (a, j) { return a + j.sautes; }, 0);
  if (!A.precis.ent) L.push({ p: 2, t: 'Détaille ton programme d’entraînement depuis ton compte : tes besoins seront calculés séance par séance, plus estimés.' });
  if (sautes >= 3) L.push({ p: 5, t: 'Tu sautes ' + sautes + ' repas par semaine. Chaque repas manqué, c’est une dose de protéines en moins pour reconstruire ce que tes séances ont cassé.' });
  if (A.SEA.length && A.spec < .4 && comp() && disc()) L.push({ p: 3, t: 'Moins de ' + Math.round(A.spec * 100 + 1) + ' % de tes exercices sont spécifiques à ' + disc().nom + '. Pour ' + comp().nom + ', rapprocher tes séances des gestes de l’épreuve est le levier le plus direct.' });
  if (!L.length) L.push({ p: 1, t: 'Ta préparation est cohérente : tes apports suivent ta charge. Le prochain gain viendra de la régularité, semaine après semaine.' });
  L.push({ p: 0, t: 'Avec Made For Me, tes plats sont dosés sur ces besoins : plus de glucides les jours de grosses séances, la bonne dose de protéines après chaque effort.' });
  return L.sort(function (a, b) { return b.p - a.p; }).slice(0, 6).map(function (x) { return x.t; });
}

function brancherResultat(el) {
  var r = el.querySelector('#recommencer');
  if (r) r.addEventListener('click', function () { var p = S.prenom; S = neuf(); S.prenom = p; garder(); aller(0, -1); });
}

/* ─── Démarrage : on reprend où l'on s'était arrêté ───────────── */
function demarrer() {
  var Q = new URLSearchParams(location.search), sec = Q.get('section');
  /* L'accueil arrive avec l'objectif déjà choisi (?but=perdre|prendre|perf,
     &discipline=combat…). C'est la dernière intention du visiteur : elle
     remplace une réponse plus ancienne. */
  var but0 = BUTS.filter(function (b) { return b.id === Q.get('but'); })[0];
  if (but0) {
    if (S.but !== but0.id) { S.but = but0.id; S.objectif = but0.obj; S.poidsCible = null; S.cible = null; S.competition = ''; }
    var d0 = DISCIPLINES.filter(function (d) { return d.id === Q.get('discipline'); })[0];
    if (but0.id === 'perf' && d0 && S.discipline !== d0.id) { S.discipline = d0.id; S.competition = ''; S.objectif = ''; S.cible = null; S.seances = {}; }
    garder();
  }
  var l0 = parcours();
  var depart = Math.min(S.pas || 0, l0.length - 1);
  if (sec && SECTIONS[sec] && l0.indexOf(SECTIONS[sec]) >= 0) depart = l0.indexOf(SECTIONS[sec]);
  /* Une commande commence au début, ou droit sur l'objectif quand le profil
     est déjà connu. */
  if (COMMANDE) {
    var suite0 = S.but === 'perf' ? 'discipline' : 'poidsCible';
    depart = etatSections().profil ? Math.max(0, l0.indexOf(BUT0 ? (l0.indexOf(suite0) >= 0 ? suite0 : 'programme') : 'but')) : 0;
  }
  if (l0[depart] === 'calcul') depart = Math.max(0, depart - 1);
  aller(depart, 1);
}
/* Le compte peut avoir une version plus récente des réponses : on
   l'attend un instant (assets/prepa-compte.js), sans jamais bloquer. */
if (window.NattyPrepaPret && window.NattyPrepaPret.then) {
  var lance = false, go = function () { if (!lance) { lance = true; demarrer(); } };
  window.NattyPrepaPret.then(go, go); setTimeout(go, 1500);
} else demarrer();
})();
