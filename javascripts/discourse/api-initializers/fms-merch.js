// Module « merch » du FMSLife Pack : les maillots les plus vendus, saison par saison
//
//   [wrap=merch club="Vianense" couleur="#1e3fd0"]
//   2050/51
//   Afonso Moreira | 98 | 12 450 | Afonso
//   Rui Fernandes | 10 | 9 800
//   Javi Corral | 7 | 7 150 | ![](upload://…)
//   2051/52 | #ffffff | #1e3fd0
//   …
//   [/wrap]
//
//  - ligne de saison : « saison | [#couleur du maillot] | [#couleur du
//    flocage] » (sinon les attributs couleur / texte)
//  - ligne de joueur : « joueur | numéro | ventes | [nom au dos] | [image] ».
//    Classement par ventes ; le dos est généré façon gabarit de flocage
//    (police La Liga 23 - 24), ou ton dos de maillot maison si une image est
//    jointe à la ligne
//  - « Total | nombre » : total des ventes de la saison (sinon la somme)
//  - nombres : « 12 450 », « 12.450 », « 12450 », « 12,4k »
//  - attributs : club, couleur, texte, titre (« Top ventes maillots »),
//    ordre="recent", max (5 par défaut)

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

// Lignes du bloc ; une image publiée sort de son paragraphe : un texte qui
// finit par « | » reste relié à l'image qui le suit
function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const couper = () => {
    lignes.push(courante);
    courante = [];
  };
  const attendImage = () => {
    const utiles = courante.filter((n) => estPhoto(n) || (n.textContent || "").trim());
    const der = utiles.at(-1);
    return !!der && !estPhoto(der) && der.textContent.trim().endsWith("|");
  };
  bloc.childNodes.forEach((enfant) => {
    if (estPhoto(enfant) && enfant.nodeName !== "P") {
      courante.push(enfant);
      return;
    }
    if (!["P", "UL", "OL"].includes(enfant.nodeName)) {
      return;
    }
    if (courante.length && !attendImage()) {
      couper();
    }
    const noeuds =
      enfant.nodeName === "P"
        ? [...enfant.childNodes]
        : [...enfant.children].flatMap((li) => [...li.childNodes, document.createElement("br")]);
    noeuds.forEach((n) => (n.nodeName === "BR" ? couper() : courante.push(n)));
    if (!attendImage()) {
      couper();
    }
  });
  couper();
  return lignes.map((noeuds) => {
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
      const autres = c.filter((n) => !estPhoto(n));
      return {
        photos: c.filter(estPhoto),
        noeuds: autres,
        texte: autres
          .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
          .join("")
          .replace(/\s+/g, " ")
          .trim(),
      };
    });
  });
}

