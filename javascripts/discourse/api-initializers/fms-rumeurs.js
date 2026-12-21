// Module « rumeurs » du FMSLife Pack : candidats à un poste (ou cibles du
// mercato) avec leur pourcentage de crédibilité
//
//   [wrap=rumeurs titre="Qui pour succéder à Génésio ?" club="LOSC Lille" date="8 juin 2026" source="Mercato Nord"]
//   :losc:
//   Létang veut un nom qui fasse parler. Quatre pistes circulent.
//   ## :italy: Davide Ancelotti | 45 %
//   ![portrait](upload://…)
//   Né le: 22 juillet 1989
//   Statut: Libre
//   Clubs entraînés: :botafogo: Botafogo
//
//   Le favori de Létang. Jeune, polyglotte, formé dans les plus grands clubs.
//   ## :france: Un entraîneur | 10 % | écarté
//   La piste a été refroidie par la direction.
//   [/wrap]
//
//  - avant le premier titre : une ligne d'émojis seuls = logos de l'en-tête,
//    le reste = chapô
//  - un titre ## (ou ###) ouvre un candidat : nom | crédibilité | statut
//    statut facultatif : favori, piste chaude, outsider, écarté (refroidi,
//    abandonné), démenti, officiel (signé, validé). Sans statut, une mention
//    est déduite du pourcentage.
//  - dans un candidat : une image seule = portrait ; les lignes « Clé: valeur »
//    en tête d'un paragraphe = fiche ; le reste = analyse
//  - les candidats sont rangés du plus crédible au moins crédible
//    (ordre="ecrit" garde l'ordre du texte) ; compact=oui n'affiche que le
//    classement, sans les fiches
//  - libelle="Chances de réalisation" change le mot « Crédibilité »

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

const simplifier = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

// texte d'un nœud, sans la légende cachée (.meta) des grandes images publiées
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estImage = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") ||
    (n.nodeName === "IMG" && !n.classList.contains("emoji")) ||
    (n.nodeName === "A" && n.querySelector("img:not(.emoji)")));

const estEmoji = (n) => n.nodeName === "IMG" && n.classList.contains("emoji");

const vide = (n) => n.nodeType === Node.TEXT_NODE && !n.textContent.trim();

// lignes d'un paragraphe (séparées par <br>)
function lignesDe(p) {
  const lignes = [[]];
  p.childNodes.forEach((n) => {
    if (n.nodeName === "BR") {
      lignes.push([]);
    } else {
      lignes.at(-1).push(n);
    }
  });
  return lignes.filter((l) => l.some((n) => !vide(n)));
}

const texteLigne = (l) => l.map(texteDe).join("").replace(/\s+/g, " ").trim();

// découpe une suite de nœuds sur « | »
function couper(noeuds) {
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
  return champs.map((c) => ({ noeuds: c, texte: texteLigne(c) }));
}

// « Clé: valeur » : la clé est un texte court au début de la ligne
const RE_CLE = /^\s*([A-Za-zÀ-ÖØ-öø-ÿ'’][A-Za-zÀ-ÖØ-öø-ÿ'’ .-]{0,28}?)\s*:\s?/;

function lireCleValeur(ligne) {
  const premier = ligne.find((n) => !vide(n));
  if (!premier || premier.nodeType !== Node.TEXT_NODE) {
    return null;
  }
  const m = premier.textContent.match(RE_CLE);
  if (!m) {
    return null;
  }
  const reste = premier.textContent.slice(m[0].length);
  const valeur = [];
  if (reste) {
    valeur.push(document.createTextNode(reste));
  }
  ligne.slice(ligne.indexOf(premier) + 1).forEach((n) => valeur.push(n));
  if (!texteLigne(valeur) && !valeur.some(estEmoji)) {
    return null;
  }
  return { cle: m[1].trim(), valeur };
}

const STATUTS = [
  { re: /^(officiel|signe|valide|acte|fait|confirme)/, cle: "officiel", libelle: "Officiel" },
  { re: /^(favori|grand favori|en pole|pole)/, cle: "favori", libelle: "Favori" },
  { re: /^(piste chaude|chaud|avance|negociations?)/, cle: "chaud", libelle: "Piste chaude" },
  { re: /^(outsider|possible|a suivre|piste)/, cle: "outsider", libelle: "Outsider" },
  { re: /^(dementi|faux|fake|intox)/, cle: "dementi", libelle: "Démenti" },
  { re: /^(ecarte|refroidi|abandonne|termine|mort|enterre|non|refus)/, cle: "ecarte", libelle: "Écarté" },
];

function lireStatut(t) {
  const s = simplifier(t);
  if (!s) {
    return null;
  }
  return STATUTS.find((x) => x.re.test(s)) || { cle: "libre", libelle: t };
}

