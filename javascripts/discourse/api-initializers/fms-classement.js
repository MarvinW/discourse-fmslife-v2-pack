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
//  - « * » devant le nom, ou le nom en gras (**Vianense**), met l'équipe du joueur
//    en surbrillance
// Paramètres facultatifs :
//  - championnat : colore seul les places (titre, Europe, Libertadores, Sudamericana,
//    montée, barrages, relégation) ; liste CHAMPIONNATS ci-dessous
//  - zones="1:champion, 2-4:ldc, 18-20:relegation" : remplace ou complète les zones
//  - debut=8 : rang de la première ligne (extrait de classement)
//  - titre : texte de la pastille
// Coupes d'Europe : championnat=ldc, le ou lec colore la phase de championnat
// (1-8 qualifiés en 1/8, 9-24 barrages, 25-36 éliminés).
// Plusieurs tableaux dans un bloc : une ligne sans statistiques ouvre un groupe,
//   Play-offs titre | 1:champion, 2:ldc
//   Groupe B
//  avec, en option, ses zones et debut=7. Le rang continue d'un groupe à l'autre
//  (play-offs), mais repart à 1 pour « Groupe… », « Poule… », « Conférence… ».

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";

// Types de zones : libellé de la légende (couleurs dans scss/fms-visuels.scss)
const ZONES = {
  champion: "Champion",
  ldc: "Ligue des champions",
  le: "Ligue Europa",
  lec: "Ligue Conférence",
  lib: "Copa Libertadores",
  sud: "Copa Sudamericana",
  afc: "Ligue des champions AFC",
  caf: "Ligue des champions CAF",
  concacaf: "Coupe des champions CONCACAF",
  ofc: "Ligue des champions OFC",
  montee: "Montée",
  "barrage-montee": "Barrages d'accession",
  barrage: "Barrage de relégation",
  relegation: "Relégation",
  // phases
  huitiemes: "Qualifié en 1/8",
  qualifie: "Qualifié",
  "barrages-ko": "Barrages",
  elimine: "Éliminé",
  "po-titre": "Play-offs titre",
  "po-europe": "Play-offs Europe",
  "po-maintien": "Play-offs maintien",
};
const ALIAS_ZONES = {
  huitieme: "huitiemes",
  qualifies: "qualifie",
  barrages: "barrages-ko",
  elimines: "elimine",
  "playoffs-titre": "po-titre",
  "playoffs-europe": "po-europe",
  "playoffs-maintien": "po-maintien",
};

