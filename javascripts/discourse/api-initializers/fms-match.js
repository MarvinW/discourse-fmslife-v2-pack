// Module « match » du FMSLife Pack : feuille de match détaillée
//
//   [wrap=match dom=":vianense: Vianense" ext=":benfica: Benfica" score="3-1" competition=":ligaportugal: Liga Portugal · J14" lieu="Estádio do Minho" homme="S.Mata" note="9.1"]
//   12' | but S.Mata (Mamadú) |
//   34' | | but Pavlidis
//   41' | jaune Samú Costa |
//   58' | but S.Mata (pen) |
//   67' | remp Núñez > Vitor Roque |
//   88' | but Doué (S.Mata) |
//   90+2' | | rouge Otamendi
//   Possession | 58% | 42%
//   Tirs | 17 | 9
//   Tirs cadrés | 8 | 3
//   xG | 2,41 | 0,87
//   Corners | 7 | 2
//   [/wrap]
//
// Attributs : dom, ext (logo en émoji + nom, couleur #rrggbb facultative),
// score, competition, lieu, date, homme (homme du match) et note.
// Lignes qui commencent par une minute (12', 45+1') : événements, dans la
// colonne de l'équipe (2e champ : domicile, 3e : extérieur). Le type se lit au
// début du texte : but, csc, pen / penalty, raté (penalty manqué), jaune,
// rouge, 2jaune, remp / changement (« sortant > entrant »), blessure, var ;
// ou un émoji (:soccer:, :yellow_square:…).
// Autres lignes : statistiques « libellé | domicile | extérieur », en barres.

import { apiInitializer } from "discourse/lib/api";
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

function propre(img) {
  const c = img.cloneNode(true);
  c.removeAttribute("width");
  c.removeAttribute("height");
  c.removeAttribute("style");
  return c;
}

// texte d'attribut avec :emoji: → fragment
function texteAvecEmojis(texte) {
  const frag = document.createDocumentFragment();
  (texte || "").split(/(:[\w+-]+:)/).forEach((m) => {
    const e = m.match(/^:([\w+-]+):$/);
    const img = e && imageEmoji(e[1]);
    if (img || m) {
      frag.append(img || m);
    }
  });
  return frag;
}

