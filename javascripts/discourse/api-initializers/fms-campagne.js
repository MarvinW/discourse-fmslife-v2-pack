// Module « campagne » du FMSLife Pack : les matchs d'une grande compétition
// continentale ou mondiale, phase par phase
//
//   [wrap=campagne competition="Ligue des champions" couleur="#2652f3" club="Vianense" saison="2051/52"]
//   :vianense:
//   Groupes | :vianense: :it: :juventus: Juventus Turin | 5-4 | M. Mané (43', 81')
//   1/8 | :england: :man_utd: Manchester United | 2-1 / 1-1 | E. Adjei (37')
//   Finale | :fr: :psg: Paris Saint-Germain | 1-1 tab 3-4 | F. Benaïssa (62')
//   [/wrap]
//
//  - ligne « phase | [notre logo] [drapeau] logo adversaire Nom | score | buteurs »
//    (score de notre point de vue : nos buts d'abord) ; notre logo n'est lu
//    qu'avec les trois logos (sinon celui de la ligne d'emojis du haut)
//  - phases reconnues et rangées : tours préliminaires, groupes / phase de
//    ligue, barrages, 1/16, 1/8, 1/4, 1/2, finale (ordre="ecrit" pour garder
//    l'ordre écrit)
//  - score : « 2-1 », « 2-1 a.p. », « 1-1 tab 4-3 », aller-retour « 2-1 / 1-1 »
//    (ou deux lignes de la même phase contre le même adversaire) ; « qualifié »
//    ou « éliminé » dans le score force l'issue
//  - match à venir : « 1/4 | :es: :real: Real Madrid | à venir | 12 mars, 21h00 »
//    (date et lieu libres, facultatifs ; « 1/2 | à venir » sans adversaire connu).
//    Retour à jouer : « 2-1 / à venir » ou « 2-1 / 18 mars », ou deux lignes :
//    pas d'issue tant qu'il n'est pas joué. Non compté dans le bilan
//  - ligne d'emojis seuls avant les matchs : notre club, puis le logo de la
//    compétition ; image seule : logo de la compétition (sinon la vraie coupe
//    si la compétition est reconnue)
//  - plusieurs campagnes dans un bloc : une ligne « saison | :club: Club » ouvre
//    une campagne (le club contrôlé peut changer) ; ou la saison en tête de
//    chaque match : « 2051 | Finale | … » (sans phase : finale, pour les
//    compétitions à match unique comme une supercoupe). Titres comptés par club.
//  - campagne sans match : « Pas encore de match joué » (aussi un bloc vide) ;
//    « 2027 | :club: Club | Non qualifié » (ou verdict="Non qualifié") : saison
//    sans participation, cadre grisé
//  - attributs : competition, couleur, club, saison, titre, verdict, ordre, trophee

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";
import { imageTrophee } from "../lib/fms-trophees";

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

const sansAccent = (t) =>
  (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estPhoto = (n) =>
  (n.nodeName === "IMG" && !n.classList.contains("emoji")) ||
  (n.nodeType === Node.ELEMENT_NODE && !!n.querySelector?.("img:not(.emoji):not(.avatar)"));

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
        photo: c.find(estPhoto) || null,
        texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
      }));
    })
    .filter((c) => c.length > 1 || c[0].texte || c[0].photo || c[0].noeuds.some((n) => n.nodeName === "IMG"));
}

function emojis(noeuds) {
  const l = [];
  noeuds.forEach((n) => {
    if (n.nodeName === "IMG") {
      l.push(n);
    } else {
      n.querySelectorAll?.("img.emoji").forEach((i) => l.push(i));
    }
  });
  return l;
}

function nettoyerImg(img) {
  ["width", "height", "style", "loading"].forEach((a) => img.removeAttribute(a));
  return img;
}

