// Module « pizza » du FMSLife Pack : pizza chart façon skin Electric Panther
//
//   [wrap=pizza titre="Pizza chart" note="Niveau estimé dans le poste"]
//   !Déc/90 | 0,34 | 95 | 0,00 | 0,04 | 0,31
//   PCI/90 | 1,19 | 92
//   Drb/90 | 2,88 | 97
//   Int/90 | 2,88 | 50
//   PdA-Dlj/90 | 0,17 | 91
//   % pas. | 82,75 | 45
//   % Ce | 6,06 | 10
//   Passes pr./90 | 7,29 | 80
//   [/wrap]
//
// Une ligne par tranche : libellé | valeur | percentile (0-100) [| min | moy | max].
//  - le percentile donne la longueur de la tranche et sa couleur :
//    90+ bleu, 65-89 vert, 35-64 orange, < 35 rouge ;
//  - sans percentile mais avec min, moy et max : calculé à partir d'eux ;
//  - « ! » devant le libellé : tranche mise en avant (et affichée dans l'encart).
// Survol ou clic d'une tranche : ses chiffres dans l'encart du haut.
// Se place aussi dans une fiche joueur ([wrap=joueur] … [wrap=pizza]…[/wrap] …).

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
  const v = parseFloat((t || "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(v) ? v : null;
};

function bande(p) {
  return p >= 90 ? "bleu" : p >= 65 ? "vert" : p >= 35 ? "orange" : "rouge";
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
const rad = (deg) => (deg * Math.PI) / 180;
const pt = (r, deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))].map((x) => x.toFixed(2));

function secteur(r0, r1, a0, a1) {
  const grand = a1 - a0 > 180 ? 1 : 0;
  const [x1, y1] = pt(r1, a0);
  const [x2, y2] = pt(r1, a1);
  if (r0 <= 0) {
    return `M0,0 L${x1},${y1} A${r1},${r1} 0 ${grand} 1 ${x2},${y2} Z`;
  }
  const [x3, y3] = pt(r0, a1);
  const [x4, y4] = pt(r0, a0);
  return `M${x4},${y4} L${x1},${y1} A${r1},${r1} 0 ${grand} 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 ${grand} 0 ${x4},${y4} Z`;
}

