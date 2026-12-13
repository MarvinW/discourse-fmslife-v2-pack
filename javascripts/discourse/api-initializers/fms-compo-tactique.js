// Module « compo_tactique » du FMSLife Pack
//
// Transforme la balise BBCode native de Discourse :
//
//   [wrap=compo schema=4-3-3 titre="Mon XI"]
//   Gardien
//   Déf G, Déf C, Déf C, Déf D
//   Mil G, Mil C, Mil D
//   Att G, Att C, Att D
//   [/wrap]
//
// en un terrain avec 11 pions placés selon le schéma.
// Ordre des joueurs : le gardien, puis de la défense à l'attaque, de gauche à droite.
// Séparateurs acceptés : retour à la ligne, virgule ou point-virgule.
// Un numéro devant le nom (« 10 Dembélé ») s'affiche dans le pion.
// Flèches devant un nom pour décaler le joueur dans sa ligne (un tiers de l'écart
// entre deux lignes par flèche) : ↑ ou ^ pour monter, ↓ ou v pour descendre
// (« ^^Hakimi », « v Vitinha »). Un « v » minuscule ne compte comme flèche que
// s'il est suivi d'une majuscule, d'un chiffre, d'un espace ou d'une autre flèche
// (« v9 Núñez » descend, « van Dijk » reste intact).
// Paramètre libelle="4-3-3 pointe basse" : texte de la pastille à la place du schéma.

import { apiInitializer } from "discourse/lib/api";
import { normaliser } from "../lib/fms-normaliser";

const SVG_NS = "http://www.w3.org/2000/svg";

// Terrain en mètres : 68 x 105 en vertical (attaque en haut).
// La version horizontale (105 x 68, attaque à droite) est la même figure
// tournée d'un quart de tour : (x, y) devient (105 - y, x).
const FORMES = [
  ["rect", 1, 1, 66, 103],
  ["line", 1, 52.5, 67, 52.5],
  ["circle", 34, 52.5, 9.15],
  ["point", 34, 52.5],
  // surface et petit rectangle du haut
  ["rect", 13.84, 1, 40.32, 16.5],
  ["rect", 24.84, 1, 18.32, 5.5],
  ["point", 34, 12],
  ["arc", 26.7, 17.5, 41.3, 17.5, 0],
  // surface et petit rectangle du bas
  ["rect", 13.84, 87.5, 40.32, 16.5],
  ["rect", 24.84, 98.5, 18.32, 5.5],
  ["point", 34, 93],
  ["arc", 26.7, 87.5, 41.3, 87.5, 1],
];

function dessinerLignes(horizontal) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", horizontal ? "0 0 105 68" : "0 0 68 105");
  svg.setAttribute(
    "class",
    `fms-compo__lignes ${horizontal ? "--horizontal" : "--vertical"}`
  );
  svg.setAttribute("aria-hidden", "true");
  const pt = (x, y) => (horizontal ? [105 - y, x] : [x, y]);
  const ajouter = (tag, attrs) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    svg.appendChild(el);
  };
  for (const [type, ...v] of FORMES) {
    if (type === "rect") {
      const [x, y, w, h] = v;
      const [x1, y1] = pt(x, y);
      const [x2, y2] = pt(x + w, y + h);
      ajouter("rect", {
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        width: Math.abs(x2 - x1),
        height: Math.abs(y2 - y1),
      });
    } else if (type === "line") {
      const [a, b] = [pt(v[0], v[1]), pt(v[2], v[3])];
      ajouter("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
    } else if (type === "circle" || type === "point") {
      const [cx, cy] = pt(v[0], v[1]);
      ajouter(
        "circle",
        type === "point"
          ? { cx, cy, r: 0.5, class: "point" }
          : { cx, cy, r: v[2] }
      );
    } else if (type === "arc") {
      const [a, b] = [pt(v[0], v[1]), pt(v[2], v[3])];
      ajouter("path", {
        d: `M ${a[0]} ${a[1]} A 9.15 9.15 0 0 ${v[4]} ${b[0]} ${b[1]}`,
      });
    }
  }
  return svg;
}

// flèches en tête : ↑ ^ montent, ↓ v descendent
const FLECHES = /^(?:[↑↓^]|v(?=[\s↑↓^vA-ZÀ-ÖØ-Þ0-9]))+\s*/u;

// distance (en % de la largeur) entre la touche et le joueur le plus excentré,
// selon le nombre de joueurs dans la ligne
const MARGES = { 2: 30, 3: 14, 4: 12, 5: 10 };

function lireDecalage(texte) {
  const m = texte.match(FLECHES);
  if (!m) {
    return [0, texte];
  }
  let d = 0;
  for (const c of m[0]) {
    if (c === "↑" || c === "^") {
      d++;
    } else if (c === "↓" || c === "v") {
      d--;
    }
  }
  return [Math.max(-3, Math.min(3, d)), texte.slice(m[0].length)];
}

function lireJoueurs(bloc) {
  const texte = [...bloc.querySelectorAll("p")]
    .map((p) => p.innerText)
    .join("\n");
  return texte
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      // flèches avant ou après le numéro : « ^^2 Hakimi », « 2 ^^Hakimi » ou « 2^^Hakimi »
      let [decalage, reste] = lireDecalage(s);
      let numero = "";
      const m = reste.match(/^(\d{1,2})(?:[\s.\-:]+|(?=[↑↓^]))(.+)$/u);
      if (m) {
        numero = m[1];
        const [d2, r2] = lireDecalage(m[2]);
        decalage += d2;
        reste = r2;
      }
      return { numero, nom: reste.trim() || "?", decalage };
    });
}

