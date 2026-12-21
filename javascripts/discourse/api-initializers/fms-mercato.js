// Module « mercato » du FMSLife Pack : arrivées, départs et bilan financier
//
//   [wrap=mercato titre="Mercato été 2045"]
//   Arrivées
//   :brazil: Vitor Roque | :barcabadge: FC Barcelone | 40 M€
//   :portugal: Rodrigo Mora | :porto: FC Porto | prêt
//   Départs
//   :portugal: Gonçalo Inácio | :real_madrid_cf: Real Madrid | 65 M€ | clause
//   :spain: Álex Moreno | | libre
//   [/wrap]
//
// Une ligne « Arrivées » puis une ligne « Départs » ouvrent chaque section
// (pas de + / - en début de ligne : le forum en ferait une liste à puces ;
// les listes sont quand même lues). « IN » / « OUT » devant le nom forcent le sens.
// Une ligne par transfert : joueur | club | montant | détail
//  - joueur : drapeau et/ou photo envoyée, puis le nom
//  - club : celui d'où il vient (arrivée) ou où il va (départ), logo et/ou nom
//  - montant : 40 M€, 12,5 M€, 800 k€… ou un mot : prêt, libre, retour (de prêt)
//  - détail facultatif : clause, bonus, option d'achat…
// Type reconnu dans le montant ou le détail : prêt, libre, clause, retour ;
// sinon achat. Bilan automatique : dépenses, recettes, solde.
// Attribut facultatif devise="£" (par défaut €).
//
// Variante style="records" : classement des plus gros achats et ventes
//   [wrap=mercato style="records" titre="Records du club"]
//   Achats
//   :real_valladolid: :ar: :it: Damian Muller | :arsenal: Arsenal CF | 18 M€ | 20 ans | 2051
//   Ventes
//   :real_valladolid: :es: Pep Gironès | :real_madrid_cf: Real Madrid | 45 M€ | 23 ans | 2054
//   [/wrap]
//  - joueur : [logo de notre club] drapeau(x) Nom ; un logo de club (emoji
//    personnalisé qui n'est pas un drapeau) devant le nom = le club qui a
//    acheté ou vendu (utile quand on a dirigé plusieurs clubs)
//  - après le montant, dans n'importe quel ordre : âge (« 20 ans » ou « 20 »),
//    saison (« 2051 », « 2051/52 »), détail libre
//  - rangé du plus cher au moins cher (ordre="ecrit" pour garder l'ordre),
//    podium or / argent / bronze, jauge proportionnelle au record
//  - limite="10" : n'affiche que les 10 premiers de chaque section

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

function propre(img) {
  const c = img.cloneNode(true);
  c.removeAttribute("width");
  c.removeAttribute("height");
  c.removeAttribute("style");
  return c;
}

