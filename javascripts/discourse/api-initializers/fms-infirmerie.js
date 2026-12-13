// Module « infirmerie » du FMSLife Pack : bulletin médical d'un effectif
//
//   [wrap=infirmerie club="Vianense" date="12 mars 2051"]
//   :portugal: Rui Pereira (BU) | Rupture des ligaments croisés du genou droit | 7 mois
//   Diogo Costa (G) | Entorse de la cheville gauche | 2/3 semaines
//   João Silva (MC) | Élongation à l'ischio | 10 jours | incertain pour samedi
//   Tiago Mendes (DC) | Suspension | 2 matchs
//   [/wrap]
//
//  - ligne « joueur (poste) | blessure | durée [| note] » ; l'emoji ou
//    l'image avant le nom est gardé, le poste entre parenthèses devient
//    une pastille
//  - la zone touchée (genou, cheville, ischio, épaule…) et le côté
//    (gauche / droit) placent un point sur la silhouette
//  - durée : « 10 jours », « 3 semaines », « 4 à 6 semaines », « 7 mois » ;
//    gravité : légère (≤ 1 semaine), moyenne (≤ 4 semaines), longue durée ;
//    « 2/3 semaines » ajoute une barre de rétablissement
//  - « suspendu », « suspension », « carton » : suspension (carton rouge) ;
//    « incertain », « doute » : incertain ; « reprise » : en reprise
//  - ligne sans « | » : section
//  - attributs : club, date, titre (« Infirmerie »)

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { normaliser } from "../lib/fms-normaliser";

const SVG = "http://www.w3.org/2000/svg";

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
      return champs.map((c) => ({
        noeuds: c,
        texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
      }));
    })
    .filter((c) => c.length > 1 || c[0].texte);
}

// zones du corps, vues de face (le côté droit du joueur est à gauche)
const ZONES = [
  [/t[êe]te|commotion|cr[âa]ne|visage|nez|m[âa]choire|pommette|arcade/, 30, 9, true],
  [/\bcou\b|nuque|cervical/, 30, 18, true],
  [/[ée]paule|clavicule/, 19, 23],
  [/coude/, 13, 42],
  [/poignet|\bmain|doigt|pouce/, 10, 53],
  [/\bbras|biceps|triceps|hum[ée]rus/, 15, 33],
  [/c[ôo]te|thorax|pectoral|sternum/, 24, 32],
  [/\bdos\b|lombaire|vert[èe]bre|dorsal/, 30, 40, true],
  [/abdo|abdominal/, 30, 47, true],
  [/hanche|bassin/, 23, 58],
  [/adducteur|\baine|pubalgie|pubis/, 27, 63],
  [/ischio|cuisse|quadriceps|f[ée]mur/, 25, 72],
  [/genou|crois[ée]|m[ée]nisque|rotule|lca\b/, 24, 85],
  [/mollet|tibia|p[ée]ron[ée]|fibula|jambe/, 24, 96],
  [/cheville|achille|mall[ée]ole/, 24, 106],
  [/\bpied|orteil|m[ée]tatarse|talon|plantaire/, 23, 112],
];

function zone(texte) {
  const t = texte.toLowerCase();
  for (const [re, x, y, centre] of ZONES) {
    if (re.test(t)) {
      const gauche = /gauche/.test(t) && !centre;
      return { x: gauche ? 60 - x : x, y };
    }
  }
  return null;
}

function silhouette(point, classe) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 60 120");
  svg.setAttribute("class", "fms-infirmerie__corps");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<g class="fms-infirmerie__silhouette">' +
    '<circle cx="30" cy="9" r="7"/>' +
    '<path d="M18 21 Q30 17 42 21 L40 58 Q30 61 20 58 Z"/>' +
    '<path d="M19 22 L14 40 L10 54" fill="none" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M41 22 L46 40 L50 54" fill="none" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M25 57 L24 85 L24 112" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M35 57 L36 85 L36 112" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</g>";
  if (point) {
    const halo = document.createElementNS(SVG, "circle");
    halo.setAttribute("cx", point.x);
    halo.setAttribute("cy", point.y);
    halo.setAttribute("r", "8");
    halo.setAttribute("class", `fms-infirmerie__halo ${classe}`);
    svg.appendChild(halo);
    const c = document.createElementNS(SVG, "circle");
    c.setAttribute("cx", point.x);
    c.setAttribute("cy", point.y);
    c.setAttribute("r", "4");
    c.setAttribute("class", `fms-infirmerie__point ${classe}`);
    svg.appendChild(c);
  }
  return svg;
}

