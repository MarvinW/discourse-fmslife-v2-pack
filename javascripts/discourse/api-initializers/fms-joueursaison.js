// Module « joueur de la saison » du FMSLife Pack : carte qui met en valeur
// un joueur, avec sa photo, son dos de maillot et ses statistiques
//
//   [wrap=joueursaison joueur="Afonso Moreira" numero="98" saison="2023/2024" club="Sporting Portugal B" couleur="#00965e"]
//   ![photo](upload://…)
//   :sporting:
//   Âge | 18
//   Nationalité | :portugal:
//   Apparitions | 15
//   Buts | 3
//   Passes | 4
//   Note moyenne | 7,21
//   Révélation de la saison, il a gagné sa place chez les pros.
//   [/wrap]
//
//  - première image : photo ; deuxième image : dos de maillot maison (sinon
//    un dos est dessiné avec le nom, le numéro et la couleur)
//  - ligne d'emojis seuls : logo du club, dans le bandeau
//  - lignes « libellé | valeur » : statistiques en tuiles ; une note
//    (« Note », « Moyenne ») est mise en avant sur la photo
//  - autres lignes : texte de présentation
//  - attributs : joueur, numero, nom (nom au dos, sinon le nom de famille),
//    poste, saison, club, titre (« Joueur de la saison »), couleur (maillot),
//    texte (couleur du nom et du numéro, sinon blanc ou noir selon le fond)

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

const texteDe = (n) => (estPhoto(n) || n.nodeName === "IMG" ? "" : n.textContent || "");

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
      noeuds: c,
      photos: c.filter(estPhoto),
      emojis: c.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji")),
      texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
    }));
  });
}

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

// blanc ou noir selon la clarté du fond
function contraste(hex) {
  const m = (hex || "").replace("#", "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) {
    return "#fff";
  }
  let h = m[1];
  if (h.length === 3) {
    h = [...h].map((c) => c + c).join("");
  }
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111" : "#fff";
}

