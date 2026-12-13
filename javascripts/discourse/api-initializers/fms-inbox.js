// Module « inbox » du FMSLife Pack : message de la boîte de réception, façon FM
//
//   [wrap=inbox type="board" de="Pedro Proença" role="Président" objet="Objectifs de la saison" date="1er juillet 2045" urgent=oui reponses="Accepter|Négocier|Refuser" choix="Accepter"]
//   Bonjour,
//
//   Le conseil d'administration attend **une qualification en Ligue des champions**.
//   [/wrap]
//
// Corps : Markdown libre (gras, listes, citations, images…).
// Une image envoyée seule tout en haut du message devient l'avatar de
// l'expéditeur (sinon attribut avatar=":emoji:", sinon ses initiales).
// type : board, staff, agent, joueur, medias, recrutement, medical,
//        finances, supporters, federation (couleur et icône) ; autre texte :
//        affiché tel quel.
// Attributs : de, role, objet, date, avatar, urgent (oui), reponses (choix
// séparés par |), choix (la réponse retenue, mise en avant).

import { apiInitializer } from "discourse/lib/api";
import { emojiUrlFor } from "discourse/lib/text";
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

function emoji(code, titre) {
  const url = emojiUrlFor(code);
  if (!url) {
    return null;
  }
  const img = creer("img", "emoji");
  img.src = url;
  img.alt = `:${code}:`;
  img.title = titre || "";
  return img;
}

const TYPES = {
  board: { libelle: "Direction", icone: "classical_building", couleur: "#8b5cf6" },
  staff: { libelle: "Staff", icone: "clipboard", couleur: "#22c55e" },
  agent: { libelle: "Agent", icone: "briefcase", couleur: "#f59e0b" },
  joueur: { libelle: "Joueur", icone: "athletic_shoe", couleur: "#3b82f6" },
  medias: { libelle: "Médias", icone: "newspaper", couleur: "#64748b" },
  recrutement: { libelle: "Recrutement", icone: "mag", couleur: "#14b8a6" },
  medical: { libelle: "Médical", icone: "stethoscope", couleur: "#ef4444" },
  finances: { libelle: "Finances", icone: "moneybag", couleur: "#eab308" },
  supporters: { libelle: "Supporters", icone: "mega", couleur: "#ec4899" },
  federation: { libelle: "Fédération", icone: "trophy", couleur: "#0ea5e9" },
};
const ALIAS = {
  direction: "board", conseil: "board", president: "board", presidence: "board",
  entraineur: "staff", adjoint: "staff", technique: "staff",
  scout: "recrutement", recruteur: "recrutement", scouting: "recrutement",
  presse: "medias", media: "medias", journaliste: "medias",
  sante: "medical", kine: "medical", blessure: "medical",
  finance: "finances", budget: "finances",
  fans: "supporters", supporter: "supporters",
  ligue: "federation", competition: "federation",
};

function cleType(t) {
  const k = (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z]/g, "");
  return TYPES[k] ? k : ALIAS[k] || null;
}

function couleurDe(texte) {
  let h = 0;
  for (const c of texte || "?") {
    h = (h * 31 + c.charCodeAt(0)) % 360;
  }
  return `hsl(${h} 45% 42%)`;
}

