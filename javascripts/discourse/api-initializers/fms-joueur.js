// Module « joueur » du FMSLife Pack : fiche joueur
//
//   [wrap=joueur nom="René Matthaei" numero="20"]
//   ![photo](upload://…) ![maillot](upload://…)
//   Âge: 21
//   Nationalité: :netherlands: :italy:
//   Valeur: 4,6-6,4 M€
//   Salaire: 159 000 €/m
//   Contrat: 30/06/2057
//   Poste: AD
//   Rôle: Ailier physique
//   Niveau: 3
//   Potentiel: 4
//   :italy: 47/48 | | U18 | :bologna_fc: Bologna FC 1909 | 2 | 0 | 0
//   :italy: 49/50 | :seriea: | PRO | :bologna_fc: Bologna FC 1909 | 1 | 0 | 0
//   :netherlands: 49/53 | :uefa: | U21 | :netherlands: Pays-Bas | 5 | 1 | 3 | !selection
//   [/wrap]
//
//  - images envoyées seules sur une ligne : photos en haut de la fiche (1 ou 2)
//  - lignes « Clé: valeur » : infos de la fiche, dans l'ordre ; Nationalité
//    (drapeaux), Poste (pastille colorée), Rôle, Niveau et Potentiel (étoiles
//    0 à 5, demi-étoiles) ont un affichage dédié
//  - lignes avec « | » : parcours
//      saison | compétition | catégorie | club | matchs | buts | passes
//    drapeau facultatif devant la saison ; !selection (ou catégorie A / SEL)
//    marque une ligne en sélection ; !pret un prêt
//  - totaux calculés en bas du parcours (clubs et sélection séparés)
//  - nom : « Prénom Nom » (le nom en grand) ou « Prénom // Nom »
//  - [wrap=radar]…[/wrap] et [wrap=pizza]…[/wrap] placés dans la fiche :
//    graphiques en bas de la fiche, côte à côte s'il y a la place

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

function propre(img) {
  const c = img.cloneNode(true);
  c.removeAttribute("width");
  c.removeAttribute("height");
  c.removeAttribute("style");
  return c;
}

