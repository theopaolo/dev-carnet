// Zoom plein écran des images et des croquis du contenu, avec le même dialogue que les diagrammes Mermaid
const zoom = document.createElement("dialog");
zoom.className = "zoom";
zoom.innerHTML =
  '<button type="button" class="button zoom-close">Fermer</button><div class="zoom-body"></div>';
document.body.append(zoom);
// Un clic ferme, sauf sur l'image au téléphone : elle s'y parcourt au doigt
zoom.addEventListener("click", (event) => {
  if (
    !event.target.closest(".zoom-body :is(img, svg)") ||
    !matchMedia("(max-width: 760px)").matches
  )
    zoom.close();
});

function makeZoomable(element, label, buttonLabel, copy) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "image-zoom";
  button.setAttribute("aria-label", buttonLabel);
  element.replaceWith(button);
  button.append(element);
  button.addEventListener("click", () => {
    zoom.setAttribute("aria-label", label);
    zoom.querySelector(".zoom-body").replaceChildren(copy());
    zoom.showModal();
  });
}

document.querySelectorAll(".content img").forEach((img) => {
  if (img.getAttribute("alt") === "" || img.closest("a, button")) return;
  makeZoomable(img, img.alt, `Agrandir l'image : ${img.alt}`, () => {
    const copy = img.cloneNode();
    copy.loading = "eager";
    return copy;
  });
});

// Les classes .sk-* et .t-* du croquis dépendent de l'ancêtre .croquis
document.querySelectorAll(".croquis svg").forEach((svg) => {
  const label = svg.querySelector(":scope > title")?.textContent.trim() || "Schéma";
  makeZoomable(svg, label, `Agrandir le schéma : ${label}`, () => {
    const paper = document.createElement("div");
    paper.className = "croquis";
    paper.append(svg.cloneNode(true));
    return paper;
  });
});
