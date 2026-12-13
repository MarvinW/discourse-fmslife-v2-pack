// Module « récompenses » du FMSLife Pack : podium + classement
//
//   [wrap=recompenses titre=":trophy: Ballon d'Or 2045" unite="pts"]
//   ![visage](upload://…) :portugal: S.Mata | :vianense: Vianense | 612
//   :portugal: Mamadú | :vianense: Vianense | 431
//   :norway: Haaland | :mancity: Man City | 398
//   :france: Mbappé | :realmadrid: Real Madrid | 255
//   [/wrap]
//
// Une ligne par joueur, dans l'ordre : joueur | club | valeur | détail
//  - joueur : une photo envoyée (facultative, affichée en rond) et/ou un drapeau
//    en émoji, puis le nom
//  - club : logo en émoji et/ou nom (facultatif)
//  - valeur : buts, passes, points, note… ; unite="buts" l'ajoute après
//  - détail : texte libre facultatif (« en 38 matchs »)
// Les 3 premiers montent sur le podium (or, argent, bronze), les suivants sont
// listés en dessous. Une photo envoyée s'affiche détourée, sans rond coloré.
//
// Éditions spéciales : modele="ballondor" ou modele="kopa" (scène dorée
// avec le trophée). Le trophée vient d'une image envoyée seule sur une ligne
// (sans « | »), sinon de l'image du thème si elle existe, sinon d'un émoji.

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

function imageEmoji(code) {
  const url = emojiUrlFor(code);
  if (!url) {
    return null;
  }
  const img = creer("img", "emoji");
  img.src = url;
  img.alt = `:${code}:`;
  return img;
}

function texteAvecEmojis(texte) {
  const frag = document.createDocumentFragment();
  texte.split(/(:[\w+-]+:)/).forEach((morceau) => {
    const m = morceau.match(/^:([\w+-]+):$/);
    const img = m && imageEmoji(m[1]);
    frag.append(img || morceau);
  });
  return frag;
}

function propre(img) {
  const c = img.cloneNode(true);
  c.removeAttribute("width");
  c.removeAttribute("height");
  c.removeAttribute("style");
  return c;
}

// lignes → champs au « | », chacun avec ses images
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

function lireJoueur(champs, unite) {
  const [joueur, club, valeur, detail] = champs;
  const imgs = joueur?.imgs || [];
  return {
    photo: imgs.find((i) => !i.classList.contains("emoji")) || null,
    drapeau: imgs.find((i) => i.classList.contains("emoji")) || null,
    nom: joueur?.texte || "?",
    club,
    valeur: valeur?.texte ? `${valeur.texte}${unite ? ` ${unite}` : ""}` : "",
    detail: detail?.texte || "",
  };
}

function blocClub(club, classe) {
  const el = creer("span", classe);
  (club?.imgs || []).slice(0, 1).forEach((i) => el.appendChild(propre(i)));
  if (club?.texte) {
    el.appendChild(creer("span", "", club.texte));
  }
  return el;
}

function blocNom(j, classe) {
  const el = creer("span", classe);
  if (j.drapeau) {
    el.appendChild(propre(j.drapeau));
  }
  el.appendChild(creer("span", "", j.nom));
  return el;
}

