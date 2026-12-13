// Module « affiche » du FMSLife Pack : affiche d'avant-match façon « Matchday »
//
//   [wrap=affiche competition=":taca: Taça de Portugal · Finale" date="Samedi 21 mai 2046" heure="20:45" lieu="Estádio Nacional, Oeiras" forme="VVNVV|VDVVN"]
//   :vianense: Vianense #1d4ed8
//   :sporting: Sporting CP #16a34a
//   Le premier trophée majeur de l'histoire du club ?
//   [/wrap]
//
//  - 1re ligne : équipe à domicile, 2e ligne : équipe à l'extérieur
//    (logo en émoji ou image, nom, couleur « #hex » facultative en fin de ligne)
//  - lignes suivantes : accroche / enjeu du match
//  - une photo envoyée dans le bloc sert de fond à l'affiche
//  - attributs : competition, date, heure, lieu, titre (« Matchday » par
//    défaut), forme="VVNDV|DVVVN" (5 derniers résultats, V/N/D ou W/D/L)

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

function propre(img) {
  const c = img.cloneNode(true);
  ["width", "height", "style", "loading"].forEach((a) => c.removeAttribute(a));
  return c;
}

const estEmoji = (img) => img.classList.contains("emoji");

function lireLignes(bloc) {
  const lignes = [];
  bloc.querySelectorAll(":scope > p, :scope > ul > li, :scope > ol > li").forEach((p) => {
    let courante = { imgs: [], texte: "" };
    p.childNodes.forEach((n) => {
      if (n.nodeName === "BR") {
        lignes.push(courante);
        courante = { imgs: [], texte: "" };
      } else if (n.nodeName === "IMG") {
        courante.imgs.push(n);
      } else if (n.querySelector?.("img")) {
        n.querySelectorAll("img.emoji").forEach((i) => courante.imgs.push(i));
        courante.texte += n.querySelector("img.emoji") ? "" : n.textContent;
      } else {
        courante.texte += n.textContent || "";
      }
    });
    lignes.push(courante);
  });
  return lignes
    .map((l) => ({ imgs: l.imgs.filter(estEmoji), texte: l.texte.replace(/\s+/g, " ").trim() }))
    .filter((l) => l.imgs.length || l.texte);
}

// texte avec codes :emoji: → nœuds
function avecEmojis(texte) {
  const frag = document.createDocumentFragment();
  (texte || "").split(/(:[\w+-]+:)/).forEach((m) => {
    const e = m.match(/^:([\w+-]+):$/);
    const url = e && emojiUrlFor(e[1]);
    if (url) {
      const img = creer("img", "emoji");
      img.src = url;
      img.alt = m;
      frag.appendChild(img);
    } else if (m) {
      frag.appendChild(document.createTextNode(m));
    }
  });
  return frag;
}

