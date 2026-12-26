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
// Le titre accepte des émojis (titre=":portugal: Portugal").
//
// Variante sélection nationale : club, sélections et buts à la place des
// nationalités, du salaire et du contrat.
//
//   [wrap=effectif style="selection" titre=":portugal: Portugal · Euro 2044"]
//   GB | :losc: LOSC | Diogo Costa | 24 | 45 M€ | 32 | 0 | 4 | 4.5 | !capitaine
//   [/wrap]
//
//   poste | club | nom | âge | valeur | sélections | buts | niveau | potentiel
//  - club : écusson en émoji, nom, ou les deux ; le nom passe sous le joueur
//  - valeur et potentiel facultatifs : on les retire de la ligne avec leur « | ».
//    Un nombre seul après l'âge (« 32 ») est lu comme les sélections. Sans aucun
//    potentiel dans le groupe, la colonne disparaît
//  - sélections et buts vides : « – »
//  - PRO disparaît, !u21… reste affiché après le nom, !forme est sans effet
//  - !binational : cartouche avant l'âge ; un drapeau dans le même champ montre
//    l'autre pays (« !binational :brazil: »)
//  - pied : total des sélections, des buts et des binationaux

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

// Icônes dessinées au trait : Tabler Icons (licence MIT), « crown », « diamond »,
// « circle-letter-c » et « repeat »
const TRACES = {
  couronne: ["M12 6l4 6l5 -4l-2 10h-14l-2 -10l5 4l4 -6"],
  diamant: [
    "M6 5h12l3 5l-8.5 9.5a.7 .7 0 0 1 -1 0l-8.5 -9.5l3 -5",
    "M10 12l-2 -2.2l.6 -1",
  ],
  capitaine: [
    "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
    "M14 10a2 2 0 1 0 -4 0v4a2 2 0 1 0 4 0",
  ],
  pret: [
    "M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3",
    "M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3",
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
  capitaine: { trait: "capitaine", titre: "Capitaine" },
  pret: { trait: "pret", titre: "Prêté" },
  "prêt": { trait: "pret", titre: "Prêté" },
};
const JEUNES = { u19: "U19", u21: "U21", u23: "U23", reserve: "RÉS", "réserve": "RÉS" };
const FORME = /^form[ée]s?$/;
const BINATIONAL = /^bi-?national(e|s|es)?$/;
const MARQUEUR = /(^|\s)!([a-zàâçéèêëîïôûù0-9-]+)(?=\s|$)/giu;

// retire les marqueurs « !… » de tous les champs
function lireMarqueurs(champs) {
  const trouves = { badges: [], equipe: "PRO", franchise: false, forme: false, binational: null };
  champs.forEach((c, rangChamp) => {
    c.texte = c.texte
      .replace(MARQUEUR, (tout, avant, mot) => {
        const cle = mot.toLowerCase();
        if (JEUNES[cle]) {
          trouves.equipe = JEUNES[cle];
        } else if (FORME.test(cle)) {
          trouves.forme = true;
        } else if (BINATIONAL.test(cle)) {
          // drapeaux du même champ : l'autre pays (le 2e champ est celui du club)
          trouves.binational = rangChamp === 1 ? [] : c.imgs.splice(0);
        } else if (MARQUEURS[cle]) {
          trouves.badges.push(MARQUEURS[cle]);
          trouves.franchise ||= cle === "franchise";
        } else {
          return tout;
        }
        c.marque = true;
        return avant;
      })
      .replace(/\s+/g, " ")
      .trim();
  });
  // un champ final qui ne contenait que des marqueurs ne compte pas
  while (champs.at(-1)?.marque && !champs.at(-1).texte && !champs.at(-1).imgs.length) {
    champs.pop();
  }
  return trouves;
}

function ligneEntete(selection) {
  const row = creer("div", "fms-effectif__ligne --entete");
  const colonnes = selection
    ? [
        ["pos", "Poste"],
        ["ico", ""],
        ["nat", "Club"],
        ["nom", "Joueur"],
        ["age", "Âge"],
        ["sel", "Sél."],
        ["buts", "Buts"],
        ["niv", "Niveau"],
        ["pot", "Potentiel"],
      ]
    : [
    ["pos", "Poste"],
    ["ico", ""],
    ["cat", ""],
    ["nat", "Nat."],
    ["nom", "Joueur"],
    ["forme", ""],
    ["age", "Âge"],
    ["niv", "Niveau"],
    ["pot", "Potentiel"],
      ];
  colonnes.forEach(([cl, t]) => row.appendChild(creer("span", `fms-effectif__${cl}`, t)));
  return row;
}

// « 32 », « 32 sél. » → 32 ; null si ce n'est pas un nombre
function nombre(champ) {
  const v = parseInt(champ?.texte, 10);
  return isNaN(v) ? null : v;
}

// copie d'un émoji du message, sans ses dimensions
function drapeau(img) {
  const c = img.cloneNode(true);
  c.removeAttribute("width");
  c.removeAttribute("height");
  c.removeAttribute("style");
  return c;
}

function ligneJoueur(champs, selection) {
  const m = lireMarqueurs(champs);
  let poste, nat, nom, age, valeur, salaire, contrat, niveau, potentiel, sel, buts;
  if (selection) {
    // ligne incomplète avec un nombre seul après l'âge : pas de valeur
    if (champs.length < 9 && /^(\d+|[-–])$/.test(champs[4]?.texte || "")) {
      champs.splice(4, 0, null);
    }
    [poste, nat, nom, age, valeur, sel, buts, niveau, potentiel] = champs;
    m.forme = false;
  } else {
    // 8 champs : pas de contrat
    if (champs.length === 8) {
      champs.splice(6, 0, null);
    }
    [poste, nat, nom, age, valeur, salaire, contrat, niveau, potentiel] = champs;
  }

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
  if (!selection) {
    row.appendChild(creer("span", "fms-effectif__cat", m.equipe));
  }

  const drapeaux = creer("span", "fms-effectif__nat");
  (nat?.imgs || []).slice(0, 2).forEach((i) => drapeaux.appendChild(drapeau(i)));
  if (!selection && !nat?.imgs?.length && nat?.texte) {
    drapeaux.appendChild(creer("span", "", nat.texte));
  }
  row.appendChild(drapeaux);

  const blocNom = creer("span", "fms-effectif__nom");
  blocNom.appendChild(creer("span", "fms-effectif__joueur", nom?.texte || "?"));
  m.badges.forEach((b) => {
    blocNom.appendChild(iconeTrait(b.trait, b.titre));
  });
  if (selection && m.equipe !== "PRO") {
    blocNom.appendChild(creer("span", "fms-effectif__cat", m.equipe));
  }
  if (selection && m.binational) {
    const bi = creer("span", "fms-effectif__forme", "Binational");
    bi.title = "Binational : peut être convoité par une autre sélection";
    m.binational.slice(0, 2).forEach((i) => bi.appendChild(drapeau(i)));
    blocNom.appendChild(bi);
  }
  row.appendChild(blocNom);

  // sous le nom : valeur · salaire · contrat, ou club · valeur en sélection
  const infos = creer("span", "fms-effectif__infos");
  [
    [selection ? nat : null, "Club"],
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
    forme.appendChild(creer("span", "fms-effectif__long", " au club"));
    forme.title = "Formé au club";
    row.appendChild(forme);
  }
  row.appendChild(creer("span", "fms-effectif__age", age?.texte || ""));
  const nbSel = nombre(sel);
  const nbButs = nombre(buts);
  if (selection) {
    [
      ["sel", nbSel, "sél.", "Sélections"],
      ["buts", nbButs, nbButs > 1 ? "buts" : "but", "Buts en sélection"],
    ].forEach(([cl, v, unite, titre]) => {
      const c = creer("span", `fms-effectif__${cl}`, v === null ? "–" : String(v));
      c.title = titre;
      row.appendChild(c);
      // sur mobile, les colonnes laissent place au texte
      if (v !== null) {
        const t = creer("span", "fms-effectif__mobile", `${v} ${unite}`);
        t.title = titre;
        infos.appendChild(t);
      }
    });
  }
  row.appendChild(etoiles(lireEtoiles(niveau?.texte), "fms-effectif__niv"));
  row.appendChild(etoiles(lireEtoiles(potentiel?.texte), "fms-effectif__pot"));

  return {
    row,
    age: parseInt(age?.texte, 10),
    forme: m.forme,
    binational: selection && !!m.binational,
    potentiel: lireEtoiles(potentiel?.texte) !== null,
    sel: nbSel,
    buts: nbButs,
  };
}

export function rendreEffectif(bloc) {
  if (bloc.dataset.fmsEffectif === "ok") {
    return;
  }
  bloc.dataset.fmsEffectif = "ok";

  const selection = /^s[ée]lections?$/i.test((bloc.dataset.style || "").trim());
  const racine = creer("div", `fms-effectif fms-visuel${selection ? " --selection" : ""}`);
  if (bloc.dataset.titre) {
    const tete = creer("div", "fms-effectif__tete");
    const titre = creer("span", "fms-effectif__titre");
    bloc.dataset.titre.split(/(:[\w+-]+:)/).forEach((morceau) => {
      const code = morceau.match(/^:([\w+-]+):$/)?.[1];
      titre.append((code && imageEmoji(code)) || morceau);
    });
    tete.appendChild(titre);
    racine.appendChild(tete);
  }

  const liste = creer("div", "fms-effectif__liste");
  liste.appendChild(ligneEntete(selection));
  const ages = [];
  let formes = 0;
  let binationaux = 0;
  let potentiels = 0;
  let totalSel = 0;
  let totalButs = 0;
  lireLignes(bloc).forEach((champs) => {
    const joueur = ligneJoueur(champs, selection);
    const { row, age, forme, sel, buts } = joueur;
    binationaux += joueur.binational ? 1 : 0;
    potentiels += joueur.potentiel ? 1 : 0;
    if (!isNaN(age)) {
      ages.push(age);
    }
    formes += forme ? 1 : 0;
    totalSel += sel || 0;
    totalButs += buts || 0;
    liste.appendChild(row);
  });
  racine.classList.toggle("--sans-potentiel", selection && !potentiels);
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
    if (totalSel) {
      texte += ` · ${totalSel} sélection${totalSel > 1 ? "s" : ""}`;
      texte += ` · ${totalButs} but${totalButs > 1 ? "s" : ""}`;
    }
    if (binationaux) {
      texte += ` · ${binationaux} ${binationaux > 1 ? "binationaux" : "binational"}`;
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
