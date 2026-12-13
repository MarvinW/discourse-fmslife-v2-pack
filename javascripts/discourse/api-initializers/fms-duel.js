// Module « duel » du FMSLife Pack : deux joueurs (ou deux clubs) face à face
//
//   [wrap=duel titre="Le duel de la finale"]
//   ![Mata](upload://…) ![Pereira](upload://…)
//   :vianense: Sérgio Mata #7c3aed | :sporting: Rui Pereira #16a34a
//   Vianense · BT · 21 ans | Sporting CP · BT · 24 ans
//   Buts | 34 | 28
//   Passes décisives | 9 | 12
//   Note moyenne | 7,62 | 7,41
//   Cartons jaunes | 3 | 7 | -
//   Valeur | 38 M€ | 45 M€
//   Avantage Mata, plus décisif dans les grands matchs.
//   [/wrap]
//
//  - images seules sur une ligne : photos (la 1re à gauche, la 2e à droite)
//  - 1re ligne à deux colonnes : les noms (logo/émoji, couleur « #hex »
//    facultative en fin de nom) ; 2e ligne à deux colonnes : sous-titres
//  - lignes à trois colonnes : statistique | gauche | droite ; une 4e colonne
//    « - » (ou « inv ») indique que la plus petite valeur l'emporte
//  - lignes sans « | » : verdict, en bas
//  - le nombre de statistiques remportées par chacun est calculé
//  - sans photo, le logo (émoji ou image) placé devant le nom s'affiche en
//    grand : pratique pour un duel de clubs
//  - style="derby" : ambiance guerrière (feu, épées croisées, braises) ;
//    le titre s'affiche sous « DERBY »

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

// texte d'un nœud, sans la légende des grandes images : une fois publiée,
// une grande image est enveloppée (div.lightbox-wrapper) avec son nom de
// fichier et ses dimensions dans un .meta caché, à ne pas lire comme du texte
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estEmoji = (img) => img.classList.contains("emoji");

// lignes du bloc : chaque champ garde ses nœuds (émojis, gras…)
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
      return champs.map((c) => {
        const imgs = [];
        c.forEach((n) => {
          if (n.nodeName === "IMG") {
            imgs.push(n);
          } else if (n.querySelectorAll) {
            imgs.push(...n.querySelectorAll("img:not(.avatar)"));
          }
        });
        return {
          noeuds: c,
          imgs,
          texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
        };
      });
    })
    .filter((c) => c.length > 1 || c[0].texte || c[0].imgs.length);
}

// épées croisées (ambiance derby)
const EPEES =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l17 17M4 4h5M4 4v5"/><path d="M28 4L11 21M28 4h-5M28 4v5"/><path d="M18.5 23.5l5-5M8.5 18.5l5 5"/><path d="M22 23l4 4M10 23l-4 4"/></g></svg>';

// « 38 M€ » → 38 ; « 7,62 » → 7.62 ; « 1 200 » → 1200
function nombre(t) {
  const m = (t || "").replace(/[\s  ]/g, "").match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
}

// nom : nœuds du champ, sans la couleur « #hex » finale. Le forum transforme
// « #a78bfa » en hashtag (<span class="hashtag-raw"> ou lien de hashtag) :
// on retire aussi bien ce nœud que le texte brut.
const HEX = /\s*#[0-9a-f]{3,8}\s*$/i;

function lireNom(champ) {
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
  return { noeuds, couleur: c ? c[1] : "" };
}

