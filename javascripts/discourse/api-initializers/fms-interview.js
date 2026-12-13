// Module « interview » du FMSLife Pack : entretien question-réponse façon presse
//
//   [wrap=interview media="abola" nom="Sérgio Mata" role="Attaquant · Vianense" date="3 février 2046" titre="« Je veux gagner un titre ici »"]
//   ![portrait](upload://…)
//   Auteur d'un triplé face à Benfica, l'attaquant revient sur sa saison record.
//
//   Q: Sérgio, trois buts ce soir : votre plus beau match ?
//   R: Sans doute. Mais le plus important, c'est la victoire.
//
//   Q: On parle de vous à Manchester…
//   R: Je suis heureux ici. **Je veux gagner un titre avec Vianense.**
//
//   > Je veux gagner un titre ici.
//   [/wrap]
//
//  - image seule en haut : portrait de l'interviewé
//  - texte avant la première question : chapô (introduction)
//  - « Q: » (ou « Question : ») ouvre une question, « R: » (ou « Réponse : »)
//    une réponse ; les lignes suivantes sans préfixe prolongent la réponse
//  - citation « > » : grande citation en exergue
//  - titre : attribut titre="…" ou premier titre (#) du bloc
//  - media : lequipe, marca, abola… (logos de l'article de presse) ou un autre
//    nom, affiché tel quel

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

// mêmes journaux que l'article de presse (logos du thème logo_<journal>)
const JOURNAUX = {
  lequipe: "L'ÉQUIPE",
  francefootball: "France Football",
  marca: "MARCA",
  as: "AS",
  mundodeportivo: "Mundo Deportivo",
  sport: "SPORT",
  gazzetta: "La Gazzetta dello Sport",
  corriere: "Corriere dello Sport",
  tuttosport: "TUTTOSPORT",
  bild: "BILD",
  kicker: "kicker",
  record: "RECORD",
  abola: "A BOLA",
  ojogo: "O JOGO",
  thesun: "The Sun",
};
const ALIAS = {
  equipe: "lequipe",
  ff: "francefootball",
  md: "mundodeportivo",
  gazzettadellosport: "gazzetta",
  lagazzettadellosport: "gazzetta",
  corrieredellosport: "corriere",
  sun: "thesun",
};

const simplifier = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

function media(nom) {
  if (!nom) {
    return null;
  }
  const c = simplifier(nom);
  const k = JOURNAUX[c] ? c : ALIAS[c] || null;
  const el = creer("span", "fms-interview__media");
  const url = k && settings.theme_uploads?.[`logo_${k}`];
  if (url) {
    const img = creer("img");
    img.src = url;
    img.alt = JOURNAUX[k];
    el.appendChild(img);
  } else {
    el.classList.add("--texte");
    el.textContent = k ? JOURNAUX[k] : nom;
  }
  return el;
}

// texte d'un nœud, sans la légende cachée des grandes images publiées
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const PREFIXES = [
  { re: /^\s*(q|question|journaliste)\s*[:.–—-]\s*/i, type: "q" },
  { re: /^\s*(r|reponse|réponse)\s*[:.–—-]\s*/i, type: "r" },
];

// retire le préfixe « Q: » du premier texte des nœuds (même dans un <strong>)
function sansPrefixe(noeuds, re) {
  for (const n of noeuds) {
    const marcheur =
      n.nodeType === Node.TEXT_NODE
        ? null
        : document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    const texte = n.nodeType === Node.TEXT_NODE ? n : marcheur?.nextNode();
    if (!texte) {
      continue;
    }
    if (!texte.textContent.trim()) {
      continue;
    }
    texte.textContent = texte.textContent.replace(re, "");
    // <strong>Q :</strong> devenu vide : on le retire
    if (n.nodeType === Node.ELEMENT_NODE && !n.textContent.trim() && !n.querySelector("img")) {
      return noeuds.filter((x) => x !== n);
    }
    break;
  }
  return noeuds;
}

// découpe un paragraphe en lignes (séparées par <br>)
function lignesDe(p) {
  const lignes = [];
  let courante = [];
  [...p.childNodes].forEach((n) => {
    if (n.nodeName === "BR") {
      lignes.push(courante);
      courante = [];
    } else {
      courante.push(n);
    }
  });
  lignes.push(courante);
  return lignes.filter((l) => l.some((n) => texteDe(n).trim() || n.nodeName === "IMG" || n.querySelector?.("img")));
}

