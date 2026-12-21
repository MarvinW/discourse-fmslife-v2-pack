// Module « maillots » du FMSLife Pack : galerie des maillots du club, saison par saison
//
//   [wrap=maillots club="Vianense"]
//   :vianense:
//   2050/51 | Puma | Câmara Municipal
//   Domicile | ![](upload://…)
//   Extérieur | ![](upload://…)
//   2051/52 | Kappa | Betano
//   Domicile | #00965e | #ffffff | rayures
//   Extérieur | #111111 | #00965e | uni | Nike | Spotify
//   [/wrap]
//
//  - ligne de saison : « saison | [équipementier] | [sponsor] », valables pour
//    tous les maillots de la saison. Texte (préréglages pour les marques et
//    sponsors courants) ou emoji / image (ton propre logo)
//  - ligne de maillot : « nom | image » (ou une image seule : son texte
//    alternatif sert de nom), ou « nom | #couleur | [#couleur 2] | [motif]
//    | [équipementier] | [sponsor] » pour un maillot plat généré.
//    Motifs : uni, rayures, bandes, moitie, diagonale, manches, cerceau,
//    centre (bande verticale centrale)
//  - sponsor sur deux lignes : « Emirates / Fly Better »
//  - un emoji seul sur une ligne : blason du club (avant la première saison :
//    pour toutes ; sinon pour cette saison). Sans blason : écusson aux
//    initiales du club
//  - une ligne de texte seule après un maillot : note sous ce maillot
//  - attributs : club, titre (« Maillots »), ordre="recent" (dernière saison
//    en premier)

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

// Lignes du bloc. Le navigateur sort une image publiée (div.lightbox-wrapper)
// de son paragraphe : un texte qui finit par « | » reste relié à l'image qui
// le suit.
function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const couper = () => {
    lignes.push(courante);
    courante = [];
  };
  // le dernier élément utile de la ligne est un texte terminé par « | »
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
    const noeuds = enfant.nodeName === "P" ? [...enfant.childNodes] : [...enfant.children].flatMap((li) => [...li.childNodes, document.createElement("br")]);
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
        noeuds: autres,
        photos: c.filter(estPhoto),
        texte: autres
          .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
          .join("")
          .replace(/\s+/g, " ")
          .trim(),
      };
    });
  });
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const hex = (t) => {
  const m = (t || "").trim().match(HEX);
  if (!m) {
    return null;
  }
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return `#${h.toLowerCase()}`;
};
const SAISON = /^(\d{4}\s*[/-]\s*\d{2,4}|\d{4})$/;
const MOTIFS = ["uni", "rayures", "bandes", "moitie", "diagonale", "manches", "cerceau", "centre"];
// décors superposés au motif (chacun peut prendre ses couleurs : « chevron #fff #1b2a4a »)
const DECORS = { chevron: "chevron", cotes: "cotes", panneaux: "cotes", vitrail: "vitrail", vitraux: "vitrail", eclats: "eclats", taches: "eclats", degrade: "degrade", epaules: "epaules", liseres: "liseres" };
// cols
const COLS = { polo: "polo", v: "v", "col-v": "v", rond: "rond", "col-rond": "rond", montant: "montant" };

