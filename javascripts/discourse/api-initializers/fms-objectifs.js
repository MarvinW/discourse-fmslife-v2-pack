// Module « objectifs » du FMSLife Pack : attentes de la direction façon FM
//
//   [wrap=objectifs titre="Attentes de la direction" saison="2046/47" confiance="78"]
//   Championnat | Terminer dans le top 4 | atteint | essentiel
//   Coupe | Atteindre les demi-finales | en cours | important
//   Europe | Sortir de la phase de ligue | raté | souhaité
//   Jeunes | Lancer des joueurs du centre de formation | dépassé
//   Finances | Respecter le budget salarial | en cours | essentiel
//   Le président salue une saison ambitieuse mais attend un trophée.
//   [/wrap]
//
//  - une ligne par objectif : domaine | objectif | statut | importance
//    statut : atteint (réussi, ok), dépassé, en cours (par défaut), menacé
//    (en danger), raté (échoué, manqué) ;
//    importance : essentiel / important / souhaité (facultative)
//  - lignes sans « | » : commentaire de la direction, en bas
//  - confiance : 0 à 100 (jauge et mention) ou une note de A à F
//  - bilan des objectifs atteints calculé en bas

import { apiInitializer } from "discourse/lib/api";
import { normaliser } from "../lib/fms-normaliser";

function creer(tag, classe, texte) {
  const el = document.createElement(tag);
  if (classe) {
    el.className = classe;
  }
  if (texte !== undefined) {
    el.textContent = texte;
  }
  return el;
}

const simplifier = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

// lignes du bloc : chaque champ garde ses nœuds (gras, émojis, liens…)
function lireLignes(bloc) {
  const lignes = [];
  bloc.querySelectorAll(":scope > p, :scope > ul > li, :scope > ol > li").forEach((p) => {
    let courante = [];
    p.childNodes.forEach((n) => {
      if (n.nodeName === "BR") {
        lignes.push(courante);
        courante = [];
      } else {
        courante.push(n);
      }
    });
    lignes.push(courante);
  });
  return lignes
    .map((noeuds) => {
      const champs = [[]];
      noeuds.forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE && n.textContent.includes("|")) {
          n.textContent.split("|").forEach((m, i) => {
            if (i > 0) {
              champs.push([]);
            }
            if (m) {
              champs.at(-1).push(document.createTextNode(m));
            }
          });
        } else {
          champs.at(-1).push(n);
        }
      });
      return champs.map((c) => ({
        noeuds: c,
        texte: c.map((n) => n.textContent).join("").replace(/\s+/g, " ").trim(),
      }));
    })
    .filter((c) => c.length > 1 || c[0].texte || c[0].noeuds.some((n) => n.nodeName === "IMG"));
}

const ICONES = {
  ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="currentColor"/></svg>',
  cours: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  danger: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l6.5 11.5h-13z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 6.5v3.2M8 11.6v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  rate: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};

const STATUTS = [
  { re: /^(depasse|exceede?|surpasse)/, cle: "plus", libelle: "Dépassé" },
  { re: /^(atteint|reussi|ok|valide|accompli|fait)/, cle: "ok", libelle: "Atteint" },
  { re: /^(menace|en danger|danger|risque|limite)/, cle: "danger", libelle: "Menacé" },
  { re: /^(rate|echoue|manque|perdu|non atteint|ko)/, cle: "rate", libelle: "Raté" },
  { re: /^(en cours|cours|a venir|encours)/, cle: "cours", libelle: "En cours" },
];

function lireStatut(t) {
  const s = simplifier(t);
  const trouve = STATUTS.find((x) => x.re.test(s));
  if (trouve) {
    return trouve;
  }
  return { cle: "cours", libelle: t || "En cours" };
}

function lireImportance(t) {
  const s = simplifier(t);
  if (!s) {
    return null;
  }
  if (/^(essentiel|indispensable|prioritaire|crucial|obligatoire|vital)/.test(s)) {
    return { cle: "haute", libelle: "Essentiel" };
  }
  if (/^(important|eleve|haute?)/.test(s)) {
    return { cle: "moyenne", libelle: "Important" };
  }
  if (/^(souhait|bonus|secondaire|faible|basse?)/.test(s)) {
    return { cle: "basse", libelle: "Souhaité" };
  }
  return { cle: "moyenne", libelle: t };
}

