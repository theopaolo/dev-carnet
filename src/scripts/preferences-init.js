(() => {
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const saved = read("theme");
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const size = Number(read("textSize"));
  if (Number.isInteger(size) && size >= -1 && size <= 3 && size !== 0)
    document.documentElement.dataset.size = size;
  // Rubans et notes masqués depuis la Pochette (src/scripts/notebook.js)
  if (read("notesHidden")) document.documentElement.dataset.notesHidden = "";
  // Focus : pour la séance en cours seulement (sessionStorage)
  try {
    if (sessionStorage.getItem("present") === "1") document.documentElement.dataset.present = "";
  } catch {}
  // Lien partagé (?shared) : le cours seul, sans recherche, accueil ni Pochette.
  // Gardé pour l'onglet, pour passer d'un chapitre à l'autre
  let shared = new URLSearchParams(location.search).has("shared");
  try {
    if (shared) sessionStorage.setItem("shared", "1");
    else shared = sessionStorage.getItem("shared") === "1";
  } catch {}
  if (shared) {
    document.documentElement.dataset.shared = "";
    document.documentElement.dataset.notesHidden = "";
  }
  // Panneau « Question au cours » resté ouvert (src/scripts/ask.js) : la place est réservée
  // avant le premier rendu
  try {
    if (!shared && JSON.parse(sessionStorage.getItem("carnet:ask"))?.open)
      document.documentElement.dataset.ask = "";
  } catch {}
})();
