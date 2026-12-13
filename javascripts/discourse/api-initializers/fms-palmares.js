// Module « palmarès » du FMSLife Pack : vitrine à trophées
//
//   [wrap=palmares nom="Vianense" periode="2045 – 2049"]
//   Trophées collectifs
//   :trophy: !Liga Portugal | 2047, 2049
//   :taca: Taça de Portugal | 2046, 2048 | 2049
//   :medal_sports: Supertaça | 2047
//   Distinctions individuelles
//   :star: Entraîneur de l'année | 2047, 2049
//   [/wrap]
//
//  - ligne « icône Nom | années gagnées [| finales perdues] » : un trophée ;
//    l'icône est un emoji ou une image en début de ligne
//  - années séparées par des virgules ; un simple nombre (« 3 ») donne le
//    nombre de titres sans les années
//  - ligne sans « | » : titre de section (avec son propre total)
//  - ! devant le nom : trophée majeur, mis en avant
//  - attributs : titre (« Palmarès »), nom, periode

import { apiInitializer } from "discourse/lib/api";
import { boutonModule } from "../lib/fms-story";
import { imageTrophee as trophee } from "../lib/fms-trophees";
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

// texte d'un nœud, sans la légende cachée des grandes images publiées
const texteDe = (n) =>
  n.nodeType === Node.ELEMENT_NODE &&
  (n.classList.contains("lightbox-wrapper") || n.querySelector("img:not(.emoji):not(.avatar)"))
    ? ""
    : n.textContent || "";

const estImage = (n) =>
  n.nodeName === "IMG" || (n.nodeType === Node.ELEMENT_NODE && !!n.querySelector("img"));

function lignesDe(el) {
  const blocs = el.nodeName === "P" ? [el] : [...el.querySelectorAll(":scope > li")];
  const lignes = [];
  blocs.forEach((p) => {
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
  });
  return lignes.filter((l) => l.some((n) => texteDe(n).trim() || estImage(n)));
}