function nombre(t) {
  const s = (t || "").replace(/[\s  ]/g, "").toLowerCase();
  let m = s.match(/^(\d+(?:[.,]\d+)?)k$/);
  if (m) {
    return Math.round(parseFloat(m[1].replace(",", ".")) * 1000);
  }
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(s)) {
    return Number(s.replace(/[.,]/g, ""));
  }
  return /^\d+$/.test(s) ? Number(s) : NaN;
}
const fr = (n) => Math.round(n).toLocaleString("fr-FR").replace(/ /g, " ");

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const hex = (t) => {
  const m = (t || "").trim().match(HEX);
  if (!m) {
    return null;
  }
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return `#${h.toLowerCase()}`;
};
const lum = (h) => {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const SAISON = /^(\d{4}\s*[/-]\s*\d{2,4}|\d{4})$/;
const TOTAL = /^total/i;

// dos de maillot façon gabarit de flocage
function dos(nom, numero) {
  const f = creer("div", "fms-mc__flocage");
  f.setAttribute("role", "img");
  f.setAttribute("aria-label", `${nom} ${numero}`.trim());
  if (nom) {
    const n = creer("span", "fms-mc__nom", nom.toUpperCase());
    n.style.setProperty("--l", Math.max(nom.length, 5));
    f.appendChild(n);
  }
  if (numero) {
    const n = creer("span", "fms-mc__numero", numero);
    n.style.setProperty("--c", Math.max(numero.length, 2));
    f.appendChild(n);
  }
  return f;
}

function imageDos(p) {
  const img = p.nodeName === "IMG" ? p : p.querySelector("img:not(.emoji):not(.avatar)");
  const lien = p.nodeName === "IMG" ? null : p.querySelector("a.lightbox");
  ["width", "height", "style", "srcset"].forEach((a) => img?.removeAttribute(a));
  p.querySelector?.(".meta")?.remove();
  return lien || img;
}

export function rendreMerch(bloc) {
  if (bloc.dataset.fmsMerch === "ok") {
    return;
  }
  const d = bloc.dataset;
  const max = Number(d.max) || 5;
  const saisons = [];
  let saison = null;
  const nouvelle = (nom, c1, c2) => {
    saison = { nom, c1, c2, joueurs: [], total: NaN };
    saisons.push(saison);
  };

  lireLignes(bloc).forEach((champs) => {
    const c = champs.filter((x) => x.texte || x.photos.length);
    if (!c.length) {
      return;
    }
    if (!c[0].photos.length && SAISON.test(c[0].texte)) {
      nouvelle(c[0].texte, hex(c[1]?.texte), hex(c[2]?.texte));
      return;
    }
    if (!saison) {
      nouvelle("", null, null);
    }
    if (TOTAL.test(c[0].texte) && c[1] && !Number.isNaN(nombre(c[1].texte))) {
      saison.total = nombre(c[1].texte);
      return;
    }
    // joueur | numéro | ventes | [nom au dos] | [image]
    const ventes = c[2] ? nombre(c[2].texte) : NaN;
    if (c.length < 3 || Number.isNaN(ventes)) {
      return;
    }
    const photo = c.flatMap((x) => x.photos)[0];
    const nomDos = c[3]?.texte || c[0].texte.split(/\s+/).slice(1).join(" ") || c[0].texte;
    saison.joueurs.push({
      joueur: c[0].texte,
      numero: c[1].texte.replace(/^#/, ""),
      ventes,
      nomDos,
      photo: photo ? imageDos(photo) : null,
    });
  });

  const pleines = saisons.filter((s) => s.joueurs.length);
  if (!pleines.length) {
    return;
  }
  bloc.dataset.fmsMerch = "ok";
  if (d.ordre === "recent") {
    pleines.reverse();
  }

  const racine = creer("div", "fms-mc fms-visuel");
  const tete = creer("div", "fms-mc__tete");
  tete.appendChild(creer("span", "fms-mc__surtitre", d.titre || "Top ventes maillots"));
  tete.appendChild(creer("span", "fms-mc__club", d.club || ""));
  racine.appendChild(tete);

  pleines.forEach((s) => {
    const c1 = s.c1 || hex(d.couleur) || "#1e3fd0";
    const c2 = s.c2 || hex(d.texte) || (lum(c1) > 0.45 ? "#111111" : "#ffffff");
    const tri = [...s.joueurs].sort((a, b) => b.ventes - a.ventes).slice(0, max);
    const somme = s.joueurs.reduce((a, j) => a + j.ventes, 0);
    const total = Number.isNaN(s.total) ? somme : s.total;

    const sec = creer("section", "fms-mc__saison");
    sec.style.setProperty("--mc1", c1);
    sec.style.setProperty("--mc2", c2);
    const h = creer("div", "fms-mc__entete");
    if (s.nom) {
      h.appendChild(creer("b", "", s.nom));
    }
    const resume = creer("span", "fms-mc__total");
    resume.appendChild(creer("strong", "", fr(total)));
    resume.appendChild(document.createTextNode(" maillots vendus"));
    h.appendChild(resume);
    sec.appendChild(h);

    const grille = creer("ol", `fms-mc__grille --n${tri.length}`);
    tri.forEach((j, i) => {
      const li = creer("li", `fms-mc__carte --rang${i + 1}`);
      const v = creer("div", "fms-mc__visuel");
      v.appendChild(j.photo || dos(j.nomDos, j.numero));
      v.appendChild(creer("span", "fms-mc__rang", String(i + 1)));
      li.appendChild(v);
      li.appendChild(creer("b", "fms-mc__joueur", j.joueur));
      const ventes = creer("span", "fms-mc__ventes");
      ventes.appendChild(creer("strong", "", fr(j.ventes)));
      if (total > 0) {
        ventes.appendChild(creer("small", "", ` · ${Math.round((j.ventes / total) * 100)} %`));
      }
      li.appendChild(ventes);
      const barre = creer("span", "fms-mc__barre");
      const r = creer("i");
      r.style.width = `${(j.ventes / tri[0].ventes) * 100}%`;
      barre.appendChild(r);
      li.appendChild(barre);
      grille.appendChild(li);
    });
    sec.appendChild(grille);
    racine.appendChild(sec);
  });

  bloc.classList.add("fms-mc-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_merch) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="merch"]').forEach((b) => {
        normaliser(b);
        rendreMerch(b);
      });
    },
    { id: "fms-merch" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_merch",
    icon: "bag-shopping",
    title: themePrefix("merch.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=merch club="" couleur=""]\n',
        "\n[/wrap]",
        themePrefix("merch.exemple"),
        { multiline: false }
      ),
  });
});
