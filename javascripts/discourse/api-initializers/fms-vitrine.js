// Module « vitrine » du FMSLife Pack : mise en scène d'une série de dos de
// maillots (ou d'autres visuels) pour un article particulier
//
//   [wrap=vitrine titre="Crossover" style="crossover" camps="L. Jackson | Coach Anibal"]
//   Quand deux histoires se croisent.
//   1 | ![](upload://…)
//   2 | Saison 2051/52 | ![](upload://…)
//   [/wrap]
//
//  - une image par maillot, avec avant elle (facultatif) : « légende | image »
//  - plusieurs images sur une ligne : un maillot chacune
//  - lignes de texte sans image : texte de présentation
//  - style :
//      grille (par défaut) : vitrine simple
//      zoom : le premier maillot en grand, à côté du texte, les autres dessous
//      retour : maillots floutés, révélés au clic ou d'un coup (« Guess who's back »)
//      crossover : deux camps (attribut camps="A | B", couleurs="#c00 | #087"),
//        chaque maillot commence par 1 ou 2 (ou le nom du camp), compteur en haut
//  - attributs : titre, surtitre, style, camps, couleurs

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

// Lignes du bloc. Une image publiée (div.lightbox-wrapper) sort de son <p> :
// un texte terminé par « | » reste ouvert pour l'image qui suit.
function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const couper = () => {
    lignes.push(courante);
    courante = [];
  };
  const attendImage = () => {
    const utiles = courante.filter((n) => estPhoto(n) || (n.textContent || "").trim());
    const der = utiles.at(-1);
    return !!der && !estPhoto(der) && der.textContent.trim().endsWith("|");
  };
  bloc.childNodes.forEach((enfant) => {
    if (estPhoto(enfant) && enfant.nodeName !== "P") {
      courante.push(enfant);
      if (!attendImage()) {
        couper();
      }
      return;
    }
    if (!["P", "UL", "OL"].includes(enfant.nodeName)) {
      return;
    }
    if (courante.length && !attendImage()) {
      couper();
    }
    const noeuds =
      enfant.nodeName === "P"
        ? [...enfant.childNodes]
        : [...enfant.children].flatMap((li) => [...li.childNodes, document.createElement("br")]);
    noeuds.forEach((n) => (n.nodeName === "BR" ? couper() : courante.push(n)));
    if (!attendImage()) {
      couper();
    }
  });
  couper();
  return lignes
    .filter((l) => l.length)
    .map((noeuds) => {
      const champs = [[]];
      const photos = [];
      noeuds.forEach((n) => {
        if (estPhoto(n)) {
          photos.push(n);
        } else if (n.nodeType === Node.TEXT_NODE && n.textContent.includes("|")) {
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
      return {
        photos,
        champs: champs
          .map((c) => ({
            noeuds: c,
            texte: c
              .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
              .join("")
              .replace(/\s+/g, " ")
              .trim(),
            images: c.some((n) => n.nodeName === "IMG"),
          }))
          .filter((c) => c.texte || c.images),
      };
    });
}

function preparerPhoto(n) {
  const img = n.nodeName === "IMG" ? n : n.querySelector("img:not(.emoji):not(.avatar)");
  const lien = n.nodeName === "IMG" ? null : n.querySelector("a.lightbox");
  ["width", "height", "style", "srcset"].forEach((a) => img?.removeAttribute(a));
  n.querySelector?.(".meta")?.remove();
  return { noeud: lien || img, img, href: lien?.getAttribute("href") };
}

const nettoyer = (n) => {
  if (n.nodeName === "IMG") {
    ["width", "height", "style"].forEach((a) => n.removeAttribute(a));
  }
  return n;
};

const sansAccent = (t) =>
  (t || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const STYLES = ["grille", "zoom", "retour", "crossover"];

export function rendreVitrine(bloc) {
  if (bloc.dataset.fmsVitrine === "ok") {
    return;
  }
  const d = bloc.dataset;
  const style = STYLES.includes(sansAccent(d.style)) ? sansAccent(d.style) : "grille";
  const camps = (d.camps || "")
    .split("|")
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 2);
  const couleurs = (d.couleurs || "")
    .split("|")
    .map((c) => c.trim())
    .map((c) => (HEX.test(c) ? (c.startsWith("#") ? c : `#${c}`) : null));

  const maillots = [];
  const textes = [];

  lireLignes(bloc).forEach(({ photos, champs }) => {
    if (!photos.length) {
      if (champs.length) {
        textes.push(champs.flatMap((c, i) => (i ? [document.createTextNode(" · "), ...c.noeuds] : c.noeuds)));
      }
      return;
    }
    let restants = champs;
    let camp = 0;
    if (style === "crossover" && champs.length) {
      const t = sansAccent(champs[0].texte);
      const i = /^[12]$/.test(t) ? Number(t) : camps.findIndex((c) => sansAccent(c) === t) + 1;
      if (i) {
        camp = i;
        restants = champs.slice(1);
      }
    }
    photos.forEach((p, k) => {
      maillots.push({ photo: p, camp, legende: k ? [] : restants });
    });
  });

  if (!maillots.length) {
    return;
  }
  bloc.dataset.fmsVitrine = "ok";

  const racine = creer("div", `fms-vt fms-visuel --${style}`);
  if (couleurs[0]) {
    racine.style.setProperty("--vt-c1", couleurs[0]);
  }
  if (couleurs[1]) {
    racine.style.setProperty("--vt-c2", couleurs[1]);
  }

  // --- bandeau de titre
  if (d.titre || d.surtitre) {
    const tete = creer("div", "fms-vt__tete");
    if (d.surtitre) {
      tete.appendChild(creer("div", "fms-vt__surtitre", d.surtitre));
    }
    if (d.titre) {
      tete.appendChild(creer("div", "fms-vt__titre", d.titre));
    }
    racine.appendChild(tete);
  }

  // --- compteur des deux camps
  if (style === "crossover") {
    const compte = [1, 2].map((c) => maillots.filter((m) => m.camp === c).length);
    const score = creer("div", "fms-vt__score");
    [1, 2].forEach((c) => {
      const cote = creer("div", `fms-vt__camp --camp-${c}`);
      cote.appendChild(creer("span", "", camps[c - 1] || `Camp ${c}`));
      cote.appendChild(creer("b", "", String(compte[c - 1])));
      score.appendChild(cote);
    });
    const barre = creer("div", "fms-vt__barre");
    const total = compte[0] + compte[1] || 1;
    barre.style.setProperty("--part", `${(compte[0] / total) * 100}%`);
    score.appendChild(barre);
    racine.appendChild(score);
  }

  const texteBloc = () => {
    if (!textes.length) {
      return null;
    }
    const t = creer("div", "fms-vt__texte");
    textes.forEach((noeuds) => {
      const p = creer("p");
      noeuds.forEach((n) => p.appendChild(nettoyer(n)));
      t.appendChild(p);
    });
    return t;
  };

  const cartes = [];
  const carte = (m, i, une) => {
    const { noeud, img, href } = preparerPhoto(m.photo);
    if (une && href && img) {
      img.src = href;
    }
    const fig = creer("figure", `fms-vt__carte${m.camp ? ` --camp-${m.camp}` : ""}${une ? " --une" : ""}`);
    const cadre = creer("div", "fms-vt__cadre");
    cadre.appendChild(noeud);
    if (style === "crossover") {
      cadre.appendChild(creer("span", "fms-vt__num", String(i + 1)));
    }
    if (style === "retour") {
      fig.classList.add("--cache");
      const voile = creer("button", "fms-vt__voile");
      voile.type = "button";
      voile.setAttribute("aria-label", "Révéler ce maillot");
      voile.appendChild(creer("b", "", "?"));
      cadre.appendChild(voile);
      // tant qu'il est caché, un clic révèle au lieu d'ouvrir l'image
      fig.addEventListener(
        "click",
        (e) => {
          if (fig.classList.contains("--cache")) {
            e.preventDefault();
            e.stopPropagation();
            fig.classList.remove("--cache");
            fig.classList.add("--revele");
            majBouton();
          }
        },
        true
      );
    }
    fig.appendChild(cadre);
    if (m.legende.length) {
      const cap = creer("figcaption");
      m.legende.forEach((c, k) => {
        if (k) {
          cap.appendChild(creer("span", "fms-vt__sep", " · "));
        }
        const s = creer("span");
        c.noeuds.forEach((n) => s.appendChild(nettoyer(n)));
        cap.appendChild(s);
      });
      fig.appendChild(cap);
    }
    cartes.push(fig);
    return fig;
  };

  let reste = maillots;
  if (style === "zoom") {
    const une = creer("div", "fms-vt__une");
    une.appendChild(carte(maillots[0], 0, true));
    const t = texteBloc();
    if (t) {
      une.appendChild(t);
    } else {
      une.classList.add("--seule");
    }
    racine.appendChild(une);
    reste = maillots.slice(1);
  } else {
    const t = texteBloc();
    if (t) {
      racine.appendChild(t);
    }
  }

  if (reste.length) {
    const grille = creer("div", "fms-vt__grille");
    const n = reste.length;
    grille.style.setProperty("--cols", n <= 3 ? 3 : n <= 4 ? 4 : n % 5 === 0 || n === 9 ? 5 : 4);
    reste.forEach((m) => grille.appendChild(carte(m, maillots.indexOf(m), false)));
    racine.appendChild(grille);
  }

  // --- « Tout révéler »
  let bouton = null;
  function majBouton() {
    if (!bouton) {
      return;
    }
    const caches = cartes.filter((c) => c.classList.contains("--cache")).length;
    bouton.textContent = caches ? `Tout révéler (${caches})` : "Tout cacher";
  }
  if (style === "retour") {
    const pied = creer("div", "fms-vt__pied");
    bouton = creer("button", "fms-vt__reveler btn-flat");
    bouton.type = "button";
    bouton.addEventListener("click", () => {
      const caches = cartes.some((c) => c.classList.contains("--cache"));
      cartes.forEach((c, i) => {
        if (caches) {
          // révélation en cascade
          setTimeout(() => {
            c.classList.remove("--cache");
            c.classList.add("--revele");
            majBouton();
          }, i * 120);
        } else {
          c.classList.add("--cache");
          c.classList.remove("--revele");
        }
      });
      majBouton();
    });
    pied.appendChild(bouton);
    racine.appendChild(pied);
    majBouton();
  }

  bloc.classList.add("fms-vt-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_vitrine) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="vitrine"]').forEach((b) => {
        normaliser(b);
        rendreVitrine(b);
      });
    },
    { id: "fms-vitrine" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_vitrine",
    icon: "table-cells",
    title: themePrefix("vitrine.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=vitrine titre="" style="grille"]\n',
        "\n[/wrap]",
        themePrefix("vitrine.exemple"),
        { multiline: false }
      ),
  });
});
