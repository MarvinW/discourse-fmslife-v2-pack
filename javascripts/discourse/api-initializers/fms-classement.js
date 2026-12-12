// Module « classement » du FMSLife Pack
//
//   [wrap=classement championnat=liga-portugal titre="Liga Portugal 2044/45"]
//   :vianense: *Vianense | 34 25 7 2 76 19
//   :sl_benfica: Benfica | 34 23 8 3 85 33
//   [/wrap]
//
// Une ligne par équipe, dans l'ordre du classement : logo nom | J G N P Bm Be [Pts]
//  - la différence de buts et les points (3 par victoire, 1 par nul) sont calculés ;
//    un 7e nombre remplace les points calculés (pénalité, bonus…)
//  - « * » devant le nom met l'équipe en surbrillance
// Paramètres facultatifs :
//  - championnat : colore seul les places (titre, Europe, montée, barrages, relégation)
//  - zones="1:champion, 2-4:ldc, 18-20:relegation" : remplace ou complète les zones
//  - debut=8 : rang de la première ligne (extrait de classement)
//  - titre : texte de la pastille

import { apiInitializer } from "discourse/lib/api";

// Types de zones : libellé de la légende (couleurs dans scss/classement.scss)
const ZONES = {
  champion: "Champion",
  ldc: "Ligue des champions",
  le: "Ligue Europa",
  lec: "Ligue Conférence",
  montee: "Montée",
  "barrage-montee": "Barrages d'accession",
  barrage: "Barrage de relégation",
  relegation: "Relégation",
};

// Formats des championnats (saison 2025-2026). Une sauvegarde FM peut différer
// (coefficient UEFA, coupes nationales) : le paramètre zones= permet d'ajuster.
const CHAMPIONNATS = {
  ligue1: {
    nom: "Ligue 1",
    zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 16:barrage, 17-18:relegation",
  },
  ligue2: {
    nom: "Ligue 2",
    zones: "1-2:montee, 3-5:barrage-montee, 16:barrage, 17-18:relegation",
  },
  premierleague: {
    nom: "Premier League",
    zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation",
  },
  championship: {
    nom: "Championship",
    zones: "1-2:montee, 3-6:barrage-montee, 22-24:relegation",
  },
  leagueone: {
    nom: "League One",
    zones: "1-2:montee, 3-6:barrage-montee, 21-24:relegation",
  },
  leaguetwo: {
    nom: "League Two",
    zones: "1-3:montee, 4-7:barrage-montee, 23-24:relegation",
  },
  liga: {
    nom: "LaLiga",
    zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation",
  },
  liga2: {
    nom: "LaLiga 2",
    zones: "1-2:montee, 3-6:barrage-montee, 19-22:relegation",
  },
  seriea: {
    nom: "Serie A",
    zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation",
  },
  serieb: {
    nom: "Serie B",
    zones: "1-2:montee, 3-8:barrage-montee, 16-17:barrage, 18-20:relegation",
  },
  bundesliga: {
    nom: "Bundesliga",
    zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 16:barrage, 17-18:relegation",
  },
  bundesliga2: {
    nom: "2. Bundesliga",
    zones: "1-2:montee, 3:barrage-montee, 16:barrage, 17-18:relegation",
  },
  ligaportugal: {
    nom: "Liga Portugal",
    zones: "1:champion, 2:ldc, 3-4:le, 5:lec, 16:barrage, 17-18:relegation",
  },
  ligaportugal2: {
    nom: "Liga Portugal 2",
    zones: "1-2:montee, 3:barrage-montee, 16:barrage, 17-18:relegation",
  },
  eredivisie: {
    nom: "Eredivisie",
    zones: "1:champion, 2:ldc, 3:le, 4:lec, 16:barrage, 17-18:relegation",
  },
  superlig: {
    nom: "Süper Lig",
    zones: "1:champion, 2:ldc, 3:le, 4:lec, 16-18:relegation",
  },
  jupilerproleague: {
    nom: "Jupiler Pro League",
    zones: "1:champion, 2:ldc, 3:le, 4:lec, 15-16:relegation",
  },
  premiership: {
    nom: "Scottish Premiership",
    zones: "1:champion, 2:ldc, 3:le, 4:lec, 11:barrage, 12:relegation",
  },
};

