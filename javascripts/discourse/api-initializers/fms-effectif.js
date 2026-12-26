// Module « effectif » du FMSLife Pack
//
//   [wrap=effectif titre="Effectif 2044/45"]
//   GB | :portugal: | Diogo Costa | 24 | 45 M€ | 80 k€ | 2028 | 4 | 4.5 | !capitaine
//   DC | :portugal: :brazil: | Quansah | 19 | 12 M€ | 9 k€ | 2027 | 2.5 | 4.5 | !pepite !u19
//   BU | :portugal: | S.Mata | 27 | 80 M€ | 150 k€ | 2029 | 5 | 5 | !franchise
//   [/wrap]
//
// Une ligne par joueur :
//   poste | nationalités | nom | âge | valeur | salaire | contrat | niveau | potentiel
//  - poste : GB, DC, DD, DG, MDC, MC, MOC, AD, AG, BU… (FR ou EN) ; affiché en
//    premier, il donne la couleur de la ligne (gardien, défenseur, milieu,
//    attaquant, buteur) et la place du point sur le mini-terrain
//  - nationalités : un ou deux drapeaux en émoji (:portugal: :brazil:)
//  - contrat facultatif : avec 8 champs, il n'y a pas de colonne contrat
//  - niveau et potentiel : étoiles de 0 à 5, demi-étoiles acceptées (3.5, 3,5, 3½) ;
//    couleur selon la note : neutre, bronze, argent, or, diamant (5)
//  - marqueurs n'importe où dans la ligne : !franchise (couronne), !pepite
//    (diamant), !capitaine (C), !pret (prêté), !forme (cartouche « Formé au
//    club » avant l'âge, à la couleur du thème ou du jelly) ; !u19, !u21, !u23 ou !reserve pour
//    les jeunes / la réserve (sinon PRO)
// Pied : nombre de joueurs, âge moyen et, s'il y en a, joueurs formés au club.

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";
import { emojiUrlFor } from "discourse/lib/text";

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

function imageEmoji(code, titre) {
  const url = emojiUrlFor(code);
  if (!url) {
    return null;
  }
  const img = creer("img", "emoji");
  img.src = url;
  img.alt = `:${code}:`;
  img.title = titre || `:${code}:`;
  return img;
}

// Lignes (séparées par <br> ou paragraphe) découpées en champs au « | » ;
// chaque champ garde toutes ses images (drapeaux).
function lireLignes(bloc) {
  const lignes = [];
  bloc.querySelectorAll(":scope > p").forEach((p) => {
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
      const champs = [{ imgs: [], texte: "" }];
      const ajouterTexte = (texte) =>
        texte.split("|").forEach((morceau, i) => {
          if (i > 0) {
            champs.push({ imgs: [], texte: "" });
          }
          champs.at(-1).texte += morceau;
        });
      for (const n of noeuds) {
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img) {
          champs.at(-1).imgs.push(img);
        } else {
          ajouterTexte(n.textContent || "");
        }
      }
      champs.forEach((c) => (c.texte = c.texte.replace(/\s+/g, " ").trim()));
      return champs;
    })
    .filter((c) => c.length > 1 || c[0].imgs.length || c[0].texte);
}

// familles de postes : icône, libellé
const FAMILLES = {
  g: { nom: "Gardien" },
  d: { nom: "Défenseur" },
  m: { nom: "Milieu" },
  a: { nom: "Attaquant" },
  b: { nom: "Buteur" },
};
const POSTES = {
  g: "G GB GK GAR",
  d: "D DC DD DG DLD DLG LD LG LIB CB LB RB LWB RWB WB DEF DCD DCG",
  m: "M MC MDC MD MG MOC MOD MOG MO MR ML CM DM AM MIL MDF RM LM MCD MCG",
  a: "A AD AG AT ATT AIL W LW RW SS ATTD ATTG",
  b: "BU BT ST BUT CF AC AVC ATC",
};
const FAMILLE_DU_POSTE = {};
Object.entries(POSTES).forEach(([f, liste]) =>
  liste.split(" ").forEach((p) => (FAMILLE_DU_POSTE[p] = f))
);

