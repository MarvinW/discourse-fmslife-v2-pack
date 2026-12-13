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

export function rendreMercato(bloc) {
  if (bloc.dataset.fmsMercato === "ok") {
    return;
  }
  bloc.dataset.fmsMercato = "ok";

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

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_mercato",
      group: "extras",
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
});
