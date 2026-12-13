// Module « coupe » du FMSLife Pack : tableau à élimination directe
//
//   [wrap=coupe titre=":taca: Taça de Portugal 2045/46" equipe="Vianense"]
//   Quarts
//   :vianense: Vianense | 3-1 | :farense: Farense
//   :porto: FC Porto | 0-2 | :braga: SC Braga
//   :sporting: Sporting CP | 1-1 tab 4-2 | :benfica: Benfica
//   :vitoria: Vitória SC | 2-0 | :famalicao: Famalicão
//   Demies
//   :vianense: Vianense | 2-1 ap | :braga: SC Braga
//   :sporting: Sporting CP | 1-0 | :vitoria: Vitória SC
//   Finale
//   :vianense: Vianense | 21/05 | :sporting: Sporting CP
//   [/wrap]
//
// Une ligne sans « | » ouvre un tour (8es, Quarts, Demies, Finale…).
// Un match par ligne : équipe A | score | équipe B.
//  - score « 3-1 », « 1-1 tab 4-2 » (tirs au but), « 2-1 ap » (prolongation),
//    « 4-3 cumul » (aller-retour) ; sans score ou texte (« 21/05 ») : à venir.
//  - « * » devant un nom : force le vainqueur (score absent ou cumul ambigu).
// Les matchs de chaque tour sont reliés par paires au tour suivant.
// equipe="…" : le parcours de ce club est mis en valeur.

import { apiInitializer } from "discourse/lib/api";
import { emojiUrlFor } from "discourse/lib/text";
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

function propre(img) {
  const c = img.cloneNode(true);
  ["width", "height", "style", "loading"].forEach((a) => c.removeAttribute(a));
  return c;
}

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
      const champs = [{ imgs: [], texte: "" }];
      for (const n of noeuds) {
        const img = n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img) {
          champs.at(-1).imgs.push(img);
        } else {
          (n.textContent || "").split("|").forEach((m, i) => {
            if (i > 0) {
              champs.push({ imgs: [], texte: "" });
            }
            champs.at(-1).texte += m;
          });
        }
      }
      champs.forEach((c) => (c.texte = c.texte.replace(/\s+/g, " ").trim()));
      return champs;
    })
    .filter((c) => c.length > 1 || c[0].imgs.length || c[0].texte);
}

const simplifier = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

function lireEquipe(champ) {
  const force = /^\*/.test(champ.texte);
  return {
    nom: champ.texte.replace(/^\*\s*/, ""),
    logo: champ.imgs[0] ? propre(champ.imgs[0]) : null,
    force,
  };
}