// « 10 jours » → 10 ; « 3 semaines » → 21 ; « 4 à 6 semaines » → 42 ;
// « 7 mois » → 210 ; « 2/3 semaines » → {passe: 14, total: 21}
const UNITES = [
  [/^j|^day|^d$/, 1],
  [/^sem|^week|^w$|^sm/, 7],
  [/^mois|^month/, 30],
  [/^an|^year/, 365],
];

function duree(texte) {
  const t = (texte || "").toLowerCase().replace(",", ".");
  const m = t.match(/(\d+(?:\.\d+)?)(?:\s*(?:[-–à\/]|a|to)\s*(\d+(?:\.\d+)?))?\s*([a-zé]+)/);
  if (!m) {
    return null;
  }
  const u = UNITES.find(([re]) => re.test(m[3]));
  if (!u) {
    return null;
  }
  const a = parseFloat(m[1]) * u[1];
  const b = m[2] ? parseFloat(m[2]) * u[1] : null;
  if (b !== null && /\//.test(t.slice(m.index, m.index + m[0].length))) {
    return { jours: b, passe: a };
  }
  return { jours: b ?? a, passe: null };
}

function libelleJours(j) {
  if (j >= 60) {
    const m = Math.round(j / 30);
    return `${m} mois`;
  }
  if (j >= 14) {
    const s = Math.round(j / 7);
    return `${s} semaine${s > 1 ? "s" : ""}`;
  }
  const r = Math.round(j);
  return `${r} jour${r > 1 ? "s" : ""}`;
}

function statut(texte) {
  const t = texte.toLowerCase();
  if (/suspen|carton|exclu/.test(t)) {
    return "suspendu";
  }
  if (/incertain|doute|douteux|incertitude|forfait probable|\?$/.test(t)) {
    return "incertain";
  }
  if (/reprise|retour .*entra[iî]nement|r[ée][ée]ducation termin|apte/.test(t)) {
    return "reprise";
  }
  return "";
}

const GRAVITES = {
  legere: "Légère",
  moyenne: "Moyenne",
  longue: "Longue durée",
};

