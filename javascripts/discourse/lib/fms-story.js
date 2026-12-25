// Bouton « Story » de l'éditeur : un seul bouton (livre) qui ouvre la liste
// de tous les modules du pack, au lieu d'un bouton par module.
//
// Chaque module appelle boutonModule(api, settings.menu_story, { id, icon,
// title, perform }) : avec le menu Story activé, le module s'ajoute à la
// liste ; sinon il garde son propre bouton dans la barre.
//
// Seuls les modules du réglage boutons_reveles ont un bouton (« score »,
// « compo »… ou « tous »). Vide : aucun bouton. Les blocs déjà écrits
// s'affichent dans tous les cas.

export const MODULES_STORY = [];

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
  if (menu) {
    MODULES_STORY.push(bouton);
    return;
  }
  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({ group: "extras", ...bouton });
  });
}