// --- phases : rang (ordre de la compétition) et libellé
function lirePhase(t) {
  const s = sansAccent(t);
  if (/(demi|1\/2)/.test(s)) {
    return { rang: 80, cle: "demi", ko: true };
  }
  if (/finale/.test(s) && !/(quart|1\/4|1\/8|huitieme|1\/16|seizieme)/.test(s)) {
    return { rang: 90, cle: "finale", ko: true };
  }
  if (/(quart|1\/4)/.test(s)) {
    return { rang: 70, cle: "quart", ko: true };
  }
  if (/(1\/8|huitieme)/.test(s)) {
    return { rang: 60, cle: "huitieme", ko: true };
  }
  if (/(1\/16|seizieme)/.test(s)) {
    return { rang: 50, cle: "seizieme", ko: true };
  }
  if (/(barrage|play.?off|repechage)/.test(s)) {
    return { rang: 40, cle: "barrage", ko: true };
  }
  if (/(groupe|poule|ligue|league|journee|^j\s?\d|phase)/.test(s)) {
    return { rang: 30, cle: "groupes", ko: false };
  }
  if (/(prelim|qualif|tour)/.test(s)) {
    return { rang: 10, cle: `tour-${s}`, ko: true };
  }
  return { rang: 35, cle: `autre-${s}`, ko: false };
}

// --- score : « 2-1 », « 2-1 a.p. », « 1-1 tab 4-3 », « 2-1 / 1-1 »
const RE_SCORE = /(\d+)\s*[-–:]\s*(\d+)/;

