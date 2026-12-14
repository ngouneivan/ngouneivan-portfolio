const homeStats = {
  projects: document.getElementById("projects-count"),
  scripts: document.getElementById("scripts-count"),
  repositories: document.getElementById("repositories-count")
};

function animateCount(element, value) {
  if (!element) return;

  const formatter = new Intl.NumberFormat("fr-FR");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = formatter.format(value);
    return;
  }

  const duration = 650;
  const start = performance.now();
  const update = now => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    element.textContent = formatter.format(Math.round(value * eased));
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

if (Object.values(homeStats).some(Boolean)) {
  Promise.all([
    fetch("assets/data/projects.json").then(response => {
      if (!response.ok) throw new Error(`Chargement des projets impossible (${response.status})`);
      return response.json();
    }),
    fetch("assets/data/scripts.json").then(response => {
      if (!response.ok) throw new Error(`Chargement des scripts impossible (${response.status})`);
      return response.json();
    })
  ])
    .then(([projectData, scriptData]) => {
      if (!Array.isArray(projectData.projects) || !Array.isArray(scriptData.scripts)) {
        throw new Error("Les fichiers de données n’ont pas le format attendu.");
      }

      animateCount(homeStats.projects, projectData.projects.length);
      animateCount(homeStats.scripts, scriptData.scripts.length);
      animateCount(homeStats.repositories, projectData.projects.filter(project => project.lien).length);
    })
    .catch(error => {
      console.error("Erreur lors du chargement des indicateurs :", error);
      Object.values(homeStats).filter(Boolean).forEach(element => {
        element.textContent = "—";
        element.setAttribute("aria-label", "Indicateur indisponible");
      });
    });
}
