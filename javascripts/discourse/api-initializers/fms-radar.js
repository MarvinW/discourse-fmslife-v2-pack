// Module « radar » du FMSLife Pack : radar d'attributs façon FM
//
//   [wrap=radar titre="Général"]
//   Défense | 16
//   Physique | 15
//   Vitesse | 13
//   Vision du jeu | 12
//   Attaque | 10
//   Technique | 12
//   Jeu aérien | 15
//   Mental | 16
//   [/wrap]
//
// Une ligne par axe : libellé | valeur (3 axes au moins, dans le sens des
// aiguilles d'une montre en partant du haut). Échelle 0-20 (max="100" pour
// une autre échelle). Une 3e colonne trace un 2e joueur en pointillés, avec
// legende="Joueur 1|Joueur 2".
// Ligne et remplissage à la couleur d'accent (thème ou jelly, --fv-accent).
// Couleur des valeurs comme dans FM : 15+ vert, 10-14 jaune, 6-9 orange, 1-5 rouge.
// Se place aussi dans une fiche joueur ([wrap=joueur] … [wrap=radar]…[/wrap] …).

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

const echapper = (t) =>
  String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function lireLignes(bloc) {
  const lignes = [];
  bloc.querySelectorAll(":scope > p, :scope > ul > li, :scope > ol > li").forEach((p) => {
    let texte = "";
    p.childNodes.forEach((n) => {
      texte += n.nodeName === "BR" ? "\n" : n.textContent;
    });
    texte
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((l) => lignes.push(l.split("|").map((c) => c.trim())));
  });
  return lignes;
}

const nombre = (t) => {
  const v = parseFloat((t || "").replace(",", "."));
  return Number.isFinite(v) ? v : null;
};

function niveau(v, max) {
  const p = v / max;
  // comme FM sur 20 : 15+ vert, 10-14 jaune, 6-9 orange, 1-5 rouge
  return p >= 0.75 ? "vert" : p >= 0.5 ? "jaune" : p >= 0.3 ? "orange" : "rouge";
}

// libellés courts, façon carte de joueur (le nom complet reste au survol)
const ABREVIATIONS = {
  defense: "DÉF",
  physique: "PHY",
  vitesse: "VIT",
  "vision du jeu": "VIS",
  vision: "VIS",
  attaque: "ATT",
  technique: "TEC",
  "jeu aerien": "AÉR",
  mental: "MEN",
  creativite: "CRÉ",
  passe: "PAS",
  passes: "PAS",
  dribble: "DRI",
  finition: "FIN",
  tir: "TIR",
  frappe: "TIR",
  endurance: "END",
  puissance: "PUI",
  "jeu de tete": "TÊT",
  tacle: "TAC",
  marquage: "MAR",
  placement: "PLA",
  leadership: "LEA",
  determination: "DÉT",
  "reflexes": "RÉF",
  "jeu au pied": "PIE",
  "sorties aeriennes": "SOR",
  "un contre un": "1C1",
};