function codePoste(poste) {
  return (poste || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[\s/,;-]+/)[0];
}

function famille(poste) {
  return FAMILLE_DU_POSTE[codePoste(poste)] || null;
}

// position du point sur le mini-terrain (x, y en %, l'attaque vers le haut)
const HAUTEUR = { g: 90, d: 73, m: 50, a: 27, b: 13 };
const HAUTEUR_POSTE = {
  MDC: 62, DM: 62, CDM: 62, MCD: 62,
  MOC: 36, MO: 36, AM: 36, CAM: 36, MOD: 34, MOG: 34,
  LWB: 64, RWB: 64, WB: 64, DLD: 64, DLG: 64,
  SS: 22, AC: 18, AVC: 18, ATC: 18,
};
function coordonnees(poste, f) {
  const c = codePoste(poste);
  const y = HAUTEUR_POSTE[c] ?? HAUTEUR[f] ?? 50;
  const cote = f && f !== "g" && f !== "b";
  let x = 50;
  if (/^(DCD|MCD)$/.test(c)) {
    x = 64;
  } else if (/^(DCG|MCG)$/.test(c)) {
    x = 36;
  } else if (cote && (/^R/.test(c) || (/D$/.test(c) && c !== "D"))) {
    x = 82;
  } else if (cote && (/^L/.test(c) || /G$/.test(c))) {
    x = 18;
  }
  return [x, y];
}

// petit terrain vu de dessus, point à la couleur du poste
function miniTerrain(poste, f) {
  const [x, y] = coordonnees(poste, f);
  const el = creer("span", "fms-effectif__ico");
  el.title = f ? FAMILLES[f].nom : "";
  el.innerHTML = `<svg viewBox="0 0 20 28" aria-hidden="true"><rect x="0.75" y="0.75" width="18.5" height="26.5" rx="1.5" class="t-fond"/><g class="t-lignes"><line x1="0.75" y1="14" x2="19.25" y2="14"/><circle cx="10" cy="14" r="3"/><rect x="5" y="0.75" width="10" height="4.5"/><rect x="5" y="22.75" width="10" height="4.5"/></g><circle cx="${(x / 100) * 20}" cy="${(y / 100) * 28}" r="3.4" class="t-point"/></svg>`;
  return el;
}

// « 4.5 », « 4,5 », « 4½ », « 4 » → 0 à 5 par demi-étoile (null si absent)
function lireEtoiles(texte) {
  const m = (texte || "").replace(",", ".").match(/(\d(?:\.\d+)?)\s*(½)?/);
  if (!m) {
    return null;
  }
  const v = parseFloat(m[1]) + (m[2] ? 0.5 : 0);
  return Math.min(5, Math.max(0, Math.round(v * 2) / 2));
}

function rang(v) {
  if (v >= 5) {
    return "diamant";
  }
  if (v >= 4) {
    return "or";
  }
  if (v >= 3) {
    return "argent";
  }
  if (v >= 2) {
    return "bronze";
  }
  return "neutre";
}

function etoiles(v, classe) {
  const el = creer("span", `fms-effectif__etoiles fv-etoiles ${classe}`);
  if (v === null) {
    return el;
  }
  el.classList.add(`--${rang(v)}`);
  el.title = `${String(v).replace(".", ",")} / 5`;
  const s = creer("span", "fv-note", "★★★★★");
  s.style.setProperty("--pct", `${(v / 5) * 100}%`);
  el.appendChild(s);
  return el;
}

