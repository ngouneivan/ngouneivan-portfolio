/* ============================================================
   MAIN.JS — VERSION PREMIUM DÉFINITIVE
============================================================ */

/* ===========================
   MENU RESPONSIVE
=========================== */
const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");

if (navLinks) {
    const currentPage = window.location.pathname.split("/").pop();
    [
        { href: "actualites.html", label: "Actualités", activePages: ["actualites.html"] },
        { href: "blog.html", label: "Blog", activePages: ["blog.html", "blog-post.html"] }
    ].forEach(({ href, label, activePages }) => {
        if (navLinks.querySelector(`a[href="${href}"]`)) return;

        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        if (activePages.includes(currentPage)) link.classList.add("active");
        item.append(link);
        const contactItem = [...navLinks.children].find(child => child.querySelector('a[href="contact.html"]'));
        navLinks.insertBefore(item, contactItem || null);
    });
}

if (navToggle && navLinks) {
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.addEventListener("click", () => {
        const isOpen = navToggle.classList.toggle("active");
        navLinks.classList.toggle("open", isOpen);
        navToggle.setAttribute("aria-expanded", String(isOpen));
        navToggle.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navToggle.classList.remove("active");
            navLinks.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.setAttribute("aria-label", "Ouvrir le menu");
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && navLinks.classList.contains("open")) {
            navToggle.classList.remove("active");
            navLinks.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.setAttribute("aria-label", "Ouvrir le menu");
            navToggle.focus();
        }
    });
}

/* ===========================
   RACCOURCI D’ACCÈS AU CONTENU
=========================== */
const mainContent = document.querySelector("main, main + section, body > section, #scripts-container");
if (mainContent) {
    if (!mainContent.id) mainContent.id = "main-content";
    mainContent.tabIndex = -1;
    const skipLink = document.createElement("a");
    skipLink.className = "skip-link";
    skipLink.href = `#${mainContent.id}`;
    skipLink.textContent = "Aller au contenu principal";
    document.body.prepend(skipLink);
}

/* ===========================
   THÈME CLAIR / SOMBRE
=========================== */
const nav = document.querySelector(".nav");
if (nav) {
    const themeButton = document.createElement("button");
    themeButton.type = "button";
    themeButton.className = "theme-toggle";
    themeButton.setAttribute("aria-pressed", "false");

    const setTheme = theme => {
        document.documentElement.dataset.theme = theme;
        const isLight = theme === "light";
        themeButton.textContent = isLight ? "◐ Sombre" : "☀ Clair";
        themeButton.setAttribute("aria-label", `Activer le thème ${isLight ? "sombre" : "clair"}`);
        themeButton.setAttribute("aria-pressed", String(isLight));
    };

    let savedTheme = "dark";
    try {
        savedTheme = localStorage.getItem("portfolio-theme") || "dark";
    } catch (error) {
        console.warn("Le thème ne peut pas être mémorisé dans ce navigateur.", error);
    }
    setTheme(savedTheme === "light" ? "light" : "dark");

    themeButton.addEventListener("click", () => {
        const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        setTheme(nextTheme);
        try {
            localStorage.setItem("portfolio-theme", nextTheme);
        } catch (error) {
            console.warn("Le thème ne peut pas être mémorisé dans ce navigateur.", error);
        }
    });

    nav.append(themeButton);
}


/* ===========================
   HEADER STICKY
=========================== */
const header = document.getElementById("header");

if (header) {
    window.addEventListener("scroll", () => {
        if (window.scrollY > 50) header.classList.add("scrolled");
        else header.classList.remove("scrolled");
    });
}


/* ===========================
   SMOOTH SCROLL
=========================== */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
        const target = document.querySelector(this.getAttribute("href"));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
            });
        }
    });
});


/* ===========================
   IMPRESSIONS LINKEDIN (depuis JSON)
=========================== */
const impressionsEl = document.getElementById("impressions-total");
if (impressionsEl) {
    fetch("assets/data/projects.json")
        .then(res => {
            if (!res.ok) throw new Error(`Chargement des projets impossible (${res.status})`);
            return res.json();
        })
        .then(data => {
            const total = data.projects.reduce((sum, p) => sum + (p.impressions || 0), 0);
            impressionsEl.textContent = "+" + total.toLocaleString("fr-FR");
        })
        .catch(error => console.error("Erreur lors du chargement des impressions :", error));
}


