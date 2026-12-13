// Module « chapitre » du FMSLife Pack : grand bandeau d'ouverture d'un
// chapitre de récit
//
//   [wrap=chapitre saison="3" episode="12" club="Vianense" date="Août 2051"]
//   ![bannière](upload://…)
//   :vianense: :portugal:
//   Le retour au sommet
//   Une saison pour tout reconquérir, avec un effectif rajeuni.
//   - Le mercato d'été
//   - Les premiers matchs
//   - Le derby du Minho
//   [/wrap]
//
//  - image seule : fond du bandeau (sinon dégradé aux couleurs du thème et
//    grand numéro en filigrane)
//  - ligne faite seulement d'emojis ou de logos : rangée de logos
//  - première ligne de texte : titre ; lignes suivantes : chapô
//  - liste à puces (ou lignes commençant par « - ») : sommaire numéroté.
//    Un élément peut être un lien : « - [Titre](lien) » ou « - Titre | lien ».
//    Liste imbriquée : sommaire groupé (un acte, puis ses épisodes), pour
//    le post récapitulatif en tête de récit
//  - acte="0 - Introduction" : « Acte 0 · Introduction »
//  - attributs : acte (et actes, le total), saison, episode (ou chapitre),
//    numero (grand numéro en filigrane, par exemple la saison dans tout le
//    récit) et saisons (leur total), surtitre (remplace « Acte 3 · Saison 2 »),
//    club, date, titre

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

// lignes d'un paragraphe, coupées sur <br>
function lignesDe(p) {
  const lignes = [];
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
  return lignes;
}

