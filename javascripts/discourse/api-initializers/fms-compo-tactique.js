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

import { apiInitializer } from "discourse/lib/api";

const SVG_NS = "http://www.w3.org/2000/svg";

// Terrain en mètres (68 x 105), attaque en haut
function dessinerLignes() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 68 105");
  svg.setAttribute("class", "fms-compo__lignes");
  svg.setAttribute("aria-hidden", "true");
  const formes = [
    ["rect", { x: 1, y: 1, width: 66, height: 103 }],
    ["line", { x1: 1, y1: 52.5, x2: 67, y2: 52.5 }],
    ["circle", { cx: 34, cy: 52.5, r: 9.15 }],
    ["circle", { cx: 34, cy: 52.5, r: 0.5, class: "point" }],
    // surface et petit rectangle du haut
    ["rect", { x: 13.84, y: 1, width: 40.32, height: 16.5 }],
    ["rect", { x: 24.84, y: 1, width: 18.32, height: 5.5 }],
    ["circle", { cx: 34, cy: 12, r: 0.5, class: "point" }],
    ["path", { d: "M 26.7 17.5 A 9.15 9.15 0 0 0 41.3 17.5" }],
    // surface et petit rectangle du bas
    ["rect", { x: 13.84, y: 87.5, width: 40.32, height: 16.5 }],
    ["rect", { x: 24.84, y: 98.5, width: 18.32, height: 5.5 }],
    ["circle", { cx: 34, cy: 93, r: 0.5, class: "point" }],
    ["path", { d: "M 26.7 87.5 A 9.15 9.15 0 0 1 41.3 87.5" }],
  ];
  for (const [tag, attrs] of formes) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    svg.appendChild(el);
  }
  return svg;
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
      const m = s.match(/^(\d{1,2})[\s.\-:]+(.+)$/);
      return m ? { numero: m[1], nom: m[2].trim() } : { numero: "", nom: s };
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
  compo.className = "fms-compo";
  compo.setAttribute("role", "img");
  compo.setAttribute(
    "aria-label",
    `Composition en ${schema} : ${joueurs.map((j) => j.nom).join(", ")}`
  );

  const tete = document.createElement("div");
  tete.className = "fms-compo__tete";
  const pastille = document.createElement("span");
  pastille.className = "fms-compo__schema";
  pastille.textContent = schema;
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
  terrain.appendChild(dessinerLignes());

  // hauteurs (en % du terrain) : gardien en bas, attaque en haut
  const nbLignes = lignes.length;
  const yDef = 77;
  const yAtt = 15;
  let index = 0;
  rangs.forEach((nb, r) => {
    const y =
      r === 0
        ? 93
        : nbLignes === 1
          ? 50
          : yDef - ((r - 1) * (yDef - yAtt)) / (nbLignes - 1);
    const largeur = 76 / nb; // place disponible par joueur, en %
    for (let i = 0; i < nb; i++) {
      const x = 12 + largeur * (i + 0.5);
      const j = joueurs[index] || { numero: "", nom: "?" };
      index++;
      const el = document.createElement("div");
      el.className = "fms-compo__joueur" + (r === 0 ? " --gardien" : "");
      el.style.setProperty("--x", `${x}%`);
      el.style.setProperty("--y", `${y}%`);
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
        .forEach(rendreCompo);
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
