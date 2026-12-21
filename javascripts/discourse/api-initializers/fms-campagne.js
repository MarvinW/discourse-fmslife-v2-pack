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
//  - ligne d'emojis seuls avant les matchs : notre club, puis le logo de la
//    compétition ; image seule : logo de la compétition (sinon la vraie coupe
//    si la compétition est reconnue)
//  - attributs : competition, couleur, club, saison, titre, verdict, ordre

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
  const iScore = champs.findIndex((c, k) => k > 0 && /^\s*\d+\s*[-–:]\s*\d+/.test(c.texte));
  if (iScore < 0) {
    return null;
  }
  const score = lireScore(champs[iScore].texte);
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
    buteurs: buteurs.flatMap((c) => c.noeuds),
  };
}

// issue d'une confrontation (un match sec ou un aller-retour) : q / e / ""
function issue(conf) {
  const forces = conf.matchs.map((m) => m.score.force).filter(Boolean);
  if (forces.length) {
    return forces.at(-1);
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

function verdictAuto(confs) {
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

export function rendreCampagne(bloc) {
  if (bloc.dataset.fmsCampagne === "ok") {
    return;
  }
  const d = bloc.dataset;
  let club = null;
  let logoComp = null;
  const intro = [];
  const matchs = [];
  lireLignes(bloc).forEach((champs) => {
    if (champs.length >= 3) {
      const m = lireMatch(champs, club);
      if (m) {
        matchs.push(m);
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
    if (!c.texte && imgs.length && !matchs.length) {
      club ||= imgs[0];
      if (imgs[1]) {
        logoComp ||= imgs[1];
      }
      return;
    }
    if (c.texte && !matchs.length) {
      intro.push(c.noeuds);
    }
  });
  matchs.forEach((m) => (m.nous ||= club));
  if (!matchs.length) {
    return;
  }
  bloc.dataset.fmsCampagne = "ok";

  // confrontations : deux matchs consécutifs d'une même phase à élimination
  // contre le même adversaire = aller-retour
  const confs = [];
  matchs.forEach((m) => {
    const p = confs.at(-1);
    if (p && m.phase.ko && p.phase.cle === m.phase.cle && p.cleAdv === m.cleAdv && p.matchs.length === 1 && p.matchs[0].score.manches.length === 1 && m.score.manches.length === 1) {
      p.matchs.push(m);
    } else {
      confs.push({ phase: m.phase, phaseTexte: m.phaseTexte, cleAdv: m.cleAdv, matchs: [m] });
    }
  });

  // phases, rangées dans l'ordre de la compétition
  const phases = [];
  confs.forEach((c) => {
    let p = phases.find((x) => x.cle === c.phase.cle);
    if (!p) {
      p = { cle: c.phase.cle, rang: c.phase.rang, texte: c.phaseTexte, confs: [] };
      phases.push(p);
    }
    p.confs.push(c);
  });
  if (sansAccent(d.ordre || "") !== "ecrit") {
    phases.sort((a, b) => a.rang - b.rang);
  }

  // bilan
  const manches = matchs.flatMap((m) => m.score.manches);
  const bilan = { j: manches.length, v: 0, n: 0, d: 0, bp: 0, bc: 0 };
  manches.forEach((m) => {
    bilan[resultat(m)]++;
    bilan.bp += m.pour;
    bilan.bc += m.contre;
  });
  const verdict = d.verdict ? { texte: d.verdict, type: /vainqueur|champion|sacre/i.test(d.verdict) ? "or" : "" } : verdictAuto(confs);

  const racine = creer("div", "fms-campagne fms-visuel");
  if (d.couleur && /^#?[0-9a-f]{3,8}$/i.test(d.couleur.trim())) {
    racine.style.setProperty("--cp", d.couleur.trim().replace(/^(?!#)/, "#"));
  }
  if (verdict?.type === "or") {
    racine.classList.add("--sacre");
  }

  // --- en-tête
  const tete = creer("div", "fms-campagne__tete");
  const visuel = creer("div", "fms-campagne__logo");
  const trophee = !logoComp && d.competition ? imageTrophee(d.competition, settings.theme_uploads) : null;
  if (logoComp) {
    visuel.appendChild(nettoyerImg(logoComp));
  } else if (trophee) {
    const img = document.createElement("img");
    img.src = trophee;
    img.alt = d.competition;
    visuel.appendChild(img);
    visuel.classList.add("--trophee");
  }
  if (visuel.childNodes.length) {
    tete.appendChild(visuel);
  }
  const textes = creer("div", "fms-campagne__textes");
  textes.appendChild(creer("div", "fms-campagne__surtitre", [d.titre || "Campagne", d.saison].filter(Boolean).join(" · ")));
  textes.appendChild(creer("div", "fms-campagne__comp", d.competition || "Compétition"));
  if (club || d.club) {
    const c = creer("div", "fms-campagne__club");
    if (club) {
      c.appendChild(nettoyerImg(club.cloneNode(true)));
    }
    if (d.club) {
      c.appendChild(creer("span", "", d.club));
    }
    textes.appendChild(c);
  }
  tete.appendChild(textes);
  if (verdict) {
    tete.appendChild(creer("div", `fms-campagne__verdict${verdict.type ? ` --${verdict.type}` : ""}`, verdict.texte));
  }
  racine.appendChild(tete);

  // --- bilan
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

  if (intro.length) {
    const c = creer("div", "fms-campagne__intro");
    intro.forEach((noeuds, i) => {
      if (i) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((x) => c.appendChild(x));
    });
    racine.appendChild(c);
  }

  // --- phases et matchs
  const corps = creer("div", "fms-campagne__phases");
  let i = 0;
  phases.forEach((p) => {
    const sec = creer("section", `fms-campagne__phase${p.cle === "finale" ? " --finale" : ""}`);
    const nom = p.cle === "groupes" ? p.texte : NOMS_PHASES[p.cle] || p.texte;
    sec.appendChild(creer("div", "fms-campagne__phase-nom", nom));
    p.confs.forEach((conf) => {
      const m0 = conf.matchs[0];
      const toutes = conf.matchs.flatMap((m) => m.score.manches);
      const iss = p.cle === "groupes" ? "" : issue(conf);
      const carte = creer("div", "fms-campagne__match");
      carte.style.setProperty("--i", i++);
      if (iss) {
        carte.classList.add(iss === "q" ? "--q" : "--e");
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
          x.appendChild(nettoyerImg(img));
          logos.appendChild(x);
        }
      });
      carte.appendChild(logos);

      const info = creer("div", "fms-campagne__info");
      info.appendChild(creer("div", "fms-campagne__adv", m0.nom || "Adversaire"));
      conf.matchs.forEach((m) => {
        if (m.buteurs.some((n) => (n.textContent || "").trim() || n.nodeName === "IMG")) {
          const b = creer("div", "fms-campagne__buteurs");
          m.buteurs.forEach((n) => b.appendChild(n));
          info.appendChild(b);
        }
      });
      carte.appendChild(info);

      const sc = creer("div", "fms-campagne__score");
      if (toutes.length > 1) {
        const tot = toutes.reduce((a, m) => ({ pour: a.pour + m.pour, contre: a.contre + m.contre }), { pour: 0, contre: 0 });
        const res = iss === "q" ? "v" : iss === "e" ? "d" : resultat(tot);
        sc.classList.add(`--${res}`);
        sc.appendChild(creer("b", "", `${tot.pour} - ${tot.contre}`));
        const det = creer("div", "fms-campagne__manches");
        toutes.forEach((m, k) => det.appendChild(creer("span", `--${resultat(m)}`, `${k ? "R" : "A"} ${m.pour}-${m.contre}`)));
        sc.appendChild(det);
      } else {
        const m = toutes[0];
        const res = m.tab && iss ? (iss === "q" ? "v" : "d") : resultat(m);
        sc.classList.add(`--${res}`);
        sc.appendChild(creer("b", "", `${m.pour} - ${m.contre}`));
      }
      const tab = toutes.map((m) => m.tab).filter(Boolean).at(-1);
      const ap = toutes.some((m) => m.ap);
      if (tab || ap) {
        sc.appendChild(creer("small", "", tab ? `tab ${tab.pour}-${tab.contre}` : "a.p."));
      }
      carte.appendChild(sc);

      if (iss && p.cle !== "finale") {
        carte.appendChild(creer("div", `fms-campagne__issue --${iss}`, iss === "q" ? "Qualifié" : "Éliminé"));
      } else if (p.cle === "finale" && iss) {
        carte.appendChild(creer("div", `fms-campagne__issue --${iss === "q" ? "or" : "e"}`, iss === "q" ? "Vainqueur" : "Finaliste"));
      }
      sec.appendChild(carte);
    });
    corps.appendChild(sec);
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
