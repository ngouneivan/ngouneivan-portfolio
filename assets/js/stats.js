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
    window.PortfolioData.load("project", "assets/data/projects.json"),
    window.PortfolioData.load("script", "assets/data/scripts.json")
  ])
    .then(([projects, scripts]) => {
      animateCount(homeStats.projects, projects.length);
      animateCount(homeStats.scripts, scripts.length);
      animateCount(homeStats.repositories, projects.filter(project => project.lien).length);
    })
    .catch(error => {
      console.error("Erreur lors du chargement des indicateurs :", error);
      Object.values(homeStats).filter(Boolean).forEach(element => {
        element.textContent = "—";
        element.setAttribute("aria-label", "Indicateur indisponible");
      });
    });
}
