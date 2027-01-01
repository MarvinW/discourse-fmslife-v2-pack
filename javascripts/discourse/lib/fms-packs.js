// [wrap=packs] : une carte par pays, une ligne et un bouton par division.
// Un nom en gras ouvre une carte, l'image seule est son aperçu, la liste donne les téléchargements :
// - [Ligue 1](https://…) | 53 kits | 06/12/2026 | nouveau
// Sans ce composant, le texte reste lisible : des noms, des images et des listes de liens.

const PHOTO = "img:not(.emoji)";
const DATE = /^\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?$/;
const NOMBRE = /^(\d[\d\s]*)\s+(\p{L}[\p{L}\s-]*)$/u;
// À partir de ce nombre de lignes dans le message, une recherche est proposée
const ASSEZ = 12;
// Hauteur d'une rangée de la grille, en px (voir ranger)
const RANGEE = 4;

function creer(balise, classe, ...contenu) {
  const element = document.createElement(balise);
  if (classe) {
    element.className = classe;
  }
  element.append(...contenu.filter(Boolean));
  return element;
}

const texteDe = (noeud) => noeud.textContent.replace(/\s+/g, " ").trim();

const cle = (texte) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();

// Ce qui suit le lien, dans n'importe quel ordre
function lireChamps(texte) {
  const champs = { mentions: [] };
  texte.split("|").map((champ) => champ.trim()).filter(Boolean).forEach((champ) => {
    const [, nombre, unite] = champ.match(NOMBRE) ?? [];
    if (nombre && champs.nombre === undefined) {
      champs.nombre = Number(nombre.replace(/\s/g, ""));
      champs.unite = unite;
    } else if (DATE.test(champ) && !champs.date) {
      champs.date = champ;
    } else {
      champs.mentions.push(champ);
    }
  });
  return champs;
}

function lireLigne(li) {
  const lien = li.querySelector("a[href]");
  const nom = lien ? texteDe(lien) : "";
  lien?.remove();
  const reste = texteDe(li);
  // Une division sans lien (pas encore en ligne) : son nom est le premier champ
  return lien ? { lien, nom, ...lireChamps(reste) } : { nom: reste.split("|")[0].trim(), ...lireChamps(reste.split("|").slice(1).join("|")) };
}

// Le contenu du bloc, à plat : une grande image publiée coupe son paragraphe en morceaux
function lireCartes(bloc) {
  const cartes = [];
  const avant = [];
  let texte;
  const ecrire = (noeud) => {
    if (!texte) {
      texte = creer("p");
      (cartes.at(-1)?.textes ?? avant).push(texte);
    }
    texte.append(noeud);
  };
  const lire = (noeud) => {
    const element = noeud.nodeType === Node.ELEMENT_NODE;
    if (element && noeud.matches("ul, ol")) {
      texte = null;
      if (cartes.length) {
        cartes.at(-1).lignes.push(...[...noeud.children].map(lireLigne).filter(({ nom }) => nom));
      } else {
        avant.push(noeud);
      }
    } else if (element && noeud.matches("strong, b") && texteDe(noeud)) {
      texte = null;
      cartes.push({ nom: noeud, lignes: [], textes: [] });
    } else if (element && cartes.length && !cartes.at(-1).image && (noeud.matches(PHOTO) || (noeud.matches(".lightbox-wrapper, a") && noeud.querySelector(PHOTO)))) {
      texte = null;
      cartes.at(-1).image = noeud;
    } else if (element && noeud.matches("p, div:not(.lightbox-wrapper)")) {
      texte = null;
      [...noeud.childNodes].forEach(lire);
      texte = null;
    } else if (element ? !noeud.matches("br") : noeud.data?.trim()) {
      ecrire(noeud);
    }
  };
  [...bloc.childNodes].forEach(lire);
  return { avant, cartes: cartes.filter(({ lignes, textes, image }) => lignes.length || textes.length || image) };
}

// « 3 divisions, 130 kits » ; le total n'est donné que si chaque ligne a son nombre
function resumer(lignes, t) {
  const morceaux = lignes.length > 1 ? [t("divisions", { count: lignes.length })] : [];
  const [{ unite } = {}] = lignes;
  const unites = new Set(lignes.map((ligne) => cle(ligne.unite ?? "").replace(/s$/, "")));
  if (unite && unites.size === 1) {
    const total = lignes.reduce((somme, { nombre }) => somme + nombre, 0);
    morceaux.push(`${total.toLocaleString(document.documentElement.lang || "fr")} ${lignes.find(({ nombre }) => nombre > 1)?.unite ?? unite}`);
  }
  return morceaux.join(", ");
}

function presenterLigne(ligne, pays, { t, icone }, seule) {
  const { lien, nom, nombre, unite, date, mentions } = ligne;
  const nouveau = mentions.find((mention) => /^(nouveau|nouvelle|new)$/i.test(mention));
  const details = [
    nombre !== undefined && !seule && `${nombre} ${unite}`,
    date && t("maj", { date }),
    ...mentions.filter((mention) => mention !== nouveau),
  ].filter(Boolean);
  const element = creer(
    "li",
    "",
    creer(
      "div",
      "fms-packs__division",
      creer("span", "fms-packs__nom", nom),
      (nouveau || details.length > 0) && creer("span", "fms-packs__details", nouveau && creer("em", "", nouveau), ...details.map((detail) => creer("span", "", detail)))
    )
  );
  if (lien) {
    // Le lien de l'auteur est gardé : le forum continue d'y compter les clics
    lien.replaceChildren(creer("span", "", t("telecharger")));
    lien.insertAdjacentHTML("afterbegin", icone("download"));
    lien.classList.add("fms-packs__bouton");
    lien.setAttribute("aria-label", t("telecharger_nom", { nom: `${nom}, ${pays}` }));
    element.append(lien);
  } else {
    element.append(creer("span", "fms-packs__attente", t("bientot")));
  }
  return element;
}

