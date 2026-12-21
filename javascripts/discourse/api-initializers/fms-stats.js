// Module « statistiques du récit » du FMSLife Pack : classements des joueurs
// sur tout le récit (plus d'apparitions, meilleurs buteurs, passeurs…)
//
//   [wrap=stats club="Vianense" periode="2023 – 2051"]
//   :sporting: :vianense: :valladolid:
//   Joueurs les plus capés | Matchs | Buts | Passes
//   :vianense: | :angola: :portugal: | Carlos Simões | 446 | 44 | 30
//   :vianense: | :portugal: | Sérgio Mata | 425 | 134 | 98
//   :sporting: :vianense: | :portugal: | João Infante | 421 | 254 | 27
//   Meilleurs buteurs | Buts | Matchs
//   :vianense: | :portugal: | João Infante | 254 | 421
//   [/wrap]
//
//  - avant la première section, une ligne faite seulement d'emojis : les
//    clubs du récit, en vitrine dans l'en-tête
//  - section : ligne sans nombre. « Titre | Col 1 | Col 2… » nomme les
//    colonnes (texte ou emoji) ; la première colonne sert au classement.
//    Sans colonnes, celles de l'attribut colonnes (« Matchs, Buts, Passes »)
//  - joueur : « clubs | nationalités | Prénom Nom | nombres… ». Les champs
//    faits d'emojis avant le nom : emojis personnalisés = clubs, drapeaux =
//    nationalités. Le premier mot du nom est le prénom, le reste le NOM
//  - les lignes sont triées sur la première colonne (tri="non" pour garder
//    l'ordre), avec médailles pour les trois premiers
//  - attributs : titre (« Statistiques du récit »), club, periode, colonnes, tri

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
        return {
          noeuds: c,
          imgs,
          texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
        };
      });
    })
    .filter((c) => c.some((x) => x.texte || x.imgs.length));
}

const estNombre = (t) => /^[-+]?\d[\d\s  .,]*%?$/.test(t);
const valeur = (t) => parseFloat(t.replace(/[\s  ]/g, "").replace(",", ".")) || 0;
const emojisSeuls = (c) => !c.texte && c.imgs.length > 0;
// les drapeaux sont des emojis standard, les écussons des emojis personnalisés
const sontDrapeaux = (c) => c.imgs.every((i) => !i.classList.contains("emoji-custom"));

function nettoyer(img) {
  ["width", "height", "style"].forEach((a) => img.removeAttribute(a));
  return img;
}

