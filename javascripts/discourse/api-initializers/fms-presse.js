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
//  - date, rubrique, auteur, legende et couleur="#rrggbb" (accent) sont facultatifs
//  - logos : images du thème logo_lequipe, logo_marca… (about.json → assets) ;
//    sans image, le nom du journal est écrit dans sa police

import { apiInitializer } from "discourse/lib/api";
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

// logo du journal : image du thème « logo_<journal> » (about.json → assets),
// sinon le nom du journal écrit dans sa police
function logo(k, nom) {
  const url = k && settings.theme_uploads?.[`logo_${k}`];
  const el = creer("span", "fms-presse__logo");
  if (url) {
    const img = creer("img");
    img.src = url;
    img.alt = nom;
    el.appendChild(img);
  } else {
    el.classList.add("--texte");
    el.textContent = nom;
  }
  return el;
}

export function rendrePresse(bloc) {
  if (bloc.dataset.fmsPresse === "ok") {
    return;
  }
  bloc.dataset.fmsPresse = "ok";

  const d = bloc.dataset;
  const k = cle(d.journal);
  const nom = k ? JOURNAUX[k] : d.journal || "FMSLife";
  const racine = creer("div", `fms-presse fms-visuel --${k || "autre"}`);
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(d.couleur || "")) {
    racine.style.setProperty("--pr-accent", d.couleur);
  }

  // --- une : grande photo (ou bandeau), logo, date, rubrique et titre par-dessus
  const une = creer("div", "fms-presse__une");
  const img = bloc.querySelector("img:not(.emoji):not(.avatar)");
  if (img) {
    const noeud = img.closest(".lightbox-wrapper") || img;
    const parent = noeud.parentElement;
    const photo = creer("div", "fms-presse__photo");
    photo.appendChild(noeud);
    une.appendChild(photo);
    if (vide(parent) && parent !== bloc) {
      parent.remove();
    }
  } else {
    une.classList.add("--sans-photo");
  }

  const haut = creer("div", "fms-presse__haut");
  haut.appendChild(logo(k, nom));
  if (d.date) {
    haut.appendChild(creer("span", "fms-presse__date", d.date));
  }
  une.appendChild(haut);

  const bas = creer("div", "fms-presse__bas");
  if (d.rubrique) {
    bas.appendChild(creer("span", "fms-presse__rubrique", d.rubrique));
  }
  const h = bloc.querySelector(":scope > h1, :scope > h2, :scope > h3");
  const titre = creer("div", "fms-presse__titre");
  if (d.titre) {
    titre.textContent = d.titre;
  } else if (h) {
    titre.append(...h.childNodes);
    h.remove();
  }
  if (titre.childNodes.length) {
    bas.appendChild(titre);
  }
  une.appendChild(bas);
  racine.appendChild(une);

  if (d.legende) {
    racine.appendChild(creer("div", "fms-presse__legende", d.legende));
  }

  // --- chapô : premier paragraphe entièrement en gras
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

  // --- corps
  const corps = creer("div", "fms-presse__corps");
  [...bloc.childNodes].forEach((n) => {
    if (!vide(n) && (n.nodeType === 1 || n.textContent.trim())) {
      corps.appendChild(n);
    } else {
      n.remove();
    }
  });

  // --- signature : auteur · temps de lecture
  const mots = (racine.textContent + " " + corps.textContent).split(/\s+/).length;
  const meta = creer("div", "fms-presse__meta");
  if (d.auteur) {
    const initiales = d.auteur
      .split(/\s+/)
      .map((m) => m[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    meta.appendChild(creer("span", "fms-presse__avatar", initiales));
    meta.appendChild(creer("span", "fms-presse__auteur", d.auteur));
  }
  meta.appendChild(
    creer("span", "fms-presse__lecture", `${Math.max(1, Math.round(mots / 220))} min de lecture`)
  );
  racine.appendChild(meta);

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
      elem.querySelectorAll('div.d-wrap[data-wrap="presse"]').forEach((b) => {
          normaliser(b);
          rendrePresse(b);
        });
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
