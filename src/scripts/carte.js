// Carte des architectures : le plan suit la vue affichée, et P / S passent d'une fiche à l'autre.
// Sans script, le CSS (:target) affiche déjà la fiche visée par l'adresse.
const plan = document.querySelector(".carte .plan");
const liens = [...plan.querySelectorAll("a")];
const premiere = document.querySelector(".carte .fiche");

const vueAffichee = () => document.querySelector(".carte .vue:target") ?? premiere;

function suivre() {
  const vue = vueAffichee();
  for (const lien of liens) lien.toggleAttribute("aria-current", lien.hash.slice(1) === vue.id);
  // La station courante reste visible quand le plan défile dans la marge
  const courant = plan.querySelector(".plan-voie [aria-current]");
  if (!courant) return;
  const cadre = plan.getBoundingClientRect();
  const boite = courant.getBoundingClientRect();
  if (boite.top < cadre.top || boite.bottom > cadre.bottom)
    plan.scrollTop += boite.top - cadre.top - plan.clientHeight / 2;
}

addEventListener("hashchange", suivre);
suivre();

for (const bouton of document.querySelectorAll("[data-vers-plan]")) {
  bouton.hidden = false;
  bouton.addEventListener("click", () => plan.scrollIntoView());
}

// Mêmes raccourcis et mêmes garde-fous que le pager des chapitres (src/pages/[...id].astro)
document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
  const surLaPage = [document.body, document.getElementById("contenu"), null].includes(
    document.activeElement,
  );
  if (!surLaPage || document.querySelector("dialog[open]")) return;
  const rel = { p: "prev", s: "next" }[event.key.toLowerCase()];
  const lien = rel && vueAffichee().querySelector(`.carte-pager a[rel="${rel}"]`);
  if (lien) location.hash = lien.hash;
});
