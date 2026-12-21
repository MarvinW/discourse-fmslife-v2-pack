// Module « preparation » du FMSLife Pack : programme d'avant-saison
// (reprise, stage, matchs amicaux, bilan)
//
//   [wrap=preparation saison="2026/27" club="LOSC Lille"]
//   :losc:
//   Reprise: 29 juin · Domaine de Luchin
//   Stage: 6 au 13 juillet · :austria: Kitzbühel
//   Objectif: Être prêt pour la Ligue des champions
//   Matchs
//   4 juillet | :fr: USL Dunkerque | 3-0 | Luchin
//   11 juillet | :at: Red Bull Salzbourg | 1-1 tab 4-3 | Kitzbühel
//   18 juillet | :es: Real Sociedad | 0-2 | Stade Pierre-Mauroy
//   25 juillet | :en: Aston Villa | | Stade Pierre-Mauroy
//   Une préparation sérieuse, mais la défense a encore des trous.
//   [/wrap]
//
//  - une ligne d'émojis seuls : logos de l'en-tête
//  - lignes « Clé: valeur » : les infos du programme (reprise, stage, lieu,
//    objectif…), en tuiles
//  - « Matchs » (facultatif) annonce la liste ; une ligne avec « | » est un
//    match : date | adversaire | score | lieu (le lieu est facultatif)
//    score de notre point de vue, nos buts d'abord : « 3-0 », « 1-1 tab 4-3 » ;
//    vide, « - » ou « à venir » : match à venir
//  - les autres lignes : commentaire du coach, en bas
//  - bilan calculé : matchs, victoires, nuls, défaites, buts pour et contre

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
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

const vide = (n) => n.nodeType === Node.TEXT_NODE && !n.textContent.trim();
const estEmoji = (n) => n.nodeName === "IMG" && n.classList.contains("emoji");

// lignes du bloc (séparées par <br> ou par puces)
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
  return lignes.filter((l) => l.some((n) => !vide(n)));
}

const texteDe = (noeuds) => noeuds.map((n) => n.textContent).join("").replace(/\s+/g, " ").trim();

function couper(noeuds) {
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
  return champs.map((c) => ({ noeuds: c, texte: texteDe(c) }));
}

const RE_CLE = /^\s*([A-Za-zÀ-ÖØ-öø-ÿ'’][A-Za-zÀ-ÖØ-öø-ÿ'’ .-]{0,24}?)\s*:\s?/;

function lireCleValeur(ligne) {
  const premier = ligne.find((n) => !vide(n));
  if (!premier || premier.nodeType !== Node.TEXT_NODE) {
    return null;
  }
  const m = premier.textContent.match(RE_CLE);
  if (!m) {
    return null;
  }
  const valeur = [];
  const reste = premier.textContent.slice(m[0].length);
  if (reste) {
    valeur.push(document.createTextNode(reste));
  }
  ligne.slice(ligne.indexOf(premier) + 1).forEach((n) => valeur.push(n));
  if (!texteDe(valeur) && !valeur.some(estEmoji)) {
    return null;
  }
  return { cle: m[1].trim(), valeur };
}

// icône de la tuile selon la clé
const ICONES = {
  reprise:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  stage:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l6 11.4H2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 7.5l-2 5.7M8 7.5l2 5.7" stroke="currentColor" stroke-width="1.4"/></svg>',
  objectif:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r=".8" fill="currentColor"/></svg>',
  lieu:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5s4.5-4.4 4.5-8a4.5 4.5 0 0 0-9 0c0 3.6 4.5 8 4.5 8z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="6.4" r="1.6" fill="currentColor"/></svg>',
  info:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7.2v4M8 4.8v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

function iconeDe(cle) {
  const s = simplifier(cle);
  if (/^(reprise|retour|debut|date)/.test(s)) {
    return ICONES.reprise;
  }
  if (/^(stage|camp|tournee|sejour)/.test(s)) {
    return ICONES.stage;
  }
  if (/^(objectif|but|priorite|mot d'ordre|consigne)/.test(s)) {
    return ICONES.objectif;
  }
  if (/^(lieu|centre|hotel|base|stade)/.test(s)) {
    return ICONES.lieu;
  }
  return ICONES.info;
}

// score de notre point de vue : « 3-0 », « 1-1 tab 4-3 », « 2-1 a.p. »
function lireScore(t) {
  const s = simplifier(t);
  if (!s || /^(-|–|a venir|avenir|vs|v)$/.test(s)) {
    return { aVenir: true };
  }
  const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)/);
  if (!m) {
    return null;
  }
  const pour = +m[1];
  const contre = +m[2];
  const tab = s.match(/tab\s*(\d+)\s*[-–:]\s*(\d+)/);
  const issue = pour > contre ? "v" : pour < contre ? "d" : "n";
  return { pour, contre, issue, tab: tab ? `tab ${tab[1]}-${tab[2]}` : null, ap: /a\.?\s?p/.test(s.slice(m[0].length)) };
}

const ISSUES = { v: "V", n: "N", d: "D" };