function presenterCarte({ nom, image, lignes, textes }, outils) {
  const pays = texteDe(nom);
  const titre = creer("div", "fms-packs__pays", ...nom.childNodes);
  const resume = resumer(lignes, outils.t);
  const liste = lignes.map((ligne) => presenterLigne(ligne, pays, outils, lignes.length === 1 && ligne.nombre !== undefined));
  image?.querySelectorAll?.(".meta").forEach((n) => n.remove());
  const carte = creer(
    "section",
    "fms-packs__carte",
    image && creer("div", "fms-packs__apercu", image),
    creer("div", "fms-packs__tete", titre, resume && creer("span", "fms-packs__resume", resume)),
    ...textes,
    liste.length && creer("ul", "fms-packs__liste", ...liste)
  );
  carte.setAttribute("aria-label", pays);
  return {
    carte,
    pays: cle(pays),
    lignes: lignes.map((ligne, i) => ({ element: liste[i], texte: cle([ligne.nom, ...ligne.mentions].join(" ")) })),
  };
}

// Des cartes de hauteurs différentes, sans trou ni étirement : chacune occupe autant de rangées
// qu'il lui en faut, et l'ordre de lecture reste de gauche à droite
function ranger(grille) {
  const cartes = [...grille.children].filter(({ hidden }) => !hidden);
  const colonnes = getComputedStyle(grille).gridTemplateColumns.split(" ").length;
  const ecart = parseFloat(getComputedStyle(grille).columnGap) || 0;
  grille.classList.toggle("--rangee", colonnes > 1);
  cartes.forEach((carte) => {
    carte.style.gridRowEnd = colonnes > 1 ? `span ${Math.ceil((carte.offsetHeight + ecart) / RANGEE)}` : "";
  });
}

function suivre(grille) {
  let largeur;
  const guetteur = new ResizeObserver((mesures) => {
    if (!grille.isConnected) {
      guetteur.disconnect();
      return;
    }
    // Une image chargée ou un texte agrandi change une carte ; la hauteur de la grille, elle, suit
    const nouvelle = grille.clientWidth;
    if (nouvelle && (nouvelle !== largeur || mesures.some(({ target }) => target !== grille))) {
      largeur = nouvelle;
      ranger(grille);
    }
  });
  [grille, ...grille.children].forEach((n) => guetteur.observe(n));
}

function presenterRecherche(blocs, { t, icone }) {
  const champ = creer("input");
  champ.type = "search";
  champ.placeholder = t("chercher");
  champ.setAttribute("aria-label", champ.placeholder);
  const compte = creer("span", "fms-packs-recherche__compte");
  compte.setAttribute("aria-live", "polite");
  const compter = () => {
    const visibles = blocs.flatMap(({ cartes }) => cartes).filter(({ carte }) => !carte.hidden);
    const nombre = visibles.flatMap(({ lignes }) => lignes).filter(({ element }) => !element.hidden).length;
    compte.textContent = t("compte", { count: nombre });
  };
  champ.addEventListener("input", () => {
    const mots = cle(champ.value).split(" ").filter(Boolean);
    blocs.forEach(({ grille, cartes, vide }) => {
      cartes.forEach(({ carte, pays, lignes }) => {
        // « france ligue 2 » : le pays et la division ensemble ; « france » garde toutes ses divisions
        lignes.forEach(({ element, texte }) => (element.hidden = !mots.every((mot) => `${pays} ${texte}`.includes(mot))));
        carte.hidden = lignes.length ? lignes.every(({ element }) => element.hidden) : !mots.every((mot) => pays.includes(mot));
      });
      vide.hidden = cartes.some(({ carte }) => !carte.hidden);
      ranger(grille);
    });
    compter();
  });
  compter();
  const boite = creer("label", "fms-packs-recherche__champ", champ);
  boite.insertAdjacentHTML("afterbegin", icone("magnifying-glass"));
  return creer("div", "fms-packs-recherche", boite, compte);
}

export default function presenterPacks(message, outils) {
  const blocs = [...message.querySelectorAll('[data-wrap="packs"]:not(.fms-packs)')].flatMap((bloc) => {
    const { avant, cartes: lues } = lireCartes(bloc);
    if (!lues.length) {
      return [];
    }
    const cartes = lues.map((carte) => presenterCarte(carte, outils));
    const grille = creer("div", "fms-packs__grille", ...cartes.map(({ carte }) => carte));
    const vide = creer("p", "fms-packs__vide", outils.t("vide"));
    vide.hidden = true;
    bloc.replaceChildren(...avant, grille, vide);
    bloc.classList.add("fms-packs");
    if (/^#[\da-f]{3,8}$/i.test(bloc.dataset.couleur ?? "")) {
      bloc.style.setProperty("--fms-packs-accent", bloc.dataset.couleur);
    }
    suivre(grille);
    return [{ bloc, grille, cartes, vide }];
  });
  const lignes = blocs.flatMap(({ cartes }) => cartes).reduce((total, carte) => total + carte.lignes.length, 0);
  if (lignes >= ASSEZ && blocs[0].bloc.dataset.recherche !== "non") {
    blocs[0].bloc.before(presenterRecherche(blocs, outils));
  }
}
