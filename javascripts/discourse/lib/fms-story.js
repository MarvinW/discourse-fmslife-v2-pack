// Bouton « Story » de l'éditeur : un seul bouton (livre) qui ouvre la liste
// de tous les modules du pack, au lieu d'un bouton par module.
//
// Chaque module appelle boutonModule(api, settings.menu_story, { id, icon,
// title, perform }) : avec le menu Story activé, le module s'ajoute à la
// liste ; sinon il garde son propre bouton dans la barre.

export const MODULES_STORY = [];

export function boutonModule(api, menu, bouton) {
  if (menu) {
    MODULES_STORY.push(bouton);
    return;
  }
  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({ group: "extras", ...bouton });
  });
}