export function rendrePreparation(bloc) {
  if (bloc.dataset.fmsPreparation === "ok") {
    return;
  }
  const d = bloc.dataset;
  const logos = [];
  const infos = [];
  const matchs = [];
  const commentaire = [];

  lireLignes(bloc).forEach((l) => {
    const utiles = l.filter((n) => !vide(n));
    const texte = texteDe(l);
    if (utiles.every(estEmoji)) {
      logos.push(...utiles);
      return;
    }
    if (/^(matchs?( amicaux)?|amicaux|programme|calendrier)\s*:?$/.test(simplifier(texte))) {
      return;
    }
    if (texte.includes("|")) {
      const champs = couper(l);
      const [date, adv, score, lieu] = champs;
      const sc = lireScore(score?.texte);
      if (adv && sc) {
        matchs.push({ date, adv, sc, lieu });
        return;
      }
    }
    const paire = !matchs.length ? lireCleValeur(l) : null;
    if (paire) {
      infos.push(paire);
    } else {
      commentaire.push(l);
    }
  });

  if (!matchs.length && !infos.length) {
    return;
  }
  bloc.dataset.fmsPreparation = "ok";

  const racine = creer("div", "fms-prepa fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-prepa__tete");
  if (logos.length) {
    const l = creer("div", "fms-prepa__logos");
    logos.forEach((n) => l.appendChild(n));
    tete.appendChild(l);
  }
  const titres = creer("div", "fms-prepa__titres");
  titres.appendChild(creer("div", "fms-prepa__surtitre", [d.surtitre || "Avant-saison", d.club].filter(Boolean).join(" · ")));
  titres.appendChild(creer("div", "fms-prepa__titre", d.titre || "Préparation estivale"));
  if (d.saison) {
    titres.appendChild(creer("div", "fms-prepa__saison", `Saison ${d.saison}`));
  }
  tete.appendChild(titres);
  racine.appendChild(tete);

  // --- tuiles d'infos
  if (infos.length) {
    const grille = creer("div", "fms-prepa__infos");
    infos.forEach((info) => {
      const tuile = creer("div", "fms-prepa__info");
      const ico = creer("span", "fms-prepa__ico");
      ico.innerHTML = iconeDe(info.cle);
      tuile.appendChild(ico);
      const txt = creer("div", "fms-prepa__info-txt");
      txt.appendChild(creer("span", "fms-prepa__cle", info.cle));
      const v = creer("span", "fms-prepa__valeur");
      info.valeur.forEach((n) => v.appendChild(n));
      txt.appendChild(v);
      tuile.appendChild(txt);
      grille.appendChild(tuile);
    });
    racine.appendChild(grille);
  }

  // --- matchs
  if (matchs.length) {
    const liste = creer("div", "fms-prepa__matchs");
    const bilan = { j: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0 };
    matchs.forEach((m) => {
      const cle = m.sc.aVenir ? "avenir" : m.sc.issue;
      const ligne = creer("div", `fms-prepa__match --${cle}`);
      ligne.appendChild(creer("span", "fms-prepa__date", m.date?.texte || ""));
      const adv = creer("span", "fms-prepa__adv");
      const nom = creer("span", "fms-prepa__nom");
      m.adv.noeuds.forEach((n) => nom.appendChild(n));
      adv.appendChild(nom);
      if (m.lieu?.texte) {
        const lieu = creer("span", "fms-prepa__lieu");
        m.lieu.noeuds.forEach((n) => lieu.appendChild(n));
        adv.appendChild(lieu);
      }
      ligne.appendChild(adv);
      const sc = creer("span", "fms-prepa__score");
      if (m.sc.aVenir) {
        sc.textContent = "À venir";
      } else {
        sc.appendChild(creer("b", "", `${m.sc.pour}-${m.sc.contre}`));
        const det = [m.sc.ap ? "a.p." : null, m.sc.tab].filter(Boolean).join(" · ");
        if (det) {
          sc.appendChild(creer("small", "", det));
        }
        bilan.j++;
        bilan[m.sc.issue]++;
        bilan.bp += m.sc.pour;
        bilan.bc += m.sc.contre;
      }
      ligne.appendChild(sc);
      ligne.appendChild(creer("span", "fms-prepa__issue", m.sc.aVenir ? "" : ISSUES[m.sc.issue]));
      liste.appendChild(ligne);
    });
    racine.appendChild(liste);

    if (bilan.j) {
      const b = creer("div", "fms-prepa__bilan");
      [
        ["Matchs", bilan.j, ""],
        ["Victoires", bilan.v, "--v"],
        ["Nuls", bilan.n, "--n"],
        ["Défaites", bilan.d, "--d"],
        ["Buts", `${bilan.bp} - ${bilan.bc}`, ""],
      ].forEach(([lib, val, cl]) => {
        const c = creer("div", `fms-prepa__stat ${cl}`);
        c.appendChild(creer("b", "", String(val)));
        c.appendChild(creer("span", "", lib));
        b.appendChild(c);
      });
      racine.appendChild(b);
    }
  }

  // --- commentaire
  if (commentaire.length) {
    const c = creer("div", "fms-prepa__commentaire");
    commentaire.forEach((l, i) => {
      if (i > 0) {
        c.appendChild(document.createElement("br"));
      }
      l.forEach((n) => c.appendChild(n));
    });
    racine.appendChild(c);
  }

  bloc.classList.add("fms-prepa-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_preparation) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="preparation"]').forEach((b) => {
        normaliser(b);
        rendrePreparation(b);
      });
    },
    { id: "fms-preparation" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_preparation",
    icon: "person-running",
    title: themePrefix("preparation.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=preparation saison="" club=""]\n',
        "\n[/wrap]",
        themePrefix("preparation.exemple"),
        { multiline: false }
      ),
  });
});