// dos de maillot dessiné : nom en arc, grand numéro
function maillot(nom, numero) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 200 220");
  svg.setAttribute("class", "fms-js__maillot-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${nom} ${numero}`.trim());
  const id = `fmsjs${Math.random().toString(36).slice(2, 8)}`;
  svg.innerHTML =
    `<defs><linearGradient id="${id}" x1="0" x2="1">` +
    '<stop offset="0" stop-color="#000" stop-opacity=".28"/>' +
    '<stop offset=".22" stop-color="#000" stop-opacity="0"/>' +
    '<stop offset=".78" stop-color="#000" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
    `<path id="${id}a" d="M48 74 Q100 58 152 74"/></defs>` +
    '<path class="fms-js__tissu" d="M64 10 Q100 24 136 10 L188 38 L174 88 L154 80 L156 210 Q100 218 44 210 L46 80 L26 88 L12 38 Z"/>' +
    `<path d="M64 10 Q100 24 136 10 L188 38 L174 88 L154 80 L156 210 Q100 218 44 210 L46 80 L26 88 L12 38 Z" fill="url(#${id})"/>` +
    '<path class="fms-js__col" d="M64 10 Q100 24 136 10" fill="none" stroke-width="5"/>';
  if (nom) {
    const t = document.createElementNS(SVG, "text");
    t.setAttribute("class", "fms-js__dos-nom");
    t.setAttribute("text-anchor", "middle");
    const tp = document.createElementNS(SVG, "textPath");
    tp.setAttribute("href", `#${id}a`);
    tp.setAttribute("startOffset", "50%");
    if (nom.length > 8) {
      tp.setAttribute("textLength", Math.min(100, nom.length * 11));
      tp.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    tp.textContent = nom.toUpperCase();
    t.appendChild(tp);
    svg.appendChild(t);
  }
  if (numero) {
    const n = document.createElementNS(SVG, "text");
    n.setAttribute("class", "fms-js__dos-numero");
    n.setAttribute("x", "100");
    n.setAttribute("y", "178");
    n.setAttribute("text-anchor", "middle");
    if (numero.length > 2) {
      n.setAttribute("textLength", "120");
      n.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    n.textContent = numero;
    svg.appendChild(n);
  }
  return svg;
}

const NOTE = /note|moyenne|rating/i;

export function rendreJoueurSaison(bloc) {
  if (bloc.dataset.fmsJoueursaison === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  const photos = [];
  bloc.querySelectorAll(":scope > .lightbox-wrapper, :scope > img").forEach((n) => photos.push(n));
  const logos = [];
  const stats = [];
  const texte = [];
  lignes.forEach((champs) => {
    champs.forEach((c) => photos.push(...c.photos));
    if (champs.length >= 2) {
      stats.push(champs);
      return;
    }
    const c = champs[0];
    if (!c.texte) {
      if (c.emojis.length) {
        logos.push(...c.emojis);
      }
      return;
    }
    texte.push(c.noeuds.filter((n) => !estPhoto(n)));
  });
  if (!d.joueur && !stats.length) {
    return;
  }
  bloc.dataset.fmsJoueursaison = "ok";

  const couleur = d.couleur || "";
  const racine = creer("div", "fms-js fms-visuel");
  if (couleur) {
    racine.style.setProperty("--js-maillot", couleur);
    racine.style.setProperty("--js-texte", d.texte || contraste(couleur));
  } else if (d.texte) {
    racine.style.setProperty("--js-texte", d.texte);
  }

  // --- bandeau
  const bandeau = creer("div", "fms-js__bandeau");
  const etoile = creer("span", "fms-js__etoile");
  etoile.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2 2.9 6.5 7.1.7-5.4 4.8 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.7z"/></svg>';
  bandeau.appendChild(etoile);
  const bt = creer("div", "fms-js__bandeau-textes");
  bt.appendChild(creer("div", "fms-js__titre", d.titre || "Joueur de la saison"));
  const sous = [d.saison ? `Saison ${d.saison}` : "", d.club].filter(Boolean).join(" · ");
  if (sous) {
    bt.appendChild(creer("div", "fms-js__sous", sous));
  }
  bandeau.appendChild(bt);
  if (logos.length) {
    const l = creer("span", "fms-js__logos");
    logos.forEach((img) => l.appendChild(nettoyer(img)));
    bandeau.appendChild(l);
  }
  racine.appendChild(bandeau);

  // --- corps
  const corps = creer("div", "fms-js__corps");

  // photo
  const cadre = creer("div", "fms-js__photo");
  const photo = photos[0] ? imageDe(photos[0]) : null;
  if (photo) {
    cadre.appendChild(nettoyer(photo));
  } else {
    cadre.appendChild(
      creer(
        "span",
        "fms-js__initiales",
        (d.joueur || "?")
          .split(/\s+/)
          .map((m) => m[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      )
    );
  }
  const note = stats.find((s) => NOTE.test(s[0].texte));
  if (note) {
    const b = creer("span", "fms-js__note");
    b.appendChild(creer("b", "", note[1].texte));
    b.appendChild(creer("small", "", note[0].texte));
    cadre.appendChild(b);
  }
  if (d.poste) {
    cadre.appendChild(creer("span", "fms-js__poste", d.poste));
  }
  corps.appendChild(cadre);

  // dos de maillot
  const dos = creer("div", "fms-js__dos");
  const image = photos[1] ? imageDe(photos[1]) : null;
  if (image) {
    dos.classList.add("--image");
    dos.appendChild(nettoyer(image));
  } else {
    const nomDos = d.nom || (d.joueur || "").trim().split(/\s+/).slice(1).join(" ") || d.joueur || "";
    dos.appendChild(maillot(nomDos, d.numero || ""));
  }
  corps.appendChild(dos);

  // identité et statistiques
  const info = creer("div", "fms-js__info");
  if (d.joueur) {
    const mots = d.joueur.trim().split(/\s+/);
    const nom = creer("div", "fms-js__nom");
    if (mots.length > 1) {
      nom.appendChild(creer("span", "fms-js__prenom", mots[0]));
      nom.appendChild(creer("b", "", mots.slice(1).join(" ")));
    } else {
      nom.appendChild(creer("b", "", mots[0]));
    }
    info.appendChild(nom);
  }
  const tuiles = creer("div", "fms-js__stats");
  stats
    .filter((s) => s !== note)
    .forEach((s) => {
      const t = creer("div", "fms-js__stat");
      const v = creer("b");
      s.slice(1).forEach((c, i) => {
        if (i) {
          v.appendChild(document.createTextNode(" · "));
        }
        c.noeuds.forEach((n) => v.appendChild(n.nodeName === "IMG" ? nettoyer(n) : n));
      });
      if (!s[1].texte && s[1].emojis.length) {
        t.classList.add("--emoji");
      }
      t.appendChild(v);
      const l = creer("span");
      s[0].noeuds.forEach((n) => l.appendChild(n));
      t.appendChild(l);
      tuiles.appendChild(t);
    });
  info.appendChild(tuiles);
  corps.appendChild(info);
  racine.appendChild(corps);

  if (texte.length) {
    const t = creer("div", "fms-js__texte");
    texte.forEach((noeuds, i) => {
      if (i) {
        t.appendChild(document.createElement("br"));
      }
      noeuds.forEach((n) => t.appendChild(n));
    });
    racine.appendChild(t);
  }

  bloc.classList.add("fms-js-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_joueursaison) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="joueursaison"]').forEach((b) => {
        normaliser(b);
        rendreJoueurSaison(b);
      });
    },
    { id: "fms-joueursaison" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_joueursaison",
    icon: "star",
    title: themePrefix("joueursaison.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=joueursaison joueur="" numero="" saison="" club="" couleur=""]\n',
        "\n[/wrap]",
        themePrefix("joueursaison.exemple"),
        { multiline: false }
      ),
  });
});
