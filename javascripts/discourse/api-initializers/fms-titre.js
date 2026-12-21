// Module « titre » : intertitre visuel pour séparer un post en parties,
// au-dessus d'une série de blocs (ex. : « Suivi de l'affluence »).
//  - [wrap=titre]Suivi de l'affluence[/wrap] sur une ligne, ou sur plusieurs :
//    ligne d'emojis seuls = logos ; image seule = fond ; 1re ligne de texte =
//    titre ; lignes suivantes = sous-titre
//  - attributs : titre, surtitre, numero (grand numéro « 01 »), couleur (#hex),
//    align (centre), taille (petit / grand)
//  - le bloc reçoit une ancre (#titre-suivi-de-l-affluence) pour un sommaire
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

const sansAccent = (t) =>
  (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estPhoto = (n) =>
  (n.nodeName === "IMG" && !n.classList.contains("emoji")) ||
  (n.nodeType === Node.ELEMENT_NODE && !!n.querySelector?.("img:not(.emoji):not(.avatar)"));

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
        photo: c.find(estPhoto) || null,
        texte: c.map(texteDe).join("").replace(/\s+/g, " ").trim(),
      }));
    })
    .filter((c) => c.length > 1 || c[0].texte || c[0].photo || c[0].noeuds.some((n) => n.nodeName === "IMG"));
}

function emojis(noeuds) {
  const l = [];
  noeuds.forEach((n) => {
    if (n.nodeName === "IMG") {
      l.push(n);
    } else {
      n.querySelectorAll?.("img.emoji").forEach((i) => l.push(i));
    }
  });
  return l;
}
function nettoyerImg(img) {
  ["width", "height", "style", "loading"].forEach((a) => img.removeAttribute(a));
  return img;
}
const ancreDe = (t) =>
  "titre-" +
  sansAccent(t)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

export function rendreTitre(bloc) {
  if (bloc.dataset.fmsTitre === "ok") {
    return;
  }
  const d = bloc.dataset;
  const logos = [];
  let fond = null;
  const textes = [];

  if (bloc.nodeName === "SPAN") {
    // [wrap=titre]Texte[/wrap] sur une seule ligne, dans un paragraphe
    textes.push([...bloc.childNodes]);
  } else {
    lireLignes(bloc).forEach((champs) => {
      const noeuds = champs.flatMap((c) => c.noeuds);
      const texte = champs.map((c) => c.texte).filter(Boolean).join(" · ");
      const photo = champs.find((c) => c.photo)?.photo;
      if (!texte && photo) {
        fond ||= photo.nodeName === "IMG" ? photo : photo.querySelector("img");
        return;
      }
      if (!texte) {
        logos.push(...emojis(noeuds));
        return;
      }
      textes.push(noeuds);
    });
  }
  const titreTexte = d.titre || (textes[0] ? textes[0].map((n) => n.textContent).join("").trim() : "");
  if (!titreTexte && !logos.length) {
    return;
  }
  bloc.dataset.fmsTitre = "ok";

  const racine = creer("div", "fms-titre fms-visuel");
  const taille = sansAccent(d.taille);
  if (taille === "petit" || taille === "grand") {
    racine.classList.add(`--${taille}`);
  }
  if (/^(centre|center|milieu)$/.test(sansAccent(d.align))) {
    racine.classList.add("--centre");
  }
  if (d.couleur && /^#?[0-9a-f]{3,8}$/i.test(d.couleur.trim())) {
    racine.style.setProperty("--tt", d.couleur.trim().replace(/^(?!#)/, "#"));
    racine.classList.add("--perso");
  }
  if (fond) {
    racine.classList.add("--fond");
    racine.style.setProperty("--tt-fond", `url("${fond.getAttribute("src")}")`);
  }
  if (titreTexte) {
    // ancre unique dans la page (deux titres identiques : -2, -3…)
    const base = ancreDe(titreTexte);
    let id = base;
    for (let n = 2; document.getElementById(id); n++) {
      id = `${base}-${n}`;
    }
    racine.id = id;
  }

  if (d.numero) {
    racine.appendChild(creer("div", "fms-titre__numero", d.numero));
  }
  if (logos.length) {
    const l = creer("div", "fms-titre__logos");
    logos.forEach((img) => l.appendChild(nettoyerImg(img.cloneNode(true))));
    racine.appendChild(l);
  }
  const corps = creer("div", "fms-titre__corps");
  if (d.surtitre) {
    corps.appendChild(creer("div", "fms-titre__surtitre", d.surtitre));
  }
  const h = creer("div", "fms-titre__titre");
  if (d.titre) {
    h.textContent = d.titre;
  } else if (textes[0]) {
    textes[0].forEach((n) => h.appendChild(n));
  }
  if (h.textContent.trim() || h.querySelector("img")) {
    corps.appendChild(h);
  }
  const suite = d.titre ? textes : textes.slice(1);
  if (suite.length) {
    const s = creer("div", "fms-titre__sous");
    suite.forEach((noeuds, k) => {
      if (k) {
        s.appendChild(document.createElement("br"));
      }
      noeuds.forEach((n) => s.appendChild(n));
    });
    corps.appendChild(s);
  }
  racine.appendChild(corps);

  bloc.classList.add("fms-titre-source");
  if (bloc.nodeName === "SPAN") {
    // sortir du paragraphe pour occuper toute la largeur
    const p = bloc.closest("p");
    bloc.textContent = "";
    if (p && p.textContent.trim() === "") {
      p.replaceWith(racine);
      return;
    }
    bloc.appendChild(racine);
    return;
  }
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_titre) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="titre"]').forEach((b) => {
        normaliser(b);
        rendreTitre(b);
      });
      elem.querySelectorAll('span.d-wrap[data-wrap="titre"]').forEach((b) => rendreTitre(b));
    },
    { id: "fms-titre" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_titre",
    icon: "heading",
    title: themePrefix("titre.bouton"),
    perform: (e) =>
      e.applySurround('[wrap=titre couleur="" surtitre=""]\n', "\n[/wrap]", themePrefix("titre.exemple"), { multiline: false }),
  });
});
