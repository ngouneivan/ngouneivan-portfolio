const featuredProjectsContainer = document.getElementById("latest-projects");

if (featuredProjectsContainer) {
  const projectImagePath = image => `assets/img/${encodeURIComponent(image)}`;
  const githubUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "github.com" ? url.href : null;
    } catch {
      return null;
    }
  };

  fetch("assets/data/projects.json")
    .then(response => {
      if (!response.ok) throw new Error(`Chargement des projets impossible (${response.status})`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data.projects)) throw new Error("Le fichier des projets n’a pas le format attendu.");

      const uniqueProjects = [...new Map(data.projects.map(project => [project.id, project])).values()];
      const newestProjects = [...uniqueProjects].sort((a, b) => b.date.localeCompare(a.date));
      const featuredIds = (featuredProjectsContainer.dataset.featuredProjects || "")
        .split(",")
        .map(id => id.trim())
        .filter(Boolean);
      const projectsById = new Map(uniqueProjects.map(project => [project.id, project]));
      const selectedProjects = [
        ...featuredIds.map(id => projectsById.get(id)).filter(Boolean),
        ...newestProjects.filter(project => !featuredIds.includes(project.id))
      ].slice(0, 3);

      selectedProjects.forEach((project, index) => {
        const article = document.createElement("article");
        article.className = "case-study-card";
        article.style.setProperty("--card-order", index);

        const image = document.createElement("img");
        image.className = "case-study-image";
        image.src = projectImagePath(project.image || project.images?.[0] || "");
        image.alt = `Aperçu du projet ${project.titre}`;
        image.loading = "lazy";
        image.decoding = "async";

        const content = document.createElement("div");
        content.className = "case-study-content";

        const eyebrow = document.createElement("p");
        eyebrow.className = "case-study-eyebrow";
        eyebrow.textContent = `ÉTUDE DE CAS 0${index + 1} · ${project.date}`;

        const context = document.createElement("p");
        context.className = "case-study-context";
        context.textContent = project.contexte || project.type || "Projet technique";

        const title = document.createElement("h3");
        title.textContent = project.titre;

        const description = document.createElement("p");
        description.className = "case-study-description";
        description.textContent = project.descriptionCourte;

        content.append(eyebrow, context, title, description);

        if (project.contribution) {
          const contribution = document.createElement("p");
          contribution.className = "case-study-contribution";
          const label = document.createElement("strong");
          label.textContent = "Ma contribution";
          contribution.append(label, document.createTextNode(project.contribution));
          content.append(contribution);
        }

        if (Array.isArray(project.architecture) && project.architecture.length) {
          const architecture = document.createElement("ol");
          architecture.className = "architecture-flow";
          architecture.setAttribute("aria-label", `Architecture synthétique : ${project.titre}`);
          project.architecture.forEach(step => {
            const item = document.createElement("li");
            item.textContent = step;
            architecture.append(item);
          });
          content.append(architecture);
        }

        const highlight = document.createElement("p");
        highlight.className = "case-study-result";
        const resultLabel = document.createElement("span");
        resultLabel.textContent = "RÉSULTAT DOCUMENTÉ";
        const resultText = document.createElement("strong");
        resultText.textContent = project.resultatSelectionne || project.resultats?.[0] || "Découvrir la fiche projet";
        highlight.append(resultLabel, resultText);

        const actions = document.createElement("div");
        actions.className = "case-study-actions";
        const detailsLink = document.createElement("a");
        detailsLink.className = "text-link";
        detailsLink.href = `project-details.html?id=${encodeURIComponent(project.id)}`;
        detailsLink.textContent = "Voir l’étude de cas";
        const arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        detailsLink.append(arrow);
        actions.append(detailsLink);

        const repositoryUrl = githubUrl(project.lien);
        if (repositoryUrl) {
          const repositoryLink = document.createElement("a");
          repositoryLink.className = "text-link case-study-repository";
          repositoryLink.href = repositoryUrl;
          repositoryLink.target = "_blank";
          repositoryLink.rel = "noopener noreferrer";
          repositoryLink.textContent = "Dépôt GitHub";
          actions.append(repositoryLink);
        }

        content.append(highlight, actions);
        article.append(image, content);
        featuredProjectsContainer.append(article);
      });
    })
    .catch(error => {
      console.error("Erreur lors du chargement des projets phares :", error);
      const status = document.createElement("p");
      status.className = "section-card";
      status.setAttribute("role", "status");
      status.textContent = "Les projets phares ne sont pas disponibles pour le moment.";
      featuredProjectsContainer.append(status);
    });
}