export function rendreInfirmerie(bloc) {
  if (bloc.dataset.fmsInfirmerie === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  if (!lignes.some((c) => c.length >= 2)) {
    return;
  }
  bloc.dataset.fmsInfirmerie = "ok";

  const racine = creer("div", "fms-infirmerie fms-visuel");
  const tete = creer("div", "fms-infirmerie__tete");
  const croix = creer("div", "fms-infirmerie__croix");
  croix.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/></svg>';
  tete.appendChild(croix);
  const textes = creer("div", "fms-infirmerie__textes");
  textes.appendChild(creer("div", "fms-infirmerie__titre", d.titre || "Infirmerie"));
  const sous = [d.club, d.date].filter(Boolean).join(" · ");
  if (sous) {
    textes.appendChild(creer("div", "fms-infirmerie__sous", sous));
  }
  tete.appendChild(textes);
  const compte = creer("div", "fms-infirmerie__compte");
  tete.appendChild(compte);
  racine.appendChild(tete);

  const resume = creer("div", "fms-infirmerie__resume");
  racine.appendChild(resume);

  const liste = creer("div", "fms-infirmerie__liste");
  const comptes = { longue: 0, moyenne: 0, legere: 0, suspendu: 0, incertain: 0 };
  let absents = 0;

  lignes.forEach((champs) => {
    if (champs.length === 1) {
      const s = creer("div", "fms-infirmerie__section");
      champs[0].noeuds.forEach((n) => s.appendChild(n));
      liste.appendChild(s);
      return;
    }
    const [cJoueur, cBlessure, cDuree, cNote] = champs;
    const tout = `${cBlessure?.texte || ""} ${cDuree?.texte || ""} ${cNote?.texte || ""}`;
    const st = statut(tout);
    const du = duree(cDuree?.texte);
    let gravite = "";
    if (st !== "suspendu" && du) {
      const reste = du.jours - (du.passe || 0);
      gravite = reste <= 7 ? "legere" : reste <= 28 ? "moyenne" : "longue";
    }

    const carte = creer("div", "fms-infirmerie__joueur");
    if (gravite) {
      carte.classList.add(`--${gravite}`);
    }
    if (st) {
      carte.classList.add(`--${st}`);
    }
    if (st === "suspendu") {
      comptes.suspendu++;
    } else if (st === "incertain") {
      comptes.incertain++;
    } else if (gravite) {
      comptes[gravite]++;
    }
    if (st !== "incertain" && st !== "reprise") {
      absents++;
    }

    // silhouette ou carton
    if (st === "suspendu") {
      carte.appendChild(creer("div", "fms-infirmerie__carton"));
    } else {
      carte.appendChild(silhouette(zone(cBlessure?.texte || ""), gravite ? `--${gravite}` : ""));
    }

    // joueur et blessure
    const info = creer("div", "fms-infirmerie__info");
    const nom = creer("div", "fms-infirmerie__nom");
    let poste = "";
    const noeuds = [...cJoueur.noeuds];
    for (let i = noeuds.length - 1; i >= 0; i--) {
      const n = noeuds[i];
      if (n.nodeType !== Node.TEXT_NODE) {
        break;
      }
      const m = n.textContent.match(/\s*\(([^)]{1,12})\)\s*$/);
      if (m) {
        poste = m[1].trim();
        n.textContent = n.textContent.slice(0, m.index);
        break;
      }
      if (n.textContent.trim()) {
        break;
      }
    }
    const span = creer("span", "fms-infirmerie__nom-texte");
    noeuds.forEach((n) => span.appendChild(n));
    nom.appendChild(span);
    if (poste) {
      nom.appendChild(creer("span", "fms-infirmerie__poste", poste));
    }
    info.appendChild(nom);
    if (cBlessure?.noeuds.length) {
      const b = creer("div", "fms-infirmerie__blessure");
      cBlessure.noeuds.forEach((n) => b.appendChild(n));
      info.appendChild(b);
    }
    const tags = creer("div", "fms-infirmerie__tags");
    if (st === "suspendu") {
      tags.appendChild(creer("span", "--suspendu", "Suspendu"));
    } else if (gravite) {
      tags.appendChild(creer("span", `--${gravite}`, GRAVITES[gravite]));
    }
    if (st === "incertain") {
      tags.appendChild(creer("span", "--incertain", "Incertain"));
    } else if (st === "reprise") {
      tags.appendChild(creer("span", "--reprise", "En reprise"));
    }
    if (cNote?.texte) {
      const n = creer("span", "fms-infirmerie__note");
      cNote.noeuds.forEach((x) => n.appendChild(x));
      tags.appendChild(n);
    }
    info.appendChild(tags);
    carte.appendChild(info);

    // durée
    const dur = creer("div", "fms-infirmerie__duree");
    if (du && du.passe !== null) {
      const reste = Math.max(0, du.jours - du.passe);
      dur.appendChild(creer("b", "", reste ? libelleJours(reste) : "Retour"));
      dur.appendChild(creer("span", "", reste ? `restant sur ${libelleJours(du.jours)}` : "imminent"));
      const piste = creer("span", "fms-infirmerie__progres");
      const barre = creer("span");
      barre.style.width = `${Math.min(100, (du.passe / du.jours) * 100)}%`;
      piste.appendChild(barre);
      dur.appendChild(piste);
    } else if (cDuree?.texte) {
      dur.appendChild(creer("b", "", cDuree.texte));
      dur.appendChild(creer("span", "", st === "suspendu" ? "de suspension" : "d'absence"));
    }
    carte.appendChild(dur);
    liste.appendChild(carte);
  });
  racine.appendChild(liste);

  // compteur d'absents et répartition
  const b = creer("b", "", String(absents));
  compte.appendChild(b);
  compte.appendChild(creer("span", "", absents > 1 ? "absents" : "absent"));
  [
    ["longue", "longue durée"],
    ["moyenne", "moyenne"],
    ["legere", "légère"],
    ["incertain", "incertain"],
    ["suspendu", "suspendu"],
  ].forEach(([cle, mot]) => {
    if (comptes[cle]) {
      const p = creer("span", `fms-infirmerie__pastille --${cle}`);
      p.appendChild(creer("b", "", String(comptes[cle])));
      p.appendChild(
        document.createTextNode(` ${comptes[cle] > 1 && cle !== "moyenne" && cle !== "longue" ? `${mot}s` : mot}`)
      );
      resume.appendChild(p);
    }
  });
  if (!resume.childNodes.length) {
    resume.remove();
  }

  bloc.classList.add("fms-infirmerie-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_infirmerie) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="infirmerie"]').forEach((b) => {
        normaliser(b);
        rendreInfirmerie(b);
      });
    },
    { id: "fms-infirmerie" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_infirmerie",
    icon: "kit-medical",
    title: themePrefix("infirmerie.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=infirmerie club="" date=""]\n',
        "\n[/wrap]",
        themePrefix("infirmerie.exemple"),
        { multiline: false }
      ),
  });
});
