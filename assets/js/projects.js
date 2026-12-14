/* ============================================================
   PROJECTS PAGE — VERSION PREMIUM
   Chargement dynamique + glow + animations + sécurité
============================================================ */

fetch("assets/data/projects.json")
  .then(res => {
    if (!res.ok) throw new Error(`Chargement des projets impossible (${res.status})`);
    return res.json();
  })
  .then(data => {
    const container = document.getElementById("projects-grid");
    if (!container) return;
    const searchInput = document.getElementById("project-search");
    const typeFilter = document.getElementById("project-type");
    const resultCount = document.getElementById("project-results");
    const emptyState = document.getElementById("project-empty");

    /* ============================================
       1. Suppression des doublons (sécurité)
    ============================================ */
    const uniques = Array.from(
      new Map(data.projects.map(p => [p.id, p])).values()
    );

    /* ============================================
       2. Tri par date DESC
    ============================================ */
    const sorted = uniques.sort((a, b) => b.date.localeCompare(a.date));

    const normalizeText = value => String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr");
    const projectImagePath = filename => `assets/img/${String(filename).split("/").map(encodeURIComponent).join("/")}`;
    const categories = [...new Set(sorted.map(project => project.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      typeFilter?.append(option);
    });

    const cards = sorted.map((project, index) => {
      const card = document.createElement("a");
      card.className = "card project-card fade-in";
      card.href = `project-details.html?id=${encodeURIComponent(project.id)}`;
      card.setAttribute("aria-label", `Découvrir le projet : ${project.titre}`);
      card.style.setProperty("--card-order", index);

      const image = document.createElement("img");
      image.className = "project-image";
      image.src = project.image ? projectImagePath(project.image) : "assets/img/default.jpg";
      image.alt = `Illustration du projet ${project.titre}`;
      image.loading = "lazy";
      image.decoding = "async";

      const badge = document.createElement("span");
      badge.className = "project-type-badge";
      badge.textContent = project.type || "Projet";

      const context = project.contexte ? document.createElement("p") : null;
      if (context) {
        context.className = "project-card-context";
        context.textContent = project.contexte;
      }

      const header = document.createElement("div");
      header.className = "project-header";
      const title = document.createElement("h2");
      title.textContent = project.titre;
      const date = document.createElement("p");
      date.className = "project-date";
      date.textContent = project.date;
      header.append(title, date);

      const description = document.createElement("p");
      description.className = "project-desc";
      description.textContent = project.descriptionCourte;

      const tags = document.createElement("div");
      tags.className = "project-tags";
      (project.technologies || []).forEach(technology => {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = technology;
        tags.append(tag);
      });

      card.append(image, badge);
      if (context) card.append(context);
      card.append(header, description, tags);
      card.dataset.search = [
        project.titre,
        project.type,
        project.contexte,
        project.contribution,
        project.descriptionCourte,
        ...(project.resultats || []),
        ...(project.technologies || []),
        ...(project.architecture || [])
      ].join(" ");
      card.dataset.search = normalizeText(card.dataset.search);
      container.append(card);
      return card;
    });

    const updateProjects = () => {
      const query = normalizeText(searchInput?.value.trim());
      const category = typeFilter?.value || "";
      let visible = 0;

      cards.forEach((card, index) => {
        const matches = card.dataset.search.includes(query)
          && (!category || sorted[index].type === category);
        card.hidden = !matches;
        if (matches) {
          visible += 1;
          requestAnimationFrame(() => card.classList.add("visible"));
        }
      });

      if (resultCount) resultCount.textContent = `${visible} projet${visible > 1 ? "s" : ""} affiché${visible > 1 ? "s" : ""}`;
      if (emptyState) emptyState.hidden = visible !== 0;
    };

    searchInput?.addEventListener("input", updateProjects);
    typeFilter?.addEventListener("change", updateProjects);
    updateProjects();
  })
  .catch(err => {
    console.error("Erreur lors du chargement des projets :", err);
    const status = document.getElementById("project-results");
    if (status) status.textContent = "Les projets n’ont pas pu être chargés. Merci de réessayer plus tard.";
  });