const COULEUR = /(^|\s)(#(?:[0-9a-f]{6}|[0-9a-f]{3}))(?=\s|$)/i;

// « :vianense: Vianense #0033a0 » → { logo, nom, couleur }
function lireEquipe(attr) {
  const brut = attr || "";
  const couleur = brut.match(COULEUR)?.[2] || null;
  const sansCouleur = brut.replace(COULEUR, "$1").trim();
  const e = sansCouleur.match(/:([\w+-]+):/);
  return {
    logo: e ? imageEmoji(e[1]) : null,
    nom: sansCouleur.replace(/:[\w+-]+:/g, "").trim(),
    couleur,
  };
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
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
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

const MINUTE = /^(\d{1,3}(?:\s*\+\s*\d{1,2})?)\s*['’′]?$/;

// type d'événement : mot-clé au début du texte ou émoji
const TYPES = [
  { cle: "csc", re: /^(csc|c\.s\.c\.?|og)(?=[\s:,.(]|$)/i, icone: "soccer", titre: "But contre son camp" },
  { cle: "rate", re: /^(rat[ée]|manqu[ée]|miss)(?=[\s:,.(]|$)/i, icone: "x", titre: "Penalty manqué" },
  { cle: "but", re: /^(but|goal|pen|penalty)(?=[\s:,.(]|$)/i, icone: "soccer", titre: "But" },
  { cle: "deuxjaune", re: /^(2\s*jaunes?|2j|second jaune)(?=[\s:,.(]|$)/i, icone: "red_square", titre: "Deuxième jaune" },
  { cle: "jaune", re: /^(jaune|cj|yellow)(?=[\s:,.(]|$)/i, icone: "yellow_square", titre: "Carton jaune" },
  { cle: "rouge", re: /^(rouge|cr|red)(?=[\s:,.(]|$)/i, icone: "red_square", titre: "Carton rouge" },
  { cle: "remp", re: /^(remp\w*|changement|sub|chgt)(?=[\s:,.(]|$)/i, icone: "arrows_counterclockwise", titre: "Remplacement" },
  { cle: "blessure", re: /^(bless\w*|injur\w*)(?=[\s:,.(]|$)/i, icone: "ambulance", titre: "Blessure" },
  { cle: "var", re: /^var(?=[\s:,.(]|$)/i, icone: "tv", titre: "VAR" },
];
const EMOJI_TYPE = {
  soccer: "but",
  yellow_square: "jaune",
  red_square: "rouge",
  arrows_counterclockwise: "remp",
  repeat: "remp",
  ambulance: "blessure",
};

function evenement(champ) {
  const el = creer("div", "fms-match__evt");
  let texte = champ.texte;
  let type = TYPES.find((t) => t.re.test(texte));
  if (type) {
    // garde « pen » dans le texte, retire le mot-clé
    const garderPen = /^(pen|penalty)(?=[\s:,.(]|$)/i.test(texte);
    texte = texte.replace(type.re, "").trim();
    if (garderPen) {
      texte += " (pen)";
    }
  } else {
    const code = champ.imgs[0]?.alt?.replace(/:/g, "");
    type = TYPES.find((t) => t.cle === EMOJI_TYPE[code]);
  }
  el.classList.add(`--${type?.cle || "autre"}`);

  const ico = creer("span", "fms-match__ico");
  const img = type ? imageEmoji(type.icone, type.titre) : champ.imgs[0] && propre(champ.imgs[0]);
  if (img) {
    ico.appendChild(img);
  }
  el.appendChild(ico);

  // remplacement « sortant > entrant »
  const corps = creer("span", "fms-match__texte");
  const remp = type?.cle === "remp" && texte.match(/^(.*?)\s*(?:>|→|->|pour)\s*(.*)$/);
  if (remp) {
    corps.appendChild(creer("span", "fms-match__sort", remp[1]));
    corps.appendChild(creer("span", "fms-match__entre", remp[2]));
  } else {
    // passeur entre parenthèses en plus petit
    const m = texte.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
    if (m) {
      corps.appendChild(creer("span", "fms-match__joueur", m[1]));
      corps.appendChild(creer("span", "fms-match__passeur", `(${m[2]})`));
      if (m[3]) {
        corps.appendChild(creer("span", "", ` ${m[3]}`));
      }
    } else {
      corps.appendChild(creer("span", "fms-match__joueur", texte));
    }
  }
  el.appendChild(corps);
  return el;
}

function nombre(t) {
  const m = (t || "").replace(",", ".").match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

function ligneStat(champs) {
  const [lib, d, e] = champs;
  const vd = nombre(d?.texte);
  const ve = nombre(e?.texte);
  const total = (vd || 0) + (ve || 0);
  const part = total > 0 ? ((vd || 0) / total) * 100 : 50;
  const row = creer("div", "fms-match__stat");
  const valD = creer("span", "fms-match__val --dom", d?.texte || "");
  const valE = creer("span", "fms-match__val --ext", e?.texte || "");
  if (vd !== null && ve !== null && vd !== ve) {
    (vd > ve ? valD : valE).classList.add("--mieux");
  }
  row.appendChild(valD);
  row.appendChild(creer("span", "fms-match__lib", lib?.texte || ""));
  row.appendChild(valE);
  const barre = creer("span", "fms-match__barre");
  const bd = creer("span", "fms-match__part --dom");
  bd.style.width = `${part}%`;
  const be = creer("span", "fms-match__part --ext");
  be.style.width = `${100 - part}%`;
  barre.appendChild(bd);
  barre.appendChild(be);
  row.appendChild(barre);
  return row;
}

function equipe(eq, classe) {
  const el = creer("div", `fms-match__equipe ${classe}`);
  if (eq.logo) {
    el.appendChild(eq.logo);
  }
  el.appendChild(creer("span", "fms-match__nomeq", eq.nom || "?"));
  return el;
}

export function rendreMatch(bloc) {
  if (bloc.dataset.fmsMatch === "ok") {
    return;
  }
  bloc.dataset.fmsMatch = "ok";

  const d = bloc.dataset;
  const dom = lireEquipe(d.dom);
  const ext = lireEquipe(d.ext);
  const racine = creer("div", "fms-match fms-visuel");
  if (dom.couleur) {
    racine.style.setProperty("--c-dom", dom.couleur);
  }
  if (ext.couleur) {
    racine.style.setProperty("--c-ext", ext.couleur);
  }

  // --- en-tête
  if (d.competition || d.lieu || d.date) {
    const infos = creer("div", "fms-match__infos");
    // icônes neutres (couleur du texte) pour la date et le stade
    const ICONES = {
      date: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      lieu: '<svg viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="9" rx="6.5" ry="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="8" cy="9" rx="3" ry="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1.5 9v1.6c0 2 2.9 3.6 6.5 3.6s6.5-1.6 6.5-3.6V9M3.5 5.6V2.5M12.5 5.6V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    };
    [["competition", d.competition], ["date", d.date], ["lieu", d.lieu]]
      .filter(([, t]) => t)
      .forEach(([cle, t]) => {
        const s = creer("span", `fms-match__info --${cle}`);
        if (ICONES[cle]) {
          s.insertAdjacentHTML("afterbegin", ICONES[cle]);
        }
        s.appendChild(texteAvecEmojis(t));
        infos.appendChild(s);
      });
    racine.appendChild(infos);
  }
  const tete = creer("div", "fms-match__tete");
  tete.appendChild(equipe(dom, "--dom"));
  tete.appendChild(creer("div", "fms-match__score", (d.score || "–").replace(/-/, " – ")));
  tete.appendChild(equipe(ext, "--ext"));
  racine.appendChild(tete);

  // --- événements et statistiques
  const frise = creer("div", "fms-match__frise");
  const stats = creer("div", "fms-match__stats");
  lireLignes(bloc).forEach((champs) => {
    const minute = champs[0].texte.match(MINUTE);
    if (minute && champs.length > 1) {
      const row = creer("div", "fms-match__ligne");
      const cd = creer("div", "fms-match__cote --dom");
      const ce = creer("div", "fms-match__cote --ext");
      if (champs[1]?.texte || champs[1]?.imgs.length) {
        cd.appendChild(evenement(champs[1]));
      }
      if (champs[2]?.texte || champs[2]?.imgs.length) {
        ce.appendChild(evenement(champs[2]));
      }
      row.appendChild(cd);
      row.appendChild(creer("span", "fms-match__minute", `${minute[1].replace(/\s/g, "")}'`));
      row.appendChild(ce);
      frise.appendChild(row);
    } else if (champs.length > 1) {
      stats.appendChild(ligneStat(champs));
    }
  });
  if (frise.children.length) {
    racine.appendChild(frise);
  }
  if (stats.children.length) {
    racine.appendChild(stats);
  }

  // --- homme du match
  if (d.homme) {
    const hm = creer("div", "fms-match__homme");
    const etoile = imageEmoji("star", "Homme du match");
    if (etoile) {
      hm.appendChild(etoile);
    }
    hm.appendChild(creer("span", "fms-match__hmlib", "Homme du match"));
    const nom = creer("span", "fms-match__hmnom");
    nom.appendChild(texteAvecEmojis(d.homme));
    hm.appendChild(nom);
    if (d.note) {
      hm.appendChild(creer("span", "fms-match__note", d.note.replace(".", ",")));
    }
    racine.appendChild(hm);
  }

  bloc.classList.add("fms-match-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_match) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="match"]').forEach((b) => {
          normaliser(b);
          rendreMatch(b);
        });
    },
    { id: "fms-match" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_match",
      group: "extras",
      icon: "chart-simple",
      title: themePrefix("match.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=match dom="Domicile" ext="Extérieur" score="0-0" competition="" homme="" note=""]\n',
          "\n[/wrap]",
          themePrefix("match.exemple"),
          { multiline: false }
        ),
    });
  });
});
