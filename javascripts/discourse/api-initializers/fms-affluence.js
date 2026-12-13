// Module « affluence » du FMSLife Pack : suivi des spectateurs saison par saison
//
//   [wrap=affluence club="Vianense" stade="Estádio Dr. José de Matos" capacite="12000"]
//   ![photo du stade](upload://…)
//   2050/51 | 4 120 | 7 850
//   2051/52 | 6 540 | 10 200
//   2052/53 | 9 870 | 12 000 | 15000
//   Record | 12 000 | :porto: FC Porto, 2052/53
//   [/wrap]
//
//  - une ligne par saison : « saison | moyenne | [meilleure affluence]
//    | [capacité] ». La capacité d'une ligne remplace celle de l'attribut
//    (agrandissement du stade)
//  - une ligne « Record | nombre | contexte » : record historique
//  - nombres : « 6 540 », « 6.540 », « 6540 », « 6,5k »
//  - première image : photo du stade (bandeau)
//  - les autres lignes : texte sous le visuel
//  - attributs : club, stade, capacite, titre (« Affluence »)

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
    return {
      photos: noeuds.filter(estPhoto),
      champs: champs.map((c) => {
        const utiles = c.filter((n) => !estPhoto(n));
        return {
          noeuds: utiles,
          texte: utiles
            .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
            .join("")
            .replace(/\s+/g, " ")
            .trim(),
        };
      }),
    };
  });
}

// « 6 540 », « 6.540 », « 6,540 », « 6540 », « 6,5k »
export function nombre(t) {
  const s = (t || "").replace(/[\s  ]/g, "").toLowerCase();
  let m = s.match(/^(\d+(?:[.,]\d+)?)k$/);
  if (m) {
    return Math.round(parseFloat(m[1].replace(",", ".")) * 1000);
  }
  m = s.match(/^\d{1,3}(?:[.,]\d{3})+$/);
  if (m) {
    return Number(s.replace(/[.,]/g, ""));
  }
  return /^\d+$/.test(s) ? Number(s) : NaN;
}

const fr = (n) => Math.round(n).toLocaleString("fr-FR").replace(/ /g, " ");

const RECORD = /^record/i;

function nettoyer(img) {
  ["width", "height", "style", "srcset"].forEach((a) => img.removeAttribute(a));
  return img;
}

