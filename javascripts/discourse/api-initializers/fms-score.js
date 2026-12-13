// Module « score » du FMSLife Pack
//
// Transforme la balise BBCode native de Discourse :
//
//   [wrap=score competition=":supertaca: Finale" lieu="Estádio Municipal de Leiria"]
//   :sl_benfica: Sport Lisboa de // Benfica | 0
//   ![logo|200x200](upload://…) Vianense | 3 | Mamadú 31, S.Mata 50, S.Mata 67
//   [/wrap]
//
// en un tableau de score : logos, noms, gros score, buteurs.
// Une ligne par équipe (domicile puis extérieur) : logo | nom | score | buteurs.
//  - logo : un émoji (:vianense:) ou une image envoyée (affichée en grand)
//  - nom : « // » coupe le nom en deux lignes, la partie la plus longue en petit
//    (Sport Lisboa de // Benfica, Vianense // Sporting Club)
//  - couleur du club : un code #rrggbb (ou #rgb) dans le nom (Benfica #e30613) ;
//    elle teinte le côté du club (dégradé) et la petite ligne de son nom
//  - buteurs : « Nom minute », séparés par des virgules ; « pen » ou « csc » après
//    la minute (S.Mata 67 pen). Les buts d'un même joueur sont regroupés.
// Paramètres facultatifs : competition (émojis acceptés), lieu, tab="4-3" (tirs au but).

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

function imageEmoji(code, classe = "emoji") {
  const url = emojiUrlFor(code);
  if (!url) {
    return null;
  }
  const img = creer("img", classe);
  img.src = url;
  img.alt = `:${code}:`;
  img.title = `:${code}:`;
  return img;
}

// texte avec des :codes: d'émojis → nœuds (texte + images)
function texteAvecEmojis(texte) {
  const frag = document.createDocumentFragment();
  texte.split(/(:[\w+-]+:)/).forEach((morceau) => {
    const m = morceau.match(/^:([\w+-]+):$/);
    const img = m && imageEmoji(m[1]);
    frag.append(img || morceau);
  });
  return frag;
}

// découpe le contenu du bloc en lignes (séparées par <br> ou par paragraphe)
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
        // un élément qui contient une image (cadre « lightbox » d'une image
        // envoyée) a du texte parasite (nom du fichier, taille) : on l'ignore
        if (!img) {
          texte += n.textContent || "";
        }
      }
      return { logo, texte: texte.replace(/\s+/g, " ").trim() };
    })
    .filter((l) => l.logo || l.texte);
}