// « à venir », « à venir 12 mars », « ? » à la place du score
const RE_AVENIR = /^\s*(?:[àa] venir|[àa] jouer|\?+)(?=$|[\s:·,(–—-])\s*[:·,(–—-]?\s*/i;
const estAvenir = (t) => RE_AVENIR.test(t || "");
const dateAvenir = (t) => (t || "").replace(RE_AVENIR, "").replace(/^([^(]*)\)$/, "$1").trim();

// match retour à jouer : « 2-1 / à venir », « 2-1 / 18 mars » (date, ou null)
function lireRetour(t) {
  const parts = (t || "").split(/\s*[\/;]\s*/);
  const i = parts.findIndex((p, k) => k > 0 && p.trim() && !RE_SCORE.test(p));
  if (i < 0 || (!estAvenir(parts[i]) && !/^\d/.test(parts[i]))) {
    return null;
  }
  return dateAvenir(parts.slice(i).join("/"));
}

function lireScore(t) {
  const s = sansAccent(t);
  const force = /qualifi/.test(s) ? "q" : /elimin/.test(s) ? "e" : "";
  const manches = s
    .split(/\s*[\/;]\s*/)
    .map((m) => {
      const tab = m.match(/(?:tab|t\.a\.b\.?|pen\w*|tirs? au but)\s*\(?\s*(\d+)\s*[-–:]\s*(\d+)/) ||
        m.match(/\(?\s*(\d+)\s*[-–:]\s*(\d+)\s*(?:tab|t\.a\.b\.?|pen\w*)\)?/);
      const sansTab = tab ? m.replace(tab[0], " ") : m;
      const sc = sansTab.match(RE_SCORE);
      if (!sc) {
        return null;
      }
      return {
        pour: Number(sc[1]),
        contre: Number(sc[2]),
        tab: tab ? { pour: Number(tab[1]), contre: Number(tab[2]) } : null,
        ap: /(a\.?\s?p\.?|prolong|apres prol)/.test(sansTab),
      };
    })
    .filter(Boolean);
  return manches.length ? { manches, force } : null;
}

const resultat = (m) => (m.pour > m.contre ? "v" : m.pour < m.contre ? "d" : "n");

function lireMatch(champs, clubDefaut) {
  // le score : premier champ qui commence par « 2-1 »
  let iScore = champs.findIndex((c, k) => k > 0 && /^\s*\d+\s*[-–:]\s*\d+/.test(c.texte));
  const iAvenir = champs.findIndex((c, k) => k > 0 && estAvenir(c.texte));
  const avenir = iAvenir > 0 && (iScore < 0 || iAvenir < iScore);
  if (avenir) {
    iScore = iAvenir;
  }
  if (iScore < 0) {
    return null;
  }
  const texteScore = champs[iScore].texte;
  const score = avenir ? { manches: [], force: "" } : lireScore(texteScore);
  if (!score) {
    return null;
  }
  const noeudsAdv = champs.slice(1, iScore).flatMap((c) => c.noeuds);
  // 3 logos : nous, drapeau, adversaire ; 2 : drapeau et adversaire (ou nous et
  // adversaire si le premier est notre club) ; 1 : adversaire
  const imgs = emojis(noeudsAdv);
  const titre = (i) => i?.getAttribute("title") || i?.getAttribute("src") || "";
  let nous = clubDefaut;
  let drapeau = null;
  let adv = imgs.at(-1) || null;
  if (imgs.length >= 3) {
    [nous, drapeau] = imgs;
  } else if (imgs.length === 2) {
    if (clubDefaut && titre(imgs[0]) === titre(clubDefaut)) {
      nous = imgs[0];
    } else {
      drapeau = imgs[0];
    }
  }
  const nom = champs
    .slice(1, iScore)
    .map((c) => c.texte)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  // « Qualifié » / « Éliminé » seul après le score : issue forcée, pas un buteur
  let buteurs = champs.slice(iScore + 1);
  const derniere = sansAccent(buteurs.at(-1)?.texte || "");
  if (/^(qualifie|elimine)e?s?$/.test(derniere)) {
    score.force ||= derniere.startsWith("q") ? "q" : "e";
    buteurs = buteurs.slice(0, -1);
  }
  return {
    phaseTexte: champs[0].texte,
    phase: lirePhase(champs[0].texte),
    nous,
    drapeau,
    adv,
    nom,
    cleAdv: sansAccent(nom) || adv?.getAttribute("title") || "",
    score,
    avenir,
    date: avenir ? dateAvenir(texteScore) : "",
    retour: avenir ? null : lireRetour(texteScore),
    buteurs: buteurs.flatMap((c) => c.noeuds),
  };
}

// il reste un match à jouer dans la confrontation
const enAttente = (conf) => conf.matchs.some((m) => m.avenir || m.retour !== null);

// issue d'une confrontation (un match sec ou un aller-retour) : q / e / ""
function issue(conf) {
  const forces = conf.matchs.map((m) => m.score.force).filter(Boolean);
  if (forces.length) {
    return forces.at(-1);
  }
  if (enAttente(conf)) {
    return "";
  }
  const manches = conf.matchs.flatMap((m) => m.score.manches);
  const pour = manches.reduce((a, m) => a + m.pour, 0);
  const contre = manches.reduce((a, m) => a + m.contre, 0);
  if (pour !== contre) {
    return pour > contre ? "q" : "e";
  }
  const tab = manches.map((m) => m.tab).filter(Boolean).at(-1);
  if (tab) {
    return tab.pour > tab.contre ? "q" : "e";
  }
  return "";
}

const NOMS_PHASES = {
  finale: "Finale",
  demi: "Demi-finales",
  quart: "Quarts de finale",
  huitieme: "Huitièmes de finale",
  seizieme: "Seizièmes de finale",
  barrage: "Barrages",
};

function verdictAuto(toutes) {
  // un tour reste à jouer : les tours suivants, déjà annoncés, ne comptent pas
  const rangs = toutes.filter((c) => c.phase.ko && enAttente(c) && !issue(c)).map((c) => c.phase.rang);
  const limite = Math.min(...rangs, Infinity);
  const confs = toutes.filter((c) => c.phase.rang <= limite);
  const ko = confs.filter((c) => c.phase.ko);
  const finale = confs.find((c) => c.phase.cle === "finale");
  if (finale) {
    const i = issue(finale);
    return i === "q" ? { texte: "Vainqueur", type: "or" } : i === "e" ? { texte: "Finaliste", type: "argent" } : { texte: "En finale", type: "" };
  }
  if (!ko.length) {
    return confs.length ? { texte: "Phase de groupes", type: "" } : null;
  }
  const derniere = ko.reduce((a, c) => (c.phase.rang >= a.phase.rang ? c : a));
  const i = issue(derniere);
  const nom = (NOMS_PHASES[derniere.phase.cle] || derniere.phaseTexte).toLowerCase();
  const court = { demi: "en demi-finale", quart: "en quart de finale", huitieme: "en huitième de finale", seizieme: "en seizième de finale", barrage: "en barrages" }[derniere.phase.cle] || `en ${nom}`;
  if (i === "e") {
    return { texte: `Éliminé ${court}`, type: "rouge" };
  }
  if (enAttente(derniere) && !i) {
    return { texte: court.charAt(0).toUpperCase() + court.slice(1), type: "vert" };
  }
  return { texte: i === "q" ? `Qualifié, prochain tour à venir` : `En course ${court}`, type: "vert" };
}

function animerQuandVisible(racine) {
  const jouer = () => racine.classList.add("--joue");
  if (!("IntersectionObserver" in window) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    jouer();
    return;
  }
  const obs = new IntersectionObserver(
    (e) => {
      if (e.some((x) => x.isIntersecting)) {
        obs.disconnect();
        jouer();
      }
    },
    { threshold: 0.1 }
  );
  obs.observe(racine);
}

const NON_QUALIFIE = /^(non|pas) qualifie|^nq$|^absent|^forfait/;
const NQ_EN_FIN = /\s*[-–—,(]?\s*\b((non|pas)\s+qualifi[ée]e?s?|nq|absente?s?|forfait)\)?\s*$/i;
const SAISON = /^(\d{2}\/\d{2}|\d{4}(\s*[\/–-]\s*\d{2,4})?)$/;
const estPhaseConnue = (t) => !!t && !lirePhase(t).cle.startsWith("autre");
const cleImg = (i) => i?.getAttribute("title") || i?.getAttribute("src") || "";

// une ligne qui vaut un seul match, joué ou à venir
const unMatch = (m) => m.avenir || (m.score.manches.length === 1 && m.retour === null);

// confrontations (aller-retour regroupés), phases rangées, verdict
function analyser(matchs, ordreEcrit) {
  const confs = [];
  matchs.forEach((m) => {
    const p = confs.at(-1);
    if (p && m.phase.ko && p.phase.cle === m.phase.cle && p.cleAdv === m.cleAdv && p.matchs.length === 1 && unMatch(p.matchs[0]) && unMatch(m) && (m.avenir || !p.matchs[0].avenir)) {
      p.matchs.push(m);
    } else {
      confs.push({ phase: m.phase, phaseTexte: m.phaseTexte, cleAdv: m.cleAdv, matchs: [m] });
    }
  });
  const phases = [];
  confs.forEach((c) => {
    let p = phases.find((x) => x.cle === c.phase.cle);
    if (!p) {
      p = { cle: c.phase.cle, rang: c.phase.rang, texte: c.phaseTexte, confs: [] };
      phases.push(p);
    }
    p.confs.push(c);
  });
  if (!ordreEcrit) {
    phases.sort((a, b) => a.rang - b.rang);
  }
  return { confs, phases, verdict: matchs.length ? verdictAuto(confs) : { texte: "À venir", type: "" } };
}

function rendrePhases(phases, conteneur, compteur) {
  phases.forEach((p) => {
    const sec = creer("section", `fms-campagne__phase${p.cle === "finale" ? " --finale" : ""}`);
    const nom = p.cle === "groupes" ? p.texte : NOMS_PHASES[p.cle] || p.texte;
    sec.appendChild(creer("div", "fms-campagne__phase-nom", nom));
    p.confs.forEach((conf) => {
      const m0 = conf.matchs[0];
      const toutes = conf.matchs.flatMap((m) => m.score.manches);
      const iss = p.cle === "groupes" ? "" : issue(conf);
      const attente = !iss && enAttente(conf);
      const carte = creer("div", "fms-campagne__match");
      carte.style.setProperty("--i", compteur.i++);
      if (iss) {
        carte.classList.add(iss === "q" ? "--q" : "--e");
      } else if (attente) {
        carte.classList.add("--avenir");
      } else if (toutes.length === 1) {
        carte.classList.add(`--${resultat(toutes[0])}`);
      }
      if (p.cle === "finale" && iss === "q") {
        carte.classList.add("--sacre");
      }

      const logos = creer("div", "fms-campagne__logos");
      if (m0.nous) {
        const x = creer("span", "--nous");
        x.appendChild(nettoyerImg(m0.nous.cloneNode(true)));
        logos.appendChild(x);
        logos.appendChild(creer("span", "fms-campagne__vs", "vs"));
      }
      [m0.drapeau, m0.adv].forEach((img, k) => {
        if (img) {
          const x = creer("span", k ? "--adv" : "--drapeau");
          x.appendChild(nettoyerImg(img.cloneNode(true)));
          logos.appendChild(x);
        }
      });
      carte.appendChild(logos);

      const info = creer("div", "fms-campagne__info");
      info.appendChild(creer("div", "fms-campagne__adv", m0.nom || (m0.avenir ? "Adversaire à déterminer" : "Adversaire")));
      const ligneDate = (texte, noeuds = []) => {
        const l = creer("div", "fms-campagne__date", texte);
        if (texte && noeuds.length) {
          l.append(" · ");
        }
        l.append(...noeuds);
        info.appendChild(l);
      };
      conf.matchs.forEach((m, k) => {
        if (m.avenir) {
          // aller-retour sur deux lignes : on précise lequel
          const lequel = conf.matchs.length > 1 ? (k ? "Retour" : "Aller") : "";
          const suite = m.buteurs.some((n) => (n.textContent || "").trim() || n.nodeName === "IMG") ? m.buteurs : [];
          const texte = [lequel, m.date].filter(Boolean).join(" · ");
          if (m.date || suite.length) {
            ligneDate(texte, suite);
          } else if (lequel) {
            ligneDate(`${lequel} à venir`);
          }
          return;
        }
        if (m.buteurs.some((n) => (n.textContent || "").trim() || n.nodeName === "IMG")) {
          const b = creer("div", "fms-campagne__buteurs");
          m.buteurs.forEach((n) => b.appendChild(n));
          info.appendChild(b);
        }
        if (m.retour !== null) {
          ligneDate(m.retour ? `Retour · ${m.retour}` : "Retour à venir");
        }
      });
      carte.appendChild(info);

      const sc = creer("div", "fms-campagne__score");
      if (!toutes.length) {
        sc.classList.add("--avenir");
        sc.appendChild(creer("b", "", "À venir"));
      } else if (toutes.length > 1 || attente) {
        const tot = toutes.reduce((a, m) => ({ pour: a.pour + m.pour, contre: a.contre + m.contre }), { pour: 0, contre: 0 });
        sc.classList.add(`--${iss === "q" ? "v" : iss === "e" ? "d" : resultat(tot)}`);
        sc.appendChild(creer("b", "", `${tot.pour} - ${tot.contre}`));
        const det = creer("div", "fms-campagne__manches");
        toutes.forEach((m, k) => det.appendChild(creer("span", `--${resultat(m)}`, `${k ? "R" : "A"} ${m.pour}-${m.contre}`)));
        if (attente) {
          det.appendChild(creer("span", "", "R ?"));
        }
        sc.appendChild(det);
      } else {
        const m = toutes[0];
        sc.classList.add(`--${m.tab && iss ? (iss === "q" ? "v" : "d") : resultat(m)}`);
        sc.appendChild(creer("b", "", `${m.pour} - ${m.contre}`));
      }
      const tab = toutes.map((m) => m.tab).filter(Boolean).at(-1);
      if (tab || toutes.some((m) => m.ap)) {
        sc.appendChild(creer("small", "", tab ? `tab ${tab.pour}-${tab.contre}` : "a.p."));
      }
      // case d'issue toujours présente, avant le score : le score reste la
      // dernière information, alignée à droite d'une carte à l'autre
      const fin = creer("div", "fms-campagne__issue");
      if (iss && p.cle !== "finale") {
        fin.classList.add(`--${iss}`);
        fin.textContent = iss === "q" ? "Qualifié" : "Éliminé";
      } else if (attente && toutes.length && p.cle !== "finale") {
        fin.classList.add("--encours");
        fin.textContent = "En course";
      } else {
        // finale : Vainqueur / Finaliste est déjà dans le verdict de la saison
        fin.classList.add("--vide");
      }
      carte.appendChild(fin);
      carte.appendChild(sc);
      sec.appendChild(carte);
    });
    conteneur.appendChild(sec);
  });
}

function logoClub(img, nom) {
  const c = creer("span", "fms-campagne__club");
  if (img) {
    c.appendChild(nettoyerImg(img.cloneNode(true)));
  }
  if (nom) {
    c.appendChild(creer("span", "", nom));
  }
  return c;
}

export function rendreCampagne(bloc) {
  if (bloc.dataset.fmsCampagne === "ok") {
    return;
  }
  const d = bloc.dataset;
  let club = null;
  let logoComp = null;
  const intro = [];
  const campagnes = [];
  let courante = null;
  const nouvelle = (saison, img, nom) => {
    const prec = courante;
    courante = {
      saison,
      club: img || prec?.club || null,
      nomClub: nom || (img ? "" : prec?.nomClub || ""),
      matchs: [],
    };
    campagnes.push(courante);
    return courante;
  };

  lireLignes(bloc).forEach((champs) => {
    const premier = champs[0].texte;
    // ligne qui commence par une saison : nouvelle campagne (« 2051 | :vianense: Vianense »)
    // ou match d'une campagne (« 2051 | Finale | … » ; sans phase : finale)
    if (SAISON.test(premier)) {
      const avecScore = champs.some((c, k) => k > 0 && /^\s*\d+\s*[-–:]\s*\d+/.test(c.texte));
      // « 2028 | :vianense: Vianense | à venir » ouvre une saison ; avec une phase,
      // deux emojis ou une saison déjà ouverte, c'est un match à venir
      const matchAvenir =
        champs.some((c, k) => k > 0 && estAvenir(c.texte)) &&
        (courante?.saison === premier || estPhaseConnue(champs[1]?.texte) || champs.slice(1).flatMap((c) => emojis(c.noeuds)).length > 1);
      if (!avecScore && !matchAvenir) {
        // « 2027 | :vianense: Vianense | Non qualifié » : saison sans participation
        const nq = champs.slice(1).filter((c) => NON_QUALIFIE.test(sansAccent(c.texte)));
        const reste = champs.slice(1).filter((c) => !nq.includes(c) && !estAvenir(c.texte));
        const img = reste.flatMap((c) => emojis(c.noeuds))[0] || null;
        let nom = reste.map((c) => c.texte).filter(Boolean).join(" ");
        // aussi sans « | » : « 2027 | :vianense: Vianense Non qualifié »
        const fin = nom.match(NQ_EN_FIN);
        if (fin) {
          nom = nom.slice(0, fin.index).trim();
        }
        nouvelle(premier, img, nom).nq = nq.length > 0 || !!fin;
        return;
      }
      if (!courante || courante.saison !== premier) {
        nouvelle(premier, null, "");
      }
      const rest = champs.slice(1);
      const phaseChamp = estPhaseConnue(rest[0]?.texte) && !emojis(rest[0].noeuds).length ? rest.shift() : { texte: "Finale", noeuds: [] };
      const m = lireMatch([phaseChamp, ...rest], courante.club || club);
      if (m) {
        courante.matchs.push(m);
      }
      return;
    }
    if (champs.length >= 3 || (champs.length === 2 && estAvenir(champs[1].texte))) {
      const m = lireMatch(champs, courante?.club || club);
      if (m) {
        (courante || nouvelle(d.saison || "", null, "")).matchs.push(m);
      }
      return;
    }
    if (champs.length > 1) {
      return;
    }
    const c = champs[0];
    if (!c.texte && c.photo) {
      logoComp ||= c.photo.nodeName === "IMG" ? c.photo : c.photo.querySelector("img");
      return;
    }
    const imgs = emojis(c.noeuds);
    if (!c.texte && imgs.length && !campagnes.length) {
      club ||= imgs[0];
      if (imgs[1]) {
        logoComp ||= imgs[1];
      }
      return;
    }
    if (c.texte && !campagnes.length) {
      intro.push(c.noeuds);
    }
  });
  if (!campagnes.length) {
    if (!d.competition) {
      return;
    }
    nouvelle(d.saison || "", null, ""); // compétition pas encore commencée
  }
  // plusieurs saisons qui donnent chacune leur club : l'emoji seul du haut est
  // le logo de la compétition, pas notre club
  if (club && !logoComp && campagnes.every((cp) => cp.club)) {
    logoComp = club;
    club = null;
  }
  campagnes.forEach((cp) => {
    cp.club ||= club;
    cp.nomClub ||= cp.club === club ? d.club || "" : "";
    cp.matchs.forEach((m) => (m.nous ||= cp.club));
    Object.assign(cp, analyser(cp.matchs, sansAccent(d.ordre || "") === "ecrit"));
    if (!cp.matchs.length && (cp.nq || (campagnes.length === 1 && NON_QUALIFIE.test(sansAccent(d.verdict || ""))))) {
      cp.nq = true;
      cp.verdict = { texte: "Non qualifié", type: "gris" };
    }
  });
  bloc.dataset.fmsCampagne = "ok";
  const plusieurs = campagnes.length > 1;
  const tousMatchs = campagnes.flatMap((c) => c.matchs);

  // bilan
  const manches = tousMatchs.flatMap((m) => m.score.manches);
  const bilan = { j: manches.length, v: 0, n: 0, d: 0, bp: 0, bc: 0 };
  manches.forEach((m) => {
    bilan[resultat(m)]++;
    bilan.bp += m.pour;
    bilan.bc += m.contre;
  });

  // titres par club (plusieurs campagnes)
  const titres = new Map();
  campagnes.forEach((cp) => {
    if (cp.verdict.type === "or") {
      const k = cleImg(cp.club) || cp.nomClub;
      const t = titres.get(k) || { club: cp.club, nom: cp.nomClub, n: 0, saisons: [] };
      t.n++;
      t.saisons.push(cp.saison);
      titres.set(k, t);
    }
  });
  const nbTitres = [...titres.values()].reduce((a, t) => a + t.n, 0);
  const verdict = d.verdict
    ? { texte: d.verdict, type: /vainqueur|champion|sacre|titre/i.test(d.verdict) ? "or" : NON_QUALIFIE.test(sansAccent(d.verdict)) ? "gris" : "" }
    : plusieurs
      ? nbTitres
        ? { texte: `${nbTitres} titre${nbTitres > 1 ? "s" : ""}`, type: "or" }
        : { texte: `${campagnes.length} campagnes`, type: "" }
      : campagnes[0].verdict;

  const racine = creer("div", `fms-campagne fms-visuel${plusieurs ? " --plusieurs" : ""}`);
  if (d.couleur && /^#?[0-9a-f]{3,8}$/i.test(d.couleur.trim())) {
    racine.style.setProperty("--cp", d.couleur.trim().replace(/^(?!#)/, "#"));
  }

  // --- en-tête
  const tete = creer("div", "fms-campagne__tete");
  // logo de la compétition ; la vraie coupe (si reconnue) seulement sans logo,
  // ou à côté du logo avec trophee="oui"
  const visuels = creer("div", "fms-campagne__visuels");
  if (logoComp) {
    const v = creer("div", "fms-campagne__logo");
    v.appendChild(nettoyerImg(logoComp));
    visuels.appendChild(v);
  }
  const avecCoupe = !logoComp || /^(oui|yes|true|1)$/.test(sansAccent(d.trophee || ""));
  const trophee = avecCoupe && d.competition ? imageTrophee(d.competition, settings.theme_uploads) : null;
  if (trophee) {
    const v = creer("div", "fms-campagne__logo --trophee");
    const img = document.createElement("img");
    img.src = trophee;
    img.alt = d.competition;
    v.appendChild(img);
    visuels.appendChild(v);
  }
  if (visuels.childNodes.length) {
    tete.appendChild(visuels);
  }
  const textes = creer("div", "fms-campagne__textes");
  const saisonTete = plusieurs ? `${campagnes[0].saison} → ${campagnes.at(-1).saison}` : campagnes[0].saison || d.saison;
  textes.appendChild(creer("div", "fms-campagne__surtitre", [d.titre || (plusieurs ? "Campagnes" : "Campagne"), saisonTete].filter(Boolean).join(" · ")));
  textes.appendChild(creer("div", "fms-campagne__comp", d.competition || "Compétition"));
  if (plusieurs && titres.size) {
    // le club contrôlé mis en avant : ses titres, club par club
    const pal = creer("div", "fms-campagne__palmares");
    titres.forEach((t) => {
      const x = logoClub(t.club, t.nom);
      x.classList.add("--titres");
      x.title = t.saisons.join(", ");
      x.appendChild(creer("b", "", `× ${t.n}`));
      pal.appendChild(x);
    });
    textes.appendChild(pal);
  } else if (!plusieurs && (campagnes[0].club || campagnes[0].nomClub)) {
    textes.appendChild(logoClub(campagnes[0].club, campagnes[0].nomClub));
  }
  tete.appendChild(textes);
  if (verdict) {
    tete.appendChild(creer("div", `fms-campagne__verdict${verdict.type ? ` --${verdict.type}` : ""}`, verdict.texte));
  }
  racine.appendChild(tete);

  // --- bilan
  if (bilan.j) {
    const bande = creer("div", "fms-campagne__bilan");
    [
      [bilan.j, "matchs", ""],
      [bilan.v, "victoires", "--v"],
      [bilan.n, "nuls", "--n"],
      [bilan.d, "défaites", "--d"],
      [bilan.bp, "buts marqués", ""],
      [bilan.bc, "buts encaissés", ""],
    ].forEach(([x, lab, k]) => {
      const c = creer("div", `fms-campagne__stat ${k}`);
      c.appendChild(creer("b", "", String(x)));
      c.appendChild(creer("span", "", lab));
      bande.appendChild(c);
    });
    racine.appendChild(bande);
  }

  if (intro.length) {
    const c = creer("div", "fms-campagne__intro");
    intro.forEach((noeuds, k) => {
      if (k) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((x) => c.appendChild(x));
    });
    racine.appendChild(c);
  }

  // --- campagnes
  const corps = creer("div", "fms-campagne__phases");
  const compteur = { i: 0 };
  campagnes.forEach((cp) => {
    let cible = corps;
    if (plusieurs) {
      const bc = creer("section", `fms-campagne__camp${cp.verdict.type === "or" ? " --sacre" : ""}${cp.nq ? " --nq" : ""}`);
      // match unique (supercoupe…) : l'étiquette « Finale » ferait doublon
      if (cp.phases.length === 1 && cp.phases[0].cle === "finale" && cp.confs.length === 1) {
        bc.classList.add("--seule-finale");
      }
      const ct = creer("div", "fms-campagne__camp-tete");
      ct.appendChild(creer("b", "fms-campagne__camp-saison", cp.saison || "—"));
      ct.appendChild(logoClub(cp.club, cp.nomClub));
      ct.appendChild(creer("span", `fms-campagne__camp-verdict${cp.verdict.type ? ` --${cp.verdict.type}` : ""}`, cp.verdict.texte));
      bc.appendChild(ct);
      corps.appendChild(bc);
      cible = bc;
    }
    if (!cp.matchs.length) {
      cible.appendChild(
        cp.nq
          ? creer("div", "fms-campagne__avenir --nq", "Pas qualifié pour cette édition.")
          : creer("div", "fms-campagne__avenir", "Pas encore de match joué dans cette compétition.")
      );
      return;
    }
    rendrePhases(cp.phases, cible, compteur);
  });
  racine.appendChild(corps);

  bloc.classList.add("fms-campagne-source");
  bloc.appendChild(racine);
  animerQuandVisible(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_campagne) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="campagne"]').forEach((b) => {
        normaliser(b);
        rendreCampagne(b);
      });
    },
    { id: "fms-campagne" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_campagne",
    icon: "earth-europe",
    title: themePrefix("campagne.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=campagne competition="" couleur="" club="" saison=""]\n',
        "\n[/wrap]",
        themePrefix("campagne.exemple"),
        { multiline: false }
      ),
  });
});