// lignes (paragraphes et éléments de liste) → champs au « | »
function lireLignes(bloc) {
  const lignes = [];
  const lirePara = (p) => {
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
  };
  bloc.querySelectorAll(":scope > p, :scope > ul > li, :scope > ol > li").forEach(lirePara);

  return lignes
    .map((noeuds) => {
      const champs = [{ imgs: [], texte: "" }];
      for (const n of noeuds) {
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img) {
          champs.at(-1).imgs.push(img);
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

const SENS = /^(in|out)\b\s*:?\s*/i;
const SECTION_ARRIVEES = /^(arriv|entr|recrue|in$)/i;
const SECTION_DEPARTS = /^(d[ée]part|sortie|out$)/i;

// « 40 M€ », « 12,5M », « 800 k€ », « 1,2 Md€ » → montant en millions
function lireMontant(texte) {
  const m = (texte || "")
    .replace(/\s/g, "")
    .match(/(\d+(?:[.,]\d+)?)(md|mds|m|k)?/i);
  if (!m) {
    return null;
  }
  const v = parseFloat(m[1].replace(",", "."));
  const unite = (m[2] || "").toLowerCase();
  if (unite.startsWith("md")) {
    return v * 1000;
  }
  if (unite === "m") {
    return v;
  }
  if (unite === "k") {
    return v / 1000;
  }
  return v >= 1000 ? v / 1e6 : v;
}

function formater(millions, devise) {
  const abs = Math.abs(millions);
  if (abs < 0.0005) {
    return `0 ${devise}`;
  }
  const texte =
    abs >= 1
      ? `${(Math.round(abs * 10) / 10).toString().replace(".", ",")} M${devise}`
      : `${Math.round(abs * 1000)} k${devise}`;
  return texte;
}

const TYPES = [
  { cle: "retour", re: /retour/i, libelle: "Retour de prêt" },
  { cle: "pret", re: /pr[eê]t|loan/i, libelle: "Prêt" },
  { cle: "libre", re: /libre|gratuit|free|fin de contrat/i, libelle: "Libre" },
  { cle: "clause", re: /clause/i, libelle: "Clause" },
];

function ligneTransfert(champs, devise, section) {
  const [joueur, club, montant, detail] = champs;
  const m = joueur.texte.match(SENS);
  const arrivee = m ? /^in/i.test(m[1]) : section;
  const nom = m ? joueur.texte.slice(m[0].length) : joueur.texte;
  const texteType = `${montant?.texte || ""} ${detail?.texte || ""}`;
  const type = TYPES.find((t) => t.re.test(texteType));
  const valeur = lireMontant(montant?.texte);

  const row = creer("div", `fms-mercato__ligne --${type?.cle || "achat"}`);

  // même flèche dessinée pour les deux sens (les caractères ↘ ↗ n'ont pas la
  // même taille selon la police) ; le CSS la tourne pour les départs
  const fleche = creer("span", "fms-mercato__fleche");
  fleche.innerHTML =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3 L13 13 M13 5.5 V13 H5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  row.appendChild(fleche);

  const blocJoueur = creer("span", "fms-mercato__joueur");
  const imgs = joueur.imgs || [];
  const photo = imgs.find((i) => !i.classList.contains("emoji"));
  if (photo) {
    const v = creer("span", "fms-mercato__photo");
    v.appendChild(propre(photo));
    row.appendChild(v);
  }
  imgs
    .filter((i) => i.classList.contains("emoji"))
    .slice(0, 2)
    .forEach((i) => blocJoueur.appendChild(propre(i)));
  blocJoueur.appendChild(creer("span", "fms-mercato__nom", nom || "?"));
  row.appendChild(blocJoueur);

  const blocClub = creer("span", "fms-mercato__club");
  if (club?.imgs?.length || club?.texte) {
    blocClub.appendChild(creer("span", "fms-mercato__sens", arrivee ? "de" : "vers"));
    (club.imgs || []).slice(0, 1).forEach((i) => blocClub.appendChild(propre(i)));
    if (club.texte) {
      blocClub.appendChild(creer("span", "", club.texte));
    }
  }
  row.appendChild(blocClub);

  const droite = creer("span", "fms-mercato__droite");
  if (valeur !== null) {
    droite.appendChild(creer("span", "fms-mercato__montant", formater(valeur, devise)));
  }
  if (type) {
    droite.appendChild(creer("span", "fms-mercato__type", type.libelle));
  } else if (valeur === null && montant?.texte) {
    droite.appendChild(creer("span", "fms-mercato__type", montant.texte));
  }
  if (detail?.texte && !(type && type.re.test(detail.texte) && detail.texte.length < 12)) {
    droite.appendChild(creer("span", "fms-mercato__detail", detail.texte));
  }
  row.appendChild(droite);

  return { row, arrivee, valeur: type?.cle === "libre" || type?.cle === "retour" ? 0 : valeur || 0 };
}

function colonne(titre, classe, lignes) {
  const col = creer("div", `fms-mercato__colonne ${classe}`);
  const tete = creer("div", "fms-mercato__entete");
  tete.appendChild(creer("span", "fms-mercato__titrecol", titre));
  tete.appendChild(creer("span", "fms-mercato__compte", `${lignes.length}`));
  col.appendChild(tete);
  if (lignes.length) {
    lignes.forEach((l) => col.appendChild(l.row));
  } else {
    col.appendChild(creer("div", "fms-mercato__vide", "Aucun mouvement"));
  }
  return col;
}

// --- variante records ---------------------------------------------------

const estDrapeau = (i) =>
  !i.classList.contains("emoji-custom") || /\/vb_emoji\//.test(i.getAttribute("src") || "");
const SAISON_R = /^(\d{4}(\s*[\/–-]\s*\d{2,4})?|\d{2}\/\d{2})$/;
const AGE_R = /^(\d{2})\s*(ans?)?$/i;

function ligneRecord(champs, section) {
  const [joueur, club, montant, ...reste] = champs;
  const m = joueur.texte.match(SENS);
  const achat = m ? /^in/i.test(m[1]) : section;
  const nom = (m ? joueur.texte.slice(m[0].length) : joueur.texte) || "?";
  const imgs = joueur.imgs || [];
  const nous = imgs.find((i) => i.classList.contains("emoji") && !estDrapeau(i)) || null;
  const drapeaux = imgs.filter((i) => i.classList.contains("emoji") && estDrapeau(i)).slice(0, 2);
  const photo = imgs.find((i) => !i.classList.contains("emoji")) || null;
  let age = null;
  let saison = null;
  const details = [];
  reste.forEach((c) => {
    const t = c.texte;
    if (!t) {
      return;
    }
    if (!saison && SAISON_R.test(t) && !/^\d{2}$/.test(t)) {
      saison = t;
    } else if (!age && AGE_R.test(t) && +t.match(AGE_R)[1] >= 14 && +t.match(AGE_R)[1] <= 45) {
      age = t.match(AGE_R)[1];
    } else {
      details.push(t);
    }
  });
  const type = TYPES.find((t) => t.re.test(`${montant?.texte || ""} ${details.join(" ")}`));
  return { achat, nom, nous, drapeaux, photo, club, valeur: lireMontant(montant?.texte), texteMontant: montant?.texte || "", age, saison, details, type };
}

function sectionRecords(titre, classe, lignes, devise, limite) {
  const sec = creer("section", `fms-records__section ${classe}`);
  const tete = creer("div", "fms-records__entete");
  tete.appendChild(creer("span", "fms-records__titrecol", titre));
  const total = lignes.reduce((a, l) => a + (l.valeur || 0), 0);
  if (lignes.length) {
    tete.appendChild(creer("span", "fms-records__resume", `${lignes.length} transfert${lignes.length > 1 ? "s" : ""} · ${formater(total, devise)}`));
  }
  sec.appendChild(tete);
  if (!lignes.length) {
    sec.appendChild(creer("div", "fms-mercato__vide", "Aucun transfert"));
    return sec;
  }
  const max = Math.max(...lignes.map((l) => l.valeur || 0)) || 1;
  lignes.slice(0, limite || lignes.length).forEach((l, k) => {
    const row = creer("div", `fms-records__ligne${k < 3 ? ` --podium --p${k + 1}` : ""}`);
    row.style.setProperty("--i", k);
    row.style.setProperty("--part", `${Math.max(4, Math.round(((l.valeur || 0) / max) * 100))}%`);
    row.appendChild(creer("span", "fms-records__rang", String(k + 1)));

    const id = creer("span", "fms-records__id");
    if (l.photo) {
      const ph = creer("span", "fms-records__photo");
      ph.appendChild(propre(l.photo));
      id.appendChild(ph);
    } else if (l.nous) {
      const n = creer("span", "fms-records__nous");
      n.appendChild(propre(l.nous));
      id.appendChild(n);
    }
    const txt = creer("span", "fms-records__txt");
    const ligneNom = creer("span", "fms-records__nom");
    l.drapeaux.forEach((d) => ligneNom.appendChild(propre(d)));
    ligneNom.appendChild(creer("b", "", l.nom));
    txt.appendChild(ligneNom);
    const sous = creer("span", "fms-records__sous");
    if (l.club?.imgs?.length || l.club?.texte) {
      sous.appendChild(creer("span", "fms-records__sens", l.achat ? "de" : "vers"));
      (l.club.imgs || []).slice(0, 1).forEach((i) => sous.appendChild(propre(i)));
      if (l.club.texte) {
        sous.appendChild(creer("span", "fms-records__club", l.club.texte));
      }
    }
    if (l.photo && l.nous) {
      sous.appendChild(creer("span", "fms-records__point", "·"));
      sous.appendChild(propre(l.nous));
    }
    txt.appendChild(sous);
    id.appendChild(txt);
    row.appendChild(id);

    const puces = creer("span", "fms-records__puces");
    if (l.age) {
      puces.appendChild(creer("span", "fms-records__puce", `${l.age} ans`));
    }
    if (l.saison) {
      puces.appendChild(creer("span", "fms-records__puce --saison", l.saison));
    }
    if (l.type) {
      puces.appendChild(creer("span", `fms-records__puce --${l.type.cle}`, l.type.libelle));
    }
    l.details
      .filter((t) => !(l.type && l.type.re.test(t) && t.length < 12))
      .forEach((t) => puces.appendChild(creer("span", "fms-records__puce --detail", t)));
    row.appendChild(puces);

    const mt = creer("span", "fms-records__montant");
    mt.appendChild(creer("b", "", l.valeur !== null ? formater(l.valeur, l.devise) : l.texteMontant || "—"));
    mt.appendChild(creer("span", "fms-records__jauge"));
    row.appendChild(mt);
    sec.appendChild(row);
  });
  return sec;
}

function rendreRecords(bloc) {
  const d = bloc.dataset;
  const devise = d.devise || "€";
  let section = true;
  const tout = [];
  lireLignes(bloc).forEach((c) => {
    const t = c[0].texte.replace(/[:\s]+$/, "");
    if (c.length === 1 && !c[0].imgs.length && (SECTION_ARRIVEES.test(t) || SECTION_DEPARTS.test(t) || /^achat/i.test(t) || /^vente/i.test(t))) {
      section = SECTION_ARRIVEES.test(t) || /^achat/i.test(t);
      return;
    }
    if (c.length < 3) {
      return;
    }
    const l = ligneRecord(c, section);
    l.devise = devise;
    tout.push(l);
  });
  const trier = (l) => (/^ecrit$/i.test((d.ordre || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? l : [...l].sort((a, b) => (b.valeur || 0) - (a.valeur || 0)));
  const achats = trier(tout.filter((l) => l.achat));
  const ventes = trier(tout.filter((l) => !l.achat));
  const limite = parseInt(d.limite, 10) || 0;

  // suivi sur tout le récit : période couverte et clubs concernés
  const clubs = new Map();
  tout.forEach((l) => {
    if (l.nous) {
      const k = l.nous.getAttribute("title") || l.nous.getAttribute("src");
      const c = clubs.get(k) || { img: l.nous, n: 0 };
      c.n++;
      clubs.set(k, c);
    }
  });
  const annee = (t) => parseInt((t || "").match(/\d{2,4}/)?.[0], 10);
  const saisons = tout.filter((l) => l.saison).sort((a, b) => annee(a.saison) - annee(b.saison));
  const periode = saisons.length
    ? saisons[0].saison === saisons.at(-1).saison
      ? saisons[0].saison
      : `${saisons[0].saison} → ${saisons.at(-1).saison}`
    : "";

  const racine = creer("div", "fms-mercato fms-records fms-visuel");
  const tete = creer("div", "fms-records__tete");
  tete.appendChild(creer("span", "fms-records__surtitre", ["Records de transferts", periode].filter(Boolean).join(" · ")));
  tete.appendChild(creer("span", "fms-records__titre", d.titre || (clubs.size > 1 ? "Records du récit" : "Records du club")));
  if (clubs.size > 1) {
    const l = creer("span", "fms-records__clubs");
    clubs.forEach((c) => {
      const x = creer("span", "fms-records__clubpuce");
      x.appendChild(propre(c.img));
      x.appendChild(creer("b", "", `${c.n}`));
      x.title = `${c.n} transfert${c.n > 1 ? "s" : ""}`;
      l.appendChild(x);
    });
    tete.appendChild(l);
  }
  racine.appendChild(tete);

  // record absolu de chaque sens, en grand
  const cartes = creer("div", "fms-records__cartes");
  [
    [achats[0], "Record d'achat", "--achat"],
    [ventes[0], "Record de vente", "--vente"],
  ].forEach(([l, lib, cl]) => {
    if (!l) {
      return;
    }
    const c = creer("div", `fms-records__carte ${cl}`);
    c.appendChild(creer("span", "fms-records__carte-lib", lib));
    c.appendChild(creer("b", "fms-records__carte-val", l.valeur !== null ? formater(l.valeur, devise) : l.texteMontant));
    const qui = creer("span", "fms-records__carte-qui");
    l.drapeaux.slice(0, 1).forEach((x) => qui.appendChild(propre(x)));
    qui.appendChild(creer("span", "", `${l.nom}${l.saison ? ` · ${l.saison}` : ""}`));
    c.appendChild(qui);
    cartes.appendChild(c);
  });
  if (cartes.childNodes.length) {
    racine.appendChild(cartes);
  }

  if (achats.length || !ventes.length) {
    racine.appendChild(sectionRecords("Achats", "--achats", achats, devise, limite));
  }
  if (ventes.length) {
    racine.appendChild(sectionRecords("Ventes", "--ventes", ventes, devise, limite));
  }

  bloc.classList.add("fms-mercato-source");
  bloc.appendChild(racine);
}

export function rendreMercato(bloc) {
  if (bloc.dataset.fmsMercato === "ok") {
    return;
  }
  bloc.dataset.fmsMercato = "ok";
  if (/^records?$/i.test((bloc.dataset.style || "").trim())) {
    rendreRecords(bloc);
    return;
  }

  const devise = bloc.dataset.devise || "€";
  let section = true;
  const tout = [];
  lireLignes(bloc).forEach((c) => {
    const t = c[0].texte.replace(/[:\s]+$/, "");
    if (c.length === 1 && !c[0].imgs.length && (SECTION_ARRIVEES.test(t) || SECTION_DEPARTS.test(t))) {
      section = SECTION_ARRIVEES.test(t);
      return;
    }
    tout.push(ligneTransfert(c, devise, section));
  });
  const arrivees = tout.filter((l) => l.arrivee);
  const departs = tout.filter((l) => !l.arrivee);

  const racine = creer("div", "fms-mercato fms-visuel");
  if (bloc.dataset.titre) {
    const tete = creer("div", "fms-mercato__tete");
    tete.appendChild(creer("span", "fms-mercato__titre", bloc.dataset.titre));
    racine.appendChild(tete);
  }

  const grille = creer("div", "fms-mercato__grille");
  grille.appendChild(colonne("Arrivées", "--arrivees", arrivees));
  grille.appendChild(colonne("Départs", "--departs", departs));
  racine.appendChild(grille);

  // bilan
  const depenses = arrivees.reduce((s, l) => s + l.valeur, 0);
  const recettes = departs.reduce((s, l) => s + l.valeur, 0);
  const solde = recettes - depenses;
  if (bloc.dataset.bilan !== "non") {
    const bilan = creer("div", "fms-mercato__bilan");
    [
      ["Dépenses", formater(depenses, devise), "--depenses"],
      ["Recettes", formater(recettes, devise), "--recettes"],
      [
        "Solde",
        `${solde > 0 ? "+" : solde < 0 ? "−" : ""}${formater(solde, devise)}`,
        solde >= 0 ? "--positif" : "--negatif",
      ],
    ].forEach(([lib, val, cl]) => {
      const b = creer("div", `fms-mercato__chiffre ${cl}`);
      b.appendChild(creer("span", "fms-mercato__libelle", lib));
      b.appendChild(creer("span", "fms-mercato__valeur", val));
      bilan.appendChild(b);
    });
    racine.appendChild(bilan);
  }

  bloc.classList.add("fms-mercato-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_mercato) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="mercato"]').forEach((b) => {
          normaliser(b);
          rendreMercato(b);
        });
    },
    { id: "fms-mercato" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_mercato",
    icon: "right-left",
    title: themePrefix("mercato.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=mercato titre="Mercato"]\n',
        "\n[/wrap]",
        themePrefix("mercato.exemple"),
        { multiline: false }
      ),
  });
});
