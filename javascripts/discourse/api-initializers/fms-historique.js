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
//  - style="frise" : parcours d'un club sur une frise (voir plus bas)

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

// ---------------------------------------------------------------------------
// Variante style="frise" : parcours d'un club, saisons en colonnes et
// compétitions en lignes, un marqueur par résultat marquant
//
//   [wrap=historique style="frise" club="Vianense"]
//   Compétitions | Liga Portugal | Liga 2 | Taça de Portugal | Ligue Europa
//   2050/51 | Liga 2 : 1er | Taça de Portugal : 1/8
//   2051/52 | Liga Portugal : 5e | Taça de Portugal : 1/4
//   2052/53 | Liga Portugal : 3e, qualif Ligue Europa | Taça de Portugal : Vainqueur
//   [/wrap]
//
//  - « saison | compétition : résultat | … » ; la compétition peut être un
//    emoji (« :taca: 1/4 »)
//  - « Compétitions | A | B… » (facultatif) : ordre des lignes
//  - niveau du marqueur deviné d'après le résultat : titre (champion,
//    vainqueur, 1er…), fort (montée, descente, finale, qualification
//    européenne), discret (le reste). Forcer : « !! » titre, « ! » fort,
//    « . » discret en début de résultat

const SAISON_FRISE = /^(\d{2}\s*\/\s*\d{2}|\d{4}(\s*[/–-]\s*\d{2,4})?)$/;

function typeResultat(t) {
  const s = sansAccent(t);
  if (/^!!/.test(t)) {
    return { niveau: 3, type: "titre" };
  }
  const force = /^!/.test(t) ? 2 : /^\.\s/.test(t) || t === "." ? 1 : 0;
  if (/^(champion|vainqueur|titre|sacre|gagnant|1er|1re|1ere)\b|🏆/.test(s) && force !== 1) {
    return { niveau: 3, type: "titre" };
  }
  let type = "";
  if (/(montee|promu|promotion|accession)/.test(s)) {
    type = "montee";
  } else if (/(descente|relegu|relegation)/.test(s)) {
    type = "descente";
  } else if (/qualif|(\b(c1|c3|c4|ldc|europe|europa|conference|champions|libertadores|sudamericana|continental)\b)/.test(s) && /(c1|c3|c4|ldc|europe|europa|conference|champions|libertadores|sudamericana|continental|afc|caf|concacaf)/.test(s)) {
    type = "europe";
  } else if (/(finale|finaliste|vice|^2e\b|^2eme\b)/.test(s) && !/(1\/2|demi|1\/4|quart|1\/8|huitieme)/.test(s)) {
    type = "finale";
  }
  if (force === 1) {
    return { niveau: 1, type: type || "" };
  }
  if (type || force === 2) {
    // couleur de la coupe d'Europe visée : C1 bleu, C3 orange, C4 vert
    const sous =
      type !== "europe"
        ? ""
        : /(conference|\bc4\b)/.test(s)
          ? "c4"
          : /(europa|\bc3\b)/.test(s)
            ? "c3"
            : /(champion|\bldc\b|\bc1\b)/.test(s)
              ? "c1"
              : "";
    return { niveau: 2, type: type || "fort", sous };
  }
  return { niveau: 1, type: "" };
}

// « Liga Portugal : 5e » → { comp: nœuds, cle, resultat } ; « :taca: 1/4 » aussi
function decouperEvenement(champ) {
  const noeuds = champ.noeuds;
  const idx = noeuds.findIndex((n) => n.nodeType === Node.TEXT_NODE && n.textContent.includes(":"));
  let comp = [];
  let reste = "";
  if (idx >= 0) {
    const n = noeuds[idx];
    const pos = n.textContent.indexOf(":");
    comp = [...noeuds.slice(0, idx), document.createTextNode(n.textContent.slice(0, pos))];
    reste = [n.textContent.slice(pos + 1), ...noeuds.slice(idx + 1).map(texteDe)].join("");
  } else {
    // emojis en tête puis le résultat
    let k = 0;
    while (k < noeuds.length && (noeuds[k].nodeName === "IMG" || !noeuds[k].textContent?.trim())) {
      k++;
    }
    if (!k) {
      return null;
    }
    comp = noeuds.slice(0, k);
    reste = noeuds.slice(k).map(texteDe).join("");
  }
  const texteComp = comp.map(texteDe).join("").replace(/\s+/g, " ").trim();
  const emoji = comp.find((n) => n.nodeName === "IMG");
  const cle = sansAccent(texteComp) || (emoji?.getAttribute("alt") || emoji?.getAttribute("title") || "").toLowerCase();
  if (!cle) {
    return null;
  }
  return { comp, nom: texteComp, cle, resultat: reste.replace(/\s+/g, " ").trim() };
}

const saisonCourte = (s) => {
  const m = s.match(/^\d{2}(\d{2})\s*[/–-]\s*(?:\d{2})?(\d{2})$/);
  return m ? `${m[1]}/${m[2]}` : s;
};

