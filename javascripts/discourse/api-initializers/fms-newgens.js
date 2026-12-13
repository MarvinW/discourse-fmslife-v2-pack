// Module « newgens » du FMSLife Pack : révélation animée d'une promotion
// de jeunes (niveau de la génération, puis une carte par jeune)
//
//   [wrap=newgens club="Vianense" annee="2051"]
//   :vianense:
//   Génération | 5 | La meilleure promotion de l'histoire du club
//   Diogo Mata | 15 | MC | :portugal: | 5 | 2 | Vision de jeu hors norme
//   ![photo](upload://…)
//   Rui Pinto | 16 | BU | :portugal: | 4 | 2.5 | Finisseur
//   [/wrap]
//
//  - « Génération | étoiles | [commentaire] » : niveau de la promotion
//    (0,5 à 5). Sans cette ligne : moyenne des trois meilleurs potentiels
//  - une ligne par jeune : « nom | âge | poste | drapeau | potentiel
//    | actuel | description ». Tout est facultatif sauf le nom ; le drapeau
//    peut être n'importe où, les étoiles s'écrivent 4.5, 4,5 ou ★★★★½
//  - une photo sur la ligne du jeune, ou seule sur la ligne suivante
//  - un emoji seul avant les jeunes : blason du club
//  - le meilleur potentiel est la « pépite » : carte dorée, révélée en dernier
//  - attributs : club, annee, titre (« Promotion des jeunes »), verdict
//  - l'animation se joue quand le bloc arrive à l'écran ; bouton « Rejouer »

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

// texte d'un nœud sans la légende cachée (.meta) des images publiées
function texteDe(n) {
  if (n.nodeType === Node.TEXT_NODE) {
    return n.textContent;
  }
  if (n.nodeType !== Node.ELEMENT_NODE || n.nodeName === "IMG" || estPhoto(n)) {
    return "";
  }
  return [...n.childNodes].map(texteDe).join("");
}

function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const couper = () => {
    lignes.push(courante);
    courante = [];
  };
  bloc.childNodes.forEach((n) => {
    if (n.nodeName === "P" || n.nodeName === "LI") {
      couper();
      n.childNodes.forEach((m) => (m.nodeName === "BR" ? couper() : courante.push(m)));
      couper();
    } else if (n.nodeName === "UL" || n.nodeName === "OL") {
      n.querySelectorAll(":scope > li").forEach((li) => {
        couper();
        li.childNodes.forEach((m) => (m.nodeName === "BR" ? couper() : courante.push(m)));
        couper();
      });
    } else if (estPhoto(n)) {
      couper();
      courante.push(n);
      couper();
    }
  });
  couper();

  return lignes
    .filter((l) => l.length)
    .map((noeuds) => {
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
      return {
        photos: noeuds.filter(estPhoto),
        champs: champs
          .map((c) => {
            const utiles = c.filter((n) => !estPhoto(n));
            return {
              noeuds: utiles,
              texte: utiles.map(texteDe).join("").replace(/\s+/g, " ").trim(),
              emojis: utiles.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji")),
            };
          })
          .filter((c) => c.texte || c.emojis.length),
      };
    });
}

// « 4.5 », « 4,5 », « ★★★★½ », « 4½ » → 4.5 (NaN si ce n'est pas une note)
function etoiles(t) {
  const s = (t || "").replace(/\s/g, "");
  if (/^[★☆½]+$/.test(s)) {
    return (s.match(/★/g) || []).length + (s.includes("½") ? 0.5 : 0);
  }
  const m = s.match(/^(\d)(?:[.,](\d))?(½)?$/);
  if (!m) {
    return NaN;
  }
  const v = Number(m[1]) + (m[2] ? Number(`0.${m[2]}`) : 0) + (m[3] ? 0.5 : 0);
  return v >= 0 && v <= 5 ? Math.round(v * 2) / 2 : NaN;
}

const virgule = (v) => String(v).replace(".", ",");