// mention déduite de la crédibilité quand aucun statut n'est donné
function mentionDe(v) {
  if (v >= 60) {
    return { cle: "chaud", libelle: "Très crédible" };
  }
  if (v >= 35) {
    return { cle: "outsider", libelle: "Crédible" };
  }
  if (v >= 20) {
    return { cle: "outsider", libelle: "Possible" };
  }
  if (v >= 10) {
    return { cle: "faible", libelle: "Peu probable" };
  }
  return { cle: "faible", libelle: "Improbable" };
}

function lirePourcent(t) {
  const m = (t || "").match(/(\d+(?:[.,]\d+)?)/);
  if (!m) {
    return null;
  }
  return Math.max(0, Math.min(100, parseFloat(m[1].replace(",", "."))));
}

const formatPourcent = (v) => `${String(Math.round(v * 10) / 10).replace(".", ",")} %`;

// couleur de jauge : du rouge (0 %) au vert (100 %)
const teinte = (v) => Math.round((v / 100) * 125);

const initiales = (nom) =>
  nom
    .split(/[\s-]+/)
    .filter((m) => /^[A-Za-zÀ-ÿ]/.test(m))
    .map((m) => m[0].toUpperCase())
    .slice(0, 2)
    .join("") || "?";

// --- lecture du bloc : en-tête puis un candidat par titre
function lire(bloc) {
  const tete = { logos: [], chapo: [] };
  const candidats = [];
  let courant = null;

  [...bloc.children].forEach((el) => {
    if (/^H[1-6]$/.test(el.nodeName)) {
      const champs = couper([...el.childNodes]);
      const nom = champs[0];
      const v = lirePourcent(champs[1]?.texte);
      courant = {
        nom,
        v: v ?? 0,
        aValeur: v !== null,
        statut: lireStatut(champs[2]?.texte),
        portrait: null,
        fiche: [],
        analyse: [],
        ordre: candidats.length,
      };
      candidats.push(courant);
      return;
    }

    if (el.nodeName === "P") {
      const lignes = lignesDe(el);
      if (!courant) {
        lignes.forEach((l) => {
          const utiles = l.filter((n) => !vide(n));
          if (utiles.length && utiles.every(estEmoji)) {
            tete.logos.push(...utiles);
          } else if (utiles.length) {
            tete.chapo.push(l);
          }
        });
        return;
      }
      const restantes = [];
      // portrait : la première image du candidat, en début de ligne (le
      // texte qui la suit sur la même ligne reste lu normalement)
      lignes.forEach((l) => {
        const debut = l.find((n) => !vide(n));
        if (!courant.portrait && debut && estImage(debut)) {
          courant.portrait = debut;
          l = l.filter((n) => n !== debut);
        }
        if (l.some((n) => !vide(n))) {
          restantes.push(l);
        }
      });
      if (!restantes.length) {
        return;
      }
      // les lignes « Clé: valeur » en tête du paragraphe forment la fiche
      let i = 0;
      while (i < restantes.length) {
        const paire = lireCleValeur(restantes[i]);
        if (!paire) {
          break;
        }
        courant.fiche.push(paire);
        i++;
      }
      if (i < restantes.length) {
        courant.analyse.push(restantes.slice(i));
      }
      return;
    }

    // citation, liste… : gardées telles quelles dans l'analyse
    if (courant && ["BLOCKQUOTE", "UL", "OL"].includes(el.nodeName)) {
      courant.analyse.push(el);
    }
  });

  return { tete, candidats };
}

function ajouterNoeuds(cible, noeuds) {
  noeuds.forEach((n) => cible.appendChild(n));
}

function rendreLignes(cible, lignes) {
  lignes.forEach((l, i) => {
    if (i > 0) {
      cible.appendChild(document.createElement("br"));
    }
    ajouterNoeuds(cible, l);
  });
}

function jauge(v, classe) {
  const j = creer("div", classe);
  const barre = creer("span", "");
  barre.style.width = `${v}%`;
  j.appendChild(barre);
  return j;
}

