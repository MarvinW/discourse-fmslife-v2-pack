// Module « calendrier » du FMSLife Pack
//
//   [wrap=calendrier titre="Août 2044"]
//   12/08 | :supertaca: Supertaça | :sl_benfica: Benfica | 3-0 | S.Mata x2, Mamadú
//   19/08 | Liga | @ :fc_porto: Porto | 1-1 tab 4-3
//   26/08 | Liga | :farense: Farense | 21h00
//   [/wrap]
//
// Une ligne par match : date | compétition | adversaire | score | note
//  - « @ » devant l'adversaire : match à l'extérieur (sinon à domicile)
//  - le score se lit de ton point de vue (tes buts d'abord) : victoire, nul ou
//    défaite colorés seuls ; « tab 4-3 » départage un nul
//  - un score absent ou non numérique (« 21h00 », « reporté ») = match à venir
//  - la note (buteurs…) est facultative
// Bilan (V N D, buts) en bas si au moins un match est joué ; bilan=non pour le masquer.

import { apiInitializer } from "discourse/lib/api";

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
  const [date, competition, adversaire, scoreChamp, note] = champs;
  const adv = { ...(adversaire || { img: null, texte: "" }) };
  const exterieur = /^@/.test(adv.texte) || /^\(?ext\.?\)?\s/i.test(adv.texte);
  adv.texte = adv.texte.replace(/^@\s*|^\(?ext\.?\)?\s+/i, "");

  const texteScore = scoreChamp?.texte || "";
  const score = lireScore(texteScore);

  const row = creer(
    "div",
    `fms-calendrier__match${score ? ` --${score.resultat}` : " --avenir"}`
  );
  row.appendChild(creer("span", "fms-calendrier__date", date?.texte || ""));
  row.appendChild(avecImage("fms-calendrier__competition", competition));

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
        .forEach(rendreCalendrier);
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
