// Module « social » du FMSLife Pack : faux posts de réseaux sociaux
//
//   [wrap=social nom="Fabrizio Romano" pseudo="FabrizioRomano" certifie=oui date="13 déc. 2045" likes="48,2 k" partages="9 k" reponses="1,1 k" vues="2,4 M"]
//   🚨 S.Mata to Real Madrid, here we go! #Vianense
//   ---
//   Ultra Vianense (@ultra_minho) · 2 h
//   Il reste chez nous jusqu'à la fin de la saison !
//   [/wrap]
//
// Corps : Markdown libre (gras, liens, images…). Les images envoyées
// deviennent les médias du post. #hashtags et @pseudos en couleur.
// Une ligne « --- » sépare les messages :
//  - reseau="x" (défaut) : fil, puis réponses ;
//  - reseau="insta" : photo, légende, puis commentaires.
// Un message peut commencer par « Nom (@pseudo) · date » pour changer d'auteur
// (avec un ✓ après le nom : compte certifié ; une image sur la ligne : avatar).
// Attributs : nom, pseudo, avatar (:emoji: ou adresse d'image), certifie
// (oui / or), date, likes, partages, reponses, vues, lieu (insta), couleur.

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

function svg(chemin, classe = "") {
  const s = creer("span", `fms-social__svg ${classe}`);
  s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${chemin}</svg>`;
  return s;
}

const TRAIT = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const ICONES = {
  reponse: `<path ${TRAIT} d="M4 5h16v11H9l-5 4z"/>`,
  partage: `<path ${TRAIT} d="M7 4 4 7l3 3M4 7h11a4 4 0 0 1 4 4v1M17 20l3-3-3-3M20 17H9a4 4 0 0 1-4-4v-1"/>`,
  coeur: `<path ${TRAIT} d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>`,
  vues: `<path ${TRAIT} d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>`,
  envoi: `<path ${TRAIT} d="M21 4 10 14M21 4l-7 17-4-7-7-4z"/>`,
  signet: `<path ${TRAIT} d="M6 3h12v18l-6-4.5L6 21z"/>`,
  plus: `<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>`,
  certifie: `<path fill="currentColor" d="M12 1.8l2.6 1.9 3.2-.2 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.2L12 22.2l-2.6-1.9-3.2.2-1-3-2.6-1.9 1-3-1-3 2.6-1.9 1-3 3.2.2z"/><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.2l2.8 2.8 5.6-5.8"/>`,
};

function couleurDe(texte) {
  let h = 0;
  for (const c of texte || "?") {
    h = (h * 31 + c.charCodeAt(0)) % 360;
  }
  return `hsl(${h} 55% 45%)`;
}