// visage : photo envoyée, sinon logo du club, sinon initiales
function visage(j) {
  const el = creer("span", "fms-recompenses__visage");
  if (j.photo) {
    el.classList.add("--photo");
    el.appendChild(propre(j.photo));
  } else if (j.club?.imgs?.length) {
    el.classList.add("--logo");
    el.appendChild(propre(j.club.imgs[0]));
  } else {
    el.classList.add("--initiales");
    el.textContent = j.nom
      .split(/\s+/)
      .map((m) => m[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return el;
}

// éditions spéciales ; image = nom de l'image du thème (about.json → assets)
const MODELES = {
  ballondor: { cle: "ballondor", titre: "Ballon d'Or", surtitre: "France Football", image: "trophee_ballon_dor" },
  kopa: { cle: "kopa", titre: "Trophée Kopa", surtitre: "France Football", image: "trophee_kopa" },
};

const MEDAILLES = ["1st_place_medal", "2nd_place_medal", "3rd_place_medal"];
const METAUX = ["or", "argent", "bronze"];

function marche(j, i) {
  const el = creer("div", `fms-recompenses__marche --${METAUX[i]}`);
  el.appendChild(visage(j));
  const medaille = imageEmoji(MEDAILLES[i]);
  if (medaille) {
    medaille.classList.add("fms-recompenses__medaille");
    el.appendChild(medaille);
  }
  el.appendChild(blocNom(j, "fms-recompenses__nom"));
  el.appendChild(blocClub(j.club, "fms-recompenses__club"));
  if (j.valeur) {
    el.appendChild(creer("span", "fms-recompenses__valeur", j.valeur));
  }
  if (j.detail) {
    el.appendChild(creer("span", "fms-recompenses__detail", j.detail));
  }
  el.appendChild(creer("span", "fms-recompenses__socle", `${i + 1}`));
  return el;
}

function ligneSuivante(j, rang) {
  const row = creer("div", "fms-recompenses__ligne");
  row.appendChild(creer("span", "fms-recompenses__rang", `${rang}`));
  const v = visage(j);
  v.classList.add("--petit");
  row.appendChild(v);
  row.appendChild(blocNom(j, "fms-recompenses__nom"));
  row.appendChild(blocClub(j.club, "fms-recompenses__club"));
  const droite = creer("span", "fms-recompenses__droite");
  if (j.valeur) {
    droite.appendChild(creer("span", "fms-recompenses__valeur", j.valeur));
  }
  if (j.detail) {
    droite.appendChild(creer("span", "fms-recompenses__detail", j.detail));
  }
  row.appendChild(droite);
  return row;
}

export function rendreRecompenses(bloc) {
  if (bloc.dataset.fmsRecompenses === "ok") {
    return;
  }
  bloc.dataset.fmsRecompenses = "ok";

  const { unite } = bloc.dataset;
  const modele = MODELES[(bloc.dataset.modele || "").toLowerCase().replace(/[^a-z]/g, "")];
  const titre = bloc.dataset.titre || modele?.titre;

  // une image seule sur une ligne (sans « | ») : le trophée
  let trophee = null;
  const lignes = lireLignes(bloc).filter((c) => {
    const seule = c.length === 1 && !c[0].texte && c[0].imgs.length;
    if (seule && !trophee) {
      trophee = propre(c[0].imgs[0]);
      return false;
    }
    return true;
  });
  const joueurs = lignes.map((c) => lireJoueur(c, unite));
  const racine = creer(
    "div",
    `fms-recompenses fms-visuel${modele ? ` --special --${modele.cle}` : ""}`
  );

  if (modele) {
    const scene = creer("div", "fms-recompenses__scene");
    const url = settings.theme_uploads?.[modele.image];
    if (!trophee && url) {
      trophee = creer("img");
      trophee.src = url;
      trophee.alt = modele.titre;
    }
    if (!trophee) {
      trophee = imageEmoji("trophy");
      trophee?.classList.add("--emoji");
    }
    if (trophee) {
      trophee.classList.add("fms-recompenses__trophee");
      scene.appendChild(trophee);
    }
    scene.appendChild(creer("span", "fms-recompenses__surtitre", modele.surtitre));
    const t = creer("span", "fms-recompenses__grandtitre");
    t.appendChild(texteAvecEmojis(titre));
    scene.appendChild(t);
    if (bloc.dataset.edition) {
      scene.appendChild(creer("span", "fms-recompenses__edition", bloc.dataset.edition));
    }
    racine.appendChild(scene);
  } else if (titre) {
    const tete = creer("div", "fms-recompenses__tete");
    const t = creer("span", "fms-recompenses__titre");
    t.appendChild(texteAvecEmojis(titre));
    tete.appendChild(t);
    racine.appendChild(tete);
  }

  // podium : 2e, 1er, 3e
  const podium = creer("div", `fms-recompenses__podium --n${Math.min(3, joueurs.length)}`);
  [1, 0, 2].forEach((i) => {
    if (joueurs[i]) {
      podium.appendChild(marche(joueurs[i], i));
    }
  });
  racine.appendChild(podium);

  if (joueurs.length > 3) {
    const liste = creer("div", "fms-recompenses__liste");
    joueurs.slice(3).forEach((j, i) => liste.appendChild(ligneSuivante(j, i + 4)));
    racine.appendChild(liste);
  }

  bloc.classList.add("fms-recompenses-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_recompenses) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem
        .querySelectorAll('div.d-wrap[data-wrap="recompenses"]')
        .forEach((b) => {
          normaliser(b);
          rendreRecompenses(b);
        });
    },
    { id: "fms-recompenses" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_recompenses",
      group: "extras",
      icon: "medal",
      title: themePrefix("recompenses.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=recompenses titre=":trophy: Meilleurs buteurs" unite="buts"]\n',
          "\n[/wrap]",
          themePrefix("recompenses.exemple"),
          { multiline: false }
        ),
    });
  });
});