// Icônes dessinées au trait : Tabler Icons (licence MIT), « crown » et « diamond »
const TRACES = {
  couronne: ["M12 6l4 6l5 -4l-2 10h-14l-2 -10l5 4l4 -6"],
  diamant: [
    "M6 5h12l3 5l-8.5 9.5a.7 .7 0 0 1 -1 0l-8.5 -9.5l3 -5",
    "M10 12l-2 -2.2l.6 -1",
  ],
};
function iconeTrait(nom, titre) {
  const el = creer("span", `fms-effectif__trait --${nom}`);
  el.title = titre;
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", titre);
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${TRACES[nom]
    .map((d) => `<path d="${d}"/>`)
    .join("")}</svg>`;
  return el;
}

const MARQUEURS = {
  franchise: { trait: "couronne", titre: "Franchise player" },
  pepite: { trait: "diamant", titre: "Jeune pépite" },
  "pépite": { trait: "diamant", titre: "Jeune pépite" },
  capitaine: { lettre: "C", titre: "Capitaine" },
  pret: { icone: "repeat", titre: "Prêté" },
  "prêt": { icone: "repeat", titre: "Prêté" },
};
const JEUNES = { u19: "U19", u21: "U21", u23: "U23", reserve: "RÉS", "réserve": "RÉS" };
const FORME = /^form[ée]s?$/;
const MARQUEUR = /(^|\s)!([a-zàâçéèêëîïôûù0-9-]+)(?=\s|$)/giu;

// retire les marqueurs « !… » de tous les champs
function lireMarqueurs(champs) {
  const trouves = { badges: [], equipe: "PRO", franchise: false, forme: false };
  champs.forEach((c) => {
    c.texte = c.texte
      .replace(MARQUEUR, (tout, avant, mot) => {
        const cle = mot.toLowerCase();
        if (JEUNES[cle]) {
          trouves.equipe = JEUNES[cle];
        } else if (FORME.test(cle)) {
          trouves.forme = true;
        } else if (MARQUEURS[cle]) {
          trouves.badges.push(MARQUEURS[cle]);
          trouves.franchise ||= cle === "franchise";
        } else {
          return tout;
        }
        return avant;
      })
      .replace(/\s+/g, " ")
      .trim();
  });
  return trouves;
}

function ligneEntete() {
  const row = creer("div", "fms-effectif__ligne --entete");
  [
    ["pos", "Poste"],
    ["ico", ""],
    ["cat", ""],
    ["nat", "Nat."],
    ["nom", "Joueur"],
    ["forme", ""],
    ["age", "Âge"],
    ["niv", "Niveau"],
    ["pot", "Potentiel"],
  ].forEach(([cl, t]) => row.appendChild(creer("span", `fms-effectif__${cl}`, t)));
  return row;
}

function ligneJoueur(champs) {
  const m = lireMarqueurs(champs);
  const sansContrat = champs.length === 8;
  const [poste, nat, nom, age, valeur, salaire, ...reste] = champs;
  const [contrat, niveau, potentiel] = sansContrat
    ? [null, reste[0], reste[1]]
    : reste;

  const f = famille(poste?.texte);
  const row = creer(
    "div",
    `fms-effectif__ligne${f ? ` --${f}` : ""}${m.franchise ? " --franchise" : ""}${
      m.equipe !== "PRO" ? " --jeune" : ""
    }`
  );

  const pos = creer("span", "fms-effectif__pos", poste?.texte || "");
  if (f) {
    pos.title = FAMILLES[f].nom;
  }
  row.appendChild(pos);
  row.appendChild(miniTerrain(poste?.texte, f));
  row.appendChild(creer("span", "fms-effectif__cat", m.equipe));

  const drapeaux = creer("span", "fms-effectif__nat");
  (nat?.imgs || []).slice(0, 2).forEach((i) => {
    const c = i.cloneNode(true);
    c.removeAttribute("width");
    c.removeAttribute("height");
    c.removeAttribute("style");
    drapeaux.appendChild(c);
  });
  if (!nat?.imgs?.length && nat?.texte) {
    drapeaux.appendChild(creer("span", "", nat.texte));
  }
  row.appendChild(drapeaux);

  const blocNom = creer("span", "fms-effectif__nom");
  blocNom.appendChild(creer("span", "fms-effectif__joueur", nom?.texte || "?"));
  m.badges.forEach((b) => {
    if (b.lettre) {
      const c = creer("span", "fms-effectif__capitaine", b.lettre);
      c.title = b.titre;
      blocNom.appendChild(c);
    } else if (b.trait) {
      blocNom.appendChild(iconeTrait(b.trait, b.titre));
    } else {
      const i = imageEmoji(b.icone, b.titre);
      if (i) {
        i.classList.add("fms-effectif__badge");
        blocNom.appendChild(i);
      }
    }
  });
  row.appendChild(blocNom);

  // valeur · salaire · contrat, sous le nom
  const infos = creer("span", "fms-effectif__infos");
  [
    [valeur, "Valeur"],
    [salaire, "Salaire"],
    [contrat, "Fin de contrat"],
  ].forEach(([c, t]) => {
    if (c?.texte) {
      // salaire : « / mois » ajouté s'il n'y a pas déjà une période
      const texte =
        c === salaire && !/\/|mois|sem|an\b|par\b/i.test(c.texte)
          ? `${c.texte} / mois`
          : c.texte;
      const s = creer("span", "", texte);
      s.title = t;
      infos.appendChild(s);
    }
  });
  row.appendChild(infos);

  // « Formé au club », réduit à « Formé » quand la place manque
  if (m.forme) {
    const forme = creer("span", "fms-effectif__forme", "Formé");
    forme.appendChild(creer("span", "", " au club"));
    forme.title = "Formé au club";
    row.appendChild(forme);
  }
  row.appendChild(creer("span", "fms-effectif__age", age?.texte || ""));
  row.appendChild(etoiles(lireEtoiles(niveau?.texte), "fms-effectif__niv"));
  row.appendChild(etoiles(lireEtoiles(potentiel?.texte), "fms-effectif__pot"));

  return { row, age: parseInt(age?.texte, 10), forme: m.forme };
}

export function rendreEffectif(bloc) {
  if (bloc.dataset.fmsEffectif === "ok") {
    return;
  }
  bloc.dataset.fmsEffectif = "ok";

  const racine = creer("div", "fms-effectif fms-visuel");
  if (bloc.dataset.titre) {
    const tete = creer("div", "fms-effectif__tete");
    tete.appendChild(creer("span", "fms-effectif__titre", bloc.dataset.titre));
    racine.appendChild(tete);
  }

  const liste = creer("div", "fms-effectif__liste");
  liste.appendChild(ligneEntete());
  const ages = [];
  let formes = 0;
  lireLignes(bloc).forEach((champs) => {
    const { row, age, forme } = ligneJoueur(champs);
    if (!isNaN(age)) {
      ages.push(age);
    }
    formes += forme ? 1 : 0;
    liste.appendChild(row);
  });
  // la colonne du cartouche n'existe que si elle sert
  liste.classList.toggle("--formes", formes > 0);
  racine.appendChild(liste);

  const nb = liste.children.length - 1;
  if (nb) {
    const pied = creer("div", "fms-effectif__pied");
    let texte = `${nb} joueur${nb > 1 ? "s" : ""}`;
    if (ages.length) {
      const moy = ages.reduce((a, b) => a + b, 0) / ages.length;
      texte += ` · âge moyen ${moy.toFixed(1).replace(".", ",")} ans`;
    }
    if (formes) {
      const pct = Math.round((formes / nb) * 100);
      texte += ` · ${formes} formé${formes > 1 ? "s" : ""} au club (${pct} %)`;
    }
    pied.textContent = texte;
    racine.appendChild(pied);
  }

  bloc.classList.add("fms-effectif-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_effectif) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem
        .querySelectorAll('div.d-wrap[data-wrap="effectif"]')
        .forEach((b) => {
          normaliser(b);
          rendreEffectif(b);
        });
    },
    { id: "fms-effectif" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_effectif",
    icon: "users",
    title: themePrefix("effectif.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=effectif titre="Effectif"]\n',
        "\n[/wrap]",
        themePrefix("effectif.exemple"),
        { multiline: false }
      ),
  });
});
