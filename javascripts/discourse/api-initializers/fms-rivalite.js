// Module « rivalité » du FMSLife Pack : bilan face à un autre entraîneur
//
//   [wrap=rivalite coach="Paulo Fonseca" moi="Marvin W." club="Vianense"]
//   ![photo](upload://…)
//   2050/51 | :spain: | :atletico: Atletico Madrid | :laliga: | 2-1 | C. Echeverri (55), J. Infante (58, 82)
//   2050/51 | :spain: | :atletico: Atletico Madrid | :copa: | 0-1 | T. Araújo (45)
//   [/wrap]
//
//  - une ligne par match : « [date] | [drapeau] | club adverse | [compétition]
//    | score | [buteurs] ». Le score se lit de ton point de vue (« 2-1 » : 2
//    pour toi). Un drapeau (emoji standard) avant le club ; l'emoji en tête
//    du club est son logo ; un emoji seul après le club est la compétition
//  - « 1-1 (4-3 tab) » compte comme un nul
//  - première image : photo de l'adversaire ; deuxième image : ta photo
//    (face-à-face)
//  - attributs : coach (adversaire), moi, club (ton club), titre (« Rivalité »)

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

const estPhoto = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  ((n.nodeName === "IMG" && !n.classList.contains("emoji")) ||
    n.classList.contains("lightbox-wrapper") ||
    !!n.querySelector?.("img:not(.emoji):not(.avatar)"));

const texteDe = (n) => (estPhoto(n) || n.nodeName === "IMG" ? "" : n.textContent || "");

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
  return lignes.map((noeuds) => {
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
      noeuds: c.filter((n) => !estPhoto(n)),
      photos: c.filter(estPhoto),
      emojis: c.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji")),
      texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
    }));
  });
}

const SCORE = /^(\d+)\s*[-–:]\s*(\d+)(.*)$/;

function nettoyer(img) {
  ["width", "height", "style", "srcset"].forEach((a) => img.removeAttribute(a));
  return img;
}

const imageDe = (n) => {
  const img = n.nodeName === "IMG" ? n : n.querySelector("img:not(.emoji):not(.avatar)");
  const lien = img?.closest("a.lightbox")?.getAttribute("href");
  if (img && lien) {
    img.src = lien;
  }
  return img;
};

