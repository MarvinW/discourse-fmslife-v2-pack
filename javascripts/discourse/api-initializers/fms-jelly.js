// Jelly : bouton de l'éditeur (palette de couleurs) et couleur libre.
//  - les jelly du forum ([jelly_rouge]…[/jelly_rouge]) sont mis en forme par
//    scss/electric-menu.scss ; le bouton ne fait que les insérer
//  - [wrap=jelly couleur="#2fbf71"]…[/wrap] : même cadre, dans n'importe quelle
//    couleur (3 ou 6 chiffres, avec ou sans #). Les blocs du pack placés dedans
//    prennent cette couleur (scss/fms-visuels.scss).
//  - [wrap=jelly couleur="rouge"] : équivaut à [jelly_rouge]. Le bouton l'emploie
//    dans l'éditeur riche, qui perd les balises [jelly_…] mais garde les wrap.
// Tout dépend du réglage module_electric_menu ; bouton_jelly retire le bouton.
import { apiInitializer } from "discourse/lib/api";
import { i18n } from "discourse-i18n";
import { insererBloc } from "../lib/fms-story";

// [balise, nom affiché, couleur]. Couleurs : variables de electric-menu.scss.
export const JELLY = [
  ["rouge", "Rouge", "--grootRed2"],
  ["bordeaux", "Bordeaux", "--grootBordeaux"],
  ["burgundy", "Burgundy", "--grootBurgundy"],
  ["terracotta", "Terracotta", "--grootTerracotta"],
  ["salmon", "Saumon", "--grootAFC"],
  ["orange", "Orange", "--primaryUEL"],
  ["orangepastel", "Orange pastel", "--grootOrangePastel"],
  ["marron", "Marron", "--grootMarron"],
  ["or", "Or", "--grootOr"],
  ["orpastel", "Or pastel", "--grootOrPastel"],
  ["jaune", "Jaune", "--grootYellow"],
  ["jaunefluo", "Jaune fluo", "--grootJauneFluo"],
  ["jaunepastel", "Jaune pastel", "--grootJaunePastel"],
  ["vertfluo", "Vert fluo", "--grootFluoG"],
  ["conference", "Conference", "--primaryUEFACL"],
  ["vert", "Vert", "--grootSporting"],
  ["canard", "Canard", "--grootCanard"],
  ["sapin", "Sapin", "--grootConcacaf"],
  ["cyan", "Cyan", "--grootSudamericana"],
  ["bleu", "Bleu", "--grootBlue"],
  ["champions", "Champions", "--grootChampions"],
  ["liberta", "Libertadores", "--grootLiberta"],
  ["violet", "Violet", "--grootViolet"],
  ["fm27", "FM27", "--secondaryFM27"],
  ["parme", "Parme", "--grootParma"],
  ["rosepastel", "Rose pastel", "--grootPink"],
  ["rose", "Rose", "--grootPinkPunk"],
  ["rosefluo", "Rose fluo", "--grootRoseFluo"],
  ["gris", "Gris", "--grootGrey"],
  ["noir", "Noir", "--grootNoir"],
  ["blanc", "Blanc", "--grootBlanc"],
];

// « 2FBF71 », « #2fbf71 », « #2b7 » → « #2fbf71 » ; sinon null
export function lireCouleur(texte) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((texte || "").trim());
  if (!m) {
    return null;
  }
  const c = m[1].toLowerCase();
  return `#${c.length === 3 ? c.replace(/./g, "$&$&") : c}`;
}

export function rendreJelly(bloc) {
  const nom = (bloc.dataset.couleur || "").trim().toLowerCase().replace(/^jelly_/, "");
  if (JELLY.some(([balise]) => balise === nom)) {
    bloc.classList.add(`jelly_${nom}`);
    return;
  }
  bloc.classList.add("fms-jelly-perso");
  // code illisible : couleur du thème, le texte reste encadré
  bloc.style.setProperty("--jelly", lireCouleur(bloc.dataset.couleur) || "var(--header_primary)");
}

// Icône : une gelée démoulée sur son assiette. Ajoutée à la page comme les
// autres icônes de Discourse (<symbol>), qui n'en a pas de semblable.
const ICONE = "fms-jelly";