function annees(texte) {
  const t = (texte || "").trim();
  if (!t) {
    return { liste: [], nombre: 0 };
  }
  if (/^\d{1,3}$/.test(t)) {
    return { liste: [], nombre: Number(t) };
  }
  const liste = t
    .split(/[,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  return { liste, nombre: liste.length };
}

const imageTrophee = (nom) => trophee(nom, settings.theme_uploads);

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

const COUPE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3Zm-1 4v1a2 2 0 0 0 1 1.7V7H6Zm11 0v2.7A2 2 0 0 0 18 8V7h-1ZM6 20h12v2H6v-2Z"/></svg>';

export function rendrePalmares(bloc) {
  if (bloc.dataset.fmsPalmares === "ok") {
    return;
  }
  const d = bloc.dataset;

  const sections = [];
  let section = null;
  [...bloc.children].forEach((el) => {
    if (!["P", "UL", "OL"].includes(el.nodeName)) {
      return;
    }
    lignesDe(el).forEach((noeuds) => {
      const texte = noeuds.map(texteDe).join("").replace(/\s+/g, " ").trim();
      if (!texte.includes("|")) {
        section = { titre: texte, trophees: [] };
        sections.push(section);
        return;
      }
      // icône : première image avant tout texte
      let icone = null;
      for (const n of noeuds) {
        if (estImage(n)) {
          icone = n.nodeName === "IMG" ? n : n.querySelector("img");
          break;
        }
        if (texteDe(n).trim()) {
          break;
        }
      }
      const [nomBrut, gagnes, finales] = texte.split("|").map((x) => x.trim());
      if (!section) {
        section = { titre: "", trophees: [] };
        sections.push(section);
      }
      section.trophees.push({
        nom: nomBrut.replace(/^!\s*/, ""),
        majeur: nomBrut.startsWith("!"),
        icone,
        titres: annees(gagnes),
        finales: annees(finales),
      });
    });
  });

  if (!sections.some((s) => s.trophees.length)) {
    return;
  }
  bloc.dataset.fmsPalmares = "ok";
  const somme = (liste) => liste.reduce((u, x) => u + x.titres.nombre, 0);
  const total = sections.reduce((t, s) => t + somme(s.trophees), 0);

  const racine = creer("div", "fms-palmares fms-visuel");

  // --- en-tête
  const tete = creer("div", "fms-palmares__tete");
  const embleme = creer("div", "fms-palmares__embleme");
  embleme.innerHTML = COUPE;
  tete.appendChild(embleme);
  const textes = creer("div", "fms-palmares__textes");
  textes.appendChild(creer("div", "fms-palmares__titre", d.titre || "Palmarès"));
  if (d.nom || d.periode) {
    textes.appendChild(
      creer("div", "fms-palmares__sous", [d.nom, d.periode].filter(Boolean).join(" · "))
    );
  }
  tete.appendChild(textes);
  const compteur = creer("div", "fms-palmares__total");
  compteur.appendChild(creer("b", "", String(total)));
  compteur.appendChild(creer("span", "", total > 1 ? "titres" : "titre"));
  tete.appendChild(compteur);
  racine.appendChild(tete);

  // --- sections
  sections.forEach((s) => {
    if (!s.trophees.length) {
      return;
    }
    const sec = creer("div", "fms-palmares__section");
    if (s.titre) {
      const h = creer("div", "fms-palmares__entete");
      h.appendChild(creer("span", "", s.titre));
      h.appendChild(creer("span", "fms-palmares__compte", pluriel(somme(s.trophees), "titre")));
      sec.appendChild(h);
    }
    const grille = creer("div", "fms-palmares__grille");
    s.trophees.forEach((t) => {
      const carte = creer("div", "fms-palmares__trophee");
      if (t.majeur) {
        carte.classList.add("--majeur");
      }
      if (!t.titres.nombre) {
        carte.classList.add("--vide");
      }
      const ic = creer("div", "fms-palmares__icone");
      // priorité : image envoyée par l'auteur, puis trophée reconnu, puis emoji
      const reconnu = imageTrophee(t.nom);
      const envoyee = t.icone && !t.icone.classList.contains("emoji");
      if (reconnu && !envoyee) {
        const img = creer("img", "fms-palmares__coupe");
        img.src = reconnu;
        img.alt = t.nom;
        img.loading = "lazy";
        ic.classList.add("--trophee");
        ic.appendChild(img);
      } else if (t.icone) {
        ["width", "height", "style"].forEach((a) => t.icone.removeAttribute(a));
        ic.appendChild(t.icone);
      } else {
        ic.classList.add("--defaut");
        ic.innerHTML = COUPE;
      }
      if (t.titres.nombre) {
        ic.appendChild(creer("span", "fms-palmares__nombre", `×${t.titres.nombre}`));
      }
      carte.appendChild(ic);
      carte.appendChild(creer("div", "fms-palmares__nom", t.nom));
      if (t.titres.liste.length || t.finales.nombre) {
        const an = creer("div", "fms-palmares__annees");
        t.titres.liste.forEach((a) => an.appendChild(creer("span", "--or", a)));
        t.finales.liste.forEach((a) => {
          const f = creer("span", "--argent", a);
          f.title = "Finaliste";
          an.appendChild(f);
        });
        if (!t.finales.liste.length && t.finales.nombre) {
          an.appendChild(creer("span", "--argent", pluriel(t.finales.nombre, "finale")));
        }
        carte.appendChild(an);
      }
      grille.appendChild(carte);
    });
    sec.appendChild(grille);
    racine.appendChild(sec);
  });

  // légende si des finales sont indiquées
  if (sections.some((s) => s.trophees.some((t) => t.finales.nombre))) {
    const l = creer("div", "fms-palmares__legende");
    l.appendChild(creer("span", "--or", "Titre"));
    l.appendChild(creer("span", "--argent", "Finale perdue"));
    racine.appendChild(l);
  }

  bloc.classList.add("fms-palmares-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_palmares) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="palmares"]').forEach((b) => {
        normaliser(b);
        rendrePalmares(b);
      });
    },
    { id: "fms-palmares" }
  );

  boutonModule(api, settings.menu_story, {
    id: "fms_palmares",
    icon: "award",
    title: themePrefix("palmares.bouton"),
    perform: (e) =>
      e.applySurround(
        '[wrap=palmares nom="" periode=""]\n',
        "\n[/wrap]",
        themePrefix("palmares.exemple"),
        { multiline: false }
      ),
  });
});
