// Module « historique des compétitions » du FMSLife Pack : vainqueurs et
// podiums d'une compétition, saison par saison
//
//   [wrap=historique competition="Liga Portugal" club="Vianense"]
//   :fpf: :liga_portugal:
//   23/24 | :benfica: SL Benfica | :porto: FC Porto | :sporting: Sporting CP
//   24/25 | :porto: FC Porto | :braga: SC Braga | :benfica: SL Benfica
//   25/26 | :vianense: Vianense | :porto: FC Porto | :sporting: Sporting CP
//   [/wrap]
//
//   [wrap=historique competition="Taça de Portugal"]
//   2050 | :vianense: Vianense | 2-1 | :braga: SC Braga
//   2051 | :porto: FC Porto | 1-1 (4-3 tab) | :vianense: Vianense
//   [/wrap]
//
//  - ligne « saison | 1er | 2e | 3e… » : un podium (champion en or)
//  - ligne « saison | vainqueur | score | finaliste » : une finale
//  - une ligne d'emojis seuls avant la première saison : logos de l'en-tête
//  - ligne sans saison : « Année | Champion | Vice… » renomme les colonnes,
//    un texte seul ouvre une section (« Années 2050 »)
//  - la vraie coupe s'affiche si la compétition est reconnue (comme le
//    palmarès) ; le tableau d'honneur compte les titres par club
//  - attributs : competition, club (mis en avant, plusieurs séparés par des
//    virgules), titre, honneur="non" pour masquer le tableau d'honneur

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";
import { imageTrophee } from "../lib/fms-trophees";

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

const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.nodeName === "IMG"
      ? ""
      : n.textContent || "";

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
        const imgs = [];
        c.forEach((n) => {
          if (n.nodeName === "IMG") {
            imgs.push(n);
          } else if (n.querySelectorAll) {
            imgs.push(...n.querySelectorAll("img"));
          }
        });
        return { noeuds: c, imgs, texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim() };
      });
    })
    .filter((c) => c.some((x) => x.texte || x.imgs.length));
}

const SAISON = /^(\d{2}\s*\/\s*\d{2}|\d{4}(\s*[\/–-]\s*\d{2,4})?)$/;
const SCORE = /^\d+\s*[-–:]\s*\d+(\s*\(.*\))?(\s*(tab|ap|a\.?p\.?|pen\.?|prol\.?).*)?$/i;
const sansAccent = (t) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

function nettoyer(img) {
  ["width", "height", "style"].forEach((a) => img.removeAttribute(a));
  return img;
}

// cellule d'un club : logo (premier emoji) + nom
function cellule(champ, place, mien) {
  const c = creer("div", `fms-historique__club --p${place}`);
  if (mien) {
    c.classList.add("--mien");
  }
  c.appendChild(creer("span", "fms-historique__medaille", String(place)));
  const logo = champ.imgs[0];
  if (logo) {
    const l = creer("span", "fms-historique__logo");
    l.appendChild(nettoyer(logo));
    c.appendChild(l);
  }
  const nom = creer("span", "fms-historique__nom");
  champ.noeuds.forEach((n) => {
    if (n !== logo) {
      nom.appendChild(n);
    }
  });
  c.appendChild(nom);
  return c;
}