const texteSans = (noeuds) =>
  noeuds
    .filter((n) => !estPhoto(n))
    .map((n) => (n.nodeName === "IMG" ? "" : n.textContent || ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim();

// « 3 » → Acte 3 (/ total) ; « 0 - Introduction » → Acte 0 · Introduction
function acteDe(d) {
  if (!d.acte) {
    return [];
  }
  const m = d.acte.match(/^(\d+)\s*(?:[-–—:·|]\s*(.+))?$/);
  if (!m) {
    return [d.acte];
  }
  return [`Acte ${m[1]}${d.actes ? ` / ${d.actes}` : ""}`, m[2] || ""].filter(Boolean);
}

// élément du sommaire, cliquable s'il contient un lien :
// « [Titre](lien) », « Titre | lien » ou « Titre | [texte](lien) »
function element(noeuds) {
  const t = creer("span", "fms-chapitre__item");
  noeuds.forEach((n) => t.appendChild(n));
  const liens = t.querySelectorAll("a[href]");
  const texte = t.textContent;
  if (texte.includes("|")) {
    const a = liens[liens.length - 1];
    const apres = texte.slice(texte.lastIndexOf("|") + 1).trim();
    const href = a?.getAttribute("href") || (/^(https?:\/\/|\/)/.test(apres) ? apres : "");
    if (href) {
      // garde ce qui précède la barre (emojis compris)
      const lien = creer("a", "fms-chapitre__item --lien");
      lien.href = href;
      for (const n of [...t.childNodes]) {
        if (n.nodeType === Node.TEXT_NODE && n.textContent.includes("|")) {
          const avant = n.textContent.split("|")[0];
          if (avant.trim()) {
            lien.appendChild(document.createTextNode(avant.trimEnd()));
          }
          break;
        }
        lien.appendChild(n);
      }
      return lien;
    }
  }
  if (liens.length === 1 && liens[0].textContent.trim() === texte.trim()) {
    const lien = liens[0];
    lien.className = "fms-chapitre__item --lien";
    // lien nu : le texte affiché est l'adresse, on garde le titre du sujet si Discourse l'a mis
    return lien;
  }
  return t;
}

export function rendreChapitre(bloc) {
  if (bloc.dataset.fmsChapitre === "ok") {
    return;
  }
  const d = bloc.dataset;
  let fond = null;
  const logos = [];
  let titre = null;
  const chapo = [];
  const sommaire = [];

  [...bloc.children].forEach((el) => {
    if (el.nodeName === "UL" || el.nodeName === "OL") {
      el.querySelectorAll(":scope > li").forEach((li) => {
        const sous = li.querySelector(":scope > ul, :scope > ol");
        if (!sous) {
          sommaire.push([...li.childNodes]);
          return;
        }
        // élément avec sous-liste : un groupe (« Acte 1 · … » et ses épisodes)
        const tete = [...li.childNodes].filter((n) => n.nodeName !== "UL" && n.nodeName !== "OL");
        // texte en paragraphe dans une liste « aérée »
        const p = tete.length === 1 && tete[0].nodeName === "P" ? [...tete[0].childNodes] : tete;
        sommaire.push({
          tete: p,
          items: [...sous.querySelectorAll(":scope > li")].map((x) => {
            const q = x.querySelector(":scope > p");
            return q ? [...q.childNodes] : [...x.childNodes];
          }),
        });
      });
      return;
    }
    if (el.classList.contains("lightbox-wrapper") || el.nodeName === "IMG") {
      fond ||= el.nodeName === "IMG" ? el : el.querySelector("img");
      return;
    }
    if (el.nodeName !== "P" && !/^H[1-6]$/.test(el.nodeName)) {
      return;
    }
    lignesDe(el).forEach((noeuds) => {
      const photo = noeuds.find(estPhoto);
      if (photo) {
        fond ||= photo.nodeName === "IMG" ? photo : photo.querySelector("img");
      }
      const t = texteSans(noeuds);
      const images = noeuds.filter((n) => n.nodeName === "IMG" && n.classList.contains("emoji"));
      if (!t) {
        if (images.length) {
          logos.push(...images);
        }
        return;
      }
      if (/^[-•–]\s/.test(t)) {
        // « - élément » : retire le tiret du premier nœud texte
        const premier = noeuds.find((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
        if (premier) {
          premier.textContent = premier.textContent.replace(/^\s*[-•–]\s*/, "");
        }
        sommaire.push(noeuds);
        return;
      }
      const propres = noeuds.filter((n) => !estPhoto(n));
      if (!titre && !d.titre) {
        titre = propres;
      } else {
        chapo.push(propres);
      }
    });
  });

  if (!titre && !d.titre && !sommaire.length) {
    return;
  }
  bloc.dataset.fmsChapitre = "ok";

  const racine = creer("div", "fms-chapitre fms-visuel");
  const banniere = creer("div", "fms-chapitre__banniere");
  if (fond) {
    banniere.classList.add("--image");
    // image publiée : la miniature est petite, on prend l'originale
    const lien = fond.closest("a.lightbox")?.getAttribute("href");
    if (lien) {
      fond.removeAttribute("srcset");
      fond.src = lien;
    }
    ["width", "height", "style"].forEach((a) => fond.removeAttribute(a));
    fond.classList.add("fms-chapitre__fond");
    banniere.appendChild(fond);
  }

  // grand numéro en filigrane
  const numero =
    d.numero || d.episode || d.chapitre || (d.acte ? d.saison || d.acte.match(/^\d+/)?.[0] : "") || "";
  if (numero && !fond) {
    banniere.appendChild(creer("span", "fms-chapitre__filigrane", numero));
  }

  const contenu = creer("div", "fms-chapitre__contenu");

  // surtitre : « Saison 3 · Épisode 12 »
  const morceaux = d.surtitre
    ? [d.surtitre]
    : [
        ...acteDe(d),
        d.saison ? (/^\d+$/.test(d.saison) ? `Saison ${d.saison}` : d.saison) : "",
        d.episode ? `Épisode ${d.episode}` : d.chapitre ? `Chapitre ${d.chapitre}` : "",
      ].filter(Boolean);
  if (morceaux.length) {
    const sur = creer("div", "fms-chapitre__surtitre");
    morceaux.forEach((m, i) => {
      if (i) {
        sur.appendChild(creer("span", "fms-chapitre__point", "·"));
      }
      sur.appendChild(creer("span", "", m));
    });
    contenu.appendChild(sur);
  }

  const h = creer("div", "fms-chapitre__titre");
  if (d.titre) {
    h.textContent = d.titre;
  } else if (titre) {
    titre.forEach((n) => h.appendChild(n));
  }
  contenu.appendChild(h);

  if (chapo.length) {
    const c = creer("div", "fms-chapitre__chapo");
    chapo.forEach((noeuds, i) => {
      if (i) {
        c.appendChild(document.createElement("br"));
      }
      noeuds.forEach((n) => c.appendChild(n));
    });
    contenu.appendChild(c);
  }

  const rang = d.numero && d.saisons ? `${d.numero}${d.numero === "1" ? "ʳᵉ" : "ᵉ"} saison sur ${d.saisons}` : "";
  const pied = [d.club, d.date, rang].filter(Boolean);
  if (logos.length || pied.length) {
    const p = creer("div", "fms-chapitre__pied");
    if (logos.length) {
      const l = creer("span", "fms-chapitre__logos");
      logos.forEach((img) => {
        ["width", "height", "style"].forEach((a) => img.removeAttribute(a));
        l.appendChild(img);
      });
      p.appendChild(l);
    }
    if (pied.length) {
      p.appendChild(creer("span", "fms-chapitre__meta", pied.join(" · ")));
    }
    contenu.appendChild(p);
  }

  banniere.appendChild(contenu);
  racine.appendChild(banniere);

  if (sommaire.length) {
    const s = creer("div", "fms-chapitre__sommaire");
    s.appendChild(creer("div", "fms-chapitre__sommaire-titre", d.sommaire || "Au sommaire"));
    const liste = (elements) => {
      const ol = creer("ol");
      elements.forEach((noeuds, i) => {
        const li = creer("li");
        li.appendChild(creer("span", "fms-chapitre__num", String(i + 1).padStart(2, "0")));
        li.appendChild(element(noeuds));
        ol.appendChild(li);
      });
      return ol;
    };
    let seuls = [];
    const vider = () => {
      if (seuls.length) {
        s.appendChild(liste(seuls));
        seuls = [];
      }
    };
    sommaire.forEach((x) => {
      if (Array.isArray(x)) {
        seuls.push(x);
        return;
      }
      vider();
      s.classList.add("--groupes");
      const g = creer("div", "fms-chapitre__groupe");
      const tete = creer("div", "fms-chapitre__groupe-tete");
      // « Acte 1 · Titre » : l'acte en étiquette
      // premier texte, même dans un lien (« [Acte 2 · La montée](…) »)
      const premier = x.tete
        .map((n) => {
          if (n.nodeType === Node.TEXT_NODE) {
            return n.textContent.trim() ? n : null;
          }
          const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, {
            acceptNode: (t) => (t.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
          });
          return w.nextNode();
        })
        .find(Boolean);
      const m = premier?.textContent.match(/^\s*((?:acte|partie|livre|chapitre|saison)\s*\d+|prologue|introduction|[ée]pilogue)\s*(?:[-–—:·|]\s*)?/i);
      // « Prologue » seul : l'étiquette suffit ; « Acte 1 · Titre » : étiquette + titre
      const seul = m && m[0].trim().length >= premier.textContent.trim().length;
      const badge = m ? creer("span", "fms-chapitre__acte", m[1]) : null;
      if (m) {
        premier.textContent = premier.textContent.replace(m[0], "");
      }
      const titreGroupe = element(x.tete);
      if (seul && titreGroupe.nodeName === "A") {
        // « [Prologue](lien) » : l'étiquette elle-même est le lien
        titreGroupe.textContent = "";
        titreGroupe.appendChild(badge);
        tete.appendChild(titreGroupe);
      } else {
        if (badge) {
          tete.appendChild(badge);
        }
        if (!seul) {
          tete.appendChild(titreGroupe);
        }
      }
      g.appendChild(tete);
      if (x.items.length) {
        g.appendChild(liste(x.items));
      }
      s.appendChild(g);
    });
    vider();
    racine.appendChild(s);
  }

  bloc.classList.add("fms-chapitre-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_chapitre) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="chapitre"]').forEach((b) => {
        normaliser(b);
        rendreChapitre(b);
      });
    },
    { id: "fms-chapitre" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_chapitre",
    icon: "bookmark",
    title: themePrefix("chapitre.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=chapitre saison="1" episode="1" club="" date=""]\n',
        "\n[/wrap]",
        themePrefix("chapitre.exemple"),
        { multiline: false }
      ),
  });
});