function sansAccent(t) {
  return (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

// lignes : { imgs, champs: [{imgs, texte}], texte }
function lireLignes(bloc) {
  const lignes = [];
  let courante = [];
  const fin = () => {
    lignes.push(courante);
    courante = [];
  };
  bloc.querySelectorAll(":scope > p, :scope > div.lightbox-wrapper").forEach((p) => {
    if (p.nodeName === "DIV") {
      lignes.push([p]);
      return;
    }
    p.childNodes.forEach((n) => (n.nodeName === "BR" ? fin() : courante.push(n)));
    fin();
  });

  return lignes
    .map((noeuds) => {
      const champs = [{ imgs: [], texte: "" }];
      for (const n of noeuds) {
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img) {
          champs.at(-1).imgs.push(n.classList?.contains("lightbox-wrapper") ? n : img);
        } else {
          (n.textContent || "").split("|").forEach((m, i) => {
            if (i > 0) {
              champs.push({ imgs: [], texte: "" });
            }
            champs.at(-1).texte += m;
          });
        }
      }
      champs.forEach((c) => (c.texte = c.texte.replace(/\s+/g, " ").trim()));
      return champs;
    })
    .filter((c) => c.length > 1 || c[0].imgs.length || c[0].texte);
}

const estEmoji = (i) => i.nodeName === "IMG" && i.classList.contains("emoji");

// --- étoiles (styles communs .fv-etoiles dans fms-visuels.scss)
function lireEtoiles(texte) {
  const m = (texte || "").replace(",", ".").match(/(\d(?:\.\d+)?)\s*(½)?/);
  if (!m) {
    return null;
  }
  const v = parseFloat(m[1]) + (m[2] ? 0.5 : 0);
  return Math.min(5, Math.max(0, Math.round(v * 2) / 2));
}

function etoiles(v) {
  const rang =
    v >= 5 ? "diamant" : v >= 4 ? "or" : v >= 3 ? "argent" : v >= 2 ? "bronze" : "neutre";
  const el = creer("span", `fv-etoiles --${rang}`);
  el.title = `${String(v).replace(".", ",")} / 5`;
  const s = creer("span", "fv-note", "★★★★★");
  s.style.setProperty("--pct", `${(v / 5) * 100}%`);
  el.appendChild(s);
  return el;
}

// --- familles de postes (mêmes couleurs que l'effectif)
const POSTES = {
  g: "G GB GK GAR",
  d: "D DC DD DG DLD DLG LD LG LIB CB LB RB LWB RWB WB DEF DCD DCG",
  m: "M MC MDC MD MG MOC MOD MOG MO MR ML CM DM AM MIL MDF RM LM MCD MCG",
  a: "A AD AG AT ATT AIL W LW RW SS ATTD ATTG",
  b: "BU BT ST BUT CF AC AVC ATC",
};
const FAMILLE_DU_POSTE = {};
Object.entries(POSTES).forEach(([f, liste]) =>
  liste.split(" ").forEach((p) => (FAMILLE_DU_POSTE[p] = f))
);
function famille(poste) {
  const premier = sansAccent(poste).toUpperCase().split(/[\s/,;-]+/)[0];
  return FAMILLE_DU_POSTE[premier] || null;
}

// --- catégories du parcours
function classeCategorie(cat) {
  const c = sansAccent(cat).replace(/[\[\]\s]/g, "");
  const u = c.match(/^u(\d{2})$/);
  if (u) {
    return +u[1] <= 19 ? "--jeune" : "--espoir";
  }
  if (c === "pro") {
    return "--pro";
  }
  if (c === "a" || c.startsWith("sel")) {
    return "--selection";
  }
  return c ? "--autre" : "";
}

function nombre(t) {
  const n = parseInt((t || "").replace(/\s/g, ""), 10);
  return isNaN(n) ? null : n;
}

const MARQUEUR = /(^|\s)!(selection|sélection|pret|prêt)(?=\s|$)/giu;

function celluleImgTexte(champ, classe, { maxImgs = 1, texte = true } = {}) {
  const el = creer("span", classe);
  (champ?.imgs || []).slice(0, maxImgs).forEach((i) => el.appendChild(propre(i)));
  if (texte && champ?.texte) {
    el.appendChild(creer("span", "", champ.texte));
  }
  return el;
}

function ligneParcours(champs) {
  let selection = false;
  let pret = false;
  champs.forEach((c) => {
    c.texte = c.texte
      .replace(MARQUEUR, (t, avant, mot) => {
        if (sansAccent(mot).startsWith("sel")) {
          selection = true;
        } else {
          pret = true;
        }
        return avant;
      })
      .trim();
  });
  const [saison, comp, cat, club, mj, b, pd] = champs;
  const classeCat = classeCategorie(cat?.texte);
  selection ||= classeCat === "--selection";

  const row = creer(
    "div",
    `fms-joueur__ligne${selection ? " --selection" : ""}${pret ? " --pret" : ""}`
  );
  row.appendChild(celluleImgTexte(saison, "fms-joueur__nat", { texte: false }));
  row.appendChild(creer("span", "fms-joueur__saison", saison?.texte || ""));
  const c = celluleImgTexte(comp, "fms-joueur__comp", { texte: !comp?.imgs?.length });
  if (comp?.texte) {
    c.title = comp.texte;
  }
  row.appendChild(c);
  row.appendChild(
    creer("span", `fms-joueur__cat ${classeCat}`, (cat?.texte || "").replace(/[\[\]]/g, ""))
  );
  const blocClub = celluleImgTexte(club, "fms-joueur__club");
  if (pret) {
    blocClub.appendChild(creer("span", "fms-joueur__pret", "prêt"));
  }
  row.appendChild(blocClub);

  const stats = [mj, b, pd].map((s) => nombre(s?.texte));
  ["mj", "b", "pd"].forEach((cl, i) =>
    row.appendChild(creer("span", `fms-joueur__stat --${cl}`, [mj, b, pd][i]?.texte || ""))
  );
  return { row, selection, stats };
}

function ligneTotal(libelle, t) {
  const row = creer("div", "fms-joueur__ligne --total");
  row.appendChild(creer("span", "fms-joueur__libelle", libelle));
  ["mj", "b", "pd"].forEach((cl, i) =>
    row.appendChild(creer("span", `fms-joueur__stat --${cl}`, `${t[i]}`))
  );
  return row;
}

function entete() {
  const row = creer("div", "fms-joueur__ligne --entete");
  [
    ["saison", "Saison"],
    ["club", "Club"],
    ["stat --mj", "MJ"],
    ["stat --b", "Buts"],
    ["stat --pd", "PD"],
  ].forEach(([cl, t]) => {
    const s = creer("span", `fms-joueur__${cl}`, t);
    s.title = { MJ: "Matchs joués", PD: "Passes décisives" }[t] || "";
    row.appendChild(s);
  });
  return row;
}

function identite(nom, numero) {
  const el = creer("div", "fms-joueur__identite");
  if (numero) {
    el.appendChild(creer("span", "fms-joueur__numero", numero));
  }
  const n = creer("span", "fms-joueur__nom");
  const brut = (nom || "").trim();
  const [prenom, famille_] = brut.includes("//")
    ? brut.split("//").map((s) => s.trim())
    : [brut.split(" ").slice(0, -1).join(" "), brut.split(" ").at(-1)];
  if (prenom) {
    n.appendChild(creer("span", "fms-joueur__prenom", prenom));
  }
  n.appendChild(creer("span", "fms-joueur__nomfamille", famille_ || "?"));
  el.appendChild(n);
  return el;
}

export function rendreJoueur(bloc) {
  if (bloc.dataset.fmsJoueur === "ok") {
    return;
  }
  bloc.dataset.fmsJoueur = "ok";

  const photos = [];
  const infos = [];
  const profil = {};
  const parcours = [];

  lireLignes(bloc).forEach((champs) => {
    if (champs.length > 1) {
      parcours.push(champs);
      return;
    }
    const { imgs, texte } = champs[0];
    const m = texte.match(/^([^:]{1,30}?)\s*:\s*(.*)$/);
    if (m) {
      const k = sansAccent(m[1]).replace(/[^a-z]/g, "");
      const valeur = { libelle: m[1], texte: m[2], imgs };
      if (/^nationalites?$|^nat$/.test(k)) {
        infos.push({ ...valeur, drapeaux: true });
      } else if (k === "poste" || k === "role" || k === "niveau" || k === "potentiel") {
        profil[k] = valeur;
      } else {
        infos.push(valeur);
      }
    } else if (!texte && imgs.length) {
      photos.push(...imgs.filter((i) => !estEmoji(i)));
    } else if (texte || imgs.length) {
      infos.push({ libelle: "", texte, imgs });
    }
  });

  const racine = creer("div", "fms-joueur fms-visuel");

  // --- haut : photos + identité + infos
  const haut = creer("div", "fms-joueur__haut");
  if (photos.length) {
    const p = creer("div", "fms-joueur__photos");
    photos.slice(0, 2).forEach((i) => p.appendChild(i));
    haut.appendChild(p);
  }
  const droite = creer("div", "fms-joueur__droite");
  droite.appendChild(identite(bloc.dataset.nom, bloc.dataset.numero));
  const grille = creer("div", "fms-joueur__infos");
  infos.forEach((info) => {
    if (info.libelle) {
      grille.appendChild(creer("span", "fms-joueur__cle", info.libelle));
    }
    const v = creer("span", `fms-joueur__valeur${info.libelle ? "" : " --large"}`);
    info.imgs.forEach((i) => v.appendChild(estEmoji(i) ? propre(i) : i));
    if (info.texte) {
      v.appendChild(creer("span", "", info.texte));
    }
    grille.appendChild(v);
  });
  if (infos.length) {
    droite.appendChild(grille);
  }
  haut.appendChild(droite);
  racine.appendChild(haut);

  // photos à la hauteur du bloc de droite (nom + infos), dans leurs propres
  // proportions : le tableau prend la largeur restante. Seuil de 2 px pour
  // éviter les allers-retours si le tableau change de hauteur en rétrécissant.
  const cadrePhotos = haut.querySelector(".fms-joueur__photos");
  if (cadrePhotos && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const h = Math.round(droite.getBoundingClientRect().height);
      const avant = Number(cadrePhotos.dataset.h || 0);
      if (h > 0 && Math.abs(h - avant) > 2) {
        cadrePhotos.dataset.h = h;
        cadrePhotos.style.setProperty("--fj-h", `${h}px`);
      }
    }).observe(droite);
  }

  // --- profil : poste, rôle, niveau, potentiel
  if (Object.keys(profil).length) {
    const bande = creer("div", "fms-joueur__profil");
    if (profil.poste?.texte) {
      const f = famille(profil.poste.texte);
      bande.appendChild(
        creer("span", `fms-joueur__poste${f ? ` --${f}` : ""}`, profil.poste.texte)
      );
    }
    if (profil.role?.texte) {
      bande.appendChild(creer("span", "fms-joueur__role", profil.role.texte));
    }
    ["niveau", "potentiel"].forEach((k) => {
      const v = lireEtoiles(profil[k]?.texte);
      if (v !== null) {
        const bloc_ = creer("span", `fms-joueur__note --${k}`);
        bloc_.appendChild(creer("span", "fms-joueur__note-libelle", profil[k].libelle));
        bloc_.appendChild(etoiles(v));
        bande.appendChild(bloc_);
      }
    });
    racine.appendChild(bande);
  }

  // --- parcours
  if (parcours.length) {
    const liste = creer("div", "fms-joueur__parcours");
    liste.appendChild(entete());
    const totaux = { club: [0, 0, 0], sel: [0, 0, 0] };
    let avecSelection = false;
    parcours.forEach((champs) => {
      const { row, selection, stats } = ligneParcours(champs);
      avecSelection ||= selection;
      stats.forEach((s, i) => (totaux[selection ? "sel" : "club"][i] += s || 0));
      liste.appendChild(row);
    });
    if (avecSelection) {
      liste.appendChild(ligneTotal("Total clubs", totaux.club));
      liste.appendChild(ligneTotal("Total sélection", totaux.sel));
    } else {
      liste.appendChild(ligneTotal("Total", totaux.club));
    }
    racine.appendChild(liste);
  }

  // --- graphiques imbriqués (radar d'attributs, pizza chart) : chacun est
  // dessiné par son propre module, on se contente de les déplacer ici
  const graphes = bloc.querySelectorAll(
    ':scope > div.d-wrap[data-wrap="radar"], :scope > div.d-wrap[data-wrap="pizza"]'
  );
  if (graphes.length) {
    const zone = creer("div", `fms-joueur__graphes --n${Math.min(graphes.length, 2)}`);
    graphes.forEach((g) => zone.appendChild(g));
    racine.appendChild(zone);
  }

  bloc.classList.add("fms-joueur-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_joueur) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="joueur"]').forEach((b) => {
          normaliser(b);
          rendreJoueur(b);
        });
    },
    { id: "fms-joueur" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_joueur",
      group: "extras",
      icon: "id-card",
      title: themePrefix("joueur.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=joueur nom="Prénom Nom" numero="10"]\n',
          "\n[/wrap]",
          themePrefix("joueur.exemple"),
          { multiline: false }
        ),
    });
  });
});
