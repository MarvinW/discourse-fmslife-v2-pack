// Module « presse » du FMSLife Pack : article façon journal sportif
//
//   [wrap=presse journal="lequipe" date="13 décembre 2045" rubrique="Mercato" auteur="J. Dupont" legende="S.Mata, hier soir"]
//   ![une](upload://…)
//   # Le gros titre
//   **Le chapô en gras, en un seul paragraphe.**
//
//   Le texte de l'article, avec toute la mise en forme habituelle…
//   [/wrap]
//
//  - journal : lequipe, francefootball, marca, as, mundodeportivo, sport,
//    gazzetta, corriere, tuttosport, bild, kicker, record, abola, ojogo, thesun ;
//    un autre nom s'affiche tel quel avec un habillage neutre
//  - la première image envoyée devient la grande photo ; le premier titre (#, ##)
//    devient le titre (ou l'attribut titre="…") ; un premier paragraphe tout en
//    gras devient le chapô ; le reste forme le corps de l'article
//  - date, rubrique, auteur, legende et couleur="#rrggbb" (bandeau) sont facultatifs

import { apiInitializer } from "discourse/lib/api";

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

const JOURNAUX = {
  lequipe: "L'ÉQUIPE",
  francefootball: "France Football",
  marca: "MARCA",
  as: "AS",
  mundodeportivo: "Mundo Deportivo",
  sport: "SPORT",
  gazzetta: "La Gazzetta dello Sport",
  corriere: "Corriere dello Sport",
  tuttosport: "TUTTOSPORT",
  bild: "BILD",
  kicker: "kicker",
  record: "RECORD",
  abola: "A BOLA",
  ojogo: "O JOGO",
  thesun: "The Sun",
};
const ALIAS = {
  equipe: "lequipe",
  ff: "francefootball",
  md: "mundodeportivo",
  gazzettadellosport: "gazzetta",
  lagazzettadellosport: "gazzetta",
  corrieredellosport: "corriere",
  sun: "thesun",
};

function cle(nom) {
  const c = (nom || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
  return JOURNAUX[c] ? c : ALIAS[c] || null;
}

// paragraphe vide (après avoir retiré l'image) ?
function vide(el) {
  return (
    el &&
    el.nodeName === "P" &&
    !el.textContent.trim() &&
    !el.querySelector("img, iframe, video")
  );
}

export function rendrePresse(bloc) {
  if (bloc.dataset.fmsPresse === "ok") {
    return;
  }
  bloc.dataset.fmsPresse = "ok";

  const d = bloc.dataset;
  const k = cle(d.journal);
  const racine = creer("div", `fms-presse fms-visuel --${k || "autre"}`);
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(d.couleur || "")) {
    racine.style.setProperty("--pr-bandeau", d.couleur);
  }

  // bandeau du journal
  const tete = creer("div", "fms-presse__tete");
  tete.appendChild(
    creer("span", "fms-presse__journal", k ? JOURNAUX[k] : d.journal || "FMSLife")
  );
  if (d.date) {
    tete.appendChild(creer("span", "fms-presse__date", d.date));
  }
  racine.appendChild(tete);

  // grande photo : première image envoyée (pas un émoji)
  const img = bloc.querySelector("img:not(.emoji):not(.avatar)");
  if (img) {
    const noeud = img.closest(".lightbox-wrapper") || img;
    const parent = noeud.parentElement;
    const figure = creer("figure", "fms-presse__image");
    figure.appendChild(noeud);
    if (d.rubrique) {
      figure.appendChild(creer("span", "fms-presse__rubrique", d.rubrique));
    }
    if (d.legende) {
      figure.appendChild(creer("figcaption", "", d.legende));
    }
    if (vide(parent) && parent !== bloc) {
      parent.remove();
    }
    racine.appendChild(figure);
  } else if (d.rubrique) {
    racine.appendChild(creer("span", "fms-presse__rubrique --seule", d.rubrique));
  }

  // titre
  const h = bloc.querySelector(":scope > h1, :scope > h2, :scope > h3");
  const titre = creer("div", "fms-presse__titre");
  if (d.titre) {
    titre.textContent = d.titre;
  } else if (h) {
    titre.append(...h.childNodes);
    h.remove();
  }
  if (titre.childNodes.length) {
    racine.appendChild(titre);
  }

  // chapô : premier paragraphe entièrement en gras
  const premier = [...bloc.children].find((e) => !vide(e));
  if (
    premier?.nodeName === "P" &&
    premier.children.length === 1 &&
    /^(STRONG|B)$/.test(premier.children[0].nodeName) &&
    premier.textContent.trim() === premier.children[0].textContent.trim()
  ) {
    const chapo = creer("p", "fms-presse__chapo");
    chapo.append(...premier.children[0].childNodes);
    premier.remove();
    racine.appendChild(chapo);
  }

  if (d.auteur) {
    racine.appendChild(creer("div", "fms-presse__auteur", `Par ${d.auteur}`));
  }

  const corps = creer("div", "fms-presse__corps");
  [...bloc.childNodes].forEach((n) => {
    if (!vide(n) && (n.nodeType === 1 || n.textContent.trim())) {
      corps.appendChild(n);
    } else {
      n.remove();
    }
  });
  if (corps.childNodes.length) {
    racine.appendChild(corps);
  }

  bloc.classList.add("fms-presse-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_presse) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="presse"]').forEach(rendrePresse);
    },
    { id: "fms-presse" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_presse",
      group: "extras",
      icon: "newspaper",
      title: themePrefix("presse.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=presse journal="lequipe" date="" rubrique="" auteur=""]\n',
          "\n[/wrap]",
          themePrefix("presse.exemple"),
          { multiline: false }
        ),
    });
  });
});