// « 1-1 tab 4-2 », « 2-1 ap », « 4-3 cumul »
function lireScore(t) {
  const m = (t || "").match(/^(\d+)\s*[-–:]\s*(\d+)/);
  if (!m) {
    return null;
  }
  const tab = t.match(/(?:tab|t\.?a\.?b\.?|pen\w*|p)\s*\(?(\d+)\s*[-–:]\s*(\d+)/i);
  return {
    a: +m[1],
    b: +m[2],
    tabA: tab ? +tab[1] : null,
    tabB: tab ? +tab[2] : null,
    ap: /\b(ap|a\.p\.?|aet|prol\w*)\b/i.test(t),
  };
}

function lireMatch(champs) {
  const [ca, cs, cb] = champs;
  const a = lireEquipe(ca);
  const b = lireEquipe(cb || { imgs: [], texte: "" });
  const score = lireScore(cs?.texte);
  let gagnant = null;
  if (a.force) {
    gagnant = "a";
  } else if (b.force) {
    gagnant = "b";
  } else if (score) {
    if (score.a !== score.b) {
      gagnant = score.a > score.b ? "a" : "b";
    } else if (score.tabA !== null && score.tabA !== score.tabB) {
      gagnant = score.tabA > score.tabB ? "a" : "b";
    }
  }
  return { a, b, score, info: score ? "" : cs?.texte || "", gagnant };
}

function ligneEquipe(eq, buts, tab, gagne, perdu, moi, ap) {
  const l = creer("div", "fms-coupe__equipe");
  if (gagne) {
    l.classList.add("--gagne");
  }
  if (perdu) {
    l.classList.add("--perdu");
  }
  if (moi) {
    l.classList.add("--moi");
  }
  const logo = creer("span", "fms-coupe__logo");
  if (eq.logo) {
    logo.appendChild(eq.logo);
  }
  l.appendChild(logo);
  l.appendChild(creer("span", "fms-coupe__nom", eq.nom || "?"));
  const sc = creer("span", "fms-coupe__buts", buts ?? "");
  if (tab !== null && tab !== undefined) {
    sc.appendChild(creer("small", "", ` (${tab})`));
  } else if (ap && gagne) {
    sc.appendChild(creer("small", "", " ap"));
  }
  l.appendChild(sc);
  return l;
}

function carteMatch(m, equipe) {
  const carte = creer("div", "fms-coupe__match");
  const estMoi = (eq) => equipe && simplifier(eq.nom) === equipe;
  if (estMoi(m.a) || estMoi(m.b)) {
    carte.classList.add("--moi");
  }
  if (!m.score && !m.gagnant) {
    carte.classList.add("--avenir");
  }
  carte.appendChild(
    ligneEquipe(m.a, m.score?.a, m.score?.tabA, m.gagnant === "a", m.gagnant === "b", estMoi(m.a), m.score?.ap)
  );
  carte.appendChild(
    ligneEquipe(m.b, m.score?.b, m.score?.tabB, m.gagnant === "b", m.gagnant === "a", estMoi(m.b), m.score?.ap)
  );
  // match à venir : date / heure en pied de carte
  if (m.info) {
    carte.appendChild(creer("span", "fms-coupe__note", m.info));
  }
  return carte;
}

export function rendreCoupe(bloc) {
  if (bloc.dataset.fmsCoupe === "ok") {
    return;
  }
  bloc.dataset.fmsCoupe = "ok";

  const equipe = simplifier(bloc.dataset.equipe);
  const tours = [];
  lireLignes(bloc).forEach((champs) => {
    if (champs.length === 1 && !champs[0].imgs.length) {
      tours.push({ nom: champs[0].texte.replace(/:\s*$/, ""), matchs: [] });
      return;
    }
    if (champs.length < 2) {
      return;
    }
    if (!tours.length) {
      tours.push({ nom: "", matchs: [] });
    }
    tours.at(-1).matchs.push(lireMatch(champs));
  });
  const pleins = tours.filter((t) => t.matchs.length);
  if (!pleins.length) {
    return;
  }

  const racine = creer("div", "fms-coupe fms-visuel");
  if (bloc.dataset.titre) {
    const tete = creer("div", "fms-coupe__tete");
    const titre = creer("span", "fms-coupe__titre");
    bloc.dataset.titre.split(/(:[\w+-]+:)/).forEach((m) => {
      const e = m.match(/^:([\w+-]+):$/);
      const url = e && emojiUrlFor(e[1]);
      if (url) {
        const img = creer("img", "emoji");
        img.src = url;
        img.alt = m;
        titre.appendChild(img);
      } else if (m) {
        titre.appendChild(document.createTextNode(m));
      }
    });
    tete.appendChild(titre);
    racine.appendChild(tete);
  }

  // les liaisons ne sont dessinées que si chaque tour a deux fois moins de matchs
  const regulier = pleins.every(
    (t, i) => i === 0 || t.matchs.length * 2 === pleins[i - 1].matchs.length
  );

  const tableau = creer("div", `fms-coupe__tableau${regulier ? " --relie" : ""}`);
  pleins.forEach((t, i) => {
    const col = creer("div", "fms-coupe__tour");
    col.appendChild(creer("div", "fms-coupe__nomtour", t.nom || `Tour ${i + 1}`));
    const liste = creer("div", "fms-coupe__matchs");
    t.matchs.forEach((m) => {
      const case_ = creer("div", "fms-coupe__case");
      case_.appendChild(carteMatch(m, equipe));
      liste.appendChild(case_);
    });
    col.appendChild(liste);
    tableau.appendChild(col);
  });

  // vainqueur : dernier tour à un seul match, joué
  const finale = pleins.at(-1).matchs;
  if (finale.length === 1 && finale[0].gagnant) {
    const v = finale[0][finale[0].gagnant];
    const col = creer("div", "fms-coupe__tour --vainqueur");
    col.appendChild(creer("div", "fms-coupe__nomtour", "Vainqueur"));
    const liste = creer("div", "fms-coupe__matchs");
    const c = creer("div", "fms-coupe__case");
    const carte = creer("div", "fms-coupe__champion");
    const trophee = emojiUrlFor("trophy");
    if (trophee) {
      const img = creer("img", "emoji fms-coupe__trophee");
      img.src = trophee;
      img.alt = ":trophy:";
      carte.appendChild(img);
    }
    if (v.logo) {
      carte.appendChild(v.logo.cloneNode(true));
    }
    carte.appendChild(creer("span", "fms-coupe__nom", v.nom));
    if (equipe && simplifier(v.nom) === equipe) {
      carte.classList.add("--moi");
    }
    c.appendChild(carte);
    liste.appendChild(c);
    col.appendChild(liste);
    tableau.appendChild(col);
  }

  const defile = creer("div", "fms-coupe__defile");
  defile.appendChild(tableau);
  racine.appendChild(defile);

  bloc.classList.add("fms-coupe-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_coupe) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="coupe"]').forEach((b) => {
        normaliser(b);
        rendreCoupe(b);
      });
    },
    { id: "fms-coupe" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_coupe",
      group: "extras",
      icon: "sitemap",
      title: themePrefix("coupe.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=coupe titre="Coupe" equipe=""]\n',
          "\n[/wrap]",
          themePrefix("coupe.exemple"),
          { multiline: false }
        ),
    });
  });
});