export function rendrePizza(bloc) {
  if (bloc.dataset.fmsPizza === "ok") {
    return;
  }
  const d = bloc.dataset;
  const tranches = lireLignes(bloc)
    .filter((c) => c.length >= 2)
    .map((c) => {
      const vedette = /^!/.test(c[0]);
      const min = nombre(c[3]);
      const moy = nombre(c[4]);
      const max = nombre(c[5]);
      const v = nombre(c[1]);
      let p = nombre(c[2]);
      if (p === null && v !== null && min !== null && max !== null && max > min) {
        p = ((v - min) / (max - min)) * 100;
      }
      return {
        nom: c[0].replace(/^!\s*/, ""),
        valeur: c[1] || "",
        p: Math.max(0, Math.min(100, p ?? 0)),
        min: c[3] || "",
        moy: c[4] || "",
        max: c[5] || "",
        aStats: min !== null || moy !== null || max !== null,
        vedette,
      };
    });
  if (tranches.length < 3) {
    return;
  }
  bloc.dataset.fmsPizza = "ok";

  const n = tranches.length;
  const pas = 360 / n;
  const ecart = Math.min(2.2, pas * 0.08);

  let svg = "";
  // fond : secteurs sombres séparés, anneaux
  tranches.forEach((t, i) => {
    const centre = -90 + i * pas;
    svg += `<path class="fms-pizza__case" d="${secteur(0, R, centre - pas / 2 + ecart, centre + pas / 2 - ecart)}"/>`;
  });
  svg += `<circle class="fms-pizza__anneau --clair" r="${R * 0.5}"/>`;
  svg += `<circle class="fms-pizza__anneau" r="${R * 0.25}"/>`;
  svg += `<circle class="fms-pizza__anneau --bord" r="${R}"/>`;
  [
    [35, "orange"],
    [65, "vert"],
    [90, "bleu"],
  ].forEach(([k, c]) => {
    svg += `<circle class="fms-pizza__seuil --${c}" r="${R * (k / 100)}"/>`;
  });

  // tranches
  tranches.forEach((t, i) => {
    const centre = -90 + i * pas;
    const r = Math.max(R * 0.06, R * (t.p / 100));
    svg += `<path class="fms-pizza__tranche --${bande(t.p)}${t.vedette ? " --vedette" : ""}" data-i="${i}" d="${secteur(0, r, centre - pas / 2 + ecart, centre + pas / 2 - ecart)}"/>`;
  });

  // valeurs en pastilles, libellés autour
  const boites = [[-R, -R, R, R]];
  tranches.forEach((t, i) => {
    const centre = -90 + i * pas;
    const [vx, vy] = pt(R * 0.78, centre);
    const largeur = Math.max(26, String(t.valeur).length * 7 + 12);
    svg += `<g class="fms-pizza__pastille" data-i="${i}"><rect x="${(vx - largeur / 2).toFixed(1)}" y="${(vy - 9).toFixed(1)}" width="${largeur}" height="18" rx="4"/><text x="${vx}" y="${vy}" text-anchor="middle" dominant-baseline="central">${echapper(t.valeur)}</text></g>`;
    const c = Math.cos(rad(centre));
    const s = Math.sin(rad(centre));
    const [lx, ly] = pt(R + 16, centre);
    const ancre = Math.abs(c) < 0.25 ? "middle" : c > 0 ? "start" : "end";
    const decale = Math.abs(c) < 0.25 ? (s < 0 ? -4 : 6) : 0;
    svg += `<text class="fms-pizza__nom" x="${lx}" y="${(Number(ly) + decale).toFixed(1)}" text-anchor="${ancre}" dominant-baseline="middle">${echapper(t.nom)}</text>`;
    const l = largeurTexte(t.nom, 11);
    const x = Number(lx);
    const y = Number(ly) + decale;
    const x0 = ancre === "middle" ? x - l / 2 : ancre === "start" ? x : x - l;
    boites.push([x0, y - 8, x0 + l, y + 8]);
  });

  const racine = creer("div", "fms-pizza fms-visuel");
  racine.appendChild(creer("div", "fms-pizza__titre", d.titre || "Pizza chart"));

  // encart : la tranche survolée (ou la tranche vedette, ou la première)
  const encart = creer("div", "fms-pizza__encart");
  const remplir = (t) => {
    encart.textContent = "";
    encart.appendChild(creer("div", "fms-pizza__encart-titre", t.nom));
    const ligne = creer("div", "fms-pizza__encart-chiffres");
    const ajout = (lib, val) => {
      if (val === "" || val === null || val === undefined) {
        return;
      }
      const s = creer("span", "");
      s.appendChild(creer("span", "fms-pizza__lib", lib));
      s.appendChild(creer("b", "", String(val)));
      ligne.appendChild(s);
    };
    ajout("Joueur", t.valeur);
    if (t.aStats) {
      ajout("Min", t.min);
      ajout("Moy.", t.moy);
      ajout("Max", t.max);
    }
    ajout("Centile", Math.round(t.p));
    encart.appendChild(ligne);
  };
  const depart = tranches.find((t) => t.vedette) || tranches[0];
  remplir(depart);
  racine.appendChild(encart);

  const figure = creer("div", "fms-pizza__figure");
  figure.innerHTML = `<svg viewBox="${cadrer(boites)}" role="img" aria-label="${echapper(d.titre || "Pizza chart")}">${svg}</svg>`;
  figure.addEventListener("pointerover", (e) => {
    const cible = e.target.closest("[data-i]");
    if (cible) {
      remplir(tranches[Number(cible.dataset.i)]);
      figure.querySelectorAll(".--actif").forEach((x) => x.classList.remove("--actif"));
      figure
        .querySelectorAll(`.fms-pizza__tranche[data-i="${cible.dataset.i}"]`)
        .forEach((x) => x.classList.add("--actif"));
    }
  });
  figure.addEventListener("pointerleave", () => {
    remplir(depart);
    figure.querySelectorAll(".--actif").forEach((x) => x.classList.remove("--actif"));
  });
  racine.appendChild(figure);

  const legende = creer("div", "fms-pizza__legende");
  [
    ["bleu", "90+"],
    ["vert", "65-89"],
    ["orange", "35-64"],
    ["rouge", "<35"],
  ].forEach(([c, t]) => legende.appendChild(creer("span", `--${c}`, t)));
  racine.appendChild(legende);
  if (d.note) {
    racine.appendChild(creer("div", "fms-pizza__note", d.note));
  }

  bloc.classList.add("fms-pizza-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_pizza) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="pizza"]').forEach((b) => {
        normaliser(b);
        rendrePizza(b);
      });
    },
    { id: "fms-pizza" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_pizza",
      group: "extras",
      icon: "chart-pie",
      title: themePrefix("pizza.bouton"),
      perform: (e) =>
        e.applySurround('[wrap=pizza titre="Pizza chart"]\n', "\n[/wrap]", themePrefix("pizza.exemple"), {
          multiline: false,
        }),
    });
  });
});