function initiales(nom) {
  if (!nom) {
    return "R";
  }
  return nom
    .replace(/[.]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => m[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function rendreInterview(bloc) {
  if (bloc.dataset.fmsInterview === "ok") {
    return;
  }
  const d = bloc.dataset;
  bloc.dataset.fmsInterview = "ok";

  let portrait = null;
  let titre = d.titre || "";
  const chapo = [];
  const flux = []; // { type: q | r | texte | exergue, noeuds }
  let courant = null;

  [...bloc.children].forEach((el) => {
    if (/^H[1-6]$/.test(el.nodeName)) {
      el.querySelectorAll(".anchor").forEach((a) => a.remove());
      if (!titre) {
        titre = el.textContent.trim();
      } else {
        flux.push({ type: "intertitre", noeuds: [...el.childNodes] });
        courant = null;
      }
      return;
    }
    if (el.nodeName === "BLOCKQUOTE") {
      flux.push({ type: "exergue", noeuds: [...el.childNodes] });
      courant = null;
      return;
    }
    if (el.nodeName !== "P" && el.nodeName !== "UL" && el.nodeName !== "OL") {
      return;
    }
    const paragraphes = el.nodeName === "P" ? [el] : [...el.querySelectorAll(":scope > li")];
    paragraphes.forEach((p) => {
      lignesDe(p).forEach((noeuds) => {
        const texte = noeuds.map(texteDe).join("").trim();
        const photos = noeuds.flatMap((n) =>
          n.nodeName === "IMG"
            ? [n]
            : n.querySelectorAll
              ? [...n.querySelectorAll("img:not(.emoji):not(.avatar)")]
              : []
        ).filter((i) => !i.classList.contains("emoji"));
        // portrait : image seule, avant les questions
        if (!texte && photos.length && !portrait && !flux.length) {
          portrait = photos[0];
          return;
        }
        const prefixe = PREFIXES.find((x) => x.re.test(texte));
        if (prefixe) {
          courant = { type: prefixe.type, noeuds: sansPrefixe(noeuds, prefixe.re) };
          flux.push(courant);
        } else if (!flux.length) {
          chapo.push(noeuds);
        } else if (courant) {
          courant.noeuds.push(document.createElement("br"), ...noeuds);
        } else {
          courant = { type: "texte", noeuds };
          flux.push(courant);
        }
      });
      // un nouveau paragraphe hors question/réponse repart à zéro
      if (courant?.type === "texte") {
        courant = null;
      }
    });
  });

  if (!flux.length && !chapo.length) {
    bloc.dataset.fmsInterview = "";
    return;
  }

  const racine = creer("div", "fms-interview fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-interview__tete");
  if (portrait) {
    const ph = creer("div", "fms-interview__portrait");
    ["width", "height", "style"].forEach((a) => portrait.removeAttribute(a));
    ph.appendChild(portrait);
    tete.appendChild(ph);
  }
  const textes = creer("div", "fms-interview__textes");
  const surtitre = creer("div", "fms-interview__surtitre");
  const m = media(d.media);
  if (m) {
    surtitre.appendChild(m);
  }
  surtitre.appendChild(creer("span", "fms-interview__genre", d.genre || "Interview"));
  textes.appendChild(surtitre);
  if (titre) {
    textes.appendChild(creer("div", "fms-interview__titre", titre));
  }
  if (d.nom || d.role) {
    const qui = creer("div", "fms-interview__qui");
    if (d.nom) {
      qui.appendChild(creer("b", "", d.nom));
    }
    if (d.role) {
      qui.appendChild(creer("span", "", d.role));
    }
    textes.appendChild(qui);
  }
  if (d.date || d.auteur) {
    textes.appendChild(
      creer(
        "div",
        "fms-interview__date",
        [d.auteur ? `Propos recueillis par ${d.auteur}` : "", d.date].filter(Boolean).join(" · ")
      )
    );
  }
  tete.appendChild(textes);
  racine.appendChild(tete);

  // --- chapô
  if (chapo.length) {
    const c = creer("div", "fms-interview__chapo");
    chapo.forEach((noeuds, i) => {
      if (i > 0) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((n) => c.appendChild(n));
    });
    racine.appendChild(c);
  }

  // --- questions, réponses, exergues
  const corps = creer("div", "fms-interview__corps");
  const marqueR = initiales(d.nom);
  flux.forEach((item) => {
    const el = creer("div", `fms-interview__${item.type}`);
    if (item.type === "q" || item.type === "r") {
      el.appendChild(creer("span", "fms-interview__marque", item.type === "q" ? "Q" : marqueR));
      const t = creer("div", "fms-interview__texte");
      item.noeuds.forEach((n) => t.appendChild(n));
      el.appendChild(t);
    } else if (item.type === "exergue") {
      const t = creer("div", "fms-interview__citation");
      item.noeuds.forEach((n) => t.appendChild(n));
      el.appendChild(t);
      if (d.nom) {
        el.appendChild(creer("div", "fms-interview__auteur", d.nom));
      }
    } else {
      item.noeuds.forEach((n) => el.appendChild(n));
    }
    corps.appendChild(el);
  });
  racine.appendChild(corps);

  bloc.classList.add("fms-interview-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_interview) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="interview"]').forEach((b) => {
        normaliser(b);
        rendreInterview(b);
      });
    },
    { id: "fms-interview" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_interview",
      group: "extras",
      icon: "microphone",
      title: themePrefix("interview.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=interview media="" nom="" role="" date="" titre=""]\n',
          "\n[/wrap]",
          themePrefix("interview.exemple"),
          { multiline: false }
        ),
    });
  });
});
