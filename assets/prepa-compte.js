/* ═══════════════════════════════════════════════════════════════
   Natty — le questionnaire de préparation, rangé dans le compte
   (29/11/2026). Chargé APRÈS assets/core.js et AVANT
   assets/preparation.js, sur toute page qui lit les réponses
   (preparation.html, compte.html, carte.html, madeforme.html, plan.html).

   Deux sens :
   · à l'ouverture, la ligne `onboarding` du compte est relue ; si elle
     porte une version des réponses plus récente que celle de l'appareil,
     elle la remplace (`window.NattyPrepaPret`, que preparation.js attend
     au plus 1,5 s) ;
   · à chaque réponse, les réponses repartent dans `onboarding.preparation`
     avec les colonnes que le reste de l'app lit déjà (poids, taille, tdee,
     objectif…), deux secondes après la dernière frappe.

   ⚠️ La ligne est PATCHée par son `id`, jamais par `user_id` :
   `onboarding.user_id` n'a aucune contrainte d'unicité et la table a de
   vrais doublons (CLAUDE.md §4). On retient la plus renseignée.
   ⚠️ Sans session, rien ne part : les réponses restent sur l'appareil,
   et l'écran de résultat le dit.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var CLE = 'natty_prepa_v1';
  var ligneId = null, minuteur = 0, dernier = '';

  function uid() {
    if (!window.Natty || !Natty.estConnecte || !Natty.estConnecte()) return null;
    return (Natty.profil && (Natty.profil() || {}).sub) || Natty.USER_ID || null;
  }
  function lireLocal() { try { return JSON.parse(localStorage.getItem(CLE)); } catch (e) { return null; } }
  function richesse(o) {
    var n = 0;
    ['preparation', 'prenom', 'sexe', 'age', 'taille', 'poids', 'tdee', 'objectif_type'].forEach(function (k) { if (o[k] != null && o[k] !== '') n++; });
    return n + (o.preparation ? 10 : 0);
  }
  function versBut(t) { return t === 'perte_poids' ? 'perdre' : t === 'prise_masse' ? 'prendre' : t === 'maintien' ? 'forme' : ''; }

  window.NattyPrepaPret = (async function () {
    var u = uid(); if (!u) return null;
    var l = await Natty.sbFetch('onboarding?user_id=eq.' + encodeURIComponent(u)
      + '&select=id,preparation,prenom,sexe,age,taille,poids,objectif_type,objectif_valeur,objectif_semaines,created_at&order=created_at.desc');
    if (!Array.isArray(l) || !l.length) return null;
    var best = l.slice().sort(function (a, b) { return richesse(b) - richesse(a); })[0];
    ligneId = best.id;
    var loc = lireLocal(), dist = best.preparation;
    if (typeof dist === 'string') try { dist = JSON.parse(dist); } catch (e) { dist = null; }
    if (dist && typeof dist === 'object' && (!loc || (dist.maj || 0) > (loc.maj || 0))) {
      try { localStorage.setItem(CLE, JSON.stringify(dist)); } catch (e) {}
      if (window.NattyPrepa) NattyPrepa.remplacer(dist);
      return dist;
    }
    /* Un compte venu de l'ancien questionnaire : on reprend son profil
       plutôt que de lui faire retaper son poids. */
    if (!dist && (!loc || !loc.sexe) && best.poids) {
      var o = loc || {};
      o.prenom = o.prenom || best.prenom || '';
      if (best.sexe) o.sexe = best.sexe;
      if (best.age) o.age = +best.age;
      if (best.taille) o.taille = +best.taille;
      if (best.poids) o.poids = +best.poids;
      if (!o.but && versBut(best.objectif_type)) {
        o.but = versBut(best.objectif_type);
        o.objectif = o.but === 'perdre' ? 'seche' : o.but === 'prendre' ? 'masse' : 'forme';
        if (best.objectif_valeur) o.poidsCible = Math.round(+best.poids + +best.objectif_valeur);
        if (best.objectif_semaines) o.duree = +best.objectif_semaines;
      }
      o.maj = 1;
      if (window.NattyPrepa) NattyPrepa.remplacer(o); else try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) {}
    }
    return null;
  })().catch(function () { return null; });

  /* Les colonnes que le reste de l'app sait lire. */
  function colonnes(S) {
    var P = +S.poids, H = +S.taille, A = +S.age;
    var bH = 10 * P + 6.25 * H - 5 * A + 5, bF = 10 * P + 6.25 * H - 5 * A - 161;
    var bmr = Math.round(S.sexe === 'homme' ? bH : S.sexe === 'femme' ? bF : (bH + bF) / 2);
    var n = window.NattyPrepa ? NattyPrepa.sessions().length : 0;
    var act = S.programme !== 'oui' ? 'leger' : n >= 5 ? 'actif' : n >= 3 ? 'modere' : n >= 1 ? 'leger' : 'sedentaire';
    var coef = { sedentaire: 1.2, leger: 1.375, modere: 1.55, actif: 1.725 }[act];
    var o = S.objectif;
    var type = (o === 'seche' || o === 'descendre') ? 'perte_poids' : (o === 'masse' || o === 'monter') ? 'prise_masse' : 'maintien';
    /* `parPlat` : les macros montrées au client, relues telles quelles par le CRM. */
    var pp = null; try { if (window.NattyPrepa && NattyPrepa.complet()) pp = NattyPrepa.besoins().plat; } catch (e) {}
    var c = {
      preparation: Object.assign({}, S, { parPlat: pp }), prenom: S.prenom || null, sexe: S.sexe || null, age: A || null, taille: H || null, poids: P || null,
      activite: act, bmr: bmr || null, tdee: bmr ? Math.round(bmr * coef) : null,
      objectif_type: S.but ? type : null,
      objectif_valeur: S.poidsCible ? Math.round((S.poidsCible - P) * 10) / 10 : 0,
      objectif_semaines: S.duree || null
    };
    if (S.nutritionniste) c.nutritionniste_id = S.nutritionniste;
    if (S.prefs && S.prefs.regime) {
      c.regime = S.prefs.regime;
      /* ⚠️ Deux colonnes de type LISTE (text[]) : un texte y est refusé, et
         c'est toute la ligne qui n'était pas enregistrée (30/12/2026). */
      c.allergies = (S.prefs.allergies || []).slice();
      c.aliments_refuses = String(S.prefs.refus || '').split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    }
    return c;
  }

  /* parcours.html : une commande sans compte transmet ces mêmes colonnes. */
  window.NattyPrepaColonnes = colonnes;

  async function envoyer(S) {
    var u = uid(); if (!u || !S || !S.sexe) return;
    var corps = colonnes(S), sig = JSON.stringify(corps);
    if (sig === dernier) return;
    try {
      await (window.NattyPrepaPret || Promise.resolve());
      if (ligneId) await Natty.sbPatch('onboarding?id=eq.' + encodeURIComponent(ligneId), corps);
      else {
        corps.user_id = u; corps.completed = false;
        var r = await Natty.sbPost('onboarding', corps);
        if (Array.isArray(r) && r[0] && r[0].id) ligneId = r[0].id;
        else {
          var l = await Natty.sbFetch('onboarding?user_id=eq.' + encodeURIComponent(u) + '&select=id&order=created_at.desc&limit=1');
          if (l && l[0]) ligneId = l[0].id;
        }
      }
      dernier = sig;
    } catch (e) {}
  }
  window.NattyPrepaSurChange = function (S) {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { envoyer(JSON.parse(JSON.stringify(S))); }, 2000);
  };
  /* Le dernier mot part même si l'on quitte la page dans les deux secondes. */
  window.addEventListener('pagehide', function () {
    if (!minuteur) return;
    clearTimeout(minuteur);
    var S = lireLocal(); if (S) envoyer(S);
  });
  window.NattyPrepaEnvoyer = function () { var S = lireLocal(); return envoyer(S); };

  /* Les liens vers le site portent l'indice « connecté », pour que son
     menu dise « Mon profil » (le site ne peut pas lire cette session). */
  function marquerLiensSite() {
    if (!uid()) return;
    var S = lireLocal() || {}, p = encodeURIComponent(String(S.prenom || 'moi').trim().slice(0, 30));
    document.querySelectorAll('a[href^="https://www.natty-nutrition.com"]').forEach(function (a) {
      if (a.getAttribute('href').indexOf('#') < 0) a.setAttribute('href', a.getAttribute('href') + '#natty-connecte=' + p);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', marquerLiensSite); else marquerLiensSite();
})();