function verdictDe(note) {
  if (note >= 4.5) {
    return "Génération dorée";
  }
  if (note >= 3.5) {
    return "Très belle génération";
  }
  if (note >= 2.5) {
    return "Bonne cuvée";
  }
  if (note >= 1.5) {
    return "Génération moyenne";
  }
  return "Génération décevante";
}

// cinq étoiles remplies selon la note (demi-étoiles comprises)
function rangeeEtoiles(note, classe) {
  const r = creer("span", `fms-ng__etoiles ${classe || ""}`);
  r.setAttribute("aria-label", `${virgule(note)} étoiles sur 5`);
  for (let i = 0; i < 5; i++) {
    const e = creer("i", "", "★");
    e.style.setProperty("--r", `${Math.max(0, Math.min(1, note - i)) * 100}%`);
    e.style.setProperty("--i", i);
    r.appendChild(e);
  }
  return r;
}

function nettoyer(img) {
  ["width", "height", "style", "srcset"].forEach((a) => img.removeAttribute(a));
  return img;
}

function imageDe(photo) {
  const img = photo.nodeName === "IMG" ? photo : photo.querySelector("img:not(.emoji)");
  if (!img) {
    return null;
  }
  const lien = img.closest("a.lightbox")?.getAttribute("href");
  if (lien) {
    img.src = lien;
  }
  return nettoyer(img);
}

