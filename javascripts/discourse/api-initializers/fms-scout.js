// Module « scout » du FMSLife Pack : rapport de recrutement façon FM
//
//   [wrap=scout nom="Rui Pereira" recruteur="J. Mourinho" date="12 janvier 2046"]
//   ![photo](upload://…)
//   Club: :sporting: Sporting CP
//   Poste: BT
//   Âge: 24 ans
//   Valeur: 45 M€
//   Niveau: 4
//   Potentiel: 4,5
//   Connaissance: 85
//   Recommandation: A
//   Points forts
//   Finition clinique
//   Excellent jeu de tête
//   Mentalité de leader
//   Points faibles
//   Pied gauche faible
//   Peu d'implication défensive
//   Avis
//   Un buteur prêt pour un grand club. Prix élevé mais justifié.
//   [/wrap]
//
//  - image seule sur une ligne : photo du joueur
//  - lignes « Clé: valeur » : fiche ; Niveau et Potentiel en étoiles (0 à 5),
//    Connaissance en jauge (%), Recommandation en note A+ à E
//  - « Points forts », « Points faibles », « Avis » ouvrent une section ;
//    chaque ligne (ou puce) qui suit en est un élément
//  - recruteur / date : signature du rapport
//  - recommandation : cartouche dans le bandeau du rapport
//  - un [wrap=radar]…[/wrap] placé dans le rapport s'affiche à droite de la
//    carte ; avec une 2e colonne (joueur actuel au même poste), le joueur
//    supervisé est en surbrillance. Sans legende="…", la légende devient
//    « nom du joueur | Joueur actuel ».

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

const simplifier = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

// texte d'un nœud, sans la légende des grandes images : une fois publiée,
// une grande image est enveloppée (div.lightbox-wrapper) avec son nom de
// fichier et ses dimensions dans un .meta caché, à ne pas lire comme du texte
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estEmoji = (img) => img.classList.contains("emoji");

// lignes : nœuds de chaque ligne (séparées par <br> ou par puces)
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
      const imgs = [];
      noeuds.forEach((n) => {
        if (n.nodeName === "IMG") {
          imgs.push(n);
        } else if (n.querySelectorAll) {
          imgs.push(...n.querySelectorAll("img:not(.avatar)"));
        }
      });
      return {
        noeuds,
        imgs,
        texte: noeuds.map(texteDe).join("").replace(/\s+/g, " ").trim(),
      };
    })
    .filter((l) => l.texte || l.imgs.length);
}

// retire « Clé: » du début des nœuds d'une ligne
function sansCle(noeuds) {
  const reste = [...noeuds];
  while (reste.length) {
    const n = reste[0];
    if (n.nodeType === Node.TEXT_NODE && n.textContent.includes(":")) {
      n.textContent = n.textContent.slice(n.textContent.indexOf(":") + 1).replace(/^\s+/, "");
      break;
    }
    reste.shift();
  }
  return reste;
}

function lireEtoiles(texte) {
  const m = (texte || "").replace(",", ".").match(/(\d(?:\.\d+)?)\s*(½)?/);
  if (!m) {
    return null;
  }
  const v = parseFloat(m[1]) + (m[2] ? 0.5 : 0);
  return Math.min(5, Math.max(0, Math.round(v * 2) / 2));
}

// mêmes étoiles que la fiche joueur (.fv-etoiles de fms-visuels.scss)
function etoiles(v) {
  const rang =
    v >= 5 ? "diamant" : v >= 4 ? "or" : v >= 3 ? "argent" : v >= 2 ? "bronze" : "neutre";
  const el = creer("span", `fv-etoiles --${rang}`);
  el.title = `${String(v).replace(".", ",")} / 5`;
  const s = creer("span", "fv-note", "★★★★★");
  s.style.setProperty("--pct", `${(v / 5) * 100}%`);
  el.appendChild(s);
  return el;
}

const NOTES = {
  "A+": ["aplus", "Joueur exceptionnel, à recruter sans attendre"],
  A: ["a", "Excellente recrue"],
  "A-": ["a", "Excellente recrue"],
  "B+": ["b", "Très bonne recrue"],
  B: ["b", "Bonne recrue"],
  "B-": ["b", "Bonne recrue"],
  "C+": ["c", "Recrue correcte"],
  C: ["c", "Joueur correct, sans plus"],
  "C-": ["c", "Joueur correct, sans plus"],
  D: ["d", "Pas au niveau de l'équipe"],
  E: ["e", "À éviter"],
};

