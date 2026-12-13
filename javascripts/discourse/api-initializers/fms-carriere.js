// Module « carrière » du FMSLife Pack : frise du parcours d'un entraîneur ou
// d'un joueur
//
//   [wrap=carriere nom="Marvin W." role="Entraîneur"]
//   ![portrait](upload://…)
//   Formé au Portugal, passé par trois clubs en dix ans.
//   2041 – 2043 | :braga: SC Braga B #c8102e | Liga Portugal 2 | 76 matchs · 41 V · Montée
//   Premier poste, montée dès la deuxième saison.
//   2043 – 2045 | :braga: SC Braga #c8102e | Liga Portugal | 98 matchs · 55 V · 1 titre
//   2045 – | :vianense: Vianense #a78bfa | Liga Portugal | 210 matchs · 132 V · 6 titres
//   [/wrap]
//
//  - ligne « période | club [#couleur] | contexte | bilan » : une étape
//    (contexte et bilan facultatifs ; le bilan est découpé sur « · » ou « , »)
//  - période ouverte (« 2045 – », « 2045 – aujourd'hui », « en cours ») ou !
//    devant la période : poste actuel, mis en avant
//  - ligne sans « | » après une étape : note de l'étape ; avant la première
//    étape : introduction ; image seule : portrait
//  - pastilles colorées : titres et trophées en or, montée en vert,
//    relégation et limogeage en rouge
//  - attributs : nom, role, titre (« Carrière »)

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

// texte d'un nœud, sans la légende cachée des grandes images publiées
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estPhoto = (n) =>
  (n.nodeName === "IMG" && !n.classList.contains("emoji")) ||
  (n.nodeType === Node.ELEMENT_NODE && !!n.querySelector?.("img:not(.emoji):not(.avatar)"));

// lignes du bloc, chacune découpée en champs sur « | » (nœuds conservés)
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
        photo: c.find(estPhoto) || null,
        texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
      }));
    })
    .filter((c) => c.length > 1 || c[0].texte || c[0].photo);
}

// club : nœuds du champ sans la couleur « #hex » finale (le forum en fait un
// hashtag : <span class="hashtag-raw"> ou lien), et emoji du club à part
const HEX = /\s*#[0-9a-f]{3,8}\s*$/i;