// texte du pion : « 7e, qualif Conference » → « 7e » ; titre → ★ ; finale perdue → F
function pionCourt(ev) {
  const premier = ev.resultat.split(/[,;(]/)[0].trim();
  const t = sansAccent(premier);
  if (ev.type === "titre" && /^(champion|vainqueur|titre|sacre|gagnant)/.test(t)) {
    return "★";
  }
  if (/^(finale|finaliste)$/.test(t)) {
    return "F";
  }
  return premier.length > 7 ? `${premier.slice(0, 6)}…` : premier;
}

const ICONES = { titre: "★", montee: "▲", descente: "▼", europe: "✦", finale: "◆", fort: "●" };

function rendreFrise(bloc) {
  const d = bloc.dataset;
  const saisons = [];
  const comps = new Map();
  const ordre = [];
  const logos = [];

  const comp = (ev) => {
    if (!comps.has(ev.cle)) {
      comps.set(ev.cle, { cle: ev.cle, nom: ev.nom, noeuds: ev.comp });
    } else if (!comps.get(ev.cle).noeuds.some((n) => n.nodeName === "IMG") && ev.comp.some((n) => n.nodeName === "IMG")) {
      comps.get(ev.cle).noeuds = ev.comp;
    }
    return comps.get(ev.cle);
  };

  lireLignes(bloc).forEach((champs) => {
    const c = champs.filter((x) => x.texte || x.imgs.length);
    if (!c.length) {
      return;
    }
    if (/^comp[ée]titions?$/i.test(c[0].texte) && c.length > 1) {
      c.slice(1).forEach((x) => {
        const cle = sansAccent(x.texte) || (x.imgs[0]?.getAttribute("alt") || "").toLowerCase();
        if (cle && !comps.has(cle)) {
          comps.set(cle, { cle, nom: x.texte, noeuds: x.noeuds });
          ordre.push(cle);
        }
      });
      return;
    }
    if (SAISON_FRISE.test(c[0].texte)) {
      const saison = { nom: c[0].texte, evenements: new Map() };
      c.slice(1).forEach((x) => {
        const ev = decouperEvenement(x);
        if (ev && ev.resultat) {
          const k = comp(ev).cle;
          if (!ordre.includes(k)) {
            ordre.push(k);
          }
          saison.evenements.set(k, { resultat: ev.resultat.replace(/^(!!|!|\.)\s*/, ""), ...typeResultat(ev.resultat) });
        }
      });
      saisons.push(saison);
      return;
    }
    if (!saisons.length && c.every((x) => !x.texte && x.imgs.length)) {
      logos.push(...c.flatMap((x) => x.imgs));
    }
  });

  if (!saisons.length || !ordre.length) {
    return;
  }
  bloc.dataset.fmsHistorique = "ok";

  const racine = creer("div", "fms-frise fms-visuel");

  // --- en-tête et bilan
  const tete = creer("div", "fms-frise__tete");
  if (logos.length) {
    const l = creer("span", "fms-frise__logos");
    logos.forEach((img) => l.appendChild(nettoyer(img)));
    tete.appendChild(l);
  }
  const textes = creer("div", "fms-frise__titres");
  textes.appendChild(creer("div", "fms-frise__surtitre", d.titre || "Frise du parcours"));
  textes.appendChild(creer("div", "fms-frise__club", d.club || d.competition || "Parcours"));
  const premiere = saisons[0].nom;
  const derniere = saisons.at(-1).nom;
  textes.appendChild(
    creer("div", "fms-frise__sous", `${saisons.length} saison${saisons.length > 1 ? "s" : ""} · ${premiere === derniere ? premiere : `${premiere} → ${derniere}`}`)
  );
  tete.appendChild(textes);
  racine.appendChild(tete);

  // un titre qui qualifie aussi pour l'Europe : écrit (« Champion, qualif LdC »)
  // ou implicite pour un titre de champion dans l'élite (première compétition
  // de la ligne « Compétitions », ou attribut division)
  const elite = d.division ? sansAccent(d.division) : ordre[0];
  saisons.forEach((s) =>
    s.evenements.forEach((ev, cle) => {
      if (ev.type !== "titre") {
        return;
      }
      // ce qui suit le titre : « Vainqueur, Champions », « Champion, qualif Europa »
      const suite = sansAccent(ev.resultat).split(",").slice(1).join(",");
      if (/(qualif|europe|\bldc\b|champions|europa|conference|\bc[134]\b)/.test(suite)) {
        ev.qualif = /(conference|\bc4\b)/.test(suite) ? "c4" : /(europa|\bc3\b)/.test(suite) ? "c3" : "c1";
      } else if (cle === elite) {
        ev.qualif = "c1";
      }
    })
  );

  const tous = saisons.flatMap((s) => [...s.evenements.values()]);
  const bilan = creer("div", "fms-frise__bilan");
  [
    ["titre", "titre", "titres"],
    ["montee", "montée", "montées"],
    ["europe", "qualif. continentale", "qualif. continentales"],
    ["finale", "finale perdue", "finales perdues"],
    ["descente", "descente", "descentes"],
  ].forEach(([type, un, plusieurs]) => {
    const n = tous.filter((e) => e.type === type || (type === "europe" && e.qualif)).length;
    if (n) {
      const b = creer("span", `fms-frise__puce --${type}`);
      b.appendChild(creer("i", "", ICONES[type]));
      b.appendChild(creer("b", "", String(n)));
      b.appendChild(document.createTextNode(` ${n > 1 ? plusieurs : un}`));
      bilan.appendChild(b);
    }
  });
  if (bilan.children.length) {
    racine.appendChild(bilan);
  }

  // --- la frise
  const defil = creer("div", "fms-frise__defil");
  if (ordre.every((k) => comps.get(k).noeuds.some((n) => n.nodeName === "IMG"))) {
    racine.classList.add("--logos");
  }
  const grille = creer("div", "fms-frise__grille");
  grille.style.setProperty("--n", saisons.length);
  ordre.forEach((cle, r) => {
    const c = comps.get(cle);
    const lab = creer("div", "fms-frise__comp");
    lab.style.gridRow = r + 1;
    // logo (emoji) puis nom ; sur mobile, le logo seul s'il y en a un
    const nom = creer("span", "fms-frise__comp-nom");
    c.noeuds.forEach((n) => {
      if (n.nodeName === "IMG") {
        lab.appendChild(nettoyer(n));
        lab.classList.add("--logo");
      } else {
        nom.appendChild(n);
      }
    });
    if (nom.textContent.trim()) {
      lab.appendChild(nom);
    }
    lab.title = c.nom;
    grille.appendChild(lab);
    saisons.forEach((s, i) => {
      const cel = creer("div", "fms-frise__cel");
      cel.style.gridRow = r + 1;
      cel.style.gridColumn = i + 2;
      cel.style.setProperty("--i", i);
      const ev = s.evenements.get(cle);
      if (ev) {
        cel.classList.add("--present");
        // pion : le résultat en bref, coloré selon l'événement ; le détail au survol
        const m = creer("span", `fms-frise__pion --n${ev.niveau}${ev.type ? ` --${ev.type}` : ""}${ev.sous ? ` --${ev.sous}` : ""}`, pionCourt(ev));
        m.title = `${s.nom} · ${c.nom} : ${ev.resultat}`;
        if (ev.qualif) {
          // petite pastille : ce titre qualifie aussi pour l'Europe
          cel.appendChild(creer("span", `fms-frise__qualif --${ev.qualif}`));
          m.title += ` (qualif. ${{ c1: "Ligue des champions", c3: "Europa League", c4: "Conference League" }[ev.qualif]})`;
        }
        cel.appendChild(m);
      }
      grille.appendChild(cel);
    });
  });
  const coin = creer("div", "fms-frise__coin");
  coin.style.gridRow = ordre.length + 1;
  coin.style.gridColumn = 1;
  grille.appendChild(coin);
  saisons.forEach((s, i) => {
    const lab = creer("div", "fms-frise__saison", saisonCourte(s.nom));
    lab.title = s.nom;
    lab.style.gridRow = ordre.length + 1;
    lab.style.gridColumn = i + 2;
    grille.appendChild(lab);
  });
  defil.appendChild(grille);
  racine.appendChild(defil);

  const legende = creer("div", "fms-frise__legende");
  [
    ["", "Résultat"],
    ["--c1", "Qualif. Ligue des champions"],
    ["--c3", "Qualif. Europa League"],
    ["--c4", "Qualif. Conference League"],
    ["--montee", "Montée"],
    ["--descente", "Descente"],
    ["--finale", "Finale perdue"],
    ["--titre", "Titre"],
  ].forEach(([cl, lib]) => legende.appendChild(creer("span", cl, lib)));
  racine.appendChild(legende);

  bloc.classList.add("fms-historique-source");
  bloc.appendChild(racine);

  // animation quand la frise arrive à l'écran ; dernière saison visible
  const jouer = () => {
    racine.classList.add("--joue");
  };
  requestAnimationFrame(() => {
    defil.scrollLeft = defil.scrollWidth;
  });
  if (!("IntersectionObserver" in window) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    jouer();
    return;
  }
  const obs = new IntersectionObserver(
    (e) => {
      if (e.some((x) => x.isIntersecting)) {
        obs.disconnect();
        jouer();
      }
    },
    { threshold: 0.25 }
  );
  obs.observe(racine);
}

export function rendreHistorique(bloc) {
  if (bloc.dataset.fmsHistorique === "ok") {
    return;
  }
  const d = bloc.dataset;
  if (sansAccent(d.style || "") === "frise") {
    rendreFrise(bloc);
    return;
  }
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