export function rendreRumeurs(bloc) {
  if (bloc.dataset.fmsRumeurs === "ok") {
    return;
  }
  const d = bloc.dataset;
  const { tete, candidats } = lire(bloc);
  if (!candidats.length) {
    return;
  }
  bloc.dataset.fmsRumeurs = "ok";

  const libelle = d.libelle || "Crédibilité";
  const compact = /^(oui|true|1)$/i.test(d.compact || "");
  const ordonnes =
    simplifier(d.ordre) === "ecrit" ? candidats : [...candidats].sort((a, b) => b.v - a.v || a.ordre - b.ordre);

  // favori : le plus crédible, s'il n'est pas écarté et qu'aucun statut ne le contredit
  const tete1 = ordonnes.find((c) => !["ecarte", "dementi"].includes(c.statut?.cle));
  ordonnes.forEach((c) => {
    if (!c.statut) {
      c.statut = c === tete1 && c.aValeur && c.v > 0 ? { cle: "favori", libelle: "Favori" } : mentionDe(c.v);
    }
  });

  const racine = creer("div", "fms-rumeurs fms-visuel");

  // --- en-tête
  const haut = creer("div", "fms-rumeurs__tete");
  if (tete.logos.length) {
    const logos = creer("div", "fms-rumeurs__logos");
    ajouterNoeuds(logos, tete.logos);
    haut.appendChild(logos);
  }
  const titres = creer("div", "fms-rumeurs__titres");
  const sur = [d.surtitre || "Rumeurs", d.club].filter(Boolean).join(" · ");
  titres.appendChild(creer("div", "fms-rumeurs__surtitre", sur));
  titres.appendChild(creer("div", "fms-rumeurs__titre", d.titre || "Les pistes du moment"));
  const meta = [d.date, d.source ? `Source : ${d.source}` : null].filter(Boolean).join(" · ");
  if (meta) {
    titres.appendChild(creer("div", "fms-rumeurs__meta", meta));
  }
  haut.appendChild(titres);
  racine.appendChild(haut);

  if (tete.chapo.length) {
    const chapo = creer("div", "fms-rumeurs__chapo");
    rendreLignes(chapo, tete.chapo);
    racine.appendChild(chapo);
  }

  // --- classement des pistes
  const classement = creer("div", "fms-rumeurs__classement");
  ordonnes.forEach((c, i) => {
    const ligne = creer("div", `fms-rumeurs__piste --${c.statut.cle}`);
    ligne.style.setProperty("--h", teinte(c.v));
    ligne.appendChild(creer("span", "fms-rumeurs__rang", String(i + 1)));
    const nom = creer("span", "fms-rumeurs__piste-nom");
    ajouterNoeuds(nom, c.nom.noeuds.map((n) => n.cloneNode(true)));
    ligne.appendChild(nom);
    ligne.appendChild(jauge(c.v, "fms-rumeurs__jauge"));
    ligne.appendChild(creer("b", "fms-rumeurs__pct", c.aValeur ? formatPourcent(c.v) : "?"));
    classement.appendChild(ligne);
  });
  racine.appendChild(classement);

  // --- fiches des candidats
  if (!compact) {
    const fiches = creer("div", "fms-rumeurs__fiches");
    ordonnes.forEach((c) => {
      const carte = creer("div", `fms-rumeurs__carte --${c.statut.cle}`);
      carte.style.setProperty("--h", teinte(c.v));

      const portrait = creer("div", "fms-rumeurs__portrait");
      if (c.portrait) {
        const img = c.portrait.nodeName === "IMG" ? c.portrait : c.portrait.querySelector("img");
        if (img) {
          portrait.appendChild(img);
        }
      } else {
        portrait.classList.add("--initiales");
        portrait.textContent = initiales(c.nom.noeuds.map((n) => (n.nodeType === Node.TEXT_NODE ? n.textContent : "")).join(" ").trim());
      }
      carte.appendChild(portrait);

      const corps = creer("div", "fms-rumeurs__corps");
      const entete = creer("div", "fms-rumeurs__carte-tete");
      const nom = creer("div", "fms-rumeurs__nom");
      ajouterNoeuds(nom, c.nom.noeuds);
      entete.appendChild(nom);
      entete.appendChild(creer("span", "fms-rumeurs__statut", c.statut.libelle));
      corps.appendChild(entete);

      if (c.fiche.length) {
        const grille = creer("dl", "fms-rumeurs__fiche");
        c.fiche.forEach((f) => {
          grille.appendChild(creer("dt", "", f.cle));
          const dd = creer("dd", "");
          ajouterNoeuds(dd, f.valeur);
          grille.appendChild(dd);
        });
        corps.appendChild(grille);
      }

      c.analyse.forEach((a) => {
        if (Array.isArray(a)) {
          const p = creer("p", "fms-rumeurs__analyse");
          rendreLignes(p, a);
          corps.appendChild(p);
        } else {
          a.classList.add("fms-rumeurs__analyse");
          corps.appendChild(a);
        }
      });

      const credib = creer("div", "fms-rumeurs__credibilite");
      const lib = creer("div", "fms-rumeurs__credibilite-haut");
      lib.appendChild(creer("span", "", libelle));
      lib.appendChild(creer("b", "", c.aValeur ? formatPourcent(c.v) : "?"));
      credib.appendChild(lib);
      credib.appendChild(jauge(c.v, "fms-rumeurs__jauge"));
      corps.appendChild(credib);

      carte.appendChild(corps);
      if (c.statut.cle === "officiel") {
        carte.appendChild(creer("span", "fms-rumeurs__tampon", "Officiel"));
      }
      fiches.appendChild(carte);
    });
    racine.appendChild(fiches);
  }

  bloc.classList.add("fms-rumeurs-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_rumeurs) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="rumeurs"]').forEach((b) => {
        normaliser(b);
        rendreRumeurs(b);
      });
    },
    { id: "fms-rumeurs" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_rumeurs",
    icon: "bullhorn",
    title: themePrefix("rumeurs.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=rumeurs titre="Qui pour le poste ?" club="" date="" source=""]\n',
        "\n[/wrap]",
        themePrefix("rumeurs.exemple"),
        { multiline: false }
      ),
  });
});