const initiales = (nom) =>
  nom
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => m[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const GENERATION = /^g[ée]n[ée]ration$/i;

// --- animation
const REDUIT = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function compter(el, cible, duree) {
  if (REDUIT()) {
    el.textContent = virgule(cible.toFixed(1));
    return;
  }
  const debut = performance.now();
  const pas = (t) => {
    const p = Math.min(1, (t - debut) / duree);
    const v = Math.round(cible * (1 - Math.pow(1 - p, 3)) * 10) / 10;
    el.textContent = virgule((p < 1 ? v : cible).toFixed(1));
    if (p < 1 && el.isConnected) {
      requestAnimationFrame(pas);
    }
  };
  requestAnimationFrame(pas);
}

function jouer(racine) {
  racine.classList.remove("--joue");
  // relance les transitions depuis l'état caché
  void racine.offsetWidth;
  racine.classList.add("--joue");
  const score = racine.querySelector(".fms-ng__score b");
  if (score) {
    compter(score, Number(racine.dataset.note), 1400);
  }
}

function observer(racine) {
  if (!("IntersectionObserver" in window) || REDUIT()) {
    jouer(racine);
    return;
  }
  const obs = new IntersectionObserver(
    (entrees) => {
      if (entrees.some((e) => e.isIntersecting)) {
        obs.disconnect();
        jouer(racine);
      }
    },
    { threshold: 0.3 }
  );
  obs.observe(racine);
}

export function rendreNewgens(bloc) {
  if (bloc.dataset.fmsNewgens === "ok") {
    return;
  }
  const d = bloc.dataset;
  const jeunes = [];
  let generation = null;
  let blason = null;

  lireLignes(bloc).forEach(({ photos, champs }) => {
    // photo seule : pour le jeune précédent
    if (!champs.length) {
      if (photos.length && jeunes.length && !jeunes.at(-1).photo) {
        jeunes.at(-1).photo = photos[0];
      }
      return;
    }
    if (GENERATION.test(champs[0].texte)) {
      const note = etoiles(champs[1]?.texte);
      generation = {
        note: Number.isNaN(note) ? null : note,
        commentaire: champs.slice(Number.isNaN(note) ? 1 : 2).flatMap((c) => c.noeuds),
      };
      return;
    }
    // emoji seul avant les jeunes : blason
    if (champs.length === 1 && !champs[0].texte && champs[0].emojis.length && !jeunes.length) {
      blason = champs[0].emojis[0];
      return;
    }
    const j = { nom: champs[0], photo: photos[0] || null, potentiel: NaN, actuel: NaN, texte: [] };
    champs.slice(1).forEach((c) => {
      if (!c.texte && c.emojis.length) {
        j.drapeau = j.drapeau || c.emojis[0];
        return;
      }
      const age = c.texte.match(/^(\d{2})(?:\s*ans)?$/i);
      if (age && Number(age[1]) >= 10 && Number(age[1]) <= 25 && j.age === undefined) {
        j.age = Number(age[1]);
        return;
      }
      const e = etoiles(c.texte);
      if (!Number.isNaN(e) && Number.isNaN(j.actuel)) {
        if (Number.isNaN(j.potentiel)) {
          j.potentiel = e;
        } else {
          j.actuel = e;
        }
        return;
      }
      if (!j.poste && Number.isNaN(j.potentiel) && c.texte.length <= 12 && !j.texte.length) {
        j.poste = c.texte;
        return;
      }
      j.texte.push(c);
    });
    jeunes.push(j);
  });

  if (!jeunes.length) {
    return;
  }
  bloc.dataset.fmsNewgens = "ok";

  const potentiels = jeunes.map((j) => j.potentiel).filter((v) => !Number.isNaN(v));
  let note = generation?.note;
  if (note === null || note === undefined) {
    const top = [...potentiels].sort((a, b) => b - a).slice(0, 3);
    note = top.length ? Math.round((top.reduce((a, b) => a + b, 0) / top.length) * 2) / 2 : 3;
  }
  const meilleur = potentiels.length ? Math.max(...potentiels) : NaN;
  const pepite = Number.isNaN(meilleur) ? -1 : jeunes.findIndex((j) => j.potentiel === meilleur);

  const racine = creer("div", `fms-ng fms-visuel${note >= 4.5 ? " --doree" : ""}`);
  racine.dataset.note = note;

  // --- en-tête
  const tete = creer("div", "fms-ng__tete");
  if (blason) {
    const b = creer("span", "fms-ng__blason");
    b.appendChild(nettoyer(blason));
    tete.appendChild(b);
  }
  const titres = creer("div", "fms-ng__titres");
  titres.appendChild(creer("div", "fms-ng__surtitre", d.titre || "Promotion des jeunes"));
  titres.appendChild(creer("div", "fms-ng__club", [d.club, d.annee].filter(Boolean).join(" · ") || "Nouvelle génération"));
  titres.appendChild(creer("div", "fms-ng__sous", `${jeunes.length} jeune${jeunes.length > 1 ? "s" : ""} promu${jeunes.length > 1 ? "s" : ""}`));
  tete.appendChild(titres);
  racine.appendChild(tete);

  // --- révélation du niveau
  const niveau = creer("div", "fms-ng__niveau");
  const score = creer("div", "fms-ng__score");
  score.appendChild(creer("b", "", "0"));
  score.appendChild(creer("span", "", "/ 5"));
  niveau.appendChild(score);
  const droite = creer("div", "fms-ng__droite");
  droite.appendChild(rangeeEtoiles(note, "--grandes"));
  const jauge = creer("span", "fms-ng__jauge");
  const rempli = creer("i");
  rempli.style.setProperty("--p", `${(note / 5) * 100}%`);
  jauge.appendChild(rempli);
  droite.appendChild(jauge);
  niveau.appendChild(droite);
  const verdict = creer("div", "fms-ng__verdict");
  verdict.appendChild(creer("b", "", d.verdict || verdictDe(note)));
  if (generation?.commentaire?.length) {
    const c = creer("span");
    generation.commentaire.forEach((n) => c.appendChild(n.nodeName === "IMG" ? nettoyer(n) : n));
    verdict.appendChild(c);
  }
  niveau.appendChild(verdict);
  if (note >= 4.5) {
    const eclats = creer("span", "fms-ng__eclats");
    for (let i = 0; i < 8; i++) {
      const e = creer("i");
      e.style.setProperty("--i", i);
      e.style.setProperty("--x", `${6 + i * 12}%`);
      e.style.setProperty("--y", `${[18, 62, 30, 75, 12, 55, 35, 70][i]}%`);
      eclats.appendChild(e);
    }
    niveau.appendChild(eclats);
  }
  racine.appendChild(niveau);

  // --- cartes : la pépite se retourne en dernier
  const grille = creer("div", "fms-ng__grille");
  const n = jeunes.length;
  grille.style.setProperty("--cols", n <= 5 ? Math.max(n, 3) : Math.ceil(n / Math.ceil(n / 5)));
  let ordre = 0;
  const rang = jeunes.map((_, i) => (i === pepite ? jeunes.length - 1 : ordre++));
  jeunes.forEach((j, i) => {
    const carte = creer("div", `fms-ng__carte${i === pepite ? " --pepite" : ""}`);
    carte.style.setProperty("--i", rang[i]);
    const inner = creer("div", "fms-ng__inner");

    const dos = creer("div", "fms-ng__dos");
    if (blason) {
      dos.appendChild(blason.cloneNode());
    } else {
      dos.appendChild(creer("b", "", "?"));
    }
    dos.appendChild(creer("span", "", i === pepite ? "???" : `Jeune n°${rang[i] + 1}`));
    inner.appendChild(dos);

    const face = creer("div", "fms-ng__face");
    const visuel = creer("div", "fms-ng__visuel");
    const img = j.photo ? imageDe(j.photo) : null;
    if (img) {
      visuel.appendChild(img);
    } else {
      visuel.appendChild(creer("span", "fms-ng__initiales", initiales(j.nom.texte)));
    }
    if (j.drapeau) {
      const dr = creer("span", "fms-ng__drapeau");
      dr.appendChild(nettoyer(j.drapeau));
      visuel.appendChild(dr);
    }
    if (j.poste) {
      visuel.appendChild(creer("span", "fms-ng__poste", j.poste));
    }
    if (i === pepite) {
      visuel.appendChild(creer("span", "fms-ng__ruban", "Pépite"));
    }
    face.appendChild(visuel);

    const infos = creer("div", "fms-ng__infos");
    const nom = creer("b", "fms-ng__nom");
    j.nom.noeuds.forEach((n) => nom.appendChild(n.nodeName === "IMG" ? nettoyer(n) : n));
    infos.appendChild(nom);
    if (j.age !== undefined) {
      infos.appendChild(creer("span", "fms-ng__age", `${j.age} ans`));
    }
    [
      ["Potentiel", j.potentiel, "--pot"],
      ["Actuel", j.actuel, "--act"],
    ].forEach(([lib, v, cl]) => {
      if (Number.isNaN(v)) {
        return;
      }
      const l = creer("div", `fms-ng__note ${cl}`);
      l.appendChild(creer("span", "", lib));
      l.appendChild(rangeeEtoiles(v));
      infos.appendChild(l);
    });
    if (j.texte.length) {
      const t = creer("p", "fms-ng__texte");
      j.texte.forEach((c, k) => {
        if (k) {
          t.appendChild(document.createTextNode(" · "));
        }
        c.noeuds.forEach((n) => t.appendChild(n.nodeName === "IMG" ? nettoyer(n) : n));
      });
      infos.appendChild(t);
    }
    face.appendChild(infos);
    inner.appendChild(face);
    carte.appendChild(inner);
    grille.appendChild(carte);
  });
  racine.appendChild(grille);

  const pied = creer("div", "fms-ng__pied");
  const rejouer = creer("button", "fms-ng__rejouer btn-flat", "↻ Rejouer");
  rejouer.type = "button";
  rejouer.addEventListener("click", () => jouer(racine));
  pied.appendChild(rejouer);
  racine.appendChild(pied);

  bloc.classList.add("fms-ng-source");
  bloc.appendChild(racine);
  observer(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_newgens) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="newgens"]').forEach((b) => {
        normaliser(b);
        rendreNewgens(b);
      });
    },
    { id: "fms-newgens" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_newgens",
    icon: "seedling",
    title: themePrefix("newgens.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=newgens club="" annee=""]\n',
        "\n[/wrap]",
        themePrefix("newgens.exemple"),
        { multiline: false }
      ),
  });
});