function lireClub(champ) {
  const c = champ.texte.match(/\s*(#[0-9a-f]{3,8})\s*$/i);
  let noeuds = [...champ.noeuds];
  if (c) {
    for (let i = noeuds.length - 1; i >= 0; i--) {
      const n = noeuds[i];
      const t = n.textContent || "";
      if (n.nodeType === Node.TEXT_NODE && !t.trim()) {
        continue;
      }
      if (n.nodeType === Node.TEXT_NODE) {
        n.textContent = t.replace(HEX, "");
      } else if (/^\s*#[0-9a-f]{3,8}\s*$/i.test(t)) {
        noeuds.splice(i, 1);
      }
      break;
    }
  }
  // logo : premier emoji (ou image) avant le nom
  let logo = null;
  for (const n of noeuds) {
    if (n.nodeName === "IMG") {
      logo = n;
      break;
    }
    if ((n.textContent || "").trim()) {
      break;
    }
  }
  if (logo) {
    noeuds = noeuds.filter((n) => n !== logo);
  }
  return { noeuds, logo, couleur: c ? c[1] : "" };
}

// « 2045 – » / « 2045 – aujourd'hui » / « en cours » / « !2045 – 2047 »
function lirePeriode(texte) {
  const force = texte.startsWith("!");
  const t = texte.replace(/^!\s*/, "").trim();
  const ouverte =
    /[–—-]\s*$/.test(t) || /aujourd|en cours|present|présent|now|actuel/i.test(t);
  const annees = t.match(/\d{4}/g) || [];
  const debut = annees[0] || "";
  let fin = annees.length > 1 ? annees.at(-1) : "";
  if (!ouverte && !fin && debut) {
    fin = debut;
  }
  return { debut, fin: ouverte ? "" : fin, actuel: force || ouverte, brut: t };
}

function typePastille(t) {
  const s = t.toLowerCase();
  if (/titre|troph|champion|coupe|vainqueur|sacre/.test(s)) {
    return "--or";
  }
  if (/mont[ée]e|promu|promotion|qualif/.test(s)) {
    return "--vert";
  }
  if (/rel[ée]g|descente|limog|licenci|renvo|viré/.test(s)) {
    return "--rouge";
  }
  return "";
}

export function rendreCarriere(bloc) {
  if (bloc.dataset.fmsCarriere === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);

  let portrait = null;
  const intro = [];
  const etapes = [];
  lignes.forEach((champs) => {
    if (champs.length >= 2) {
      const club = lireClub(champs[1]);
      // 3 champs dont le dernier ressemble à un bilan (« 74 buts · 2 titres »)
      const bilanSeul =
        champs.length === 3 && /[·•]|^\d/.test(champs[2].texte);
      etapes.push({
        periode: lirePeriode(champs[0].texte),
        club,
        contexte: bilanSeul ? [] : champs[2]?.noeuds || [],
        bilan: ((bilanSeul ? champs[2] : champs[3])?.texte || "")
          .split(/\s*[·•,;]\s*/)
          .map((x) => x.trim())
          .filter(Boolean),
        notes: [],
      });
      return;
    }
    const c = champs[0];
    if (!c.texte && c.photo) {
      if (!portrait && !etapes.length) {
        portrait = c.photo.nodeName === "IMG" ? c.photo : c.photo.querySelector("img");
      }
      return;
    }
    if (etapes.length) {
      etapes.at(-1).notes.push(c.noeuds);
    } else {
      intro.push(c.noeuds);
    }
  });

  if (!etapes.length) {
    return;
  }
  bloc.dataset.fmsCarriere = "ok";

  const racine = creer("div", "fms-carriere fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-carriere__tete");
  if (portrait) {
    const ph = creer("div", "fms-carriere__portrait");
    ["width", "height", "style"].forEach((a) => portrait.removeAttribute(a));
    ph.appendChild(portrait);
    tete.appendChild(ph);
  }
  const textes = creer("div", "fms-carriere__textes");
  textes.appendChild(creer("div", "fms-carriere__titre", d.titre || "Carrière"));
  if (d.nom) {
    textes.appendChild(creer("div", "fms-carriere__nom", d.nom));
  }
  if (d.role) {
    textes.appendChild(creer("div", "fms-carriere__role", d.role));
  }
  tete.appendChild(textes);

  // résumé : nombre de clubs et années couvertes
  const clubs = new Set(
    etapes.map((e) =>
      e.club.noeuds
        .map(texteDe)
        .join("")
        .replace(/\(.*?\)/g, "")
        .trim()
        .toLowerCase()
    )
  );
  const debuts = etapes.map((e) => Number(e.periode.debut)).filter(Boolean);
  const fins = etapes.map((e) => Number(e.periode.fin || e.periode.debut)).filter(Boolean);
  const actuel = etapes.some((e) => e.periode.actuel);
  const resume = creer("div", "fms-carriere__resume");
  const bloc1 = creer("div");
  bloc1.appendChild(creer("b", "", String(clubs.size)));
  bloc1.appendChild(creer("span", "", clubs.size > 1 ? "clubs" : "club"));
  resume.appendChild(bloc1);
  if (debuts.length) {
    const premier = Math.min(...debuts);
    const dernier = Math.max(...fins);
    const bloc2 = creer("div");
    bloc2.appendChild(creer("b", "", actuel ? `${premier} –` : `${premier} – ${dernier}`));
    bloc2.appendChild(creer("span", "", actuel ? "en activité" : "carrière"));
    resume.appendChild(bloc2);
  }
  tete.appendChild(resume);
  racine.appendChild(tete);

  if (intro.length) {
    const c = creer("div", "fms-carriere__intro");
    intro.forEach((noeuds, i) => {
      if (i) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((n) => c.appendChild(n));
    });
    racine.appendChild(c);
  }

  // --- frise
  const frise = creer("ol", "fms-carriere__frise");
  etapes.forEach((e) => {
    const li = creer("li", "fms-carriere__etape");
    if (e.periode.actuel) {
      li.classList.add("--actuel");
    }
    if (e.club.couleur) {
      li.style.setProperty("--cr-club", e.club.couleur);
    }

    const per = creer("div", "fms-carriere__periode");
    if (e.periode.debut) {
      per.appendChild(creer("b", "", e.periode.debut));
      if (e.periode.actuel) {
        per.appendChild(creer("span", "fms-carriere__enposte", "En poste"));
      } else if (e.periode.fin && e.periode.fin !== e.periode.debut) {
        per.appendChild(creer("span", "", e.periode.fin));
      }
    } else {
      per.appendChild(creer("b", "", e.periode.brut));
    }
    li.appendChild(per);

    li.appendChild(creer("div", "fms-carriere__point"));

    const carte = creer("div", "fms-carriere__carte");
    const club = creer("div", "fms-carriere__club");
    if (e.club.logo) {
      const logo = creer("span", "fms-carriere__logo");
      ["width", "height", "style"].forEach((a) => e.club.logo.removeAttribute(a));
      logo.appendChild(e.club.logo);
      club.appendChild(logo);
    }
    const nom = creer("span", "fms-carriere__club-nom");
    e.club.noeuds.forEach((n) => nom.appendChild(n));
    club.appendChild(nom);
    carte.appendChild(club);
    if (e.contexte.length) {
      const ctx = creer("div", "fms-carriere__contexte");
      e.contexte.forEach((n) => ctx.appendChild(n));
      carte.appendChild(ctx);
    }
    if (e.bilan.length) {
      const b = creer("div", "fms-carriere__bilan");
      e.bilan.forEach((x) => b.appendChild(creer("span", typePastille(x), x)));
      carte.appendChild(b);
    }
    e.notes.forEach((noeuds) => {
      const n = creer("div", "fms-carriere__note");
      noeuds.forEach((x) => n.appendChild(x));
      carte.appendChild(n);
    });
    li.appendChild(carte);
    frise.appendChild(li);
  });
  racine.appendChild(frise);

  bloc.classList.add("fms-carriere-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_carriere) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="carriere"]').forEach((b) => {
        normaliser(b);
        rendreCarriere(b);
      });
    },
    { id: "fms-carriere" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_carriere",
    icon: "route",
    title: themePrefix("carriere.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=carriere nom="" role="Entraîneur"]\n',
        "\n[/wrap]",
        themePrefix("carriere.exemple"),
        { multiline: false }
      ),
  });
});
