// Bouton « Story » de l'éditeur : un seul bouton (livre) qui ouvre la liste
// de tous les modules du pack, au lieu d'un bouton par module.
//
// Chaque module appelle boutonModule(api, settings.menu_story, { id, icon,
// title, perform }) : avec le menu Story activé, le module s'ajoute à la
// liste ; sinon il garde son propre bouton dans la barre.
//
// Seuls les modules du réglage boutons_reveles ont un bouton (« score »,
// « compo »… ou « tous », par défaut). Vide : aucun bouton. Les blocs déjà écrits
// s'affichent dans tous les cas.

import { i18n } from "discourse-i18n";

export const MODULES_STORY = [];

// Insère un bloc à l'endroit du curseur. Sans sélection : le texte d'exemple,
// sélectionné pour être remplacé d'un coup. Avec une sélection : le bloc
// l'entoure. applySurround de Discourse ne cherche l'exemple que dans ses
// propres textes (« composer.… »), pas dans ceux d'un thème.
export function insererBloc(e, debut, fin, exemple) {
  const s = e.selected || {};
  if (e.commands) {
    // l'éditeur riche abîme les options vides (couleur="" → couleur=&quot;&quot;)
    debut = debut.replace(/ [\w-]+=""/g, "");
  }
  // une balise de bloc doit commencer sa ligne et finir la sienne
  const avant = s.pre && !s.pre.endsWith("\n") ? "\n\n" : "";
  const apres = s.post && !s.post.startsWith("\n") ? "\n\n" : "";
  const texte = s.value || exemple;
  e.addText(avant + debut + texte + fin + apres);
  // éditeur Markdown seulement : l'éditeur riche a ses propres positions
  if (!e.commands && typeof s.start === "number") {
    e.selectText(s.start + avant.length + debut.length, texte.length);
  }
}

const cle = (t) =>
  (t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^\s*(fms|module)_/, "")
    .replace(/[^a-z0-9]/g, "");

// réglage différent du nom de la balise
const ALIAS = { compotactique: "compo" };

export function estRevele(id, reglage) {
  const noms = (reglage || "").split("|").map(cle).filter(Boolean).map((n) => ALIAS[n] || n);
  return noms.includes("tous") || noms.includes(cle(id));
}

export function boutonModule(api, menu, bouton) {
  if (!estRevele(bouton.id, settings.boutons_reveles)) {
    return;
  }
  const perform = bouton.perform;
  bouton = {
    ...bouton,
    perform: (e) =>
      perform({
        ...e,
        applySurround: (debut, fin, exemple) => insererBloc(e, debut, fin, i18n(exemple)),
      }),
  };
  if (menu) {
    MODULES_STORY.push(bouton);
    return;
  }
  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({ group: "extras", ...bouton });
  });
}