// Formats des championnats (saison 2025-2026, phase régulière). Une sauvegarde FM
// peut différer (coefficient UEFA, vainqueur de coupe, play-offs) : le paramètre
// zones= permet d'ajuster. Clé = nom simplifié (minuscules, sans accent ni espace).
const PHASE_LIGUE = "1-8:huitiemes, 9-24:barrages-ko, 25-36:elimine";
const CHAMPIONNATS = {
  // Coupes d'Europe (phase de championnat à 36)
  ldc: { nom: "Ligue des champions", zones: PHASE_LIGUE },
  le: { nom: "Ligue Europa", zones: PHASE_LIGUE },
  lec: { nom: "Ligue Conférence", zones: PHASE_LIGUE },
  // France
  ligue1: { nom: "Ligue 1", zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 16:barrage, 17-18:relegation" },
  ligue2: { nom: "Ligue 2", zones: "1-2:montee, 3-5:barrage-montee, 16:barrage, 17-18:relegation" },
  // Angleterre
  premierleague: { nom: "Premier League", zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation" },
  championship: { nom: "Championship", zones: "1-2:montee, 3-6:barrage-montee, 22-24:relegation" },
  leagueone: { nom: "League One", zones: "1-2:montee, 3-6:barrage-montee, 21-24:relegation" },
  leaguetwo: { nom: "League Two", zones: "1-3:montee, 4-7:barrage-montee, 23-24:relegation" },
  // Espagne
  liga: { nom: "LaLiga", zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation" },
  liga2: { nom: "LaLiga 2", zones: "1-2:montee, 3-6:barrage-montee, 19-22:relegation" },
  // Italie
  seriea: { nom: "Serie A", zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 18-20:relegation" },
  serieb: { nom: "Serie B", zones: "1-2:montee, 3-8:barrage-montee, 16-17:barrage, 18-20:relegation" },
  // Allemagne
  bundesliga: { nom: "Bundesliga", zones: "1:champion, 2-4:ldc, 5:le, 6:lec, 16:barrage, 17-18:relegation" },
  bundesliga2: { nom: "2. Bundesliga", zones: "1-2:montee, 3:barrage-montee, 16:barrage, 17-18:relegation" },
  // Portugal
  ligaportugal: { nom: "Liga Portugal", zones: "1:champion, 2:ldc, 3-4:le, 5:lec, 16:barrage, 17-18:relegation" },
  ligaportugal2: { nom: "Liga Portugal 2", zones: "1-2:montee, 3:barrage-montee, 16:barrage, 17-18:relegation" },
  // Pays-Bas
  eredivisie: { nom: "Eredivisie", zones: "1:champion, 2:ldc, 3:le, 4:lec, 16:barrage, 17-18:relegation" },
  eerstedivisie: { nom: "Eerste Divisie", zones: "1-2:montee, 3-8:barrage-montee" },
  // Belgique
  jupilerproleague: { nom: "Jupiler Pro League", zones: "1:champion, 2:ldc, 3:le, 4:lec, 15-16:relegation" },
  challengerproleague: { nom: "Challenger Pro League", zones: "1:montee, 2:barrage-montee, 15-16:relegation" },
  // Écosse
  premiership: { nom: "Scottish Premiership", zones: "1:champion, 2:ldc, 3:le, 4:lec, 11:barrage, 12:relegation" },
  scottishchampionship: { nom: "Scottish Championship", zones: "1:montee, 2-4:barrage-montee, 9:barrage, 10:relegation" },
  // Turquie
  superlig: { nom: "Süper Lig", zones: "1:champion, 2:ldc, 3:le, 4:lec, 16-18:relegation" },
  tff1lig: { nom: "TFF 1. Lig", zones: "1-2:montee, 3-6:barrage-montee, 17-20:relegation" },
  // Suisse
  superleaguesuisse: { nom: "Super League (Suisse)", zones: "1:champion, 2:ldc, 3:le, 4:lec, 11:barrage, 12:relegation" },
  challengeleague: { nom: "Challenge League", zones: "1:montee, 2:barrage-montee, 10:relegation" },
  // Autriche
  bundesligaautriche: { nom: "Bundesliga (Autriche)", zones: "1:champion, 2:ldc, 3:le, 4:lec, 12:relegation" },
  "2ligaautriche": { nom: "2. Liga (Autriche)", zones: "1:montee, 16:relegation" },
  // Danemark
  superligadanemark: { nom: "Superliga (Danemark)", zones: "1:champion, 2:ldc, 3:le, 4:lec, 11-12:relegation" },
  "1divisiondanemark": { nom: "1. Division (Danemark)", zones: "1-2:montee, 11-12:relegation" },
  // Norvège
  eliteserien: { nom: "Eliteserien", zones: "1:champion, 2:ldc, 3:lec, 14:barrage, 15-16:relegation" },
  obosligaen: { nom: "OBOS-ligaen", zones: "1-2:montee, 3-6:barrage-montee, 14:barrage, 15-16:relegation" },
  // Suède
  allsvenskan: { nom: "Allsvenskan", zones: "1:champion, 2-3:lec, 14:barrage, 15-16:relegation" },
  superettan: { nom: "Superettan", zones: "1-2:montee, 3:barrage-montee, 13-14:barrage, 15-16:relegation" },
  // Pologne
  ekstraklasa: { nom: "Ekstraklasa", zones: "1:champion, 2-3:lec, 16-18:relegation" },
  "1ligapologne": { nom: "I liga (Pologne)", zones: "1-2:montee, 3-6:barrage-montee, 16-18:relegation" },
  // Tchéquie
  chanceliga: { nom: "Chance Liga", zones: "1:champion, 2:ldc, 3:le, 4:lec, 14-15:barrage, 16:relegation" },
  // Grèce
  superleaguegrece: { nom: "Super League (Grèce)", zones: "1:champion, 2:ldc, 3:le, 4:lec, 13-14:relegation" },
  // Croatie
  hnl: { nom: "HNL", zones: "1:champion, 2:ldc, 3:lec, 9:barrage, 10:relegation" },
  // Serbie
  superligaserbie: { nom: "SuperLiga (Serbie)", zones: "1:champion, 2:ldc, 3:lec, 15-16:relegation" },
  // Roumanie
  superligaroumanie: { nom: "SuperLiga (Roumanie)", zones: "1:champion, 2:lec, 15-16:relegation" },
  // Ukraine
  upl: { nom: "Premier League (Ukraine)", zones: "1:champion, 2:ldc, 3:lec, 13-14:barrage, 15-16:relegation" },
  // Russie (pas de coupes d'Europe)
  rpl: { nom: "Premier League (Russie)", zones: "1:champion, 13-14:barrage, 15-16:relegation" },

  // Brésil
  brasileirao: { nom: "Brasileirão Série A", zones: "1:champion, 2-6:lib, 7-12:sud, 17-20:relegation" },
  brasileiraob: { nom: "Brasileirão Série B", zones: "1-4:montee, 17-20:relegation" },
  // Argentine (tableau annuel ; relégation réelle au promedio)
  ligaprofesional: { nom: "Liga Profesional (Argentine)", zones: "1-3:lib, 4-9:sud, 30:relegation" },
  primeranacional: { nom: "Primera Nacional (Argentine, par groupe)", zones: "1:montee, 2-8:barrage-montee, 18:relegation" },
  // Chili
  primerachili: { nom: "Primera División (Chili)", zones: "1:champion, 2-3:lib, 4-7:sud, 15-16:relegation" },
  primerabchili: { nom: "Primera B (Chili)", zones: "1:montee, 2-8:barrage-montee, 16:relegation" },
  // Colombie (tableau de reclassement)
  ligabetplay: { nom: "Liga BetPlay (Colombie)", zones: "1-4:lib, 5-8:sud, 19-20:relegation" },
  torneobetplay: { nom: "Torneo BetPlay (Colombie)", zones: "1-2:montee" },
  // Uruguay
  primerauruguay: { nom: "Primera División (Uruguay)", zones: "1:champion, 2-4:lib, 5-8:sud, 14-16:relegation" },
  segundauruguay: { nom: "Segunda División (Uruguay)", zones: "1-2:montee, 3-6:barrage-montee" },
  // Équateur
  ligapro: { nom: "LigaPro (Équateur)", zones: "1:champion, 2-4:lib, 5-8:sud, 15-16:relegation" },
  ligaprob: { nom: "LigaPro Serie B (Équateur)", zones: "1-2:montee, 9-10:relegation" },
  // Pérou
  liga1perou: { nom: "Liga 1 (Pérou)", zones: "1:champion, 2-4:lib, 5-8:sud, 17-18:relegation" },
  liga2perou: { nom: "Liga 2 (Pérou)", zones: "1:montee, 2-4:barrage-montee" },
  // Paraguay
  primeraparaguay: { nom: "Primera División (Paraguay)", zones: "1:champion, 2-4:lib, 5-8:sud, 11-12:relegation" },
};

// noms acceptés en plus de la clé (après simplification)
const ALIAS = {
  liguedeschampions: "ldc",
  championsleague: "ldc",
  ucl: "ldc",
  c1: "ldc",
  ligueeuropa: "le",
  europaleague: "le",
  uel: "le",
  c3: "le",
  ligueconference: "lec",
  ligueeuropaconference: "lec",
  conferenceleague: "lec",
  uecl: "lec",
  c4: "lec",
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
  keukenkampioendivisie: "eerstedivisie",
  trendyollig: "superlig",
  "1lig": "tff1lig",
  proleague: "jupilerproleague",
  jpl: "jupilerproleague",
  cpl: "challengerproleague",
  spfl: "premiership",
  championshipecosse: "scottishchampionship",
  suisse: "superleaguesuisse",
  autriche: "bundesligaautriche",
  danemark: "superligadanemark",
  norvege: "eliteserien",
  "1divisjon": "obosligaen",
  suede: "allsvenskan",
  pologne: "ekstraklasa",
  "1liga": "1ligapologne",
  fortunaliga: "chanceliga",
  tchequie: "chanceliga",
  grece: "superleaguegrece",
  croatie: "hnl",
  serbie: "superligaserbie",
  roumanie: "superligaroumanie",
  liga1roumanie: "superligaroumanie",
  ukraine: "upl",
  russie: "rpl",
  bresil: "brasileirao",
  brasil: "brasileirao",
  serieabresil: "brasileirao",
  seriebbresil: "brasileiraob",
  argentine: "ligaprofesional",
  lpf: "ligaprofesional",
  argentine2: "primeranacional",
  chili: "primerachili",
  chili2: "primerabchili",
  colombie: "ligabetplay",
  colombie2: "torneobetplay",
  uruguay: "primerauruguay",
  uruguay2: "segundauruguay",
  equateur: "ligapro",
  equateur2: "ligaprob",
  perou: "liga1perou",
  perou2: "liga2perou",
  paraguay: "primeraparaguay",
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

const sansAccent = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const RE_ZONE = /^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s*:\s*([\w-]+)$/;

// « 1:champion, 2-4:ldc » → { 1: "champion", 2: "ldc", 3: "ldc", 4: "ldc" }
function lireZones(texte, zones = {}) {
  sansAccent(texte).split(",").forEach((morceau) => {
    const m = morceau.trim().match(RE_ZONE);
    if (!m) {
      return;
    }
    const type = ALIAS_ZONES[m[3]] || m[3];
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
      // nom en gras (**Vianense**) : équipe du joueur, comme « * »
      const gras = noeuds.some(
        (n) => /^(STRONG|B)$/.test(n.nodeName) || n.querySelector?.("strong, b")
      );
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
      return { logo, gras, texte: texte.replace(/\s+/g, " ").trim() };
    })
    .filter((l) => l.logo || l.texte);
}

// ligne sans statistiques : « Play-offs titre | 1:champion, 2:ldc | debut=1 »
// ouvre un groupe ; null si c'est une équipe
const MOT_GROUPE = /groupe|poule|phase|play.?off|conference|barrage|tour|championship|relegation|maintien/;
const GROUPE_A_PART = /^(groupe?|poule|conference|zone|serie)\b/;
const RE_DEBUT = /^debut\s*=\s*(\d+)$/;

function lireGroupe(ligne) {
  const [titre, ...options] = ligne.texte.split("|").map((s) => s.trim());
  const cle = sansAccent(titre);
  if (
    !titre ||
    titre.startsWith("*") ||
    (ligne.logo && !MOT_GROUPE.test(cle)) ||
    (titre.match(/\d+/g) || []).length > 2
  ) {
    return null;
  }
  const groupe = { titre, logo: ligne.logo, zones: "", debut: null, aPart: GROUPE_A_PART.test(cle), equipes: [] };
  for (const o of options) {
    const debut = sansAccent(o).match(RE_DEBUT);
    const zones = o.replace(/^zones\s*=\s*/i, "").replace(/["“”«»]/g, "").trim();
    if (debut) {
      groupe.debut = +debut[1];
    } else if (zones && zones.split(",").every((z) => RE_ZONE.test(sansAccent(z).trim()))) {
      groupe.zones = zones;
    } else {
      return null;
    }
  }
  groupe.couleur = /titre|champion/.test(cle)
    ? "po-titre"
    : /europe/.test(cle)
      ? "po-europe"
      : /maintien|relegation|descente/.test(cle)
        ? "po-maintien"
        : "";
  return groupe;
}

function lireEquipe(ligne) {
  const [nomBrut = "", stats = ""] = ligne.texte.split("|").map((s) => s.trim());
  const nombres = stats.split(/[\s;]+/).filter(Boolean).map(Number);
  if (nombres.length < 6 || nombres.slice(0, 7).some(isNaN)) {
    return { erreur: ligne.texte };
  }
  const [j, g, n, p, bm, be, pts] = nombres;
  const moi = nomBrut.startsWith("*") || ligne.gras;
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

function copieLogo(logo) {
  const img = logo.cloneNode(true);
  img.removeAttribute("width");
  img.removeAttribute("height");
  img.removeAttribute("style");
  return img;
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
    logo.appendChild(copieLogo(eq.logo));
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
  const groupes = [];
  const erreurs = [];
  lireLignes(bloc).forEach((ligne) => {
    const eq = lireEquipe(ligne);
    const groupe = eq.erreur && lireGroupe(ligne);
    if (groupe) {
      groupes.push(groupe);
    } else if (eq.erreur) {
      erreurs.push(eq);
    } else {
      if (!groupes.length) {
        groupes.push({ equipes: [] });
      }
      groupes.at(-1).equipes.push(eq);
    }
  });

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
        `Championnat « ${championnat} » inconnu. Connus : ${Object.keys(
          CHAMPIONNATS
        ).join(", ")}. Les zones peuvent être données avec zones="…".`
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

  const utilisees = new Set();
  let rang = debut;
  groupes.forEach((g) => {
    if (g.titre) {
      const t = creer("div", `fms-classement__groupe${g.couleur ? ` --zone-${g.couleur}` : ""}`);
      if (g.logo) {
        t.appendChild(copieLogo(g.logo));
      }
      t.appendChild(creer("span", "", g.titre));
      racine.appendChild(t);
    }
    rang = g.debut ?? (g.aPart ? debut : rang);
    const zonesGroupe = lireZones(g.zones, { ...zones });
    const tableau = creer("div", "fms-classement__tableau");
    tableau.setAttribute("role", "table");
    if (g.titre) {
      tableau.setAttribute("aria-label", g.titre);
    }
    if (g.equipes.length) {
      tableau.appendChild(ligneEntete());
    }
    g.equipes.forEach((eq) => {
      const zone = zonesGroupe[rang];
      if (zone) {
        utilisees.add(zone);
      }
      tableau.appendChild(ligneEquipe(eq, rang, zone));
      rang++;
    });
    racine.appendChild(tableau);
  });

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
        .forEach((b) => {
          normaliser(b);
          rendreClassement(b);
        });
    },
    { id: "fms-classement" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_classement",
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