export function poserIcone() {
  if (document.getElementById(ICONE)) {
    return;
  }
  const hote = document.createElement("div");
  hote.hidden = true;
  hote.innerHTML =
    `<svg xmlns="http://www.w3.org/2000/svg"><symbol id="${ICONE}" viewBox="0 0 512 512">` +
    '<path fill-rule="evenodd" d="M256 24a40 40 0 0 1 38 52h22c40 0 74 27 84 65l52 203c6 22-11 44-34 44H94c-23 0-40-22-34-44l52-203c10-38 44-65 84-65h22a40 40 0 0 1 38-52z' +
    "M190 150c-11-3-22 4-25 15l-35 143c-3 11 4 22 15 25s22-4 25-15l35-143c3-11-4-22-15-25z" +
    "M256 150c-11 0-20 9-20 20v144a20 20 0 0 0 40 0V170c0-11-9-20-20-20z" +
    'M322 150c-11 3-18 14-15 25l35 143c3 11 14 18 25 15s18-14 15-25l-35-143c-3-11-14-18-25-15z"/>' +
    '<path d="M40 424h432a24 24 0 0 1 0 48H40a24 24 0 0 1 0-48z"/></symbol></svg>';
  document.body.appendChild(hote);
}

function creer(tag, classe, attributs = {}) {
  const el = document.createElement(tag);
  el.className = classe;
  Object.entries(attributs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

// La palette. choisir(début, fin) reçoit les balises à insérer ; riche : vrai
// dans l'éditeur riche.
export function palette(choisir, textes, riche) {
  const boite = creer("div", "fms-palette-jelly");
  const grille = creer("div", "fpj-grille");
  JELLY.forEach(([balise, nom, variable]) => {
    const b = creer("button", "fpj-jelly", { type: "button", title: `[jelly_${balise}]` });
    b.style.setProperty("--c", `var(${variable})`);
    b.append(creer("span", "fpj-couleur"), nom);
    b.addEventListener("click", () =>
      riche
        ? choisir(`[wrap=jelly couleur="${balise}"]\n`, "\n[/wrap]")
        : choisir(`[jelly_${balise}]\n`, `\n[/jelly_${balise}]`)
    );
    grille.append(b);
  });

  const libre = creer("div", "fpj-libre");
  const titre = creer("span", "fpj-titre");
  titre.textContent = textes.libre;
  const nuancier = creer("input", "", { type: "color", value: "#2fbf71", "aria-label": textes.libre });
  const code = creer("input", "", {
    type: "text",
    value: "#2fbf71",
    maxlength: "7",
    spellcheck: "false",
    autocomplete: "off",
    title: textes.code,
    "aria-label": textes.code,
  });
  const ok = creer("button", "btn btn-primary btn-small", { type: "button" });
  ok.textContent = textes.inserer;

  nuancier.addEventListener("input", () => {
    code.value = nuancier.value;
    code.classList.remove("--faux");
  });
  code.addEventListener("input", () => {
    const c = lireCouleur(code.value);
    code.classList.toggle("--faux", !c);
    if (c) {
      nuancier.value = c;
    }
  });
  const valider = () => {
    const c = lireCouleur(code.value);
    if (!c) {
      code.classList.add("--faux");
      code.focus();
      return;
    }
    choisir(`[wrap=jelly couleur="${c}"]\n`, "\n[/wrap]");
  };
  ok.addEventListener("click", valider);
  code.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      valider();
    }
  });

  libre.append(titre, nuancier, code, ok);
  boite.append(grille, libre);
  return boite;
}

// le bouton cliqué : celui de l'éditeur en cours (il peut y en avoir plusieurs)
function trouverBouton(toolbar) {
  const editeur =
    toolbar.context?.element || document.activeElement?.closest(".d-editor-container, .d-editor");
  return (
    editeur?.querySelector(".fms_jelly") ||
    document.querySelector("#reply-control .fms_jelly, .fms_jelly") ||
    document.querySelector(".d-editor-button-bar")
  );
}

export default apiInitializer((api) => {
  if (!settings.module_electric_menu) {
    return;
  }

  api.decorateCookedElement(
    (elem) => elem.querySelectorAll('div.d-wrap[data-wrap="jelly"]').forEach(rendreJelly),
    { id: "fms-jelly" }
  );

  if (!settings.bouton_jelly) {
    return;
  }
  poserIcone();

  api.onToolbarCreate((toolbar) => {
    toolbar.addButton({
      id: "fms_jelly",
      group: "extras",
      icon: ICONE,
      title: themePrefix("jelly.bouton"),
      perform: async (e) => {
        const menu = api.container.lookup("service:menu");
        let ouvert;
        const contenu = palette(
          async (debut, fin) => {
            await ouvert?.close();
            insererBloc(e, debut, fin, i18n(themePrefix("jelly.exemple")));
          },
          {
            libre: i18n(themePrefix("jelly.libre")),
            code: i18n(themePrefix("jelly.code")),
            inserer: i18n(themePrefix("jelly.inserer")),
          },
          !!e.commands
        );
        ouvert = await menu.show(trouverBouton(toolbar), {
          identifier: "fms-jelly",
          content: contenu,
          modalForMobile: true,
          maxWidth: 380,
        });
      },
    });
  });
});