export function rendreStats(bloc) {
  if (bloc.dataset.fmsStats === "ok") {
    return;
  }
  const d = bloc.dataset;
  const defaut = (d.colonnes || "Matchs, Buts, Passes").split(",").map((x) => [document.createTextNode(x.trim())]);
  const lignes = lireLignes(bloc);

  const vitrine = [];
  const sections = [];
  lignes.forEach((champs) => {
    // logos du récit
    if (!sections.length && champs.length === 1 && emojisSeuls(champs[0])) {
      vitrine.push(...champs[0].imgs);
      return;
    }
    const nombres = champs.filter((c) => estNombre(c.texte));
    if (!nombres.length) {
      sections.push({
        titre: champs[0].noeuds,
        colonnes: champs.length > 1 ? champs.slice(1).map((c) => c.noeuds) : null,
        joueurs: [],
      });
      return;
    }
    if (!sections.length) {
      sections.push({ titre: [], colonnes: null, joueurs: [] });
    }
    const iNom = champs.findIndex((c) => c.texte && !estNombre(c.texte));
    const avant = iNom > 0 ? champs.slice(0, iNom) : [];
    let clubs = [];
    let nats = [];
    avant.forEach((c) => {
      if (!emojisSeuls(c)) {
        return;
      }
      if (sontDrapeaux(c) && !nats.length) {
        nats = c.imgs;
      } else if (!clubs.length) {
        clubs = c.imgs;
      } else {
        nats = c.imgs;
      }
    });
    const nom = iNom >= 0 ? champs[iNom] : null;
    sections.at(-1).joueurs.push({
      clubs,
      nats,
      nom,
      stats: champs.slice(iNom + 1).filter((c) => estNombre(c.texte)).map((c) => c.texte),
    });
  });

  // trop tôt dans le récit : sections sans joueurs (ou aucune section) →
  // classements « à venir », lignes vides en pointillés
  const avenir = !sections.some((s) => s.joueurs.length);
  if (avenir && !sections.length && !vitrine.length && !d.club && !d.periode && !d.titre) {
    return;
  }
  bloc.dataset.fmsStats = "ok";
  if (avenir && !sections.length) {
    const t = (x) => [document.createTextNode(x)];
    sections.push({ titre: t("Joueurs les plus capés"), colonnes: [t("Matchs"), t("Buts"), t("Passes")], joueurs: [] });
    sections.push({ titre: t("Meilleurs buteurs"), colonnes: [t("Buts"), t("Matchs")], joueurs: [] });
    sections.push({ titre: t("Meilleurs passeurs"), colonnes: [t("Passes"), t("Matchs")], joueurs: [] });
  }
  const nbVides = Math.min(Math.max(parseInt(d.lignes, 10) || 3, 1), 10);
  sections.forEach((s) => {
    if (!s.joueurs.length) {
      s.avenir = true;
      const n = s.colonnes ? s.colonnes.length : defaut.length;
      for (let k = 0; k < nbVides; k++) {
        s.joueurs.push({ clubs: [], nats: [], nom: null, stats: Array(n).fill("–"), vide: true });
      }
    }
  });

  const racine = creer("div", `fms-stats fms-visuel${avenir ? " --avenir" : ""}`);

  // --- en-tête
  const tete = creer("div", "fms-stats__tete");
  tete.appendChild(creer("div", "fms-stats__titre", d.titre || "Statistiques du récit"));
  const sous = [d.club, d.periode, avenir ? "À venir" : ""].filter(Boolean).join(" · ");
  if (sous) {
    tete.appendChild(creer("div", "fms-stats__sous", sous));
  }
  if (vitrine.length) {
    const v = creer("div", "fms-stats__vitrine");
    vitrine.forEach((img) => {
      const t = creer("span", "fms-stats__ecusson");
      t.appendChild(nettoyer(img));
      v.appendChild(t);
    });
    tete.appendChild(v);
  }
  racine.appendChild(tete);

  // --- sections
  sections
    .filter((s) => s.joueurs.length)
    .forEach((s) => {
      const n = Math.max(...s.joueurs.map((j) => j.stats.length), 1);
      const cols = (s.colonnes || defaut).slice(0, n);
      while (cols.length < n) {
        cols.push([]);
      }
      const sec = creer("div", `fms-stats__section${s.avenir ? " --avenir" : ""}`);
      sec.style.setProperty("--st-n", n);

      if (s.titre.length) {
        const h = creer("div", "fms-stats__section-titre");
        s.titre.forEach((x) => h.appendChild(x));
        if (s.avenir) {
          h.appendChild(creer("span", "fms-stats__avenir", d.attente || "Classement à venir"));
        }
        sec.appendChild(h);
      }

      // en-têtes de colonnes
      const entete = creer("div", "fms-stats__ligne fms-stats__entete");
      entete.appendChild(creer("span", "fms-stats__rang", "#"));
      entete.appendChild(creer("span", "fms-stats__joueur", "Joueur"));
      cols.forEach((c, i) => {
        const cel = creer("span", `fms-stats__val${i === 0 ? " --principal" : ""}`);
        c.forEach((x) => cel.appendChild(x.nodeName === "IMG" ? nettoyer(x) : x));
        entete.appendChild(cel);
      });
      sec.appendChild(entete);

      // tri sur la première colonne, rangs avec ex aequo
      const joueurs = [...s.joueurs];
      if (d.tri !== "non" && !s.avenir) {
        joueurs.sort((a, b) => valeur(b.stats[0] || "0") - valeur(a.stats[0] || "0"));
      }
      const max = Math.max(...joueurs.map((j) => valeur(j.stats[0] || "0")), 1);
      let rang = 0;
      let precedent = null;
      joueurs.forEach((j, i) => {
        const v = valeur(j.stats[0] || "0");
        if (d.tri === "non" || s.avenir || v !== precedent) {
          rang = i + 1;
        }
        precedent = v;

        const li = creer("div", `fms-stats__ligne${j.vide ? " --vide" : ""}`);
        if (rang <= 3) {
          li.classList.add(`--podium`, `--r${rang}`);
        }
        li.style.setProperty("--st-p", j.vide ? "0%" : `${(v / max) * 100}%`);
        li.appendChild(creer("span", "fms-stats__rang", String(rang)));

        const joueur = creer("span", "fms-stats__joueur");
        if (j.clubs.length) {
          const c = creer("span", "fms-stats__clubs");
          j.clubs.forEach((img) => c.appendChild(nettoyer(img)));
          joueur.appendChild(c);
        }
        if (j.nats.length) {
          const c = creer("span", "fms-stats__nats");
          j.nats.forEach((img) => c.appendChild(nettoyer(img)));
          joueur.appendChild(c);
        }
        const nom = creer("span", "fms-stats__nom");
        if (j.vide) {
          nom.appendChild(creer("span", "fms-stats__inconnu", "À désigner"));
        } else if (j.nom) {
          // « Carlos Simões » : prénom puis NOM
          const t = j.nom.texte;
          const espace = t.indexOf(" ");
          if (espace > 0 && j.nom.imgs.length === 0) {
            nom.appendChild(creer("span", "fms-stats__prenom", t.slice(0, espace)));
            nom.appendChild(creer("b", "", t.slice(espace + 1)));
          } else if (j.nom.imgs.length === 0) {
            nom.appendChild(creer("b", "", t));
          } else {
            const b = creer("b");
            j.nom.noeuds.forEach((x) => b.appendChild(x));
            nom.appendChild(b);
          }
        }
        joueur.appendChild(nom);
        li.appendChild(joueur);

        for (let k = 0; k < n; k++) {
          li.appendChild(creer("span", `fms-stats__val${k === 0 ? " --principal" : ""}`, j.stats[k] ?? "–"));
        }
        sec.appendChild(li);
      });
      racine.appendChild(sec);
    });

  bloc.classList.add("fms-stats-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_stats) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="stats"]').forEach((b) => {
        normaliser(b);
        rendreStats(b);
      });
    },
    { id: "fms-stats" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_stats",
    icon: "ranking-star",
    title: themePrefix("stats.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=stats club="" periode=""]\n',
        "\n[/wrap]",
        themePrefix("stats.exemple"),
        { multiline: false }
      ),
  });
});
