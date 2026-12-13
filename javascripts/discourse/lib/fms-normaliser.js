// Remet d'aplomb le contenu d'un [wrap] avant qu'un module le lise.
//
// À la publication, le forum place une grande image envoyée dans un
// <div class="lightbox-wrapper"> à l'intérieur du paragraphe. Un <div> ne
// pouvant pas être dans un <p>, le navigateur coupe le paragraphe : il reste
// un <p></p> vide, l'image, puis les lignes suivantes « en vrac » directement
// dans le bloc. (L'aperçu de l'éditeur, construit autrement, n'a pas ce
// problème.) On regroupe ces morceaux dans des <p> et on retire les <p> vides,
// pour que chaque module retrouve la même structure que dans l'aperçu.

const BLOCS = new Set([
  "P", "UL", "OL", "HR", "H1", "H2", "H3", "H4", "H5", "H6",
  "BLOCKQUOTE", "TABLE", "PRE", "ASIDE", "DETAILS", "FIGURE", "SECTION",
]);

function estBloc(n) {
  if (n.nodeType !== 1) {
    return false;
  }
  if (n.nodeName === "DIV") {
    return !n.classList.contains("lightbox-wrapper");
  }
  return BLOCS.has(n.nodeName);
}

export function normaliser(bloc) {
  if (bloc.dataset.fmsNormalise === "ok") {
    return;
  }
  bloc.dataset.fmsNormalise = "ok";

  let courant = null;
  [...bloc.childNodes].forEach((n) => {
    if (estBloc(n)) {
      courant = null;
      if (n.nodeName === "P" && !n.textContent.trim() && !n.querySelector("img")) {
        n.remove();
      }
      return;
    }
    if (!courant) {
      // simple retour à la ligne entre deux blocs : on le laisse
      if (n.nodeType === 3 && !n.textContent.trim()) {
        return;
      }
      courant = document.createElement("p");
      n.before(courant);
    }
    courant.appendChild(n);
  });
}