function abreger(nom) {
  const t = nom.trim();
  if (t.length <= 4) {
    return t;
  }
  const cle = t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
  if (ABREVIATIONS[cle]) {
    return ABREVIATIONS[cle];
  }
  // sinon : 3 premières lettres du premier mot significatif
  const mot = t.split(/[\s'’-]+/).find((m) => m.length > 2) || t;
  return mot.slice(0, 3).toUpperCase();
}

const R = 100;

// largeur estimée d'un texte (en unités du SVG) : sert à cadrer le dessin au
// plus près des libellés, même quand le message n'est pas encore affiché
const largeurTexte = (t, taille, gras) => String(t).length * taille * (gras ? 0.62 : 0.55);

function cadrer(boites, marge = 4) {
  const x0 = Math.min(...boites.map((b) => b[0])) - marge;
  const y0 = Math.min(...boites.map((b) => b[1])) - marge;
  const x1 = Math.max(...boites.map((b) => b[2])) + marge;
  const y1 = Math.max(...boites.map((b) => b[3])) + marge;
  return `${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1 - x0).toFixed(0)} ${(y1 - y0).toFixed(0)}`;
}

export function rendreRadar(bloc) {
  if (bloc.dataset.fmsRadar === "ok") {
    return;
  }
  const d = bloc.dataset;
  // libellés courts : radar placé dans un rapport de scout (colonne étroite)
  // ou court="oui"
  const court =
    /^(oui|1|true)$/i.test(d.court || "") || !!bloc.parentElement?.closest('[data-wrap="scout"]');
  const max = nombre(d.max) || 20;
  const axes = lireLignes(bloc)
    .filter((c) => c.length >= 2 && nombre(c[1]) !== null)
    .map((c) => ({
      nom: court ? abreger(c[0]) : c[0],
      complet: c[0],
      v: nombre(c[1]),
      v2: nombre(c[2]),
    }));
  if (axes.length < 3) {
    return;
  }
  bloc.dataset.fmsRadar = "ok";

  const n = axes.length;
  const angle = (i) => (-90 + (360 * i) / n) * (Math.PI / 180);
  const pt = (r, i) => [r * Math.cos(angle(i)), r * Math.sin(angle(i))];
  const poly = (f) =>
    axes
      .map((a, i) => pt(f(a), i).map((x) => x.toFixed(1)).join(","))
      .join(" ");
  const borne = (v) => (Math.max(0, Math.min(v, max)) / max) * R;

  let svg = "";
  // fond : bande extérieure plus sombre, anneaux, rayons
  svg += `<polygon class="fms-radar__fond" points="${poly(() => R)}"/>`;
  svg += `<polygon class="fms-radar__interieur" points="${poly(() => R * 0.75)}"/>`;
  [0.25, 0.5, 0.75, 1].forEach((k) => {
    svg += `<polygon class="fms-radar__anneau${k === 1 ? " --bord" : ""}" points="${poly(() => R * k)}"/>`;
  });
  axes.forEach((a, i) => {
    const [x, y] = pt(R, i);
    svg += `<line class="fms-radar__rayon" x1="0" y1="0" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
  });

  // séries
  const deux = axes.some((a) => a.v2 !== null);
  if (deux) {
    svg += `<polygon class="fms-radar__serie --b" points="${poly((a) => borne(a.v2 ?? 0))}"/>`;
  }
  svg += `<polygon class="fms-radar__serie" points="${poly((a) => borne(a.v))}"/>`;
  axes.forEach((a, i) => {
    const [x, y] = pt(borne(a.v), i);
    svg += `<circle class="fms-radar__point" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`;
  });

  // libellés : valeur du côté du radar
  const boites = [[-R, -R, R, R]];
  axes.forEach((a, i) => {
    const [cx, cy] = [Math.cos(angle(i)), Math.sin(angle(i))];
    const [x, y] = pt(R + 12, i);
    const val = `<tspan class="fms-radar__valeur --${niveau(a.v, max)}">${echapper(String(a.v).replace(".", ","))}</tspan>`;
    const nom = `<tspan class="fms-radar__nom">${echapper(a.nom)}</tspan>`;
    if (court && Math.abs(cx) < 0.3) {
      // libellés courts, en haut ou en bas : une seule ligne (gain de hauteur)
      const haut = cy < 0;
      const yy = y + (haut ? -2 : 4);
      svg += `<text x="${x.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${val} ${nom}<title>${echapper(a.complet)}</title></text>`;
      const l = (largeurTexte(a.v, 12, true) + largeurTexte(` ${a.nom}`, 10.5)) / 2;
      boites.push([x - l, yy - 8, x + l, yy + 8]);
    } else if (Math.abs(cx) < 0.3) {
      // en haut ou en bas : deux lignes, la valeur près du radar
      const haut = cy < 0;
      svg += `<text x="${x.toFixed(1)}" y="${(y + (haut ? -14 : 4)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle">`;
      svg += haut
        ? `${nom.replace("<tspan", `<tspan x="${x.toFixed(1)}"`)}<tspan x="${x.toFixed(1)}" dy="14" class="fms-radar__valeur --${niveau(a.v, max)}">${echapper(String(a.v).replace(".", ","))}</tspan>`
        : `${val.replace("<tspan", `<tspan x="${x.toFixed(1)}"`)}<tspan x="${x.toFixed(1)}" dy="14" class="fms-radar__nom">${echapper(a.nom)}</tspan>`;
      svg += `<title>${echapper(a.complet)}</title></text>`;
      const l = Math.max(largeurTexte(a.nom, 10.5), largeurTexte(a.v, 12, true)) / 2;
      boites.push(haut ? [x - l, y - 21, x + l, y + 6] : [x - l, y - 3, x + l, y + 24]);
    } else {
      const droite = cx > 0;
      svg += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${droite ? "start" : "end"}" dominant-baseline="middle">`;
      svg += droite ? `${val} ${nom}` : `${nom} ${val}`;
      svg += `<title>${echapper(a.complet)}</title></text>`;
      const l = largeurTexte(a.v, 12, true) + largeurTexte(` ${a.nom}`, 10.5);
      boites.push(droite ? [x, y - 8, x + l, y + 8] : [x - l, y - 8, x, y + 8]);
    }
  });

  const racine = creer("div", "fms-radar fms-visuel");
  if (d.titre) {
    racine.appendChild(creer("div", "fms-radar__titre", d.titre));
  }
  const figure = creer("div", "fms-radar__figure");
  figure.innerHTML = `<svg viewBox="${cadrer(boites)}" role="img" aria-label="${echapper(d.titre || "Radar")}">${svg}</svg>`;
  racine.appendChild(figure);

  if (deux) {
    const [l1, l2] = (d.legende || "Joueur|Comparaison").split("|").map((t) => t.trim());
    const leg = creer("div", "fms-radar__legende");
    leg.appendChild(creer("span", "--a", l1 || "Joueur"));
    leg.appendChild(creer("span", "--b", l2 || "Comparaison"));
    racine.appendChild(leg);
  }

  bloc.classList.add("fms-radar-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_radar) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="radar"]').forEach((b) => {
        normaliser(b);
        rendreRadar(b);
      });
    },
    { id: "fms-radar" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_radar",
      group: "extras",
      icon: "bullseye",
      title: themePrefix("radar.bouton"),
      perform: (e) =>
        e.applySurround('[wrap=radar titre="Général"]\n', "\n[/wrap]", themePrefix("radar.exemple"), {
          multiline: false,
        }),
    });
  });
});