function avatar(source, nom) {
  const el = creer("span", "fms-inbox__avatar");
  if (source instanceof Element) {
    el.appendChild(source);
    return el;
  }
  const e = (source || "").match(/^:([\w+-]+):$/);
  const img = e ? emoji(e[1]) : null;
  if (img) {
    el.classList.add("--emoji");
    el.appendChild(img);
  } else {
    el.classList.add("--initiales");
    el.style.background = couleurDe(nom);
    el.textContent = (nom || "?")
      .split(/\s+/)
      .filter(Boolean)
      .map((m) => m[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return el;
}

// image envoyée seule tout en haut → avatar (retirée du corps)
function extraireAvatar(bloc) {
  const p = [...bloc.children].find((n) => n.nodeName === "P");
  if (!p || p !== bloc.firstElementChild) {
    return null;
  }
  const premiere = [];
  for (const n of p.childNodes) {
    if (n.nodeName === "BR") {
      break;
    }
    premiere.push(n);
  }
  const imgs = premiere.filter(
    (n) =>
      n.nodeType === 1 &&
      (n.matches(".lightbox-wrapper") || (n.nodeName === "IMG" && !n.classList.contains("emoji")))
  );
  const texte = premiere
    .filter((n) => !imgs.includes(n))
    .map((n) => n.textContent)
    .join("")
    .trim();
  if (imgs.length !== 1 || texte) {
    return null;
  }
  const img = (imgs[0].nodeName === "IMG" ? imgs[0] : imgs[0].querySelector("img")).cloneNode(true);
  ["width", "height", "style", "loading", "srcset"].forEach((a) => img.removeAttribute(a));
  premiere.forEach((n) => n.remove());
  if (p.firstChild?.nodeName === "BR") {
    p.firstChild.remove();
  }
  if (!p.textContent.trim() && !p.querySelector("img")) {
    p.remove();
  }
  return img;
}

export function rendreInbox(bloc) {
  if (bloc.dataset.fmsInbox === "ok") {
    return;
  }
  bloc.dataset.fmsInbox = "ok";

  const d = bloc.dataset;
  const cle = cleType(d.type);
  const type = cle ? TYPES[cle] : null;
  const photo = extraireAvatar(bloc);

  const racine = creer("div", `fms-inbox fms-visuel${cle ? ` --${cle}` : ""}`);
  racine.style.setProperty("--ib-type", type?.couleur || "var(--fv-accent)");

  // --- en-tête : expéditeur, rôle, type, date
  const tete = creer("div", "fms-inbox__tete");
  tete.appendChild(avatar(photo || d.avatar, d.de));
  const qui = creer("div", "fms-inbox__qui");
  qui.appendChild(creer("span", "fms-inbox__de", d.de || "Expéditeur"));
  if (d.role) {
    qui.appendChild(creer("span", "fms-inbox__role", d.role));
  }
  tete.appendChild(qui);
  const coin = creer("div", "fms-inbox__coin");
  if (type || d.type) {
    const t = creer("span", "fms-inbox__type");
    const ico = type && emoji(type.icone);
    if (ico) {
      t.appendChild(ico);
    }
    t.appendChild(document.createTextNode(type?.libelle || d.type));
    coin.appendChild(t);
  }
  if (d.date) {
    coin.appendChild(creer("span", "fms-inbox__date", d.date));
  }
  tete.appendChild(coin);
  racine.appendChild(tete);

  // --- objet
  if (d.objet || /^(oui|yes|1|true)$/i.test(d.urgent || "")) {
    const objet = creer("div", "fms-inbox__objet");
    if (/^(oui|yes|1|true)$/i.test(d.urgent || "")) {
      objet.appendChild(creer("span", "fms-inbox__urgent", "Urgent"));
    }
    if (d.objet) {
      objet.appendChild(creer("span", "", d.objet));
    }
    racine.appendChild(objet);
  }

  // --- corps : le contenu du message tel quel
  const corps = creer("div", "fms-inbox__corps");
  [...bloc.childNodes].forEach((n) => corps.appendChild(n));
  corps.querySelectorAll(".anchor").forEach((a) => a.remove());
  racine.appendChild(corps);

  // --- réponses possibles
  const reponses = (d.reponses || "")
    .split("|")
    .map((r) => r.trim())
    .filter(Boolean);
  if (reponses.length) {
    const choix = (d.choix || "").trim().toLowerCase();
    const zone = creer("div", `fms-inbox__reponses${choix ? " --repondu" : ""}`);
    reponses.forEach((r) => {
      const b = creer("span", "fms-inbox__bouton", r);
      if (choix && r.toLowerCase() === choix) {
        b.classList.add("--choisi");
      }
      zone.appendChild(b);
    });
    racine.appendChild(zone);
  }

  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_inbox) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="inbox"]').forEach((b) => {
        normaliser(b);
        rendreInbox(b);
      });
    },
    { id: "fms-inbox" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_inbox",
      group: "extras",
      icon: "envelope",
      title: themePrefix("inbox.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=inbox type="board" de="Nom" role="Président" objet="Objet du message" date="" reponses="Accepter|Refuser"]\n',
          "\n[/wrap]",
          themePrefix("inbox.exemple"),
          { multiline: false }
        ),
    });
  });
});
