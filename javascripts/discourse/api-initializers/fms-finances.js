// Module « finances » du FMSLife Pack : bilan financier d'un club
//
//   [wrap=finances club="Vianense" saison="2050/51"]
//   Solde bancaire | 48,2 M | 31 M
//   Budget transferts | 12 M / 35 M
//   Masse salariale | 1,8 M / 2,1 M
//   Revenus
//   :tv: Droits TV | 41 M | 36 M
//   :ticket: Billetterie | 22 M
//   Transferts | 30 M
//   Dépenses
//   Salaires | 38 M | 33 M
//   Transferts | 45 M
//   [/wrap]
//
//  - avant la première section : indicateurs clés « libellé | valeur
//    [| valeur précédente ou variation %] » ; « 12 M / 35 M » donne une jauge
//    (utilisé / plafond)
//  - ligne sans « | » : section. « Revenus / Recettes / Entrées » et
//    « Dépenses / Charges / Sorties » sont totalisées, et le résultat
//    (revenus − dépenses) s'affiche dans l'en-tête
//  - ligne de section « libellé | montant [| précédent ou %] » : barre
//    proportionnelle, part de la section, variation
//  - montants : « 22 M », « 850 k€ », « 1,2 Md », « 1 200 000 », « -3 M »
//  - attributs : club, saison, titre (« Finances »), devise (« € »)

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
    .filter((c) => c.length > 1 || c[0].texte || c[0].noeuds.some((n) => n.nodeName === "IMG"));
}

// « 22 M » → 22e6 ; « 850 k€ » → 850e3 ; « 1,2 Md » → 1.2e9 ; « 1 200 000 » ;
// « -3 M » ; « 1.5M » ; « 1.200.000 »
const MONTANT =
  /([-−–]?)\s*(\d[\d\s  .,]*)\s*(mds?|milliards?|bn|b|m€|m|millions?|k€|k|milliers?)?(?![a-z])/i;

export function montant(t) {
  const m = (t || "").match(MONTANT);
  if (!m) {
    return null;
  }
  let n = m[2].replace(/[\s  ]/g, "").replace(/[.,]$/, "");
  if (n.includes(",")) {
    n = n.replace(/\./g, "").replace(",", ".");
  } else if ((n.match(/\./g) || []).length > 1 || (/^\d{1,3}\.\d{3}$/.test(n) && !m[3])) {
    n = n.replace(/\./g, "");
  }
  let v = parseFloat(n);
  if (isNaN(v)) {
    return null;
  }
  const u = (m[3] || "").toLowerCase();
  if (/^(md|mds|milliard|milliards|bn|b)$/.test(u)) {
    v *= 1e9;
  } else if (/^(m|m€|million|millions)$/.test(u)) {
    v *= 1e6;
  } else if (/^(k|k€|millier|milliers)$/.test(u)) {
    v *= 1e3;
  }
  return m[1] ? -v : v;
}

function formater(v, devise) {
  const a = Math.abs(v);
  const f = (x, d) => x.toLocaleString("fr-FR", { maximumFractionDigits: d });
  let t;
  if (a >= 1e9) {
    t = `${f(v / 1e9, 2)} Md`;
  } else if (a >= 1e6) {
    t = `${f(v / 1e6, 1)} M`;
  } else if (a >= 1e3) {
    t = `${f(v / 1e3, 0)} k`;
  } else {
    t = f(v, 0);
  }
  return devise ? `${t} ${devise}` : t;
}

// variation : « +12 % » ou montant précédent
function variation(courant, texte) {
  if (!texte) {
    return null;
  }
  if (/%/.test(texte)) {
    const m = texte.replace(",", ".").match(/([-−+]?)\s*(\d+(?:\.\d+)?)/);
    return m ? (m[1] === "-" || m[1] === "−" ? -1 : 1) * parseFloat(m[2]) : null;
  }
  const avant = montant(texte);
  if (avant === null || courant === null || !avant) {
    return null;
  }
  return ((courant - avant) / Math.abs(avant)) * 100;
}

