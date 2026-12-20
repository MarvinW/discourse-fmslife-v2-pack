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
//
// Variante style="stats" : bilan chiffré saison par saison
//
//   [wrap=carriere style="stats" nom="Groot" role="Entraîneur"]
//   23/24 | :portugal: | :liga3: | :sporting: | 32 17 6 9 54 33
//   24/25 | :portugal: | :campeonato: | :vianense: | 36 24 5 7 89 45 | Champion
//   [/wrap]
//
//  - ligne « saison | logos | nombres | note » : 3 emojis = drapeau, ligue,
//    club ; 2 = drapeau (emoji standard) ou ligue, puis club ; 1 = club
//  - nombres entiers : matchs V N D buts pour, buts contre (matchs facultatif :
//    3 ou 5 nombres = sans les matchs), ou étiquetés dans n'importe quel ordre :
//    « 32 M, 17 V, 6 N, 9 D, 54 BP, 33 BC »
//  - logos dans n'importe quel ordre : drapeau, ligue (reconnue à son nom),
//    club ; « :botafogo: Botafogo #000000 » donne aussi le nom et la couleur
//    du club (filet du groupe, liseré des saisons) ; %, différence et moyennes ignorés
//    (recalculés) ; un texte après les nombres = note (titre, classement…)
//  - saisons consécutives au même club groupées avec un sous-total
//    (groupes="non" pour les couper), ordre="recent", records mis en avant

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
  if (/titre|troph|champion|coupe|vainqueur|sacre|^1(er|re)\b|★/.test(s)) {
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

// ---------- variante stats ----------
const sansAccentC = (t) =>
  (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const SAISON = /^(\d{2}\/\d{2}|\d{4}(\s*[\/–-]\s*\d{2,4})?)$/;
const fr = (x, n = 2) => x.toLocaleString("fr-FR", { minimumFractionDigits: n, maximumFractionDigits: n });
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const div = (a, b) => (b ? a / b : 0);
const signe = (x) => (x > 0 ? `+${x}` : String(x));

// petites icônes : ballon (buts marqués), filet (buts encaissés)
const ICONE_BALLON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.2l4 2.9-1.5 4.7h-5L8 10.1z" fill="currentColor"/><path d="M12 2v5.2M16 10.1l5.3-1.7M14.5 14.8l3.2 4.5M9.5 14.8l-3.2 4.5M8 10.1L2.7 8.4" stroke="currentColor" stroke-width="1.6"/></svg>';
const ICONE_FILET =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20V5h20v15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M6.5 5v15M11 5v15M15.5 5v15M2 10h20M2 15h20" stroke="currentColor" stroke-width="1" opacity=".6"/></svg>';

function nettoyerImg(img) {
  ["width", "height", "style", "loading"].forEach((a) => img.removeAttribute(a));
  return img;
}

// nombres étiquetés : « 32 M, 17 V, 6N, 9D, 54 BP, 33 BC » (aussi MJ, J, G, P,
// BM, BE, W, D, L…)
const ETIQUETTES = {
  m: "mj", mj: "mj", j: "mj", matchs: "mj", match: "mj",
  v: "v", g: "v", w: "v", victoires: "v",
  n: "n", nuls: "n",
  d: "d", p: "d", l: "d", defaites: "d",
  bp: "bp", bm: "bp", buts: "bp",
  bc: "bc", be: "bc", ba: "bc",
};
const RE_ETIQ = /(\d+)\s*(mj|matchs?|victoires|nuls|defaites|bp|bm|bc|be|ba|m|j|v|g|w|n|d|p|l)\b/g;

// ligue reconnue à son nom ou à celui de son emoji
const RE_LIGUE =
  /(liga|ligue|league|serie|brasileir|bundesliga|division|divisie|premier|primeira|eredivisie|championship|campeonato|jleague|j1|mls|super ?lig|eliteserien|allsvenskan|ekstraklasa|superliga|pro ?league|nacional|segunda|betplay|ligamx|apertura|clausura|national)/;

const estDrapeau = (i) =>
  !i.classList.contains("emoji-custom") || /\/vb_emoji\//.test(i.getAttribute("src") || "");

function lireSaisonStats(champs) {
  const logos = []; // { img, texte du champ }
  const ints = [];
  const etiq = {};
  let noms = [];
  const notes = [];
  let couleur = "";
  champs.slice(1).forEach((c) => {
    const imgsChamp = [];
    c.noeuds.forEach((n) => {
      if (n.nodeName === "IMG") {
        imgsChamp.push(n);
      } else {
        n.querySelectorAll?.("img.emoji").forEach((i) => imgsChamp.push(i));
      }
    });
    // couleur du club : « :botafogo: Botafogo #000000 » ou « | #000000 | »
    const hx = c.texte.match(/(^|\s)(#[0-9a-f]{3}([0-9a-f]{3})?)(?=\s|$)/i);
    if (hx && !couleur) {
      couleur = hx[2];
    }
    const t = hx ? c.texte.replace(hx[0], " ").replace(/\s+/g, " ").trim() : c.texte;
    imgsChamp.forEach((img) => logos.push({ img, texte: t, couleur: hx ? hx[2] : "" }));
    if (!t) {
      return;
    }
    const s = sansAccentC(t);
    const marques = [...s.matchAll(RE_ETIQ)];
    if (marques.length >= 2) {
      marques.forEach((m) => {
        const k = ETIQUETTES[m[2]];
        if (k && etiq[k] === undefined) {
          etiq[k] = Number(m[1]);
        }
      });
      return;
    }
    const jetons = t.split(/[\s,;]+/).filter(Boolean);
    if (jetons.every((j) => /^[+-]?\d+([.,]\d+)?%?$/.test(j))) {
      jetons.forEach((j) => /^\d+$/.test(j) && ints.push(Number(j)));
    } else if (ints.length || Object.keys(etiq).length) {
      notes.push(t);
    } else {
      noms.push({ texte: t, logo: imgsChamp.length > 0 });
    }
  });

  let mj, v, n, dd, bp, bc;
  if (etiq.v !== undefined && etiq.n !== undefined && etiq.d !== undefined) {
    ({ v, n, d: dd, bp, bc } = etiq);
    mj = etiq.mj ?? v + n + dd;
  } else {
    if (ints.length < 3) {
      return null;
    }
    [mj, v, n, dd, bp, bc] = ints;
    // 6 nombres ou plus : matchs en premier ; 4 : matchs V N D seulement s'ils
    // concordent (sinon V N D et buts pour) ; 3 ou 5 : sans le nombre de matchs
    if (!(ints.length >= 6 || (ints.length === 4 && mj === v + n + dd))) {
      [v, n, dd, bp, bc] = ints;
      mj = v + n + dd;
    }
  }

  // logos : drapeaux d'abord, puis la ligue (reconnue à son nom), puis le club
  const drapeau = logos.find((l) => estDrapeau(l.img)) || null;
  const autres = logos.filter((l) => l !== drapeau);
  const estLigue = (l) =>
    RE_LIGUE.test(sansAccentC(l.texte)) || RE_LIGUE.test(sansAccentC(l.img.getAttribute("title") || ""));
  let ligue = autres.find(estLigue) || null;
  let club = autres.find((l) => l !== ligue && !estLigue(l)) || null;
  if (!ligue && !club && autres.length) {
    club = autres.at(-1);
  } else if (!ligue && autres.length >= 2) {
    // sans nom reconnaissable : ordre écrit, ligue puis club
    [ligue, club] = autres;
  } else if (!club) {
    club = autres.find((l) => l !== ligue) || null;
  }
  const textesLogos = new Set([ligue?.texte, drapeau?.texte].filter(Boolean));
  const nomClub =
    (club && club.texte && !textesLogos.has(club.texte) ? club.texte : "") ||
    noms.map((x) => x.texte).find((x) => !RE_LIGUE.test(sansAccentC(x)) && !textesLogos.has(x)) ||
    "";
  const imgClub = club?.img || null;
  const cleClub = (imgClub && (imgClub.getAttribute("title") || imgClub.getAttribute("src"))) || nomClub.toLowerCase();
  return {
    saison: champs[0].texte,
    drapeau: drapeau?.img || null,
    ligue: ligue?.img || null,
    club: imgClub,
    nom: nomClub,
    couleur: club?.couleur || couleur,
    cleClub,
    cleDrapeau: drapeau ? drapeau.img.getAttribute("title") || drapeau.img.getAttribute("src") : "",
    notes,
    mj,
    v,
    n,
    d: dd,
    bp: Number.isFinite(bp) ? bp : null,
    bc: Number.isFinite(bc) ? bc : null,
  };
}

function totaux(liste) {
  const t = { mj: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0, buts: liste.every((s) => s.bp !== null && s.bc !== null) };
  liste.forEach((s) => {
    ["mj", "v", "n", "d"].forEach((k) => (t[k] += s[k]));
    t.bp += s.bp || 0;
    t.bc += s.bc || 0;
  });
  return t;
}

function animerQuandVisible(racine) {
  const jouer = () => racine.classList.add("--joue");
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
    { threshold: 0.1 }
  );
  obs.observe(racine);
}

function rendreStats(bloc) {
  const d = bloc.dataset;
  let portrait = null;
  const intro = [];
  let saisons = [];
  lireLignes(bloc).forEach((champs) => {
    if (champs.length >= 2 && SAISON.test(champs[0].texte)) {
      const s = lireSaisonStats(champs);
      if (s) {
        saisons.push(s);
      }
      return;
    }
    if (champs.length > 1) {
      return; // ligne d'en-tête de tableau (« Saison | Pays | … »)
    }
    const c = champs[0];
    if (!c.texte && c.photo) {
      if (!portrait && !saisons.length) {
        portrait = c.photo.nodeName === "IMG" ? c.photo : c.photo.querySelector("img");
      }
    } else if (c.texte && !saisons.length) {
      intro.push(c.noeuds);
    }
  });
  if (!saisons.length) {
    return;
  }
  bloc.dataset.fmsCarriere = "ok";

  // records (saisons d'au moins 10 matchs)
  const eligibles = saisons.filter((s) => s.mj >= 10);
  const meilleur = (f, plusPetit) =>
    eligibles.reduce((m, s) => (m === null || (plusPetit ? f(s) < f(m) : f(s) > f(m)) ? s : m), null);
  const records = new Map();
  const marquer = (s, txt) => s && records.set(s, [...(records.get(s) || []), txt]);
  if (eligibles.length > 1) {
    marquer(meilleur((s) => s.v / s.mj), "Record % V");
    if (eligibles.every((s) => s.bp !== null)) {
      marquer(meilleur((s) => s.bp / s.mj), "Meilleure attaque");
      marquer(meilleur((s) => s.bc / s.mj, true), "Meilleure défense");
    }
  }

  const tot = totaux(saisons);
  const clubs = new Set(saisons.map((s) => s.cleClub).filter(Boolean));
  const pays = new Set(saisons.map((s) => s.cleDrapeau).filter(Boolean));
  const maxMoy = Math.max(...saisons.map((s) => (s.bp !== null && s.mj ? s.bp / s.mj : 0)), 0.01);

  const racine = creer("div", "fms-carriere fms-cs fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-carriere__tete");
  if (portrait) {
    const ph = creer("div", "fms-carriere__portrait");
    ph.appendChild(nettoyerImg(portrait));
    tete.appendChild(ph);
  }
  const textes = creer("div", "fms-carriere__textes");
  textes.appendChild(creer("div", "fms-carriere__titre", d.titre || "Carrière en chiffres"));
  if (d.nom) {
    textes.appendChild(creer("div", "fms-carriere__nom", d.nom));
  }
  const sous = [d.role, `${saisons.length} saison${saisons.length > 1 ? "s" : ""} · ${saisons[0].saison} → ${saisons.at(-1).saison}`].filter(Boolean);
  textes.appendChild(creer("div", "fms-carriere__role", sous.join(" · ")));
  tete.appendChild(textes);
  racine.appendChild(tete);

  // --- totaux
  const bande = creer("div", "fms-cs__totaux");
  const carte = (val, lab, detail) => {
    const c = creer("div", "fms-cs__total");
    c.appendChild(creer("b", "", val));
    c.appendChild(creer("span", "", lab));
    if (detail) {
      c.appendChild(creer("small", "", detail));
    }
    bande.appendChild(c);
  };
  carte(String(tot.mj), "matchs", `${tot.v} V · ${tot.n} N · ${tot.d} D`);
  carte(`${pct(tot.v, tot.mj)} %`, "de victoires", `${fr(div(tot.v * 3 + tot.n, tot.mj))} pts / match`);
  if (tot.buts) {
    carte(String(tot.bp), "buts marqués", `${fr(div(tot.bp, tot.mj))} / match · ${signe(tot.bp - tot.bc)}`);
  }
  carte(String(clubs.size), clubs.size > 1 ? "clubs" : "club", pays.size ? `${pays.size} pays` : "");
  racine.appendChild(bande);

  if (intro.length) {
    const c = creer("div", "fms-carriere__intro");
    intro.forEach((noeuds, i) => {
      if (i) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((x) => c.appendChild(x));
    });
    racine.appendChild(c);
  }

  // --- légende
  const leg = creer("div", "fms-cs__legende");
  [["--v", "Victoires"], ["--n", "Nuls"], ["--d", "Défaites"]].forEach(([k, t]) => {
    const x = creer("span", k, t);
    leg.appendChild(x);
  });
  if (tot.buts) {
    {
    const lb = creer("span", "--icone");
    lb.innerHTML = ICONE_BALLON;
    lb.appendChild(document.createTextNode("Buts marqués"));
    const lc = creer("span", "--icone");
    lc.innerHTML = ICONE_FILET;
    lc.appendChild(document.createTextNode("Buts encaissés"));
    leg.append(lb, lc, creer("span", "--moy", "Buts marqués par match"));
  }
  }
  racine.appendChild(leg);

  // --- groupes par passage dans un club
  const grouper = sansAccentC(d.groupes || "") !== "non";
  const groupes = [];
  saisons.forEach((s) => {
    const g = groupes.at(-1);
    if (grouper && g && g.cle === s.cleClub && s.cleClub) {
      g.saisons.push(s);
    } else {
      groupes.push({ cle: s.cleClub, saisons: [s] });
    }
  });
  if (sansAccentC(d.ordre || "") === "recent") {
    groupes.reverse().forEach((g) => g.saisons.reverse());
  }

  const liste = creer("div", "fms-cs__liste");
  let i = 0;
  groupes.forEach((g) => {
    const bg = creer("section", "fms-cs__groupe");
    const premier = g.saisons[0];
    const couleurGroupe = g.saisons.map((x) => x.couleur).find(Boolean);
    if (grouper && couleurGroupe) {
      bg.style.setProperty("--cs-club", couleurGroupe);
      bg.classList.add("--couleur");
    }
    if (grouper) {
      const gt = creer("div", "fms-cs__gtete");
      if (premier.club) {
        const l = creer("span", "fms-cs__gclub");
        l.appendChild(nettoyerImg(premier.club.cloneNode(true)));
        gt.appendChild(l);
      }
      const gn = creer("div", "fms-cs__gnom");
      const nom = premier.nom || (premier.club?.getAttribute("title") || "").replace(/^:|:$/g, "").replace(/_/g, " ");
      gn.appendChild(creer("b", "", nom));
      const t = totaux(g.saisons);
      const det = [
        `${g.saisons.length} saison${g.saisons.length > 1 ? "s" : ""}`,
        `${t.mj} matchs`,
        `${pct(t.v, t.mj)} % V`,
      ];
      if (t.buts) {
        det.push(`${signe(t.bp - t.bc)}`);
      }
      gn.appendChild(creer("span", "", det.join(" · ")));
      gt.appendChild(gn);
      bg.appendChild(gt);
    }

    g.saisons.forEach((s) => {
      const r = creer("div", "fms-cs__saison");
      r.style.setProperty("--i", i++);
      if (!grouper && s.couleur) {
        r.style.setProperty("--cs-club", s.couleur);
        r.classList.add("--couleur");
      }
      const rec = records.get(s);
      if (rec) {
        r.classList.add("--record");
      }
      r.appendChild(creer("div", "fms-cs__an", s.saison));

      const logos = creer("div", "fms-cs__logos");
      [s.drapeau, s.ligue, grouper ? null : s.club].forEach((img, k) => {
        if (img) {
          const x = creer("span", ["--drapeau", "--ligue", "--club"][k]);
          x.appendChild(nettoyerImg(img));
          logos.appendChild(x);
        }
      });
      r.appendChild(logos);

      const corps = creer("div", "fms-cs__corps");
      corps.appendChild(creer("div", "fms-cs__pct", s.mj ? `${pct(s.v, s.mj)} %` : "–"));
      const barre = creer("div", `fms-cs__barre${s.mj ? "" : " --vide"}`);
      if (!s.mj) {
        barre.appendChild(creer("em", "", "Pas encore de match"));
      }
      barre.title = `${s.mj} matchs : ${s.v} victoires, ${s.n} nuls, ${s.d} défaites`;
      [["--v", s.v], ["--n", s.n], ["--d", s.d]].forEach(([k, x]) => {
        const seg = creer("span", k, x ? String(x) : "");
        seg.style.flexGrow = x;
        if (x / s.mj < 0.09) {
          seg.classList.add("--etroit");
        }
        barre.appendChild(seg);
      });
      corps.appendChild(barre);
      corps.appendChild(creer("div", "fms-cs__mj", s.mj ? `${s.mj} m` : ""));

      if (s.bp !== null && s.bc !== null && s.mj) {
        const buts = creer("div", "fms-cs__buts");
        buts.title = `${s.bp} buts marqués, ${s.bc} encaissés`;
        const bp = creer("span", "fms-cs__but --pour");
        bp.innerHTML = ICONE_BALLON;
        bp.appendChild(document.createTextNode(String(s.bp)));
        const bc = creer("span", "fms-cs__but --contre");
        bc.innerHTML = ICONE_FILET;
        bc.appendChild(document.createTextNode(String(s.bc)));
        buts.append(bp, bc);
        const diff = s.bp - s.bc;
        buts.appendChild(creer("b", diff > 0 ? "--plus" : diff < 0 ? "--moins" : "", signe(diff)));
        corps.appendChild(buts);

        const moy = creer("div", "fms-cs__moy");
        moy.title = "Buts marqués par match";
        const j = creer("span", "fms-cs__jauge");
        const rempli = creer("i");
        rempli.style.width = `${Math.round(((s.bp / s.mj) / maxMoy) * 100)}%`;
        j.appendChild(rempli);
        moy.appendChild(j);
        moy.appendChild(creer("b", "", fr(s.bp / s.mj)));
        corps.appendChild(moy);
      }

      if (s.notes.length || rec) {
        const nt = creer("div", "fms-cs__notes");
        s.notes.forEach((t) => nt.appendChild(creer("span", typePastille(t), t)));
        (rec || []).forEach((t) => nt.appendChild(creer("span", "--record", t)));
        corps.appendChild(nt);
      }
      r.appendChild(corps);
      bg.appendChild(r);
    });
    liste.appendChild(bg);
  });
  racine.appendChild(liste);

  bloc.classList.add("fms-carriere-source");
  bloc.appendChild(racine);
  animerQuandVisible(racine);
}


export function rendreCarriere(bloc) {
  if (bloc.dataset.fmsCarriere === "ok") {
    return;
  }
  const d = bloc.dataset;
  if (sansAccentC(d.style) === "stats") {
    rendreStats(bloc);
    return;
  }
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
