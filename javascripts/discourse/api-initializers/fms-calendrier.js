// Module « calendrier » du FMSLife Pack
//
//   [wrap=calendrier titre="Août 2044"]
//   12/08 | :supertaca: Supertaça | :sl_benfica: Benfica | 3-0 | S.Mata x2 !titre
//   19/08 | :europa: Ligue Europa | @ :fc_porto: Porto | 1-1 tab 4-3
//   26/08 | Liga | :farense: Farense | 21h00
//   [/wrap]
//
// Une ligne par match : date | compétition | adversaire | score | note
//  - compétition : seul son émoji s'affiche, tout à gauche (le nom en info-bulle ;
//    sans émoji, une abréviation)
//  - « @ » devant l'adversaire : match à l'extérieur (sinon à domicile)
//  - le score se lit de ton point de vue (tes buts d'abord) : victoire, nul ou
//    défaite colorés seuls ; « tab 4-3 » départage un nul ; « ap » = a.p.
//  - un score absent ou non numérique (« 21h00 », « reporté ») = match à venir
//  - la note (buteurs…) est facultative
//  - enjeu : contour de la ligne coloré. Coupes d'Europe reconnues seules par la
//    compétition ; sinon un marqueur n'importe où dans la ligne : !titre (trophée
//    à gauche), !montee, !barrage, !descente, !ldc, !europa, !conference,
//    !libertadores, !sudamericana, !afc, !caf, !concacaf, !ofc (toutes les coupes
//    continentales sont aussi reconnues seules par le nom ou l'émoji)
// Bilan (V N D, buts) en bas si au moins un match est joué ; bilan=non pour le masquer.

import { apiInitializer } from "discourse/lib/api";
import { normaliser } from "../lib/fms-normaliser";
import { emojiUrlFor } from "discourse/lib/text";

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

// Lignes du bloc (séparées par <br> ou paragraphe), chacune découpée en champs
// au « | » ; chaque champ garde sa première image (émoji ou logo envoyé).
function lireLignes(bloc) {
  const lignes = [];
  bloc.querySelectorAll(":scope > p").forEach((p) => {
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
      const champs = [{ img: null, texte: "" }];
      const ajouterTexte = (texte) =>
        texte.split("|").forEach((morceau, i) => {
          if (i > 0) {
            champs.push({ img: null, texte: "" });
          }
          champs.at(-1).texte += morceau;
        });
      for (const n of noeuds) {
        const img =
          n.nodeName === "IMG" ? n : n.querySelector?.("img:not(.avatar)");
        if (img) {
          champs.at(-1).img ||= img;
        } else {
          ajouterTexte(n.textContent || "");
        }
      }
      champs.forEach((c) => (c.texte = c.texte.replace(/\s+/g, " ").trim()));
      return champs;
    })
    .filter((c) => c.length > 1 || c[0].img || c[0].texte);
}

// « 3-0 », « 1 - 1 tab 4-3 », « 2:2 (5-4 tab) », « 1-0 ap »
function lireScore(texte) {
  const m = (texte || "").match(
    /^(\d{1,2})\s*[-–:]\s*(\d{1,2})(.*)$/
  );
  if (!m) {
    return null;
  }
  const pour = +m[1];
  const contre = +m[2];
  const reste = m[3].trim();
  const tab = reste.match(/(\d{1,2})\s*[-–:]\s*(\d{1,2})/);
  let resultat = pour > contre ? "v" : pour < contre ? "d" : "n";
  if (resultat === "n" && tab && +tab[1] !== +tab[2]) {
    resultat = +tab[1] > +tab[2] ? "v" : "d";
  }
  let detail = "";
  if (tab) {
    detail = `t.a.b. ${tab[1]}-${tab[2]}`;
  } else if (/\b(ap|a\.p\.|prol)/i.test(reste)) {
    detail = "a.p.";
  }
  return { pour, contre, resultat, detail };
}

const RESULTATS = { v: "Victoire", n: "Nul", d: "Défaite" };