// champ « design » : motif, décors, col, chacun suivi de ses couleurs
function lireDesign(t) {
  const d = { motif: null, decors: [], col: null, colCouleur: null };
  let courant = null;
  (t || "").split(/[\s,]+/).filter(Boolean).forEach((mot) => {
    const h = hex(mot);
    if (h) {
      if (courant) {
        courant.couleurs.push(h);
      }
      return;
    }
    const m = sansAccent(mot).replace("moitié", "moitie");
    if (MOTIFS.includes(m) && !d.motif) {
      d.motif = m;
      courant = null;
    } else if (DECORS[m]) {
      courant = { nom: DECORS[m], couleurs: [] };
      d.decors.push(courant);
    } else if (COLS[m]) {
      d.col = COLS[m];
      courant = { couleurs: [] };
      d.colRef = courant;
    } else {
      d.inconnu = true;
    }
  });
  if (d.colRef) {
    d.colCouleur = d.colRef.couleurs[0] || null;
  }
  return d;
}
const sansAccent = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const cle = (t) => sansAccent(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// nom de fichier plutôt qu'un vrai texte alternatif
const altUtile = (alt) => alt && !/^(image|img|photo|dsc|screenshot|capture)?[\w-]*\d{3,}[\w-]*$|[_.]|^image$/i.test(alt);

// luminance relative, pour choisir une couleur lisible
function lum(h) {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// couleur des marquages : la deuxième couleur si elle se lit, sinon blanc ou noir
const encre = (c1, c2) => (contraste(c1, c2) >= 2.2 ? c2 : lum(c1) > 0.45 ? "#111111" : "#ffffff");

// préréglages typographiques (mots-symboles, pas de logos déposés)
const MARQUES = ["adidas", "nike", "puma", "kappa", "macron", "umbro", "joma", "hummel", "new-balance", "castore", "le-coq-sportif", "errea", "lotto", "mizuno"];
const SPONSORS = {
  emirates: ["Emirates", "Fly Better"],
  "fly-emirates": ["Fly", "Emirates"],
  betano: ["betano"],
  etihad: ["Etihad", "Airways"],
  "etihad-airways": ["Etihad", "Airways"],
  "qatar-airways": ["Qatar", "Airways"],
  spotify: ["Spotify"],
  "visit-rwanda": ["Visit", "Rwanda"],
  rakuten: ["Rakuten"],
  "bwin": ["bwin"],
  "tim": ["TIM"],
  "jeep": ["Jeep"],
  pirelli: ["PIRELLI"],
  boulanger: ["Boulanger"],
};

// styles de sponsor à la demande : « Boulanger [minuscules italique] »
const STYLES_SPONSOR = {
  minuscules: "minuscules",
  minuscule: "minuscules",
  majuscules: "majuscules",
  majuscule: "majuscules",
  capitales: "majuscules",
  normal: "casse",
  casse: "casse",
  italique: "italique",
  fin: "fin",
  leger: "fin",
  gras: "gras",
  serif: "serif",
  script: "script",
  manuscrit: "script",
  contour: "contour",
  bandeau: "bandeau",
  encadre: "encadre",
  souligne: "souligne",
  espace: "espace",
  large: "espace",
  serre: "serre",
  condense: "serre",
  grand: "grand",
  petit: "petit",
  haut: "haut",
  bas: "bas",
};

function lireStyles(t) {
  const m = (t || "").match(/\s*\[([^\]]*)\]\s*$/);
  if (!m) {
    return { texte: t, styles: [] };
  }
  const styles = m[1]
    .split(/[\s,]+/)
    .map((x) => STYLES_SPONSOR[sansAccent(x)])
    .filter(Boolean);
  return { texte: t.slice(0, m.index).trim(), styles };
}

// vrais logos fournis avec le thème (assets/kits, voir CREDITS-LOGOS.md) :
// clé de l'asset kit_<nom> et rapport largeur / hauteur
const LOGOS = {
  adidas: 1.69,
  nike: 2.81,
  puma: 3.23,
  kappa: 4.33,
  macron: 2.88,
  umbro: 1.54,
  joma: 3.9,
  hummel: 1.15,
  "new-balance": 1.82,
  "le-coq-sportif": 5.39,
  errea: 1,
  lotto: 5.88,
  mizuno: 1.81,
  emirates: 1.46,
  betano: 4.6,
  etihad: 2.82,
  "qatar-airways": 2.86,
  jeep: 2.5,
  spotify: 3.33,
  rakuten: 5.85,
  bwin: 2.88,
  tim: 2.29,
  pirelli: 4.53,
};
const ALIAS = { "fly-emirates": "emirates", "etihad-airways": "etihad" };

function logoTheme(k) {
  const nom = ALIAS[k] || k;
  const url = settings.theme_uploads?.[`kit_${nom.replace(/-/g, "_")}`];
  return url && LOGOS[nom] ? { url, ratio: LOGOS[nom] } : null;
}

// logo d'équipementier ou de sponsor : emoji / image fournie, sinon vrai
// logo du thème, sinon texte stylisé
function marquage(champ, type) {
  const span = creer("span", `fms-ml__${type}`);
  const imgs = champ.noeuds.filter((n) => n.nodeName === "IMG").concat(champ.photos.map((p) => (p.nodeName === "IMG" ? p : p.querySelector("img"))).filter(Boolean));
  const texteAvec = (champ.texte || "").trim();
  if (imgs.length && texteAvec && type === "sponsor") {
    // mot + symbole : « boulanger :mon_symbole: [minuscules] »
    const { texte: t2, styles: st2 } = lireStyles(texteAvec);
    span.classList.add("--mixte", ...st2.map((x) => `--s-${x}`));
    span.appendChild(creer("b", "", t2));
    span.style.setProperty("--l", Math.max(t2.length, 5));
    imgs.slice(0, 1).forEach((i) => {
      const c = i.cloneNode(true);
      ["width", "height", "style", "srcset"].forEach((a) => c.removeAttribute(a));
      span.appendChild(c);
    });
    return span;
  }
  if (imgs.length) {
    span.classList.add("--image");
    imgs.forEach((i) => {
      const c = i.cloneNode(true);
      ["width", "height", "style", "srcset"].forEach((a) => c.removeAttribute(a));
      span.appendChild(c);
    });
    return span;
  }
  const { texte: t, styles } = lireStyles(champ.texte);
  if (!t) {
    return null;
  }
  styles.forEach((x) => span.classList.add(`--s-${x}`));
  const k = cle(t);
  const logo = logoTheme(k);
  if (logo && !styles.length) {
    span.classList.add("--logo");
    span.setAttribute("role", "img");
    span.setAttribute("aria-label", t);
    span.style.setProperty("--ratio", logo.ratio);
    span.style.setProperty("--logo", `url("${logo.url}")`);
    return span;
  }
  if (type === "marque") {
    span.classList.add(MARQUES.includes(k) ? `--${k}` : "--autre");
    span.textContent = k === "adidas" ? "adidas" : t;
    return span;
  }
  const lignes = SPONSORS[k] || t.split(/\s+\/\s+/);
  span.classList.add(SPONSORS[k] ? `--${k}` : "--autre");
  lignes.forEach((l, i) => span.appendChild(creer(i ? "small" : "b", "", l)));
  span.style.setProperty("--l", Math.max(lignes[0].length, 5));
  return span;
}

const initiales = (nom) =>
  (nom || "FC")
    .split(/\s+/)
    .map((m) => m[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

// maillot plat, vu de face, dans l'esprit d'un rendu importé
function maillotPlat({ couleurs: [c1, c2, motif, c3], design, marque, sponsor }, blason, club) {
  const m = creer("div", `fms-ml__plat --${motif}`);
  m.setAttribute("role", "img");
  m.style.setProperty("--c1", c1);
  m.style.setProperty("--c2", c2);
  // motif à deux couleurs : blanc ou noir, le plus lisible sur les deux ;
  // cerceau : le sponsor est posé sur la bande
  let ink = encre(c1, c2);
  if (motif === "cerceau") {
    ink = encre(c2, c1);
  } else if (motif !== "uni" && motif !== "manches") {
    const min = (x) => Math.min(contraste(x, c1), contraste(x, c2));
    ink = min("#ffffff") >= min("#111111") ? "#ffffff" : "#111111";
  }
  // troisième couleur : marquages (sponsor, équipementier) imposés
  if (c3) {
    ink = c3;
  }
  m.style.setProperty("--encre", ink);
  if (lum(ink) < 0.2) {
    m.classList.add("--encre-sombre");
  }
  if (lum(c1) > 0.6) {
    m.classList.add("--clair");
  }
  // décors superposés, sous les marquages
  (design?.decors || []).forEach((dc) => {
    const x = creer("span", `fms-ml__decor --${dc.nom}`);
    x.style.setProperty("--d1", dc.couleurs[0] || c2);
    x.style.setProperty("--d2", dc.couleurs[1] || dc.couleurs[0] || c2);
    m.appendChild(x);
  });
  const col = creer("span", `fms-ml__col${design?.col ? ` --${design.col}` : ""}`);
  if (design?.colCouleur) {
    col.style.setProperty("--col", design.colCouleur);
  }
  m.appendChild(col);
  const haut = creer("span", "fms-ml__poitrine");
  const mq = marque && marquage(marque, "marque");
  haut.appendChild(mq || creer("span"));
  const bl = creer("span", "fms-ml__blason");
  if (blason?.length) {
    blason.forEach((i) => {
      const c = i.cloneNode(true);
      ["width", "height", "style"].forEach((a) => c.removeAttribute(a));
      bl.appendChild(c);
    });
  } else {
    bl.classList.add("--initiales");
    bl.appendChild(creer("span", "", initiales(club)));
  }
  haut.appendChild(bl);
  m.appendChild(haut);
  const sp = sponsor && marquage(sponsor, "sponsor");
  if (sp) {
    m.appendChild(sp);
  }
  // le maillot posé dans un cadre, comme un maillot encadré
  const cadre = creer("div", "fms-ml__cadre");
  cadre.setAttribute("role", "img");
  cadre.setAttribute("aria-label", [sponsor?.texte, marque?.texte].filter(Boolean).join(" · ") || "maillot");
  m.removeAttribute("role");
  cadre.appendChild(m);
  return cadre;
}

function preparerPhoto(n) {
  const img = n.nodeName === "IMG" ? n : n.querySelector("img:not(.emoji):not(.avatar)");
  const lien = n.nodeName === "IMG" ? null : n.querySelector("a.lightbox");
  const alt = (img?.getAttribute("alt") || "").trim();
  ["width", "height", "style", "srcset"].forEach((a) => img?.removeAttribute(a));
  n.querySelector?.(".meta")?.remove();
  return { noeud: lien || img, alt };
}

export function rendreMaillots(bloc) {
  if (bloc.dataset.fmsMaillots === "ok") {
    return;
  }
  const d = bloc.dataset;
  const saisons = [];
  let saison = null;
  let blasonGlobal = null;
  const nouvelleSaison = (nom, marque, sponsor) => {
    saison = { nom, marque, sponsor, maillots: [], blason: null };
    saisons.push(saison);
  };
  const vide = (c) => !c || (!c.texte && !c.photos.length && !c.noeuds.some((n) => n.nodeName === "IMG"));

  lireLignes(bloc).forEach((champs) => {
    const c = champs.filter((x) => !vide(x));
    if (!c.length) {
      return;
    }
    const photos = c.flatMap((x) => x.photos);
    const emojis = c.flatMap((x) => x.noeuds.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji")));

    // un emoji seul : blason
    if (c.length === 1 && !c[0].texte && emojis.length && !photos.length) {
      if (saison) {
        saison.blason = emojis;
      } else {
        blasonGlobal = emojis;
      }
      return;
    }
    if (!photos.length && SAISON.test(c[0].texte)) {
      nouvelleSaison(c[0].texte, champs[1] && !vide(champs[1]) ? champs[1] : null, champs[2] && !vide(champs[2]) ? champs[2] : null);
      return;
    }
    if (!saison) {
      nouvelleSaison("", null, null);
    }
    const libelle = c[0].photos.length ? "" : c[0].texte;
    const c1 = hex(c[1]?.texte);
    if (c1 && !c[1].photos.length) {
      const c2 = hex(c[2]?.texte);
      const c3 = c2 ? hex(c[3]?.texte) : null;
      let i = c3 ? 4 : c2 ? 3 : 2;
      let motif = "uni";
      let design = null;
      if (c[i]) {
        const dz = lireDesign(c[i].texte);
        if (!dz.inconnu && (dz.motif || dz.decors.length || dz.col)) {
          design = dz;
          motif = dz.motif || "uni";
          i++;
        }
      }
      // emoji dans le nom du maillot : blason propre à ce maillot (« Fourth :flandres: »)
      const blasonKit = c[0].noeuds.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji"));
      saison.maillots.push({
        nom: libelle,
        couleurs: [c1, c2 || (lum(c1) > 0.45 ? "#111111" : "#ffffff"), motif, c3],
        design,
        blason: blasonKit.length ? blasonKit : null,
        marque: c[i] || null,
        sponsor: c[i + 1] || null,
      });
      return;
    }
    if (photos.length) {
      photos.forEach((p, k) => {
        const { noeud, alt } = preparerPhoto(p);
        saison.maillots.push({
          nom: (k === 0 && libelle) || (altUtile(alt) ? alt : ""),
          photo: noeud,
        });
      });
      return;
    }
    // note sous le dernier maillot
    const dernier = saison.maillots.at(-1);
    if (dernier && c.length === 1) {
      dernier.note = c[0].noeuds;
    } else if (libelle) {
      saison.maillots.push({ nom: libelle });
    }
  });

  const pleines = saisons.filter((s) => s.maillots.length);
  if (!pleines.length) {
    return;
  }
  bloc.dataset.fmsMaillots = "ok";
  if (d.ordre === "recent") {
    pleines.reverse();
  }

  const racine = creer("div", "fms-ml fms-visuel");
  const tete = creer("div", "fms-ml__tete");
  tete.appendChild(creer("span", "fms-ml__surtitre", d.titre || "Maillots"));
  tete.appendChild(creer("span", "fms-ml__club", d.club || ""));
  const total = pleines.reduce((a, s) => a + s.maillots.length, 0);
  tete.appendChild(
    creer(
      "span",
      "fms-ml__compte",
      `${total} maillot${total > 1 ? "s" : ""}${pleines.length > 1 ? ` · ${pleines.length} saisons` : ""}`
    )
  );
  racine.appendChild(tete);

  pleines.forEach((s) => {
    const sec = creer("section", "fms-ml__saison");
    if (s.nom || s.marque || s.sponsor) {
      const h = creer("div", "fms-ml__entete");
      if (s.nom) {
        h.appendChild(creer("b", "", s.nom));
      }
      [s.marque, s.sponsor].filter(Boolean).forEach((x) => {
        const e = creer("span");
        x.noeuds.forEach((n) => e.appendChild(n.cloneNode(true)));
        // sans les styles « [italique …] » dans l'en-tête
        e.lastChild && e.lastChild.nodeType === Node.TEXT_NODE && (e.lastChild.textContent = e.lastChild.textContent.replace(/\s*\[[^\]]*\]\s*$/, ""));
        h.appendChild(e);
      });
      sec.appendChild(h);
    }
    // 3 colonnes jusqu'à 3 maillots (place gardée pour un 3e), 4 au-delà
    const grille = creer("div", `fms-ml__grille ${s.maillots.length > 3 ? "--quatre" : "--trois"}`);
    s.maillots.forEach((m) => {
      const carte = creer("figure", "fms-ml__carte");
      const visuel = creer("div", "fms-ml__visuel");
      if (m.photo) {
        visuel.appendChild(m.photo);
      } else {
        const kit = m.couleurs ? m : { couleurs: ["#6b7280", "#d1d5db", "uni"] };
        visuel.appendChild(
          maillotPlat(
            { couleurs: kit.couleurs, design: m.design, marque: m.marque || s.marque, sponsor: m.sponsor || s.sponsor },
            m.blason || s.blason || blasonGlobal,
            d.club
          )
        );
        if (!m.couleurs) {
          visuel.classList.add("--vide");
        }
      }
      carte.appendChild(visuel);
      if (m.nom || m.note) {
        const leg = creer("figcaption");
        if (m.nom) {
          leg.appendChild(creer("b", "", m.nom));
        }
        if (m.note) {
          const n = creer("small");
          m.note.forEach((x) => n.appendChild(x));
          leg.appendChild(n);
        }
        carte.appendChild(leg);
      }
      grille.appendChild(carte);
    });
    sec.appendChild(grille);
    racine.appendChild(sec);
  });

  bloc.classList.add("fms-ml-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_maillots) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="maillots"]').forEach((b) => {
        normaliser(b);
        rendreMaillots(b);
      });
    },
    { id: "fms-maillots" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_maillots",
    icon: "shirt",
    title: themePrefix("maillots.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=maillots club=""]\n',
        "\n[/wrap]",
        themePrefix("maillots.exemple"),
        { multiline: false }
      ),
  });
});