function lireNote(texte) {
  const m = (texte || "").trim().toUpperCase().match(/^([A-E])\s*([+-]?)/);
  if (!m) {
    return null;
  }
  const code = m[1] + m[2];
  const [cle, avis] = NOTES[code] || NOTES[m[1]];
  // texte libre après la note : remplace l'avis par défaut
  const libre = texte.trim().slice(m[0].length).replace(/^[\s:–—-]+/, "");
  return { code, cle, avis: libre || avis };
}

const SECTIONS = [
  { re: /^(points? forts?|forces?|qualites?|atouts?)\s*:?$/, cle: "forts" },
  { re: /^(points? faibles?|faiblesses?|defauts?|lacunes?)\s*:?$/, cle: "faibles" },
  { re: /^(avis|conclusion|verdict|commentaire|resume)( du (recruteur|scout))?\s*:?$/, cle: "avis" },
];

export function rendreScout(bloc) {
  if (bloc.dataset.fmsScout === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  if (!lignes.length) {
    return;
  }
  bloc.dataset.fmsScout = "ok";

  let photo = null;
  const infos = [];
  const profil = {};
  const sections = { forts: [], faibles: [], avis: [] };
  let section = null;

  lignes.forEach((l) => {
    const s = simplifier(l.texte);
    const titre = SECTIONS.find((x) => x.re.test(s));
    if (titre) {
      section = titre.cle;
      return;
    }
    const photos = l.imgs.filter((i) => !estEmoji(i));
    if (!l.texte && photos.length) {
      photo ||= photos[0];
      return;
    }
    if (section) {
      sections[section].push(l.noeuds);
      return;
    }
    const m = l.texte.match(/^([^:]{1,30}?)\s*:\s*(.*)$/);
    if (m) {
      const k = simplifier(m[1]).replace(/[^a-z]/g, "");
      if (["niveau", "potentiel", "connaissance", "recommandation", "note", "poste"].includes(k)) {
        profil[k === "note" ? "recommandation" : k] = { libelle: m[1], texte: m[2] };
      } else if (k === "avis" || k === "verdict") {
        sections.avis.push(sansCle(l.noeuds));
      } else {
        infos.push({ libelle: m[1], noeuds: sansCle(l.noeuds) });
      }
    } else {
      infos.push({ libelle: "", noeuds: l.noeuds });
    }
  });

  const racine = creer("div", "fms-scout fms-visuel");

  // --- bandeau
  const bandeau = creer("div", "fms-scout__bandeau");
  bandeau.appendChild(creer("span", "fms-scout__type", d.titre || "Rapport de recrutement"));
  const note = lireNote(profil.recommandation?.texte);
  if (note) {
    const r = creer("span", `fms-scout__reco --${note.cle}`);
    r.appendChild(creer("span", "fms-scout__reco-lib", "Recommandation"));
    r.appendChild(creer("span", "fms-scout__reco-note", note.code));
    r.appendChild(creer("span", "fms-scout__reco-avis", note.avis));
    bandeau.appendChild(r);
  }
  bandeau.appendChild(creer("span", "fms-scout__tampon", d.tampon || "Confidentiel"));
  racine.appendChild(bandeau);

  // --- haut : photo, identité, fiche, note
  const haut = creer("div", "fms-scout__haut");
  if (photo) {
    const ph = creer("div", "fms-scout__photo");
    ["width", "height", "style"].forEach((a) => photo.removeAttribute(a));
    ph.appendChild(photo);
    haut.appendChild(ph);
  }

  const centre = creer("div", "fms-scout__centre");
  const id = creer("div", "fms-scout__id");
  if (profil.poste?.texte) {
    id.appendChild(creer("span", "fms-scout__poste", profil.poste.texte));
  }
  id.appendChild(creer("span", "fms-scout__nom", d.nom || "Joueur supervisé"));
  centre.appendChild(id);

  if (infos.length) {
    const grille = creer("div", "fms-scout__infos");
    infos.forEach((info) => {
      if (info.libelle) {
        grille.appendChild(creer("span", "fms-scout__cle", info.libelle));
      }
      const v = creer("span", `fms-scout__valeur${info.libelle ? "" : " --large"}`);
      info.noeuds.forEach((n) => v.appendChild(n));
      grille.appendChild(v);
    });
    centre.appendChild(grille);
  }

  const notes = creer("div", "fms-scout__notes");
  ["niveau", "potentiel"].forEach((k) => {
    const v = lireEtoiles(profil[k]?.texte);
    if (v !== null) {
      const n = creer("span", "fms-scout__note");
      n.appendChild(creer("span", "fms-scout__note-lib", profil[k].libelle));
      n.appendChild(etoiles(v));
      notes.appendChild(n);
    }
  });
  const conn = parseFloat((profil.connaissance?.texte || "").replace(",", "."));
  if (Number.isFinite(conn)) {
    const pc = Math.max(0, Math.min(100, conn));
    const n = creer("span", "fms-scout__note --connaissance");
    n.appendChild(creer("span", "fms-scout__note-lib", profil.connaissance.libelle));
    const j = creer("span", "fms-scout__jauge");
    const b = creer("span", "");
    b.style.width = `${pc}%`;
    j.appendChild(b);
    n.appendChild(j);
    n.appendChild(creer("b", "", `${Math.round(pc)} %`));
    notes.appendChild(n);
  }
  if (notes.children.length) {
    centre.appendChild(notes);
  }
  haut.appendChild(centre);

  // radar imbriqué : dessiné par son module, déplacé à droite de la carte
  const radar = bloc.querySelector(':scope > div.d-wrap[data-wrap="radar"]');
  if (radar) {
    const nomJoueur = d.nom || "Joueur supervisé";
    if (!radar.dataset.legende) {
      radar.dataset.legende = `${nomJoueur}|Joueur actuel`;
      // radar déjà dessiné avec la légende par défaut : on la corrige
      const leg = radar.querySelector(".fms-radar__legende");
      if (leg) {
        leg.querySelector(".--a").textContent = nomJoueur;
        leg.querySelector(".--b").textContent = "Joueur actuel";
      }
    }
    const col = creer("div", "fms-scout__radar");
    col.appendChild(radar);
    haut.appendChild(col);
    haut.classList.add("--radar");
  }
  racine.appendChild(haut);

  // photo et radar à la hauteur de la fiche (nom + infos + notes) : c'est
  // elle qui fixe la hauteur de la zone. Seuil de 2 px contre les
  // allers-retours quand la fiche change de hauteur en rétrécissant.
  if ((photo || radar) && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const h = Math.round(centre.getBoundingClientRect().height);
      const avant = Number(haut.dataset.h || 0);
      if (h > 0 && Math.abs(h - avant) > 2) {
        haut.dataset.h = h;
        haut.style.setProperty("--sc-h", `${h}px`);
      }
    }).observe(centre);
  }

  // --- points forts / faibles
  if (sections.forts.length || sections.faibles.length) {
    const pts = creer("div", "fms-scout__points");
    [
      ["forts", "Points forts"],
      ["faibles", "Points faibles"],
    ].forEach(([cle, lib]) => {
      if (!sections[cle].length) {
        return;
      }
      const col = creer("div", `fms-scout__colonne --${cle}`);
      col.appendChild(creer("div", "fms-scout__colonne-titre", lib));
      const ul = creer("ul", "");
      sections[cle].forEach((noeuds) => {
        const li = creer("li", "");
        noeuds.forEach((n) => li.appendChild(n));
        ul.appendChild(li);
      });
      col.appendChild(ul);
      pts.appendChild(col);
    });
    racine.appendChild(pts);
  }

  // --- avis et signature
  if (sections.avis.length || d.recruteur || d.date) {
    const avis = creer("div", "fms-scout__avis");
    if (sections.avis.length) {
      const t = creer("div", "fms-scout__avis-texte");
      sections.avis.forEach((noeuds, i) => {
        if (i > 0) {
          t.appendChild(document.createElement("br"));
        }
        noeuds.forEach((n) => t.appendChild(n));
      });
      avis.appendChild(t);
    }
    if (d.recruteur || d.date) {
      avis.appendChild(
        creer(
          "div",
          "fms-scout__signature",
          [d.recruteur ? `— ${d.recruteur}` : "", d.date].filter(Boolean).join(", ")
        )
      );
    }
    racine.appendChild(avis);
  }

  bloc.classList.add("fms-scout-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_scout) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="scout"]').forEach((b) => {
        normaliser(b);
        rendreScout(b);
      });
    },
    { id: "fms-scout" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_scout",
      group: "extras",
      icon: "binoculars",
      title: themePrefix("scout.bouton"),
      perform: (e) =>
        e.applySurround('[wrap=scout nom="Nom du joueur" recruteur=""]\n', "\n[/wrap]", themePrefix("scout.exemple"), {
          multiline: false,
        }),
    });
  });
});