export function rendreAffluence(bloc) {
  if (bloc.dataset.fmsAffluence === "ok") {
    return;
  }
  const d = bloc.dataset;
  const capaciteDefaut = nombre(d.capacite);
  const saisons = [];
  const photos = [];
  const textes = [];
  let record = null;

  lireLignes(bloc).forEach(({ photos: ph, champs }) => {
    photos.push(...ph);
    const c = champs.filter((x) => x.texte || x.noeuds.length);
    if (!c.length) {
      return;
    }
    if (c.length >= 2 && RECORD.test(c[0].texte) && !Number.isNaN(nombre(c[1].texte))) {
      record = { n: nombre(c[1].texte), contexte: c.slice(2) };
      return;
    }
    if (c.length >= 2 && !Number.isNaN(nombre(c[1].texte))) {
      const cap = c[3] ? nombre(c[3].texte) : NaN;
      saisons.push({
        saison: c[0].texte,
        moyenne: nombre(c[1].texte),
        max: c[2] ? nombre(c[2].texte) : NaN,
        capacite: Number.isNaN(cap) ? capaciteDefaut : cap,
      });
      return;
    }
    if (c.some((x) => x.texte)) {
      textes.push(champs.flatMap((x) => x.noeuds));
    }
  });

  if (!saisons.length) {
    return;
  }
  bloc.dataset.fmsAffluence = "ok";

  const der = saisons.at(-1);
  const prec = saisons.at(-2);
  const racine = creer("div", "fms-af fms-visuel");

  // --- bandeau
  const tete = creer("div", "fms-af__tete");
  const photo = photos[0];
  if (photo) {
    const img = photo.nodeName === "IMG" ? photo : photo.querySelector("img:not(.emoji)");
    const lien = img?.closest("a.lightbox")?.getAttribute("href");
    if (img) {
      if (lien) {
        img.src = lien;
      }
      const fond = creer("div", "fms-af__photo");
      fond.appendChild(nettoyer(img));
      tete.appendChild(fond);
      tete.classList.add("--photo");
    }
  }
  const txt = creer("div", "fms-af__textes");
  txt.appendChild(creer("div", "fms-af__surtitre", d.titre || "Affluence"));
  txt.appendChild(creer("div", "fms-af__stade", d.stade || d.club || "Stade"));
  const sous = [d.stade ? d.club : "", Number.isNaN(der.capacite) ? "" : `${fr(der.capacite)} places`]
    .filter(Boolean)
    .join(" · ");
  if (sous) {
    txt.appendChild(creer("div", "fms-af__sous", sous));
  }
  tete.appendChild(txt);
  racine.appendChild(tete);

  // --- chiffres clés
  const kpis = creer("div", "fms-af__kpis");
  const kpi = (valeur, libelle, extra, classe) => {
    const k = creer("div", `fms-af__kpi ${classe || ""}`);
    k.appendChild(creer("b", "", valeur));
    k.appendChild(creer("span", "", libelle));
    if (extra) {
      k.appendChild(extra);
    }
    kpis.appendChild(k);
  };
  let evo = null;
  if (prec) {
    const v = ((der.moyenne - prec.moyenne) / prec.moyenne) * 100;
    const r = Math.round(v);
    evo = creer("small", `fms-af__evo ${r > 0 ? "--hausse" : r < 0 ? "--baisse" : ""}`, `${r > 0 ? "▲ +" : r < 0 ? "▼ " : "= "}${r} % vs ${prec.saison}`);
  }
  kpi(fr(der.moyenne), `Moyenne ${der.saison}`, evo, "--principal");
  if (!Number.isNaN(der.capacite) && der.capacite > 0) {
    const taux = Math.min(100, Math.round((der.moyenne / der.capacite) * 100));
    const jauge = creer("span", "fms-af__jauge");
    const rempli = creer("i");
    rempli.style.width = `${taux}%`;
    jauge.appendChild(rempli);
    kpi(`${taux} %`, "Remplissage", jauge);
  }
  const meilleur = record?.n ?? Math.max(...saisons.map((s) => (Number.isNaN(s.max) ? s.moyenne : s.max)));
  const ctx = record?.contexte?.length ? creer("small", "fms-af__contexte") : null;
  record?.contexte?.forEach((c, i) => {
    if (i) {
      ctx.appendChild(document.createTextNode(" · "));
    }
    c.noeuds.forEach((n) => ctx.appendChild(n.nodeName === "IMG" ? nettoyer(n) : n));
  });
  kpi(fr(meilleur), "Record", ctx, "--record");
  if (saisons.length > 1) {
    const prog = Math.round(((der.moyenne - saisons[0].moyenne) / saisons[0].moyenne) * 100);
    kpi(`${prog > 0 ? "+" : ""}${prog} %`, `depuis ${saisons[0].saison}`);
  }
  racine.appendChild(kpis);

  // --- graphique
  const haut = Math.max(
    ...saisons.map((s) => Math.max(s.moyenne, Number.isNaN(s.max) ? 0 : s.max, Number.isNaN(s.capacite) ? 0 : s.capacite))
  );
  const graph = creer("div", "fms-af__graph");
  graph.style.setProperty("--n", saisons.length);
  saisons.forEach((s, i) => {
    const col = creer("div", `fms-af__col${i === saisons.length - 1 ? " --actuelle" : ""}`);
    const zone = creer("div", "fms-af__zone");
    if (!Number.isNaN(s.capacite)) {
      const cap = creer("span", "fms-af__cap");
      cap.style.height = `${(s.capacite / haut) * 100}%`;
      cap.title = `Capacité : ${fr(s.capacite)}`;
      zone.appendChild(cap);
    }
    if (!Number.isNaN(s.max)) {
      const mx = creer("span", "fms-af__max");
      mx.style.bottom = `${(s.max / haut) * 100}%`;
      mx.title = `Meilleure affluence : ${fr(s.max)}`;
      zone.appendChild(mx);
    }
    const barre = creer("span", "fms-af__barre");
    barre.style.height = `${(s.moyenne / haut) * 100}%`;
    barre.appendChild(creer("b", "", fr(s.moyenne)));
    zone.appendChild(barre);
    col.appendChild(zone);
    const lib = creer("span", "fms-af__saison");
    const court = s.saison.match(/^\d{2}(\d{2})\s*[/-]\s*(?:\d{2})?(\d{2})$/);
    lib.appendChild(creer("span", "--long", s.saison));
    lib.appendChild(creer("span", "--court", court ? `${court[1]}/${court[2]}` : s.saison));
    col.appendChild(lib);
    graph.appendChild(col);
  });
  racine.appendChild(graph);

  const legende = creer("div", "fms-af__legende");
  legende.appendChild(creer("span", "--moyenne", "Moyenne"));
  if (saisons.some((s) => !Number.isNaN(s.max))) {
    legende.appendChild(creer("span", "--max", "Meilleure affluence"));
  }
  if (saisons.some((s) => !Number.isNaN(s.capacite))) {
    legende.appendChild(creer("span", "--cap", "Capacité"));
  }
  racine.appendChild(legende);

  if (textes.length) {
    const t = creer("div", "fms-af__texte");
    textes.forEach((noeuds) => {
      const p = creer("p");
      noeuds.forEach((n) => p.appendChild(n));
      t.appendChild(p);
    });
    racine.appendChild(t);
  }

  bloc.classList.add("fms-af-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_affluence) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="affluence"]').forEach((b) => {
        normaliser(b);
        rendreAffluence(b);
      });
    },
    { id: "fms-affluence" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_affluence",
    icon: "people-group",
    title: themePrefix("affluence.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=affluence club="" stade="" capacite=""]\n',
        "\n[/wrap]",
        themePrefix("affluence.exemple"),
        { multiline: false }
      ),
  });
});
