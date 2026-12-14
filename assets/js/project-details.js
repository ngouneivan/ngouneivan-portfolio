const projectHeader = document.getElementById("project-header");
const projectContent = document.getElementById("project-content");
const projectId = new URLSearchParams(window.location.search).get("id");

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function imageUrl(filename) {
    return `assets/img/${String(filename).split("/").map(encodeURIComponent).join("/")}`;
}

function addSection(parent, title, content) {
    const section = createElement("section", "project-detail-section");
    section.append(createElement("h2", "project-detail-heading", title), content);
    parent.append(section);
}

function safeGithubUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname === "github.com" ? url.href : null;
    } catch {
        return null;
    }
}

function showProjectState(message) {
    projectHeader.replaceChildren();
    projectContent.replaceChildren();
    const status = createElement("p", "project-load-status", message);
    status.setAttribute("role", "status");
    projectHeader.append(status);
    const backLink = createElement("a", "btn btn-ghost mt-3", "← Retour aux projets");
    backLink.href = "projects.html";
    projectHeader.append(backLink);
}

function renderTagList(items, label) {
    const list = createElement("ul", "project-tags project-detail-tags");
    list.setAttribute("aria-label", label);
    items.forEach(item => list.append(createElement("li", "tag", item)));
    return list;
}

function renderProject(project) {
    document.title = `${project.titre} – Projets d’Ivan Tonfack`;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const metaContent = (project.descriptionCourte || project.titre).slice(0, 160);
    if (descriptionMeta) {
        descriptionMeta.content = metaContent;
    }

    const primaryImage = project.image || project.images?.[0];
    const images = [...new Set([primaryImage, ...(project.images || [])].filter(Boolean))];
    const socialMetadata = [
        ["property", "og:title", document.title],
        ["property", "og:description", metaContent],
        ["property", "og:type", "article"],
        ["name", "twitter:title", document.title],
        ["name", "twitter:description", metaContent]
    ];
    socialMetadata.forEach(([attribute, name, content]) => {
        let meta = document.querySelector(`meta[${attribute}="${name}"]`);
        if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute(attribute, name);
            document.head.append(meta);
        }
        meta.content = content;
    });

    const structuredData = {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.titre,
        description: metaContent,
        dateCreated: project.date,
        author: { "@type": "Person", name: "Ivan Tonfack" },
        keywords: project.technologies || [],
        ...(primaryImage ? { image: new URL(imageUrl(primaryImage), window.location.href).href } : {})
    };
    let structuredDataScript = document.getElementById("project-structured-data");
    if (!structuredDataScript) {
        structuredDataScript = createElement("script");
        structuredDataScript.id = "project-structured-data";
        structuredDataScript.type = "application/ld+json";
        document.head.append(structuredDataScript);
    }
    structuredDataScript.textContent = JSON.stringify(structuredData);

    const heading = createElement("h1", "project-detail-title", project.titre);
    const meta = createElement("p", "project-date", [project.date, project.type].filter(Boolean).join(" · "));
    projectHeader.append(heading, meta);

    if (project.contexte) {
        const context = createElement("p", "project-context", project.contexte);
        projectHeader.append(context);
    }

    if (primaryImage) {
        const imageButton = createElement("button", "project-image-trigger");
        imageButton.type = "button";
        imageButton.setAttribute("aria-label", `Agrandir l’image du projet ${project.titre}`);
        const image = createElement("img", "project-image-large");
        image.src = imageUrl(primaryImage);
        image.alt = `Illustration principale du projet ${project.titre}`;
        image.fetchPriority = "high";
        image.decoding = "async";
        imageButton.append(image);
        projectHeader.append(imageButton);
    }

    if (project.pourquoi) {
        addSection(projectContent, "Le besoin", createElement("p", "", project.pourquoi));
    }

    if (project.contribution) {
        addSection(projectContent, "Ma contribution", createElement("p", "", project.contribution));
    }

    if (project.descriptionLongue) {
        addSection(projectContent, "Réalisation", createElement("p", "", project.descriptionLongue));
    }

    if (Array.isArray(project.architecture) && project.architecture.length) {
        const architecture = createElement("ol", "architecture-flow architecture-flow-detail");
        architecture.setAttribute("aria-label", `Architecture synthétique : ${project.titre}`);
        project.architecture.forEach(step => architecture.append(createElement("li", "", step)));
        addSection(projectContent, "Architecture synthétique", architecture);
    }

    if (Array.isArray(project.resultats) && project.resultats.length) {
        const outcomes = createElement("ul", "project-outcomes");
        project.resultats.forEach(result => outcomes.append(createElement("li", "", result)));
        addSection(projectContent, "Résultats documentés", outcomes);
    }

    if (Array.isArray(project.technologies) && project.technologies.length) {
        addSection(projectContent, "Technologies utilisées", renderTagList(project.technologies, "Technologies utilisées"));
    }

    if (Array.isArray(project.competences) && project.competences.length) {
        addSection(projectContent, "Compétences mobilisées", renderTagList(project.competences, "Compétences mobilisées"));
    }

    const repositoryUrl = safeGithubUrl(project.lien);
    if (repositoryUrl) {
        const repositoryLink = createElement("a", "btn btn-primary project-repository-link", "Consulter le dépôt GitHub ↗");
        repositoryLink.href = repositoryUrl;
        repositoryLink.target = "_blank";
        repositoryLink.rel = "noopener noreferrer";
        const repositorySection = createElement("div", "project-detail-actions");
        repositorySection.append(repositoryLink);
        projectContent.append(repositorySection);
    } else if (project.lien) {
        console.warn(`Lien de dépôt ignoré pour le projet « ${project.id} » : URL GitHub invalide.`);
    }

    const lightbox = document.getElementById("lightbox");
    const lightboxImage = document.getElementById("lightbox-img");
    const closeButton = document.getElementById("lightbox-close");
    const previousButton = document.getElementById("lightbox-prev");
    const nextButton = document.getElementById("lightbox-next");
    const imageTriggers = [];

    if (images.length > 1) {
        const gallery = createElement("div", "project-gallery");
        gallery.setAttribute("aria-label", `Galerie du projet ${project.titre}`);

        images.forEach((filename, index) => {
            const button = createElement("button", "gallery-thumb");
            button.type = "button";
            button.setAttribute("aria-label", `Agrandir l’image ${index + 1} sur ${images.length}`);
            const image = createElement("img", "");
            image.src = imageUrl(filename);
            image.alt = "";
            image.loading = "lazy";
            image.decoding = "async";
            button.append(image);
            gallery.append(button);
            imageTriggers.push({ button, index });
        });

        addSection(projectContent, "Galerie du projet", gallery);
    }

    if (lightbox && lightboxImage && closeButton && previousButton && nextButton) {
        let currentIndex = 0;
        let lastTrigger = null;
        previousButton.hidden = images.length < 2;
        nextButton.hidden = images.length < 2;

        const displayImage = index => {
            currentIndex = (index + images.length) % images.length;
            lightboxImage.src = imageUrl(images[currentIndex]);
            lightboxImage.alt = `Image ${currentIndex + 1} sur ${images.length} du projet ${project.titre}`;
        };

        const openLightbox = (index, trigger) => {
            if (!images.length) return;
            lastTrigger = trigger;
            displayImage(index);
            lightbox.hidden = false;
            lightbox.classList.remove("hidden");
            lightbox.setAttribute("aria-hidden", "false");
            closeButton.focus();
        };

        const closeLightbox = () => {
            lightbox.hidden = true;
            lightbox.classList.add("hidden");
            lightbox.setAttribute("aria-hidden", "true");
            lastTrigger?.focus();
        };

        const triggers = [
            ...[...projectHeader.querySelectorAll(".project-image-trigger")]
                .map(trigger => ({ trigger, index: 0 })),
            ...imageTriggers.map(({ button, index }) => ({ trigger: button, index }))
        ];
        triggers.forEach(({ trigger, index }) => {
            trigger.addEventListener("click", () => openLightbox(index, trigger));
        });

        closeButton.addEventListener("click", closeLightbox);
        previousButton.addEventListener("click", () => displayImage(currentIndex - 1));
        nextButton.addEventListener("click", () => displayImage(currentIndex + 1));
        lightbox.addEventListener("click", event => {
            if (event.target === lightbox) closeLightbox();
        });
        lightbox.addEventListener("keydown", event => {
            if (event.key === "Escape") closeLightbox();
            if (event.key === "ArrowLeft" && images.length > 1) displayImage(currentIndex - 1);
            if (event.key === "ArrowRight" && images.length > 1) displayImage(currentIndex + 1);
            if (event.key === "Tab") {
                const controls = [...lightbox.querySelectorAll("button:not([hidden])")];
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    } else {
        projectHeader.querySelector(".project-image-trigger")?.setAttribute("disabled", "");
        console.warn("La visionneuse du projet n’a pas pu être initialisée : contrôles manquants.");
    }

    requestAnimationFrame(() => {
        document.querySelectorAll("#project-header > *, #project-content > *").forEach(element => {
            element.classList.add("visible");
        });
    });
}

if (!projectHeader || !projectContent) {
    console.error("La structure HTML de la fiche projet est incomplète.");
} else if (!projectId) {
    showProjectState("Aucun projet n’a été sélectionné.");
} else {
    fetch("assets/data/projects.json")
        .then(response => {
            if (!response.ok) throw new Error(`Chargement des projets impossible (${response.status})`);
            return response.json();
        })
        .then(data => {
            if (!Array.isArray(data.projects)) throw new Error("Le fichier des projets n’a pas le format attendu.");
            const project = data.projects.find(item => String(item.id) === projectId);
            if (!project) {
                showProjectState("Ce projet est introuvable.");
                return;
            }
            renderProject(project);
        })
        .catch(error => {
            console.error("Erreur lors du chargement de la fiche projet :", error);
            showProjectState("La fiche projet n’a pas pu être chargée. Merci de réessayer plus tard.");
        });
}