export function rendreDuel(bloc) {
  if (bloc.dataset.fmsDuel === "ok") {
    return;
  }
  const lignes = lireLignes(bloc);
  const stats = lignes.filter((c) => c.length >= 3);
  if (!stats.length) {
    return;
  }
  bloc.dataset.fmsDuel = "ok";

  const photos = [];
  const identites = [];
  const verdict = [];
  lignes.forEach((c) => {
    if (c.length === 2) {
      identites.push(c);
    } else if (c.length === 1) {
      const photosLigne = c[0].imgs.filter((i) => !estEmoji(i));
      if (!c[0].texte && photosLigne.length) {
        photos.push(...photosLigne);
      } else if (c[0].texte) {
        verdict.push(c[0]);
      }
    }
  });

  const derby = /^derby$/i.test(bloc.dataset.style || "");
  const racine = creer("div", `fms-duel fms-visuel${derby ? " --derby" : ""}`);
  const noms = identites[0] ? identites[0].map(lireNom) : [];
  noms.forEach((n, i) => {
    if (n.couleur) {
      racine.style.setProperty(i === 0 ? "--duel-a" : "--duel-b", n.couleur);
    }
  });

  if (derby) {
    racine.appendChild(creer("div", "fms-duel__braises"));
    const t = creer("div", "fms-duel__derby");
    t.appendChild(creer("span", "fms-duel__derby-mot", "Derby"));
    if (bloc.dataset.titre) {
      t.appendChild(creer("span", "fms-duel__titre", bloc.dataset.titre));
    }
    racine.appendChild(t);
  } else if (bloc.dataset.titre) {
    racine.appendChild(creer("div", "fms-duel__titre", bloc.dataset.titre));
  }

  // --- comptage des statistiques remportées
  const lignesStats = stats.map((c) => {
    const [lib, ca, cb, sens] = c;
    const a = nombre(ca.texte);
    const b = nombre(cb.texte);
    const inverse = /^(-|inv\w*|moins)$/i.test(sens?.texte || "");
    let gagnant = null;
    if (a !== null && b !== null && a !== b) {
      gagnant = (a > b) !== inverse ? "a" : "b";
    }
    return { lib, ca, cb, a, b, inverse, gagnant };
  });
  const score = {
    a: lignesStats.filter((s) => s.gagnant === "a").length,
    b: lignesStats.filter((s) => s.gagnant === "b").length,
  };

  // --- face-à-face
  const tete = creer("div", "fms-duel__tete");
  ["a", "b"].forEach((cote, i) => {
    const bloc_ = creer("div", `fms-duel__joueur --${cote}`);
    if (score[cote] > score[cote === "a" ? "b" : "a"]) {
      bloc_.classList.add("--devant");
    }
    // photo, sinon logo placé devant le nom (affiché en grand)
    let visuel = photos[i];
    let logo = false;
    if (!visuel && noms[i]) {
      const premier = noms[i].noeuds.find(
        (n) => n.nodeName === "IMG" || (n.nodeType === Node.TEXT_NODE && n.textContent.trim())
      );
      if (premier?.nodeName === "IMG") {
        visuel = premier;
        logo = true;
        noms[i].noeuds = noms[i].noeuds.filter((n) => n !== premier);
        ["width", "height", "style", "loading"].forEach((a) => visuel.removeAttribute(a));
      }
    }
    if (visuel) {
      const ph = creer("div", `fms-duel__photo${logo ? " --logo" : ""}`);
      ph.appendChild(visuel);
      bloc_.appendChild(ph);
    }
    const id = creer("div", "fms-duel__id");
    const nom = creer("div", "fms-duel__nom");
    (noms[i]?.noeuds || [document.createTextNode(cote === "a" ? "Joueur 1" : "Joueur 2")]).forEach((n) =>
      nom.appendChild(n)
    );
    id.appendChild(nom);
    const sous = identites[1]?.[i];
    if (sous?.texte) {
      const s = creer("div", "fms-duel__sous");
      sous.noeuds.forEach((n) => s.appendChild(n));
      id.appendChild(s);
    }
    bloc_.appendChild(id);
    tete.appendChild(bloc_);
    if (i === 0) {
      const sc = creer("div", "fms-duel__score");
      sc.appendChild(creer("span", "--a", String(score.a)));
      const vs = creer("span", "fms-duel__vs", derby ? "" : "VS");
      if (derby) {
        vs.innerHTML = EPEES;
      }
      sc.appendChild(vs);
      sc.appendChild(creer("span", "--b", String(score.b)));
      tete.appendChild(sc);
    }
  });
  racine.appendChild(tete);

  // --- statistiques
  const liste = creer("div", "fms-duel__stats");
  lignesStats.forEach((s) => {
    const l = creer("div", "fms-duel__stat");
    if (s.gagnant) {
      l.classList.add(`--${s.gagnant}`);
    }
    const va = creer("span", "fms-duel__val --a");
    s.ca.noeuds.forEach((n) => va.appendChild(n));
    const lib = creer("span", "fms-duel__lib");
    s.lib.noeuds.forEach((n) => lib.appendChild(n));
    const vb = creer("span", "fms-duel__val --b");
    s.cb.noeuds.forEach((n) => vb.appendChild(n));
    l.appendChild(va);
    l.appendChild(lib);
    l.appendChild(vb);

    // barre partagée : part de chacun (inversée si la plus petite gagne)
    if (s.a !== null && s.b !== null && (s.a > 0 || s.b > 0) && s.a >= 0 && s.b >= 0) {
      let pa = s.a / (s.a + s.b);
      if (s.inverse) {
        pa = s.a + s.b === 0 ? 0.5 : 1 - pa;
      }
      const barre = creer("div", "fms-duel__barre");
      const ba = creer("span", "--a");
      ba.style.width = `${(pa * 100).toFixed(1)}%`;
      const bb = creer("span", "--b");
      bb.style.width = `${((1 - pa) * 100).toFixed(1)}%`;
      barre.appendChild(ba);
      barre.appendChild(bb);
      l.appendChild(barre);
    }
    liste.appendChild(l);
  });
  racine.appendChild(liste);

  if (verdict.length) {
    const v = creer("div", "fms-duel__verdict");
    verdict.forEach((c, i) => {
      if (i > 0) {
        v.appendChild(document.createElement("br"));
      }
      c.noeuds.forEach((n) => v.appendChild(n));
    });
    racine.appendChild(v);
  }

  bloc.classList.add("fms-duel-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_duel) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="duel"]').forEach((b) => {
        normaliser(b);
        rendreDuel(b);
      });
    },
    { id: "fms-duel" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_duel",
      group: "extras",
      icon: "scale-balanced",
      title: themePrefix("duel.bouton"),
      perform: (e) =>
        e.applySurround('[wrap=duel titre="Le duel"]\n', "\n[/wrap]", themePrefix("duel.exemple"), {
          multiline: false,
        }),
    });
  });
});