function pastilleVariation(pct, inverse) {
  const el = creer("span", "fms-finances__var");
  const r = Math.round(pct * 10) / 10;
  if (Math.abs(r) < 0.05) {
    el.classList.add("--stable");
    el.textContent = "= 0 %";
    return el;
  }
  const bon = inverse ? r < 0 : r > 0;
  el.classList.add(bon ? "--bon" : "--mauvais");
  el.textContent = `${r > 0 ? "▲" : "▼"} ${Math.abs(r).toLocaleString("fr-FR")} %`;
  return el;
}

const typeSection = (t) => {
  const s = t.toLowerCase();
  if (/revenu|recette|entr[ée]e|produit|gain/.test(s)) {
    return "revenus";
  }
  if (/d[ée]pense|charge|sortie|co[uû]t/.test(s)) {
    return "depenses";
  }
  return "";
};

export function rendreFinances(bloc) {
  if (bloc.dataset.fmsFinances === "ok") {
    return;
  }
  const d = bloc.dataset;
  const devise = d.devise ?? "€";
  const lignes = lireLignes(bloc);

  const indicateurs = [];
  const sections = [];
  lignes.forEach((champs) => {
    if (champs.length === 1) {
      sections.push({ titre: champs[0].noeuds, texte: champs[0].texte, type: typeSection(champs[0].texte), lignes: [] });
      return;
    }
    const valeur = champs[1].texte;
    const jauge = valeur.split("/");
    const ligne = {
      libelle: champs[0].noeuds,
      valeur,
      montant: montant(jauge[0]),
      plafond: jauge.length === 2 ? montant(jauge[1]) : null,
      precedent: champs[2]?.texte || "",
    };
    if (sections.length) {
      sections.at(-1).lignes.push(ligne);
    } else {
      indicateurs.push(ligne);
    }
  });

  if (!indicateurs.length && !sections.some((s) => s.lignes.length)) {
    return;
  }
  bloc.dataset.fmsFinances = "ok";

  const somme = (s) => s.lignes.reduce((a, l) => a + (l.montant || 0), 0);
  const revenus = sections.filter((s) => s.type === "revenus");
  const depenses = sections.filter((s) => s.type === "depenses");
  const totRev = revenus.reduce((a, s) => a + somme(s), 0);
  const totDep = depenses.reduce((a, s) => a + Math.abs(somme(s)), 0);

  const racine = creer("div", "fms-finances fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-finances__tete");
  const g = creer("div", "fms-finances__textes");
  g.appendChild(creer("div", "fms-finances__titre", d.titre || "Finances"));
  const sous = [d.club, d.saison].filter(Boolean).join(" · ");
  if (sous) {
    g.appendChild(creer("div", "fms-finances__club", sous));
  }
  tete.appendChild(g);
  if (revenus.length && depenses.length) {
    const res = totRev - totDep;
    const r = creer("div", `fms-finances__resultat ${res >= 0 ? "--positif" : "--negatif"}`);
    r.appendChild(creer("b", "", `${res > 0 ? "+" : res < 0 ? "−" : ""}${formater(Math.abs(res), devise)}`));
    r.appendChild(creer("span", "", res >= 0 ? "Bénéfice" : "Déficit"));
    tete.appendChild(r);
  }
  racine.appendChild(tete);

  // revenus contre dépenses
  if (revenus.length && depenses.length && (totRev || totDep)) {
    const max = Math.max(totRev, totDep);
    const comp = creer("div", "fms-finances__comparaison");
    [
      ["Revenus", totRev, "--revenus"],
      ["Dépenses", totDep, "--depenses"],
    ].forEach(([nom, v, c]) => {
      const l = creer("div", `fms-finances__comp ${c}`);
      l.appendChild(creer("span", "fms-finances__comp-nom", nom));
      const piste = creer("span", "fms-finances__piste");
      const barre = creer("span", "fms-finances__barre");
      barre.style.width = `${(v / max) * 100}%`;
      piste.appendChild(barre);
      l.appendChild(piste);
      l.appendChild(creer("b", "", formater(v, devise)));
      comp.appendChild(l);
    });
    racine.appendChild(comp);
  }

  // --- indicateurs clés
  if (indicateurs.length) {
    const grille = creer("div", "fms-finances__indicateurs");
    indicateurs.forEach((l) => {
      const t = creer("div", "fms-finances__kpi");
      const lib = creer("div", "fms-finances__kpi-nom");
      l.libelle.forEach((n) => lib.appendChild(n));
      t.appendChild(lib);
      if (l.plafond) {
        const ratio = l.montant / l.plafond;
        const val = creer("div", "fms-finances__kpi-valeur");
        val.appendChild(creer("b", "", l.valeur.split("/")[0].trim()));
        val.appendChild(creer("span", "", ` / ${l.valeur.split("/")[1].trim()}`));
        t.appendChild(val);
        const piste = creer("div", "fms-finances__jauge");
        const barre = creer("span", ratio > 0.9 ? "--rouge" : ratio > 0.75 ? "--orange" : "--vert");
        barre.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
        piste.appendChild(barre);
        t.appendChild(piste);
        t.appendChild(
          creer("div", "fms-finances__kpi-sous", `${Math.round(ratio * 100)} % utilisé · reste ${formater(Math.max(0, l.plafond - l.montant), devise)}`)
        );
      } else {
        const val = creer("div", "fms-finances__kpi-valeur");
        if (l.montant !== null && l.montant < 0) {
          val.classList.add("--negatif");
        }
        val.appendChild(creer("b", "", l.valeur));
        const pct = variation(l.montant, l.precedent);
        if (pct !== null) {
          val.appendChild(pastilleVariation(pct, false));
        }
        t.appendChild(val);
        if (l.precedent && !/%/.test(l.precedent)) {
          t.appendChild(creer("div", "fms-finances__kpi-sous", `avant : ${l.precedent}`));
        }
      }
      grille.appendChild(t);
    });
    racine.appendChild(grille);
  }

  // --- sections
  sections
    .filter((s) => s.lignes.length)
    .forEach((s) => {
      const sec = creer("div", `fms-finances__section${s.type ? ` --${s.type}` : ""}`);
      const tot = s.lignes.reduce((a, l) => a + Math.abs(l.montant || 0), 0);
      const h = creer("div", "fms-finances__section-tete");
      const nom = creer("span");
      s.titre.forEach((n) => nom.appendChild(n));
      h.appendChild(nom);
      if (tot) {
        h.appendChild(creer("b", "", formater(tot, devise)));
      }
      sec.appendChild(h);

      const max = Math.max(...s.lignes.map((l) => Math.abs(l.montant || 0)), 1);
      s.lignes.forEach((l) => {
        const li = creer("div", "fms-finances__ligne");
        const lib = creer("span", "fms-finances__libelle");
        l.libelle.forEach((n) => lib.appendChild(n));
        li.appendChild(lib);
        const piste = creer("span", "fms-finances__piste");
        const barre = creer("span", "fms-finances__barre");
        barre.style.width = `${(Math.abs(l.montant || 0) / max) * 100}%`;
        piste.appendChild(barre);
        li.appendChild(piste);
        const val = creer("span", "fms-finances__valeur");
        val.appendChild(creer("b", "", l.valeur));
        if (tot && l.montant !== null) {
          val.appendChild(creer("small", "", `${Math.round((Math.abs(l.montant) / tot) * 100)} %`));
        }
        li.appendChild(val);
        const pct = variation(l.montant, l.precedent);
        const v = creer("span", "fms-finances__evol");
        if (pct !== null) {
          v.appendChild(pastilleVariation(pct, s.type === "depenses"));
        }
        li.appendChild(v);
        sec.appendChild(li);
      });
      racine.appendChild(sec);
    });

  bloc.classList.add("fms-finances-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_finances) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="finances"]').forEach((b) => {
        normaliser(b);
        rendreFinances(b);
      });
    },
    { id: "fms-finances" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_finances",
    icon: "coins",
    title: themePrefix("finances.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=finances club="" saison=""]\n',
        "\n[/wrap]",
        themePrefix("finances.exemple"),
        { multiline: false }
      ),
  });
});