// noms acceptés en plus de la clé (après simplification)
const ALIAS = {
  l1: "ligue1",
  l2: "ligue2",
  pl: "premierleague",
  epl: "premierleague",
  efl: "championship",
  laliga: "liga",
  ligaea: "liga",
  segunda: "liga2",
  laliga2: "liga2",
  ligahypermotion: "liga2",
  calcio: "seriea",
  bl: "bundesliga",
  "2bundesliga": "bundesliga2",
  zweitebundesliga: "bundesliga2",
  ligabetclic: "ligaportugal",
  ligaportugalbetclic: "ligaportugal",
  primeiraliga: "ligaportugal",
  ligasabseg: "ligaportugal2",
  segundaliga: "ligaportugal2",
  trendyollig: "superlig",
  proleague: "jupilerproleague",
  jpl: "jupilerproleague",
  spfl: "premiership",
};

const simplifier = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

function trouverChampionnat(nom) {
  const cle = simplifier(nom);
  return CHAMPIONNATS[cle] ? cle : ALIAS[cle] || null;
}

// « 1:champion, 2-4:ldc » → { 1: "champion", 2: "ldc", 3: "ldc", 4: "ldc" }
function lireZones(texte, zones = {}) {
  (texte || "").split(",").forEach((morceau) => {
    const m = morceau.trim().match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*:\s*([\w-]+)$/);
    if (!m) {
      return;
    }
    const type = m[3].toLowerCase();
    const debut = +m[1];
    const fin = m[2] ? +m[2] : debut;
    for (let r = debut; r <= fin; r++) {
      if (ZONES[type]) {
        zones[r] = type;
      } else if (type === "aucune" || type === "rien") {
        delete zones[r];
      }
    }
  });
  return zones;
}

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

// lignes du bloc (séparées par <br> ou par paragraphe) : logo + texte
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
      let logo = null;
      let texte = "";
      for (const n of noeuds) {
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img && !logo) {
          logo = img;
        }
        if (!img) {
          texte += n.textContent || "";
        }
      }
      return { logo, texte: texte.replace(/\s+/g, " ").trim() };
    })
    .filter((l) => l.logo || l.texte);
}

function lireEquipe(ligne) {
  const [nomBrut = "", stats = ""] = ligne.texte.split("|").map((s) => s.trim());
  const nombres = stats.split(/[\s;]+/).filter(Boolean).map(Number);
  if (nombres.length < 6 || nombres.slice(0, 7).some(isNaN)) {
    return { erreur: ligne.texte };
  }
  const [j, g, n, p, bm, be, pts] = nombres;
  const moi = nomBrut.startsWith("*");
  return {
    logo: ligne.logo,
    nom: nomBrut.replace(/^\*\s*/, "") || "?",
    moi,
    j,
    g,
    n,
    p,
    bm,
    be,
    diff: bm - be,
    pts: pts !== undefined ? pts : 3 * g + n,
  };
}

const COLONNES = [
  ["j", "J", ""],
  ["g", "G", "--detail"],
  ["n", "N", "--detail"],
  ["p", "P", "--detail"],
  ["bm", "Bm", "--detail"],
  ["be", "Be", "--detail"],
  ["diff", "Diff", ""],
  ["pts", "Pts", "--pts"],
];

function ligneEntete() {
  const row = creer("div", "fms-classement__ligne --entete");
  row.append(
    creer("span", "fms-classement__rang", "#"),
    creer("span", "fms-classement__logo"),
    creer("span", "fms-classement__equipe", "Équipe")
  );
  COLONNES.forEach(([, label, cl]) =>
    row.appendChild(creer("span", `fms-classement__stat ${cl}`, label))
  );
  return row;
}