// confiance : nombre 0-100 ou note A-F
function lireConfiance(t) {
  if (!t) {
    return null;
  }
  const note = t.trim().toUpperCase().match(/^([A-F])([+-]?)$/);
  let v;
  if (note) {
    v = { A: 92, B: 76, C: 58, D: 40, E: 24, F: 10 }[note[1]] + (note[2] === "+" ? 5 : note[2] === "-" ? -5 : 0);
  } else {
    v = parseFloat(t.replace(",", "."));
    if (!Number.isFinite(v)) {
      return null;
    }
  }
  v = Math.max(0, Math.min(100, v));
  const [cle, mention] =
    v >= 85
      ? ["excellente", "Excellente"]
      : v >= 65
        ? ["bonne", "Bonne"]
        : v >= 45
          ? ["moyenne", "Moyenne"]
          : v >= 25
            ? ["fragile", "Fragile"]
            : ["critique", "Critique"];
  return { v, cle, mention, note: note ? t.trim().toUpperCase() : `${Math.round(v)} %` };
}

export function rendreObjectifs(bloc) {
  if (bloc.dataset.fmsObjectifs === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  const objectifs = lignes.filter((c) => c.length > 1);
  const commentaires = lignes.filter((c) => c.length === 1);
  if (!objectifs.length) {
    return;
  }
  bloc.dataset.fmsObjectifs = "ok";

  const racine = creer("div", "fms-objectifs fms-visuel");

  // --- en-tête : titre, saison, confiance
  const tete = creer("div", "fms-objectifs__tete");
  const titres = creer("div", "fms-objectifs__titres");
  titres.appendChild(creer("div", "fms-objectifs__titre", d.titre || "Attentes de la direction"));
  if (d.saison) {
    titres.appendChild(creer("div", "fms-objectifs__saison", `Saison ${d.saison}`));
  }
  tete.appendChild(titres);

  const conf = lireConfiance(d.confiance);
  if (conf) {
    const bloc_ = creer("div", `fms-objectifs__confiance --${conf.cle}`);
    const haut = creer("div", "fms-objectifs__confiance-haut");
    haut.appendChild(creer("span", "fms-objectifs__confiance-lib", "Confiance de la direction"));
    haut.appendChild(creer("b", "", `${conf.mention} · ${conf.note}`));
    bloc_.appendChild(haut);
    const jauge = creer("div", "fms-objectifs__jauge");
    const barre = creer("span", "");
    barre.style.width = `${conf.v}%`;
    jauge.appendChild(barre);
    bloc_.appendChild(jauge);
    tete.appendChild(bloc_);
  }
  racine.appendChild(tete);

  // --- objectifs
  const liste = creer("div", "fms-objectifs__liste");
  const compte = { ok: 0, total: 0 };
  objectifs.forEach((champs) => {
    // « objectif » seul + statut (2 champs) : pas de domaine
    const [dom, obj, st, imp] = champs.length === 2 ? [null, champs[0], champs[1], null] : champs;
    const statut = lireStatut(st?.texte);
    const importance = lireImportance(imp?.texte);
    compte.total++;
    if (statut.cle === "ok" || statut.cle === "plus") {
      compte.ok++;
    }

    const ligne = creer("div", `fms-objectifs__ligne --${statut.cle}`);
    if (dom?.texte) {
      const dm = creer("span", "fms-objectifs__domaine");
      dom.noeuds.forEach((n) => dm.appendChild(n));
      ligne.appendChild(dm);
    }
    const texte = creer("span", "fms-objectifs__texte");
    obj?.noeuds.forEach((n) => texte.appendChild(n));
    if (importance) {
      texte.appendChild(creer("span", `fms-objectifs__importance --${importance.cle}`, importance.libelle));
    }
    ligne.appendChild(texte);
    const badge = creer("span", "fms-objectifs__statut");
    badge.innerHTML = ICONES[statut.cle];
    badge.appendChild(creer("span", "", statut.libelle));
    ligne.appendChild(badge);
    liste.appendChild(ligne);
  });
  racine.appendChild(liste);

  // --- bilan
  const bilan = creer("div", "fms-objectifs__bilan");
  bilan.appendChild(creer("span", "", "Objectifs atteints"));
  bilan.appendChild(creer("b", "", `${compte.ok} / ${compte.total}`));
  racine.appendChild(bilan);

  // --- commentaire de la direction
  if (commentaires.length) {
    const c = creer("div", "fms-objectifs__commentaire");
    commentaires.forEach((champs, i) => {
      if (i > 0) {
        c.appendChild(document.createElement("br"));
      }
      champs[0].noeuds.forEach((n) => c.appendChild(n));
    });
    racine.appendChild(c);
  }

  bloc.classList.add("fms-objectifs-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_objectifs) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="objectifs"]').forEach((b) => {
        normaliser(b);
        rendreObjectifs(b);
      });
    },
    { id: "fms-objectifs" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_objectifs",
      group: "extras",
      icon: "list-check",
      title: themePrefix("objectifs.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=objectifs saison="2046/47" confiance="70"]\n',
          "\n[/wrap]",
          themePrefix("objectifs.exemple"),
          { multiline: false }
        ),
    });
  });
});