/* ===========================
   ANIMATIONS GSAP (intelligentes, sécurisées)
=========================== */
if (window.gsap) {

    const animateIfExists = (selector, animation) => {
        if (document.querySelector(selector)) gsap.from(selector, animation);
    };

    // Header
    animateIfExists("header", {
        y: -50,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out"
    });

    // HERO
    animateIfExists(".hero-title", {
        x: -40,
        opacity: 0,
        duration: 1,
        delay: 0.2,
        ease: "power3.out"
    });

    animateIfExists(".hero-subtitle", {
        x: -40,
        opacity: 0,
        duration: 1,
        delay: 0.4,
        ease: "power3.out"
    });

    animateIfExists(".hero-buttons", {
        y: 20,
        opacity: 0,
        duration: 1,
        delay: 0.6,
        ease: "power3.out"
    });

    animateIfExists(".hero-photo img", {
        scale: 0.7,
        opacity: 0,
        duration: 1.2,
        delay: 0.3,
        ease: "power3.out"
    });

    // Stats
    animateIfExists(".stats-grid .card", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.15,
        delay: 0.8,
        ease: "power3.out"
    });

    // Services
    animateIfExists(".service-card", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.15,
        delay: 1.2,
        ease: "power3.out"
    });

    // About page
    animateIfExists(".about-text", {
        opacity: 0,
        x: -40,
        duration: 1,
        delay: 0.2,
        ease: "power3.out"
    });

    animateIfExists(".about-photo img", {
        opacity: 0,
        scale: 0.7,
        duration: 1.2,
        delay: 0.4,
        ease: "power3.out"
    });

    // ❌ SUPPRIMÉ : animation globale des timeline-item
    // animateIfExists(".timeline-item", {...});

    animateIfExists(".certifications-grid .card", {
        opacity: 0,
        y: 20,
        duration: 0.8,
        stagger: 0.1,
        delay: 1,
        ease: "power3.out"
    });

    // Skills page
    animateIfExists(".skill-card", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.15,
        delay: 0.3,
        ease: "power3.out"
    });

    animateIfExists(".tool-card", {
        opacity: 0,
        scale: 0.8,
        duration: 0.8,
        stagger: 0.1,
        delay: 0.6,
        ease: "power3.out"
    });
}


/* ===========================
   GLOW DIRECTIONNEL GLOBAL
=========================== */
document.querySelectorAll(".card, .project-card, .section-card, .service-card, .skill-card")
    .forEach(card => {
        card.addEventListener("mousemove", e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            card.style.setProperty("--x", `${x}px`);
            card.style.setProperty("--y", `${y}px`);
        });
    });


/* ===========================
   ANIMATION GSAP — TIMELINE EXPÉRIENCE
=========================== */
document.addEventListener("DOMContentLoaded", () => {

    const timeline = document.querySelector(".timeline");
    const items = document.querySelectorAll(".timeline-item");

    if (!timeline || items.length === 0 || !window.gsap) return;

    // Observer pour activer la ligne verticale
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                timeline.classList.add("visible");
            }
        });
    }, { threshold: 0.3 });

    observer.observe(timeline);

    // Animation des items
    gsap.from(items, {
        opacity: 0,
        x: -30,
        duration: 0.6,
        stagger: 0.25,
        ease: "power2.out",
        onStart: () => {
            items.forEach(item => item.classList.add("visible"));
        }
    });

});


/* ===========================
   ANIMATION GSAP — PAGE CONTACT
=========================== */
document.addEventListener("DOMContentLoaded", () => {

    if (!document.querySelector(".contact-form")) return;
    if (!window.gsap) return;

    const tl = gsap.timeline({
        defaults: { duration: 0.6, ease: "power2.out" }
    });

    tl.from(".section-title", { opacity: 0, y: -20 })
      .from(".section-subtitle", { opacity: 0, y: -15 }, "-=0.4");

    tl.from(".contact-info", { opacity: 0, y: 30 })
      .from(".contact-form", { opacity: 0, y: 30 }, "-=0.3");

    gsap.from(".contact-form input, .contact-form textarea", {
        opacity: 0,
        y: 20,
        stagger: 0.15,
        duration: 0.5,
        ease: "power2.out",
        delay: 1.2
    });

    gsap.fromTo(
        ".contact-form button",
        { opacity: 0, scale: 0.8 },
        {
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: "back.out(1.7)",
            delay: 1.6
        }
    );

});


const cvPrintButton = document.getElementById("cv-print-button");
cvPrintButton?.addEventListener("click", () => window.print());

const copyrightLine = document.querySelector("footer .text-muted");
if (copyrightLine && !copyrightLine.querySelector(".copyright-attribution")) {
    const attribution = document.createElement("span");
    attribution.className = "copyright-attribution";
    attribution.textContent = "Textes et réalisations originaux protégés; réutilisation selon les exceptions légales ou avec autorisation.";
    copyrightLine.append(attribution);
}

const portfolioConfig = window.PORTFOLIO_CONFIG;
const pageSegments = window.location.pathname.split("/").filter(Boolean);
const pagePath = window.location.pathname.endsWith("/")
    ? "index.html"
    : pageSegments[pageSegments.length - 1];
const trackablePortfolioPages = new Set([
    "index.html", "about.html", "skills.html", "projects.html",
    "project.html", "project-details.html", "experience.html",
    "scripts.html", "script-details.html", "contact.html", "actualites.html",
    "blog.html", "blog-post.html", "cv.html"
]);
const respectsDoNotTrack = navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true;
if (portfolioConfig?.supabaseUrl && portfolioConfig.supabaseAnonKey
    && window.location.hostname === "ngouneivan.github.io"
    && trackablePortfolioPages.has(pagePath)
    && !respectsDoNotTrack) {
    fetch(`${portfolioConfig.supabaseUrl.replace(/\/$/, "")}/functions/v1/record-page-view`, {
        method: "POST",
        headers: {
            "apikey": portfolioConfig.supabaseAnonKey,
            "authorization": `Bearer ${portfolioConfig.supabaseAnonKey}`,
            "content-type": "application/json"
        },
        body: JSON.stringify({ page: pagePath }),
        keepalive: true
    }).catch(error => console.warn("Les statistiques de fréquentation n’ont pas pu être mises à jour.", error));
}
