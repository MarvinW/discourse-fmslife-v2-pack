// Module « maillots » du FMSLife Pack : galerie des maillots du club, saison par saison
//
//   [wrap=maillots club="Vianense"]
//   2050/51 | Puma | Câmara Municipal
//   Domicile | ![](upload://…)
//   Extérieur | ![](upload://…)
//   2051/52 | Kappa | Betano
//   Domicile | #00965e | #ffffff | rayures
//   Extérieur | #111111 | #00965e
//   Third | #f5b301 | #111111 | moitie
//   [/wrap]
//
//  - ligne de saison : « saison | [équipementier] | [sponsor] »
//  - ligne de maillot : « nom | image » (ou une image seule : son texte
//    alternatif sert de nom), ou « nom | #couleur | [#couleur 2] | [motif] »
//    pour un maillot dessiné. Motifs : uni, rayures, bandes (horizontales),
//    moitie, diagonale, manches
//  - une ligne de texte seule après un maillot : note sous ce maillot
//  - attributs : club, titre (« Maillots »), ordre="recent" (dernière saison
//    en premier)

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";

const SVG = "http://www.w3.org/2000/svg";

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

// Lignes du bloc. Le navigateur sort une image publiée (div.lightbox-wrapper)
// de son paragraphe : un texte qui finit par « | » reste relié à l'image qui
// le suit.
function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const couper = () => {
    lignes.push(courante);
    courante = [];
  };
  // le dernier élément utile de la ligne est un texte terminé par « | »
  const attendImage = () => {
    const utiles = courante.filter((n) => estPhoto(n) || (n.textContent || "").trim());
    const der = utiles.at(-1);
    return !!der && !estPhoto(der) && der.textContent.trim().endsWith("|");
  };
  bloc.childNodes.forEach((enfant) => {
    if (estPhoto(enfant) && enfant.nodeName !== "P") {
      courante.push(enfant);
      return;
    }
    if (!["P", "UL", "OL"].includes(enfant.nodeName)) {
      return;
    }
    if (courante.length && !attendImage()) {
      couper();
    }
    const noeuds = enfant.nodeName === "P" ? [...enfant.childNodes] : [...enfant.children].flatMap((li) => [...li.childNodes, document.createElement("br")]);
    noeuds.forEach((n) => (n.nodeName === "BR" ? couper() : courante.push(n)));
    if (!attendImage()) {
      couper();
    }
  });
  couper();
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
    return champs.map((c) => {
      const autres = c.filter((n) => !estPhoto(n));
      return {
        noeuds: autres,
        photos: c.filter(estPhoto),
        texte: autres
          .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
          .join("")
          .replace(/\s+/g, " ")
          .trim(),
      };
    });
  });
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const hex = (t) => {
  const m = (t || "").trim().match(HEX);
  if (!m) {
    return null;
  }
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return `#${h.toLowerCase()}`;
};
const SAISON = /^(\d{4}\s*[/-]\s*\d{2,4}|\d{4})$/;
const MOTIFS = ["uni", "rayures", "bandes", "moitie", "diagonale", "manches"];
const sansAccent = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// nom de fichier plutôt qu'un vrai texte alternatif
const altUtile = (alt) => alt && !/^(image|img|photo|dsc|screenshot|capture)?[\w-]*\d{3,}[\w-]*$|[_.]|^image$/i.test(alt);

