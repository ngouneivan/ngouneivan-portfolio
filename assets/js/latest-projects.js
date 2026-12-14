/* ============================================================
   LATEST PROJECTS — VERSION PREMIUM
   3 projets uniques + glow + animations + sécurité
============================================================ */

fetch("assets/data/projects.json")
  .then(res => {
    if (!res.ok) throw new Error(`Chargement des projets impossible (${res.status})`);
    return res.json();
  })
  .then(data => {
    const container = document.getElementById("latest-projects");
    if (!container) return;

    /* ============================================
       1. Suppression des doublons
    ============================================ */
    const uniques = Array.from(
      new Map(data.projects.map(p => [p.id, p])).values()
    );

    /* ============================================
       2. Tri par date DESC + sélection des 3 derniers
    ============================================ */
    const derniers = uniques
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3);

    /* ============================================
       3. Génération des cartes compactes premium
    ============================================ */
    derniers.forEach(project => {
      const card = document.createElement("a");
      card.className = "card project-card fade-in";
      card.href = `project-details.html?id=${encodeURIComponent(project.id)}`;
      card.setAttribute("aria-label", `Découvrir le projet : ${project.titre}`);

      const image = document.createElement("img");
      image.className = "project-image";
      image.src = project.image ? `assets/img/${project.image}` : "assets/img/default.jpg";
      image.alt = `Illustration du projet ${project.titre}`;
      image.loading = "lazy";
      image.decoding = "async";

      const badge = document.createElement("span");
      badge.className = "project-type-badge";
      badge.textContent = project.type || "Projet";

      const header = document.createElement("div");
      header.className = "project-header";
      const title = document.createElement("h3");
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
      card.append(image, badge, header, description, tags);

      container.appendChild(card);
    });

    /* ============================================
       6. Animation fade‑in progressive
    ============================================ */
    const cards = document.querySelectorAll(".fade-in");
    cards.forEach((el, i) => {
      setTimeout(() => {
        el.classList.add("visible");
      }, 100 * i);
    });
  })
  .catch(err => {
    console.error("Erreur lors du chargement des derniers projets :", err);
  });