// marqueurs d'enjeu → zone (mêmes couleurs que le classement)
const ENJEUX = {
  titre: "champion",
  champion: "champion",
  montee: "montee",
  "montée": "montee",
  barrage: "barrage",
  descente: "relegation",
  relegation: "relegation",
  "relégation": "relegation",
  ldc: "ldc",
  europa: "le",
  le: "le",
  conference: "lec",
  "conférence": "lec",
  lec: "lec",
  libertadores: "lib",
  lib: "lib",
  sudamericana: "sud",
  sud: "sud",
  afc: "afc",
  asie: "afc",
  caf: "caf",
  afrique: "caf",
  concacaf: "concacaf",
  ofc: "ofc",
  oceanie: "ofc",
  "océanie": "ofc",
};
const LIBELLES = {
  champion: "Titre",
  montee: "Montée",
  barrage: "Barrage",
  relegation: "Descente",
  ldc: "Ligue des champions",
  le: "Ligue Europa",
  lec: "Ligue Conférence",
  lib: "Copa Libertadores",
  sud: "Copa Sudamericana",
  afc: "Coupe d'Asie (AFC)",
  caf: "Coupe d'Afrique (CAF)",
  concacaf: "Coupe CONCACAF",
  ofc: "Coupe d'Océanie (OFC)",
};
const MARQUEUR = /(^|\s)!([a-zàâçéèêëîïôûù-]+)(?=\s|$)/giu;

// coupe d'Europe ou d'Amérique du Sud reconnue au nom ou au code de l'émoji de la compétition
function zoneEurope(champ) {
  const texte = `${champ?.texte || ""} ${champ?.img?.alt || ""} ${
    champ?.img?.title || ""
  }`.toLowerCase();
  // autres continents d'abord (« Ligue des champions de la CAF »…)
  if (/\bafc\b|\bacl\b|asie|asian/.test(texte)) {
    return "afc";
  }
  if (/\bcaf\b|afri|conf[ée]d[ée]ration/.test(texte)) {
    return "caf";
  }
  if (/concacaf|leagues cup/.test(texte)) {
    return "concacaf";
  }
  if (/\bofc\b|oc[ée]anie|oceania/.test(texte)) {
    return "ofc";
  }
  if (/champions|\bldc\b|\bucl\b/.test(texte)) {
    return "ldc";
  }
  if (/europa|\buel\b/.test(texte)) {
    return "le";
  }
  if (/conf[ée]rence|\buecl\b|\blec\b/.test(texte)) {
    return "lec";
  }
  if (/libertadores/.test(texte)) {
    return "lib";
  }
  if (/sudamericana|sul-americana/.test(texte)) {
    return "sud";
  }
  return null;
}

// retire les marqueurs « !… » des champs et renvoie la zone trouvée
function lireEnjeu(champs) {
  let zone = null;
  champs.forEach((c) => {
    c.texte = c.texte
      .replace(MARQUEUR, (tout, avant, mot) => {
        const z = ENJEUX[mot.toLowerCase()];
        if (!z) {
          return tout;
        }
        zone ||= z;
        return avant;
      })
      .replace(/\s+/g, " ")
      .trim();
  });
  return zone;
}

// « Liga Portugal » → « LP », « Taça » → « TAÇ »
function abreger(nom) {
  const mots = nom.split(/[\s.-]+/).filter((m) => m.length > 2 || /^\d/.test(m));
  if (mots.length > 1) {
    return mots
      .slice(0, 3)
      .map((m) => m[0])
      .join("")
      .toUpperCase();
  }
  return nom.slice(0, 3).toUpperCase();
}

function iconeCompetition(champ, zone) {
  const el = creer("span", "fms-calendrier__competition");
  const nom = champ?.texte || champ?.img?.title || "";
  const libelle = zone ? LIBELLES[zone] : "";
  el.title =
    libelle && !nom.toLowerCase().includes(libelle.toLowerCase())
      ? `${nom}${nom ? " – " : ""}${libelle}`
      : nom;
  const trophee = zone === "champion" && emojiUrlFor("trophy");
  if (trophee) {
    const img = creer("img", "emoji");
    img.src = trophee;
    img.alt = ":trophy:";
    el.appendChild(img);
  } else if (champ?.img) {
    const img = champ.img.cloneNode(true);
    img.removeAttribute("width");
    img.removeAttribute("height");
    img.removeAttribute("style");
    el.appendChild(img);
  } else if (nom) {
    el.appendChild(creer("span", "fms-calendrier__abrev", abreger(nom)));
  }
  return el;
}

function avecImage(classe, champ) {
  const el = creer("span", classe);
  if (champ?.img) {
    const img = champ.img.cloneNode(true);
    img.removeAttribute("width");
    img.removeAttribute("height");
    img.removeAttribute("style");
    if (champ.texte) {
      img.title = champ.texte;
    }
    el.appendChild(img);
  }
  if (champ?.texte) {
    el.appendChild(creer("span", "", champ.texte));
  }
  return el;
}