function lireEquipe(ligne) {
  const c = ligne?.texte.match(/\s*(#[0-9a-f]{3,8})\s*$/i);
  return {
    nom: (c ? ligne.texte.slice(0, c.index) : ligne?.texte || "").trim(),
    couleur: c ? c[1] : "",
    logo: ligne?.imgs[0] ? propre(ligne.imgs[0]) : null,
  };
}

// même icône de stade que la feuille de match
const STADE =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="9" rx="6.5" ry="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="8" cy="9" rx="3" ry="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1.5 9v1.6c0 2 2.9 3.6 6.5 3.6s6.5-1.6 6.5-3.6V9M3.5 5.6V2.5M12.5 5.6V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

const RESULTATS = { v: "v", w: "v", n: "n", d: "d", l: "d" };

function forme(texte) {
  const f = creer("div", "fms-affiche__forme");
  [...(texte || "").toLowerCase()].forEach((c) => {
    const r = RESULTATS[c];
    if (r) {
      // FM écrit D pour « défaite » en français et « draw » en anglais : on
      // suit la convention française (V/N/D), W et L restent reconnus
      f.appendChild(creer("span", `--${r}`, r === "v" ? "V" : r === "n" ? "N" : "D"));
    }
  });
  return f.children.length ? f : null;
}

function cote(eq, formeTexte, sens) {
  const c = creer("div", `fms-affiche__equipe --${sens}`);
  if (eq.couleur) {
    c.style.setProperty("--eq", eq.couleur);
  }
  const logo = creer("div", "fms-affiche__logo");
  if (eq.logo) {
    logo.appendChild(eq.logo);
  } else {
    logo.appendChild(creer("span", "fms-affiche__initiales", (eq.nom || "?").slice(0, 3).toUpperCase()));
  }
  c.appendChild(logo);
  c.appendChild(creer("div", "fms-affiche__nom", eq.nom || "?"));
  const f = forme(formeTexte);
  if (f) {
    c.appendChild(f);
  }
  return c;
}

export function rendreAffiche(bloc) {
  if (bloc.dataset.fmsAffiche === "ok") {
    return;
  }
  const d = bloc.dataset;
  const lignes = lireLignes(bloc);
  if (lignes.length < 2) {
    return;
  }
  bloc.dataset.fmsAffiche = "ok";

  const dom = lireEquipe(lignes[0]);
  const ext = lireEquipe(lignes[1]);
  const accroche = lignes
    .slice(2)
    .map((l) => l.texte)
    .filter(Boolean)
    .join(" ");
  const [formeDom, formeExt] = (d.forme || "").split("|");
  const photo = bloc.querySelector("img:not(.emoji):not(.avatar)");

  const racine = creer("div", "fms-affiche fms-visuel");
  if (dom.couleur) {
    racine.style.setProperty("--dom", dom.couleur);
  }
  if (ext.couleur) {
    racine.style.setProperty("--ext", ext.couleur);
  }
  if (photo) {
    const fond = creer("div", "fms-affiche__photo");
    fond.style.backgroundImage = `url("${photo.currentSrc || photo.src}")`;
    racine.appendChild(fond);
    racine.classList.add("--photo");
  }

  // bandeau : MATCHDAY + compétition
  const haut = creer("div", "fms-affiche__haut");
  haut.appendChild(creer("span", "fms-affiche__surtitre", d.titre || "Matchday"));
  if (d.competition) {
    const comp = creer("span", "fms-affiche__competition");
    comp.appendChild(avecEmojis(d.competition));
    haut.appendChild(comp);
  }
  racine.appendChild(haut);

  // face-à-face
  const duel = creer("div", "fms-affiche__duel");
  duel.appendChild(cote(dom, formeDom, "dom"));
  const centre = creer("div", "fms-affiche__centre");
  if (d.heure) {
    centre.appendChild(creer("div", "fms-affiche__heure", d.heure));
  } else {
    centre.appendChild(creer("div", "fms-affiche__vs", "VS"));
  }
  if (d.date) {
    centre.appendChild(creer("div", "fms-affiche__date", d.date));
  }
  duel.appendChild(centre);
  duel.appendChild(cote(ext, formeExt, "ext"));
  racine.appendChild(duel);

  if (d.lieu) {
    const lieu = creer("div", "fms-affiche__lieu");
    lieu.innerHTML = STADE;
    lieu.appendChild(avecEmojis(d.lieu));
    racine.appendChild(lieu);
  }
  if (accroche) {
    const a = creer("div", "fms-affiche__accroche");
    a.appendChild(avecEmojis(accroche));
    racine.appendChild(a);
  }

  bloc.classList.add("fms-affiche-source");
  bloc.appendChild(racine);
}

export default apiInitializer((api) => {
  if (!settings.module_affiche) {
    return;
  }

  api.decorateCookedElement(
    (elem) => {
      elem.querySelectorAll('div.d-wrap[data-wrap="affiche"]').forEach((b) => {
        normaliser(b);
        rendreAffiche(b);
      });
    },
    { id: "fms-affiche" }
  );

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_affiche",
      group: "extras",
      icon: "ticket",
      title: themePrefix("affiche.bouton"),
      perform: (e) =>
        e.applySurround(
          '[wrap=affiche competition="Championnat · J1" date="Samedi 12 août" heure="20:45" lieu="Stade" forme=""]\n',
          "\n[/wrap]",
          themePrefix("affiche.exemple"),
          { multiline: false }
        ),
    });
  });
});