const initiales = (nom) =>
  (nom || "?")
    .split(/\s+/)
    .map((m) => m[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function portrait(img, nom, classe) {
  const p = creer("div", `fms-rv__portrait ${classe}`);
  if (img) {
    p.appendChild(nettoyer(img));
  } else {
    p.appendChild(creer("span", "fms-rv__initiales", initiales(nom)));
  }
  return p;
}

export function rendreRivalite(bloc) {
  if (bloc.dataset.fmsRivalite === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  const photos = [];
  const matchs = [];
  lignes.forEach((champs) => {
    champs.forEach((c) => photos.push(...c.photos));
    const iScore = champs.findIndex((c) => SCORE.test(c.texte));
    if (iScore < 0) {
      return;
    }
    const m = champs[iScore].texte.match(SCORE);
    const match = {
      pour: Number(m[1]),
      contre: Number(m[2]),
      score: `${m[1]}-${m[2]}`,
      detail: m[3].trim(),
      date: "",
      drapeau: null,
      club: null,
      competition: null,
      buteurs: champs.slice(iScore + 1).filter((c) => c.texte || c.emojis.length),
    };
    champs.slice(0, iScore).forEach((c) => {
      if (!c.texte && c.emojis.length) {
        const standard = c.emojis.every((e) => !e.classList.contains("emoji-custom"));
        if (!match.club && standard && !match.drapeau) {
          match.drapeau = c.emojis;
        } else if (!match.club) {
          match.club = c;
        } else {
          match.competition = c.emojis;
        }
        return;
      }
      if (!c.texte) {
        return;
      }
      if (!match.club && !match.date && /\d/.test(c.texte) && !c.emojis.length && champs.slice(0, iScore).filter((x) => x.texte).length > 1) {
        match.date = c.texte;
        return;
      }
      if (!match.club) {
        match.club = c;
      } else if (!match.competition) {
        match.competition = c.noeuds;
      }
    });
    matchs.push(match);
  });

  if (!matchs.length) {
    return;
  }
  bloc.dataset.fmsRivalite = "ok";

  const v = matchs.filter((m) => m.pour > m.contre).length;
  const n = matchs.filter((m) => m.pour === m.contre).length;
  const dfs = matchs.length - v - n;
  const bp = matchs.reduce((a, m) => a + m.pour, 0);
  const bc = matchs.reduce((a, m) => a + m.contre, 0);
  const pct = Math.round((v / matchs.length) * 100);

  const racine = creer("div", "fms-rv fms-visuel");
  if (v > dfs) {
    racine.classList.add("--avantage");
  } else if (dfs > v) {
    racine.classList.add("--retard");
  }

  // --- en-tête : face-à-face
  const tete = creer("div", "fms-rv__tete");
  const adv = photos[0] ? imageDe(photos[0]) : null;
  const moi = photos[1] ? imageDe(photos[1]) : null;
  const titre = creer("div", "fms-rv__textes");
  titre.appendChild(creer("div", "fms-rv__surtitre", d.titre || "Rivalité"));
  titre.appendChild(creer("div", "fms-rv__coach", d.coach || "Adversaire"));
  const sous = [d.moi || d.club ? `face à ${[d.moi, d.club].filter(Boolean).join(" · ")}` : "", `${matchs.length} match${matchs.length > 1 ? "s" : ""}`]
    .filter(Boolean)
    .join(" · ");
  titre.appendChild(creer("div", "fms-rv__sous", sous));

  if (moi) {
    tete.classList.add("--duo");
    tete.appendChild(portrait(moi, d.moi, "--moi"));
    tete.appendChild(creer("span", "fms-rv__vs", "VS"));
    tete.appendChild(portrait(adv, d.coach, "--adv"));
    tete.appendChild(titre);
  } else {
    tete.appendChild(portrait(adv, d.coach, "--adv"));
    tete.appendChild(titre);
  }

  // bilan V / N / D
  const bilan = creer("div", "fms-rv__bilan");
  [
    [v, "V", "--v"],
    [n, "N", "--n"],
    [dfs, "D", "--d"],
  ].forEach(([x, l, c]) => {
    const b = creer("span", c);
    b.appendChild(creer("b", "", String(x)));
    b.appendChild(creer("small", "", l));
    bilan.appendChild(b);
  });
  tete.appendChild(bilan);
  racine.appendChild(tete);

  // barre tricolore
  const barre = creer("div", "fms-rv__barre");
  [
    [v, "--v"],
    [n, "--n"],
    [dfs, "--d"],
  ].forEach(([x, c]) => {
    if (x) {
      const s = creer("span", c);
      s.style.flexGrow = x;
      barre.appendChild(s);
    }
  });
  racine.appendChild(barre);

  // tuiles
  const tuiles = creer("div", "fms-rv__stats");
  [
    ["Matchs", matchs.length],
    ["Victoires", v],
    ["Nuls", n],
    ["Défaites", dfs],
    ["Buts marqués", bp],
    ["Buts encaissés", bc],
    ["Différence", `${bp - bc > 0 ? "+" : ""}${bp - bc}`],
    ["Victoires %", `${pct} %`],
  ].forEach(([l, x]) => {
    const t = creer("div", "fms-rv__stat");
    t.appendChild(creer("b", "", String(x)));
    t.appendChild(creer("span", "", l));
    tuiles.appendChild(t);
  });
  racine.appendChild(tuiles);

  // --- matchs
  const liste = creer("div", "fms-rv__matchs");
  matchs.forEach((m) => {
    const res = m.pour > m.contre ? "v" : m.pour < m.contre ? "d" : "n";
    const li = creer("div", `fms-rv__match --${res}`);
    li.appendChild(creer("span", "fms-rv__res", res.toUpperCase()));

    const adv = creer("span", "fms-rv__adv");
    if (m.drapeau) {
      const f = creer("span", "fms-rv__drapeau");
      m.drapeau.forEach((i) => f.appendChild(nettoyer(i)));
      adv.appendChild(f);
    }
    if (m.club) {
      const logo = m.club.emojis[0];
      if (logo) {
        const l = creer("span", "fms-rv__logo");
        l.appendChild(nettoyer(logo));
        adv.appendChild(l);
      }
      const nom = creer("span", "fms-rv__club");
      m.club.noeuds.forEach((x) => {
        if (x !== logo) {
          nom.appendChild(x);
        }
      });
      adv.appendChild(nom);
    }
    li.appendChild(adv);

    const meta = creer("span", "fms-rv__meta");
    if (m.competition) {
      const c = creer("span", "fms-rv__competition");
      m.competition.forEach((x) => c.appendChild(x.nodeName === "IMG" ? nettoyer(x) : x));
      meta.appendChild(c);
    }
    if (m.date) {
      meta.appendChild(creer("span", "fms-rv__date", m.date));
    }
    li.appendChild(meta);

    const sc = creer("span", "fms-rv__score");
    sc.appendChild(creer("b", "", m.score));
    if (m.detail) {
      sc.appendChild(creer("small", "", m.detail.replace(/^\(|\)$/g, "")));
    }
    li.appendChild(sc);

    const but = creer("span", "fms-rv__buteurs");
    m.buteurs.forEach((c, i) => {
      if (i) {
        but.appendChild(document.createTextNode(" · "));
      }
      c.noeuds.forEach((x) => but.appendChild(x));
    });
    li.appendChild(but);
    liste.appendChild(li);
  });
  racine.appendChild(liste);

  bloc.classList.add("fms-rv-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_rivalite) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="rivalite"]').forEach((b) => {
        normaliser(b);
        rendreRivalite(b);
      });
    },
    { id: "fms-rivalite" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_rivalite",
    icon: "user-group",
    title: themePrefix("rivalite.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=rivalite coach="" moi="" club=""]\n',
        "\n[/wrap]",
        themePrefix("rivalite.exemple"),
        { multiline: false }
      ),
  });
});