function avatar(source, nom) {
  const el = creer("span", "fms-social__avatar");
  let img = null;
  if (source instanceof Element) {
    img = source.cloneNode(true);
    ["width", "height", "style", "loading"].forEach((a) => img.removeAttribute(a));
  } else if (source) {
    const e = source.match(/^:([\w+-]+):$/);
    const url = e ? emojiUrlFor(e[1]) : source;
    if (url) {
      img = creer("img", "");
      img.src = url;
      img.alt = "";
    }
  }
  if (img) {
    el.appendChild(img);
  } else {
    el.classList.add("--initiales");
    el.style.background = couleurDe(nom);
    el.textContent = (nom || "?")
      .split(/\s+/)
      .map((m) => m[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return el;
}

// « Nom ✓ (@pseudo) · 2 h » en tête d'un message
const LIGNE_AUTEUR = /^(.+?)\s*\(@([\w.]+)\)\s*(?:[·•-]\s*(.+?))?\s*:?\s*$/;

function lireAuteur(segment) {
  const p = segment.find((n) => n.nodeType === 1);
  if (!p || p.nodeName !== "P") {
    return null;
  }
  const debut = [];
  for (const n of p.childNodes) {
    if (n.nodeName === "BR") {
      break;
    }
    debut.push(n);
  }
  const texte = debut.map((n) => (n.nodeName === "IMG" ? "" : n.textContent)).join("").trim();
  const m = texte.match(LIGNE_AUTEUR);
  if (!m) {
    return null;
  }
  const img = debut.find((n) => n.nodeName === "IMG");
  // retire la ligne (et le <br> qui suit)
  debut.forEach((n) => n.remove());
  if (p.firstChild?.nodeName === "BR") {
    p.firstChild.remove();
  }
  if (!p.textContent.trim() && !p.querySelector("img")) {
    p.remove();
    segment.splice(segment.indexOf(p), 1);
  }
  const certifie = /[✓✔]\s*$/.test(m[1]);
  return {
    nom: m[1].replace(/\s*[✓✔]\s*$/, ""),
    pseudo: m[2],
    date: m[3] || "",
    certifie: certifie ? "oui" : "",
    avatar: img || null,
  };
}

// images envoyées → médias ; paragraphes vidés retirés
function extraireMedias(segment) {
  const medias = [];
  segment.forEach((n) => {
    if (n.nodeType !== 1) {
      return;
    }
    const trouves = n.matches(".lightbox-wrapper, img:not(.emoji):not(.avatar)")
      ? [n]
      : [...n.querySelectorAll(".lightbox-wrapper, img:not(.emoji):not(.avatar)")].filter(
          (x) => !x.closest(".lightbox-wrapper") || x.matches(".lightbox-wrapper")
        );
    trouves.forEach((x) => {
      medias.push(x);
      x.remove();
    });
  });
  return {
    medias,
    reste: segment.filter((n) => {
      if (n.nodeType === 1 && n.nodeName === "P") {
        [...n.childNodes].forEach((c) => {
          if (c.nodeName === "BR" && (!c.previousSibling || c.previousSibling.nodeName === "BR")) {
            c.remove();
          }
        });
        return n.textContent.trim() || n.querySelector("img");
      }
      return n.nodeType === 1 || n.textContent.trim();
    }),
  };
}

// #hashtag et @pseudo en couleur dans le texte brut
function colorer(racine) {
  const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  const noeuds = [];
  while (marcheur.nextNode()) {
    const n = marcheur.currentNode;
    if (!n.parentElement.closest("a, code, pre") && /[#@][\p{L}\w]/u.test(n.textContent)) {
      noeuds.push(n);
    }
  }
  noeuds.forEach((n) => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/([#@][\p{L}\w.]*[\p{L}\w])/u).forEach((m, i) => {
      frag.append(i % 2 ? creer("span", "fms-social__tag", m) : m);
    });
    n.replaceWith(frag);
  });
}

function entete(a, reseau) {
  const tete = creer("div", "fms-social__entete");
  tete.appendChild(avatar(a.avatar, a.nom));
  const id = creer("div", "fms-social__id");
  const ligne = creer("div", "fms-social__ligne");
  ligne.appendChild(creer("span", "fms-social__nom", reseau === "insta" ? a.pseudo || a.nom : a.nom));
  if (a.certifie) {
    ligne.appendChild(svg(ICONES.certifie, `fms-social__certifie${a.certifie === "or" ? " --or" : ""}`));
  }
  if (reseau !== "insta") {
    if (a.pseudo) {
      ligne.appendChild(creer("span", "fms-social__pseudo", `@${a.pseudo}`));
    }
    if (a.date) {
      ligne.appendChild(creer("span", "fms-social__date", `· ${a.date}`));
    }
  }
  id.appendChild(ligne);
  if (reseau === "insta" && a.lieu) {
    id.appendChild(creer("span", "fms-social__lieu", a.lieu));
  }
  tete.appendChild(id);
  tete.appendChild(svg(ICONES.plus, "fms-social__plus"));
  return tete;
}

function medias(liste) {
  const m = creer("div", `fms-social__medias --n${Math.min(liste.length, 4)}`);
  liste.forEach((x) => m.appendChild(x));
  return m;
}

function compteur(icone, valeur, classe = "") {
  const c = creer("span", `fms-social__action ${classe}`);
  c.appendChild(svg(ICONES[icone]));
  if (valeur) {
    c.appendChild(creer("span", "", valeur));
  }
  return c;
}

function postX(seg, a, d, principal) {
  const post = creer("div", `fms-social__post${principal ? " --principal" : " --reponse"}`);
  post.appendChild(entete(a, "x"));
  const corps = creer("div", "fms-social__corps");
  seg.reste.forEach((n) => corps.appendChild(n));
  colorer(corps);
  post.appendChild(corps);
  if (seg.medias.length) {
    post.appendChild(medias(seg.medias));
  }
  if (principal) {
    const actions = creer("div", "fms-social__actions");
    actions.appendChild(compteur("reponse", d.reponses));
    actions.appendChild(compteur("partage", d.partages, "--partage"));
    actions.appendChild(compteur("coeur", d.likes, "--coeur"));
    actions.appendChild(compteur("vues", d.vues));
    actions.appendChild(compteur("signet", ""));
    post.appendChild(actions);
  }
  return post;
}

export function rendreSocial(bloc) {
  if (bloc.dataset.fmsSocial === "ok") {
    return;
  }
  bloc.dataset.fmsSocial = "ok";

  const d = bloc.dataset;
  const reseau = /insta/i.test(d.reseau || "") ? "insta" : "x";

  // « texte » suivi directement de « --- » : Markdown en fait un titre <h2>.
  // On le remet en paragraphe suivi d'un séparateur.
  bloc.querySelectorAll(":scope > h2").forEach((h) => {
    h.querySelector("a.anchor")?.remove();
    const p = creer("p", "");
    p.append(...h.childNodes);
    h.replaceWith(p);
    p.after(document.createElement("hr"));
  });

  // découpe en messages au « --- »
  const segments = [[]];
  [...bloc.childNodes].forEach((n) => {
    if (n.nodeName === "HR") {
      n.remove();
      segments.push([]);
    } else {
      segments.at(-1).push(n);
    }
  });

  const principal = {
    nom: d.nom || "Compte",
    pseudo: d.pseudo || "",
    avatar: d.avatar || null,
    certifie: /^(oui|yes|1|true|bleu)$/i.test(d.certifie || "") ? "oui" : /^or|gold$/i.test(d.certifie || "") ? "or" : "",
    date: d.date || "",
    lieu: d.lieu || "",
  };

  const racine = creer("div", `fms-social fms-visuel --${reseau}`);
  if (d.couleur) {
    racine.style.setProperty("--so-accent", d.couleur);
  }

  segments.forEach((brut, i) => {
    const autre = lireAuteur(brut);
    const auteur = autre || (i === 0 ? principal : { ...principal, date: "" });
    const seg = extraireMedias(brut);

    if (reseau === "x") {
      // sans nouvel auteur : suite du fil du compte principal
      const el = postX(seg, auteur, d, i === 0);
      if (!autre && i > 0) {
        el.classList.add("--fil");
      }
      racine.appendChild(el);
      return;
    }

    // Instagram : 1er message = le post, suivants = commentaires
    if (i === 0) {
      racine.appendChild(entete(auteur, "insta"));
      if (seg.medias.length) {
        racine.appendChild(medias(seg.medias));
      }
      const actions = creer("div", "fms-social__actions");
      actions.appendChild(compteur("coeur", "", "--coeur"));
      actions.appendChild(compteur("reponse", ""));
      actions.appendChild(compteur("envoi", ""));
      actions.appendChild(compteur("signet", "", "--droite"));
      racine.appendChild(actions);
      if (d.likes) {
        racine.appendChild(creer("div", "fms-social__likes", `${d.likes} J'aime`));
      }
      const legende = creer("div", "fms-social__legende");
      legende.appendChild(creer("span", "fms-social__nom", auteur.pseudo || auteur.nom));
      seg.reste.forEach((n) => legende.appendChild(n));
      colorer(legende);
      racine.appendChild(legende);
      if (d.reponses) {
        racine.appendChild(creer("div", "fms-social__voir", `Afficher les ${d.reponses} commentaires`));
      }
    } else {
      const com = creer("div", "fms-social__commentaire");
      com.appendChild(avatar(auteur.avatar, auteur.nom));
      const texte = creer("div", "fms-social__comtexte");
      texte.appendChild(creer("span", "fms-social__nom", auteur.pseudo || auteur.nom));
      seg.reste.forEach((n) => texte.appendChild(n));
      colorer(texte);
      com.appendChild(texte);
      if (seg.medias.length) {
        com.appendChild(medias(seg.medias));
      }
      racine.appendChild(com);
    }
  });

  if (reseau === "insta" && d.date) {
    racine.appendChild(creer("div", "fms-social__dateinsta", d.date));
  }

  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_social) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="social"]').forEach((b) => {
          normaliser(b);
          rendreSocial(b);
        });
    },
    { id: "fms-social" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_social",
      group: "extras",
      icon: "hashtag",
      title: themePrefix("social.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=social nom="Nom du compte" pseudo="pseudo" certifie=oui date="2 h" likes="1,2 k" partages="300" reponses="85" vues="40 k"]\n',
          "\n[/wrap]",
          themePrefix("social.exemple"),
          { multiline: false }
        ),
    });
  });
});