const el = (tag, attrs) => {
  const e = document.createElementNS(SVG, tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  return e;
};

let uid = 0;
// maillot dessiné : face avant, deux couleurs, un motif
function dessin(c1, c2, motif) {
  const id = `fms-ml-${++uid}`;
  const s = el("svg", { viewBox: "0 0 200 210", class: "fms-ml__svg", "aria-hidden": "true" });
  const forme =
    "M62 14 L84 8 Q100 22 116 8 L138 14 L188 44 L170 88 L148 76 L150 200 Q100 208 50 200 L52 76 L30 88 L12 44 Z";
  const defs = el("defs", {});
  const clip = el("clipPath", { id });
  clip.appendChild(el("path", { d: forme }));
  defs.appendChild(clip);
  s.appendChild(defs);
  const g = el("g", { "clip-path": `url(#${id})` });
  g.appendChild(el("rect", { x: 0, y: 0, width: 200, height: 210, fill: c1 }));
  if (motif === "rayures") {
    for (let x = 58; x < 150; x += 26) {
      g.appendChild(el("rect", { x, y: 0, width: 13, height: 210, fill: c2 }));
    }
  } else if (motif === "bandes") {
    for (let y = 40; y < 210; y += 34) {
      g.appendChild(el("rect", { x: 0, y, width: 200, height: 17, fill: c2 }));
    }
  } else if (motif === "moitie") {
    g.appendChild(el("rect", { x: 100, y: 0, width: 100, height: 210, fill: c2 }));
  } else if (motif === "diagonale") {
    g.appendChild(el("path", { d: "M10 170 L170 10 L200 30 L40 210 Z", fill: c2 }));
  }
  if (motif === "manches" || motif === "uni" || !motif) {
    g.appendChild(el("path", { d: "M138 14 L188 44 L170 88 L148 76 Z M62 14 L12 44 L30 88 L52 76 Z", fill: motif === "manches" ? c2 : c1 }));
  }
  // ombre latérale et col
  g.appendChild(el("rect", { x: 0, y: 0, width: 200, height: 210, fill: "url(#fms-ml-ombre)" }));
  s.appendChild(g);
  s.appendChild(el("path", { d: "M84 8 Q100 22 116 8 Q100 32 84 8 Z", fill: c2 }));
  s.appendChild(
    el("path", { d: forme, fill: "none", stroke: "rgba(0,0,0,.35)", "stroke-width": 2, "stroke-linejoin": "round" })
  );
  // plis
  s.appendChild(el("path", { d: "M52 76 L54 120 M148 76 L146 120", stroke: "rgba(0,0,0,.18)", "stroke-width": 2, fill: "none" }));
  return s;
}

// dégradé partagé (une seule fois par page)
function degradeCommun() {
  if (document.getElementById("fms-ml-ombre")) {
    return;
  }
  const s = el("svg", { width: 0, height: 0, style: "position:absolute", "aria-hidden": "true" });
  const lg = el("linearGradient", { id: "fms-ml-ombre", x1: 0, x2: 1, y1: 0, y2: 0 });
  [
    [0, "rgba(0,0,0,.28)"],
    [0.3, "rgba(0,0,0,0)"],
    [0.7, "rgba(255,255,255,.06)"],
    [1, "rgba(0,0,0,.28)"],
  ].forEach(([o, c]) => lg.appendChild(el("stop", { offset: o, "stop-color": c })));
  const defs = el("defs", {});
  defs.appendChild(lg);
  s.appendChild(defs);
  document.body.appendChild(s);
}

function preparerPhoto(n) {
  const img = n.nodeName === "IMG" ? n : n.querySelector("img:not(.emoji):not(.avatar)");
  const lien = n.nodeName === "IMG" ? null : n.querySelector("a.lightbox");
  const alt = (img?.getAttribute("alt") || "").trim();
  ["width", "height", "style", "srcset"].forEach((a) => img?.removeAttribute(a));
  n.querySelector?.(".meta")?.remove();
  return { noeud: lien || img, alt };
}

export function rendreMaillots(bloc) {
  if (bloc.dataset.fmsMaillots === "ok") {
    return;
  }
  const d = bloc.dataset;
  const saisons = [];
  let saison = null;
  const nouvelleSaison = (nom, extra) => {
    saison = { nom, extra, maillots: [] };
    saisons.push(saison);
  };

  lireLignes(bloc).forEach((champs) => {
    const c = champs.filter((x) => x.texte || x.photos.length || x.noeuds.length);
    if (!c.length) {
      return;
    }
    const photos = c.flatMap((x) => x.photos);
    if (!photos.length && SAISON.test(c[0].texte)) {
      nouvelleSaison(
        c[0].texte,
        c.slice(1).map((x) => x.texte).filter(Boolean)
      );
      return;
    }
    if (!saison) {
      nouvelleSaison("", []);
    }
    const libelle = c[0].photos.length ? "" : c[0].texte;
    if (photos.length) {
      photos.forEach((p, i) => {
        const { noeud, alt } = preparerPhoto(p);
        saison.maillots.push({
          nom: (i === 0 && libelle) || (altUtile(alt) ? alt : ""),
          photo: noeud,
        });
      });
      return;
    }
    const c1 = hex(c[1]?.texte);
    if (c1) {
      const c2 = hex(c[2]?.texte) || "#ffffff";
      const motif = MOTIFS.find((m) => m === sansAccent(c.at(-1).texte)) || "uni";
      saison.maillots.push({ nom: libelle, couleurs: [c1, c2, motif] });
      return;
    }
    // note sous le dernier maillot
    const dernier = saison.maillots.at(-1);
    if (dernier && c.length === 1) {
      dernier.note = c[0].noeuds;
    } else if (libelle) {
      saison.maillots.push({ nom: libelle });
    }
  });

  const pleines = saisons.filter((s) => s.maillots.length);
  if (!pleines.length) {
    return;
  }
  bloc.dataset.fmsMaillots = "ok";
  if (d.ordre === "recent") {
    pleines.reverse();
  }
  if (pleines.some((s) => s.maillots.some((m) => m.couleurs))) {
    degradeCommun();
  }

  const racine = creer("div", "fms-ml fms-visuel");
  const tete = creer("div", "fms-ml__tete");
  tete.appendChild(creer("span", "fms-ml__surtitre", d.titre || "Maillots"));
  tete.appendChild(creer("span", "fms-ml__club", d.club || ""));
  const total = pleines.reduce((a, s) => a + s.maillots.length, 0);
  tete.appendChild(
    creer(
      "span",
      "fms-ml__compte",
      `${total} maillot${total > 1 ? "s" : ""}${pleines.length > 1 ? ` · ${pleines.length} saisons` : ""}`
    )
  );
  racine.appendChild(tete);

  pleines.forEach((s) => {
    const sec = creer("section", "fms-ml__saison");
    if (s.nom || s.extra.length) {
      const h = creer("div", "fms-ml__entete");
      if (s.nom) {
        h.appendChild(creer("b", "", s.nom));
      }
      s.extra.forEach((x) => h.appendChild(creer("span", "", x)));
      sec.appendChild(h);
    }
    const grille = creer("div", "fms-ml__grille");
    s.maillots.forEach((m) => {
      const carte = creer("figure", "fms-ml__carte");
      const visuel = creer("div", "fms-ml__visuel");
      if (m.photo) {
        visuel.appendChild(m.photo);
      } else if (m.couleurs) {
        visuel.appendChild(dessin(...m.couleurs));
      } else {
        visuel.appendChild(dessin("#9ca3af", "#e5e7eb", "uni"));
        visuel.classList.add("--vide");
      }
      carte.appendChild(visuel);
      if (m.nom || m.note) {
        const leg = creer("figcaption");
        if (m.nom) {
          leg.appendChild(creer("b", "", m.nom));
        }
        if (m.note) {
          const n = creer("small");
          m.note.forEach((x) => n.appendChild(x));
          leg.appendChild(n);
        }
        carte.appendChild(leg);
      }
      grille.appendChild(carte);
    });
    sec.appendChild(grille);
    racine.appendChild(sec);
  });

  bloc.classList.add("fms-ml-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_maillots) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="maillots"]').forEach((b) => {
        normaliser(b);
        rendreMaillots(b);
      });
    },
    { id: "fms-maillots" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_maillots",
    icon: "shirt",
    title: themePrefix("maillots.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=maillots club=""]\n',
        "\n[/wrap]",
        themePrefix("maillots.exemple"),
        { multiline: false }
      ),
  });
});