function lireButeurs(texte) {
  const parJoueur = new Map();
  (texte || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((s) => {
      const m = s.match(
        /^(.+?)\s+(\d{1,3}(?:\s*\+\s*\d{1,2})?)\s*['’]?\s*(?:\(?\s*(pen|sp|csc)\s*\)?)?$/i
      );
      const nom = m ? m[1].trim() : s;
      const minute = m
        ? `${m[2].replace(/\s/g, "")}'${m[3] ? ` (${m[3].toLowerCase() === "sp" ? "pen" : m[3].toLowerCase()})` : ""}`
        : "";
      if (!parJoueur.has(nom)) {
        parJoueur.set(nom, []);
      }
      if (minute) {
        parJoueur.get(nom).push(minute);
      }
    });
  return [...parJoueur].map(([nom, minutes]) =>
    minutes.length ? `${nom} ${minutes.join(", ")}` : nom
  );
}

function lireEquipe(ligne) {
  const [brut = "", score = "", buteurs = ""] = ligne.texte
    .split("|")
    .map((s) => s.trim());
  // couleur du club : #rrggbb ou #rgb n'importe où dans le nom
  let couleur = "";
  const nom = brut
    .replace(/(^|\s)(#(?:[0-9a-f]{6}|[0-9a-f]{3}))(?=\s|$)/i, (_, avant, c) => {
      couleur = c;
      return avant;
    })
    .replace(/\s+/g, " ")
    .trim();
  // « // » : deux lignes ; la partie la plus longue s'affiche en petit, à sa place
  // (« Sport Lisboa de // Benfica » : petit au-dessus ; « Vianense // Sporting Club » :
  // petit en dessous)
  let nomPrincipal = nom;
  let petit = "";
  let petitDessous = false;
  if (nom.includes("//")) {
    const [a, b] = nom.split("//").map((s) => s.trim());
    if (a.length > b.length) {
      petit = a;
      nomPrincipal = b;
    } else {
      nomPrincipal = a;
      petit = b;
      petitDessous = true;
    }
  }
  return {
    logo: ligne.logo,
    couleur,
    petit,
    petitDessous,
    nom: nomPrincipal || "?",
    score,
    buteurs: lireButeurs(buteurs),
  };
}

function blocEquipe(eq, cote) {
  const div = creer(
    "div",
    `fms-score__equipe --${cote}${eq.couleur ? " --couleur" : ""}`
  );
  if (eq.logo) {
    const grand = !eq.logo.classList.contains("emoji");
    const logo = creer("div", `fms-score__logo${grand ? " --grand" : ""}`);
    const img = eq.logo.cloneNode(true);
    img.removeAttribute("width");
    img.removeAttribute("height");
    img.removeAttribute("style");
    logo.appendChild(img);
    div.appendChild(logo);
  }
  const nom = creer("div", "fms-score__nom");
  const petit = eq.petit && creer("small", "", eq.petit);
  if (petit && !eq.petitDessous) {
    nom.appendChild(petit);
  }
  nom.appendChild(creer("span", "", eq.nom));
  if (petit && eq.petitDessous) {
    nom.appendChild(petit);
  }
  div.appendChild(nom);
  return div;
}

function listeButeurs(eq, cote) {
  const ul = creer("ul", `fms-score__buteurs --${cote}`);
  eq.buteurs.forEach((b) => {
    const li = creer("li");
    const ballon = imageEmoji("soccer", "emoji fms-score__ballon");
    if (ballon) {
      li.appendChild(ballon);
    }
    li.appendChild(creer("span", "", b));
    ul.appendChild(li);
  });
  return ul;
}

function message(bloc, texte) {
  bloc.prepend(creer("div", "fms-score__erreur", texte));
}

export function rendreScore(bloc) {
  if (bloc.dataset.fmsScore === "ok") {
    return;
  }
  bloc.dataset.fmsScore = "ok";

  const lignes = lireLignes(bloc);
  if (lignes.length !== 2) {
    message(
      bloc,
      `Score : il faut 2 lignes (une par équipe), il y en a ${lignes.length}.`
    );
    return;
  }
  const [dom, ext] = lignes.map(lireEquipe);

  const score = creer("div", "fms-score fms-visuel");
  // couleurs des clubs : chaque côté prend la sienne (sinon celle du thème)
  [
    ["dom", dom],
    ["ext", ext],
  ].forEach(([cote, eq]) => {
    if (eq.couleur) {
      score.style.setProperty(`--club-${cote}`, eq.couleur);
      score.classList.add(`--club-${cote}`);
    }
  });
  const vDom = parseInt(dom.score, 10);
  const vExt = parseInt(ext.score, 10);
  score.setAttribute(
    "aria-label",
    `${dom.nom} ${dom.score} - ${ext.score} ${ext.nom}`
  );

  // bandeau : compétition + lieu
  const { competition, lieu, tab } = bloc.dataset;
  if (competition || lieu) {
    const tete = creer("div", "fms-score__tete");
    if (competition) {
      const c = creer("span", "fms-score__competition");
      c.appendChild(texteAvecEmojis(competition));
      tete.appendChild(c);
    }
    if (lieu) {
      const l = creer("span", "fms-score__lieu");
      const stade = imageEmoji("stadium");
      if (stade) {
        l.appendChild(stade);
      }
      l.appendChild(creer("span", "", lieu));
      tete.appendChild(l);
    }
    score.appendChild(tete);
  }

  const corps = creer("div", "fms-score__corps");
  const resultat = creer("div", "fms-score__resultat");
  const chiffres = creer("div", "fms-score__chiffres");
  const butDom = creer("span", "fms-score__but", dom.score || "–");
  const butExt = creer("span", "fms-score__but", ext.score || "–");
  // le perdant est atténué (sauf nul ou score non numérique)
  if (!isNaN(vDom) && !isNaN(vExt) && vDom !== vExt) {
    (vDom < vExt ? butDom : butExt).classList.add("--perdant");
  }
  chiffres.append(butDom, creer("span", "fms-score__tiret", "-"), butExt);
  resultat.appendChild(chiffres);
  if (tab) {
    resultat.appendChild(creer("div", "fms-score__tab", `t.a.b. ${tab}`));
  }

  corps.append(
    blocEquipe(dom, "dom"),
    resultat,
    blocEquipe(ext, "ext"),
    listeButeurs(dom, "dom"),
    listeButeurs(ext, "ext")
  );
  score.appendChild(corps);

  bloc.classList.add("fms-score-source");
  bloc.appendChild(score);
}

export default apiInitializer((api) => {
  if (!settings.module_score) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="score"]').forEach((b) => {
          normaliser(b);
          rendreScore(b);
        });
    },
    { id: "fms-score" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_score",
      group: "extras",
      icon: "trophy",
      title: themePrefix("score.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=score competition="Championnat" lieu="Stade"]\n',
          "\n[/wrap]",
          themePrefix("score.exemple"),
          { multiline: false }
        ),
    });
  });
});