export function rendreHistorique(bloc) {
  if (bloc.dataset.fmsHistorique === "ok") {
    return;
  }
  const d = bloc.dataset;
  const miens = (d.club || "")
    .split(",")
    .map(sansAccent)
    .filter(Boolean);
  const estMien = (t) => miens.some((m) => sansAccent(t).includes(m));

  const lignes = lireLignes(bloc);
  const logos = [];
  let colonnes = null;
  const elements = [];
  lignes.forEach((champs) => {
    const premier = champs[0];
    if (champs.length >= 2 && SAISON.test(premier.texte)) {
      const reste = champs.slice(1);
      const iScore = reste.findIndex((c) => SCORE.test(c.texte));
      elements.push(
        iScore === 1 && reste.length >= 3
          ? { type: "finale", saison: premier.texte, vainqueur: reste[0], score: reste[1].texte, finaliste: reste[2] }
          : { type: "podium", saison: premier.texte, places: reste }
      );
      return;
    }
    if (!elements.length && champs.length === 1 && !premier.texte && premier.imgs.length) {
      logos.push(...premier.imgs);
      return;
    }
    if (champs.length > 1) {
      colonnes = champs.map((c) => c.noeuds);
      return;
    }
    elements.push({ type: "section", noeuds: premier.noeuds });
  });

  if (!elements.some((e) => e.type !== "section")) {
    return;
  }
  bloc.dataset.fmsHistorique = "ok";
  const coupe = elements.some((e) => e.type === "finale");

  const racine = creer("div", "fms-historique fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-historique__tete");
  if (logos.length) {
    const l = creer("div", "fms-historique__logos");
    logos.forEach((img) => l.appendChild(nettoyer(img)));
    tete.appendChild(l);
  }
  const textes = creer("div", "fms-historique__textes");
  textes.appendChild(creer("div", "fms-historique__surtitre", d.titre || "Historique"));
  if (d.competition) {
    textes.appendChild(creer("div", "fms-historique__competition", d.competition));
  }
  const saisons = elements.filter((e) => e.type !== "section");
  textes.appendChild(
    creer(
      "div",
      "fms-historique__periode",
      `${saisons[0].saison} – ${saisons.at(-1).saison} · ${saisons.length} édition${saisons.length > 1 ? "s" : ""}`
    )
  );
  tete.appendChild(textes);
  const image = d.competition ? imageTrophee(d.competition, settings.theme_uploads) : null;
  if (image) {
    const t = creer("div", "fms-historique__trophee");
    const img = document.createElement("img");
    img.src = image;
    img.alt = d.competition;
    img.loading = "lazy";
    t.appendChild(img);
    tete.appendChild(t);
  }
  racine.appendChild(tete);

  // --- tableau d'honneur : titres par club
  if (d.honneur !== "non") {
    const titres = new Map();
    saisons.forEach((e) => {
      const v = e.type === "finale" ? e.vainqueur : e.places[0];
      if (!v) {
        return;
      }
      const cle = sansAccent(v.texte) || v.imgs[0]?.getAttribute("alt") || "";
      if (!cle) {
        return;
      }
      const t = titres.get(cle) || { nom: v.texte, logo: v.imgs[0], n: 0, ordre: titres.size };
      t.n++;
      titres.set(cle, t);
    });
    const classes = [...titres.values()].sort((a, b) => b.n - a.n || a.ordre - b.ordre);
    if (classes.length > 1 || saisons.length > 1) {
      const h = creer("div", "fms-historique__honneur");
      h.appendChild(creer("span", "fms-historique__honneur-titre", "Titres"));
      classes.slice(0, 6).forEach((t) => {
        const c = creer("span", "fms-historique__puce");
        if (estMien(t.nom)) {
          c.classList.add("--mien");
        }
        if (t.logo) {
          c.appendChild(nettoyer(t.logo.cloneNode(true)));
        }
        c.appendChild(creer("span", "", t.nom));
        c.appendChild(creer("b", "", `×${t.n}`));
        h.appendChild(c);
      });
      racine.appendChild(h);
    }
  }

  // --- lignes
  const liste = creer("div", `fms-historique__liste${coupe ? " --coupe" : ""}`);
  const n = Math.max(...saisons.map((e) => (e.type === "finale" ? 2 : e.places.length)), 1);
  liste.style.setProperty("--hi-n", n);

  // en-têtes de colonnes
  const defaut = coupe
    ? ["Saison", "Vainqueur", "Finale", "Finaliste"]
    : ["Saison", "Champion", "Vice-champion", "Troisième", "Quatrième", "Cinquième"];
  const entete = creer("div", "fms-historique__ligne fms-historique__entete");
  (colonnes || defaut.map((x) => [document.createTextNode(x)]))
    .slice(0, coupe ? 4 : n + 1)
    .forEach((c) => {
      const s = creer("span");
      c.forEach((x) => s.appendChild(x.nodeName === "IMG" ? nettoyer(x) : x));
      entete.appendChild(s);
    });
  liste.appendChild(entete);

  elements.forEach((e) => {
    if (e.type === "section") {
      const s = creer("div", "fms-historique__section");
      e.noeuds.forEach((x) => s.appendChild(x));
      liste.appendChild(s);
      return;
    }
    const li = creer("div", "fms-historique__ligne");
    li.appendChild(creer("span", "fms-historique__saison", e.saison));
    if (e.type === "finale") {
      const mienV = estMien(e.vainqueur.texte);
      if (mienV || estMien(e.finaliste.texte)) {
        li.classList.add("--mien");
      }
      li.appendChild(cellule(e.vainqueur, 1, mienV));
      li.appendChild(creer("span", "fms-historique__score", e.score));
      li.appendChild(cellule(e.finaliste, 2, estMien(e.finaliste.texte)));
    } else {
      if (e.places.some((p) => estMien(p.texte))) {
        li.classList.add("--mien");
      }
      e.places.forEach((p, i) => li.appendChild(cellule(p, i + 1, estMien(p.texte))));
    }
    liste.appendChild(li);
  });
  racine.appendChild(liste);

  bloc.classList.add("fms-historique-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_historique) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="historique"]').forEach((b) => {
        normaliser(b);
        rendreHistorique(b);
      });
    },
    { id: "fms-historique" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_historique",
    icon: "timeline",
    title: themePrefix("historique.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=historique competition="" club=""]\n',
        "\n[/wrap]",
        themePrefix("historique.exemple"),
        { multiline: false }
      ),
  });
});