function ligneMatch(champs) {
  const zone = lireEnjeu(champs) || zoneEurope(champs[1]);
  const [date, competition, adversaire, scoreChamp, note] = champs;
  const adv = { ...(adversaire || { img: null, texte: "" }) };
  const exterieur = /^@/.test(adv.texte) || /^\(?ext\.?\)?\s/i.test(adv.texte);
  adv.texte = adv.texte.replace(/^@\s*|^\(?ext\.?\)?\s+/i, "");

  const texteScore = scoreChamp?.texte || "";
  const score = lireScore(texteScore);

  const row = creer(
    "div",
    `fms-calendrier__match${score ? ` --${score.resultat}` : " --avenir"}${
      zone ? ` --enjeu --zone-${zone}` : ""
    }`
  );
  row.appendChild(creer("span", "fms-calendrier__date", date?.texte || ""));
  row.appendChild(iconeCompetition(competition, zone));

  const lieu = creer(
    "span",
    `fms-calendrier__lieu ${exterieur ? "--ext" : "--dom"}`,
    exterieur ? "EXT" : "DOM"
  );
  lieu.title = exterieur ? "À l'extérieur" : "À domicile";
  row.appendChild(lieu);
  row.appendChild(avecImage("fms-calendrier__adversaire", adv));

  const blocScore = creer("span", "fms-calendrier__score");
  if (score) {
    blocScore.title = RESULTATS[score.resultat];
    blocScore.appendChild(
      creer("span", "fms-calendrier__chiffres", `${score.pour} - ${score.contre}`)
    );
    if (score.detail) {
      blocScore.appendChild(creer("small", "", score.detail));
    }
  } else {
    blocScore.appendChild(
      creer("span", "fms-calendrier__chiffres", texteScore || "à venir")
    );
  }
  row.appendChild(blocScore);

  if (note?.texte || note?.img) {
    row.appendChild(avecImage("fms-calendrier__note", note));
  }
  return { row, score };
}

export function rendreCalendrier(bloc) {
  if (bloc.dataset.fmsCalendrier === "ok") {
    return;
  }
  bloc.dataset.fmsCalendrier = "ok";

  const { titre, equipe, bilan } = bloc.dataset;
  const racine = creer("div", "fms-calendrier fms-visuel");

  if (titre || equipe) {
    const tete = creer("div", "fms-calendrier__tete");
    if (titre) {
      tete.appendChild(creer("span", "fms-calendrier__titre", titre));
    }
    if (equipe) {
      tete.appendChild(creer("span", "fms-calendrier__equipe", equipe));
    }
    racine.appendChild(tete);
  }

  const liste = creer("div", "fms-calendrier__liste");
  const compte = { v: 0, n: 0, d: 0, pour: 0, contre: 0 };
  lireLignes(bloc).forEach((champs) => {
    const { row, score } = ligneMatch(champs);
    if (score) {
      compte[score.resultat]++;
      compte.pour += score.pour;
      compte.contre += score.contre;
    }
    liste.appendChild(row);
  });
  racine.appendChild(liste);

  const joues = compte.v + compte.n + compte.d;
  if (joues && !/^(non|no|false|0)$/i.test(bilan || "")) {
    const pied = creer("div", "fms-calendrier__bilan");
    [
      ["v", `${compte.v} V`],
      ["n", `${compte.n} N`],
      ["d", `${compte.d} D`],
    ].forEach(([cl, txt]) =>
      pied.appendChild(creer("span", `fms-calendrier__pastille --${cl}`, txt))
    );
    const diff = compte.pour - compte.contre;
    pied.appendChild(
      creer(
        "span",
        "fms-calendrier__buts",
        `${compte.pour} ${compte.pour > 1 ? "buts marqués" : "but marqué"}, ${compte.contre} ${compte.contre > 1 ? "encaissés" : "encaissé"} (${diff > 0 ? "+" : ""}${diff})`
      )
    );
    racine.appendChild(pied);
  }

  bloc.classList.add("fms-calendrier-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_calendrier) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem
        .querySelectorAll('div.d-wrap[data-wrap="calendrier"]')
        .forEach((b) => {
          normaliser(b);
          rendreCalendrier(b);
        });
    },
    { id: "fms-calendrier" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_calendrier",
      group: "extras",
      icon: "calendar-days",
      title: themePrefix("calendrier.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=calendrier titre="Calendrier"]\n',
          "\n[/wrap]",
          themePrefix("calendrier.exemple"),
          { multiline: false }
        ),
    });
  });
});