function ligneEquipe(eq, rang, zone) {
  const row = creer(
    "div",
    `fms-classement__ligne${zone ? ` --zone-${zone}` : ""}${eq.moi ? " --moi" : ""}`
  );
  if (zone) {
    row.title = ZONES[zone];
  }
  const logo = creer("span", "fms-classement__logo");
  if (eq.logo) {
    const img = eq.logo.cloneNode(true);
    img.removeAttribute("width");
    img.removeAttribute("height");
    img.removeAttribute("style");
    logo.appendChild(img);
  }
  row.append(
    creer("span", "fms-classement__rang", rang === 1 ? "1er" : `${rang}e`),
    logo,
    creer("span", "fms-classement__equipe", eq.nom)
  );
  COLONNES.forEach(([cle, , cl]) => {
    const v = eq[cle];
    const texte = cle === "diff" && v > 0 ? `+${v}` : `${v}`;
    row.appendChild(creer("span", `fms-classement__stat ${cl}`, texte));
  });
  return row;
}

export function rendreClassement(bloc) {
  if (bloc.dataset.fmsClassement === "ok") {
    return;
  }
  bloc.dataset.fmsClassement = "ok";

  const { championnat, zones: zonesPerso, titre } = bloc.dataset;
  const debut = Math.max(1, parseInt(bloc.dataset.debut, 10) || 1);
  const equipes = lireLignes(bloc).map(lireEquipe);
  const erreurs = equipes.filter((e) => e.erreur);

  const cle = championnat && trouverChampionnat(championnat);
  const zones = lireZones(cle ? CHAMPIONNATS[cle].zones : "");
  lireZones(zonesPerso, zones);

  const racine = creer("div", "fms-classement fms-visuel");
  const tete = creer("div", "fms-classement__tete");
  const pastilleTexte = titre || (cle ? CHAMPIONNATS[cle].nom : "");
  if (pastilleTexte) {
    tete.appendChild(creer("span", "fms-classement__titre", pastilleTexte));
    racine.appendChild(tete);
  }
  if (championnat && !cle) {
    racine.appendChild(
      creer(
        "div",
        "fms-classement__erreur",
        `Championnat « ${championnat} » inconnu. Connus : ${Object.values(
          CHAMPIONNATS
        )
          .map((c) => c.nom)
          .join(", ")}. Les zones peuvent être données avec zones="…".`
      )
    );
  }
  erreurs.forEach((e) =>
    racine.appendChild(
      creer(
        "div",
        "fms-classement__erreur",
        `Ligne ignorée (il faut « nom | J G N P Bm Be ») : ${e.erreur}`
      )
    )
  );

  const tableau = creer("div", "fms-classement__tableau");
  tableau.setAttribute("role", "table");
  tableau.appendChild(ligneEntete());
  const utilisees = new Set();
  equipes
    .filter((e) => !e.erreur)
    .forEach((eq, i) => {
      const rang = debut + i;
      const zone = zones[rang];
      if (zone) {
        utilisees.add(zone);
      }
      tableau.appendChild(ligneEquipe(eq, rang, zone));
    });
  racine.appendChild(tableau);

  // légende des zones présentes, dans l'ordre logique
  if (utilisees.size) {
    const legende = creer("ul", "fms-classement__legende");
    Object.keys(ZONES)
      .filter((z) => utilisees.has(z))
      .forEach((z) => {
        const li = creer("li", `--zone-${z}`);
        li.appendChild(creer("span", "fms-classement__puce"));
        li.appendChild(creer("span", "", ZONES[z]));
        legende.appendChild(li);
      });
    racine.appendChild(legende);
  }

  bloc.classList.add("fms-classement-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_classement) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem
        .querySelectorAll('div.d-wrap[data-wrap="classement"]')
        .forEach(rendreClassement);
    },
    { id: "fms-classement" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_classement",
      group: "extras",
      icon: "list-ol",
      title: themePrefix("classement.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=classement championnat=ligue1 titre="Ligue 1"]\n',
          "\n[/wrap]",
          themePrefix("classement.exemple"),
          { multiline: false }
        ),
    });
  });
});