function message(bloc, texte) {
  const div = document.createElement("div");
  div.className = "fms-compo__erreur";
  div.textContent = texte;
  bloc.prepend(div);
}

export function rendreCompo(bloc) {
  if (bloc.dataset.fmsCompo === "ok") {
    return;
  }
  bloc.dataset.fmsCompo = "ok";

  const schema = (bloc.dataset.schema || "4-4-2").trim();
  if (!/^\d(-\d){1,4}$/.test(schema)) {
    message(bloc, `Compo tactique : schéma « ${schema} » non reconnu (exemple : 4-3-3).`);
    return;
  }
  const lignes = schema.split("-").map(Number);
  const total = lignes.reduce((a, b) => a + b, 0);
  if (total !== 10) {
    message(
      bloc,
      `Compo tactique : le schéma ${schema} place ${total} joueurs de champ au lieu de 10.`
    );
    return;
  }

  const joueurs = lireJoueurs(bloc);
  const rangs = [1, ...lignes]; // gardien + lignes
  const compo = document.createElement("div");
  compo.className = "fms-compo fms-visuel";
  compo.setAttribute("role", "img");
  compo.setAttribute(
    "aria-label",
    `Composition en ${schema} : ${joueurs.map((j) => j.nom).join(", ")}`
  );

  const tete = document.createElement("div");
  tete.className = "fms-compo__tete";
  const pastille = document.createElement("span");
  pastille.className = "fms-compo__schema";
  pastille.textContent = bloc.dataset.libelle || schema;
  tete.appendChild(pastille);
  if (bloc.dataset.titre) {
    const titre = document.createElement("span");
    titre.className = "fms-compo__titre";
    titre.textContent = bloc.dataset.titre;
    tete.appendChild(titre);
  }
  compo.appendChild(tete);

  const terrain = document.createElement("div");
  terrain.className = "fms-compo__terrain";
  terrain.append(dessinerLignes(false), dessinerLignes(true));

  // hauteurs (en % du terrain) : gardien en bas, attaque en haut
  const nbLignes = lignes.length;
  const yDef = 77;
  const yAtt = 15;
  // positions en longueur pour le terrain horizontal (en % de la largeur) :
  // gardien assez loin du bord pour que son nom tienne, attaque avant la surface
  const hDef = 22;
  const hAtt = 78;
  const ecartY = (yDef - yAtt) / Math.max(1, nbLignes - 1);
  const ecartH = (hAtt - hDef) / Math.max(1, nbLignes - 1);
  const longueur = (r) => {
    if (r === 0) {
      return 10;
    }
    if (nbLignes === 1) {
      return 50;
    }
    const h = hDef + ((r - 1) * (hAtt - hDef)) / (nbLignes - 1);
    // une ligne qui tomberait sur la ligne médiane recule dans son camp
    // (seulement s'il y a assez de place entre les lignes)
    return nbLignes <= 3 && Math.abs(h - 50) < 6 ? 43 : h;
  };
  let index = 0;
  rangs.forEach((nb, r) => {
    const h = longueur(r);
    const y =
      r === 0
        ? 93
        : nbLignes === 1
          ? 50
          : yDef - ((r - 1) * (yDef - yAtt)) / (nbLignes - 1);
    const largeur = 76 / nb; // place pour le nom de chaque joueur, en %
    // les joueurs des côtés vont jusqu'aux couloirs : plus la ligne compte
    // de joueurs, plus les extérieurs sont proches de la touche
    const marge = MARGES[nb] ?? 10;
    for (let i = 0; i < nb; i++) {
      const x = nb === 1 ? 50 : marge + (i * (100 - 2 * marge)) / (nb - 1);
      const j = joueurs[index] || { numero: "", nom: "?", decalage: 0 };
      index++;
      const el = document.createElement("div");
      el.className = "fms-compo__joueur" + (r === 0 ? " --gardien" : "");
      el.style.setProperty("--x", `${x}%`);
      // décalage : un tiers de l'écart entre deux lignes par flèche
      const yJ = Math.max(6, Math.min(95, y - (j.decalage * ecartY) / 3));
      const hJ = Math.max(6, Math.min(92, h + (j.decalage * ecartH) / 3));
      el.style.setProperty("--y", `${yJ}%`);
      el.style.setProperty("--h", `${hJ}%`);
      el.style.setProperty("--place", `${Math.min(largeur, 30)}%`);
      const nom = document.createElement("span");
      nom.className = "fms-compo__nom";
      nom.textContent = j.nom;
      const pion = document.createElement("span");
      pion.className = "fms-compo__pion";
      pion.textContent = j.numero;
      el.append(nom, pion);
      terrain.appendChild(el);
    }
  });
  compo.appendChild(terrain);

  if (joueurs.length !== 11) {
    const note = document.createElement("div");
    note.className = "fms-compo__note";
    note.textContent = `${joueurs.length} joueur(s) sur 11 indiqués.`;
    compo.appendChild(note);
  }

  bloc.classList.add("fms-compo-source");
  bloc.appendChild(compo);
}

export default apiInitializer((api) => {
  if (!settings.module_compo_tactique) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem
        .querySelectorAll('div.d-wrap[data-wrap="compo"]')
        .forEach((b) => {
          normaliser(b);
          rendreCompo(b);
        });
    },
    { id: "fms-compo-tactique" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_compo",
      group: "extras",
      icon: "futbol",
      title: themePrefix("compo.bouton"),
      perform: (e) =>
        e.applySurround(
          "[wrap=compo schema=4-3-3]\n",
          "\n[/wrap]",
          themePrefix("compo.exemple"),
          { multiline: false }
        ),
    });
  });
});
