const newsStatus = document.getElementById("it-news-status");
const newsCarousel = document.getElementById("it-news-carousel");
const newsTrack = document.getElementById("it-news-track");
const newsDots = document.getElementById("it-news-dots");
const previousButton = document.getElementById("it-news-previous");
const nextButton = document.getElementById("it-news-next");
const pauseButton = document.getElementById("it-news-pause");
const controls = document.querySelector(".it-news-controls");

let slides = [];
let currentSlide = 0;
let rotationTimer;
let rotationPaused = false;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function stopRotation() {
    window.clearInterval(rotationTimer);
    rotationTimer = undefined;
}

function startRotation() {
    stopRotation();
    if (slides.length < 2 || rotationPaused || reduceMotion.matches || document.hidden) return;
    rotationTimer = window.setInterval(() => showSlide((currentSlide + 1) % slides.length), 10000);
}

function showSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
        slide.hidden = slideIndex !== currentSlide;
        slide.setAttribute("aria-label", `Actualité ${slideIndex + 1} sur ${slides.length}`);
    });
    newsDots.querySelectorAll("button").forEach((dot, dotIndex) => {
        dot.setAttribute("aria-pressed", String(dotIndex === currentSlide));
    });
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function formatNewsDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ""
        : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

function renderNews(items) {
    slides = items.flatMap((item, index) => {
        let articleUrl;
        try {
            articleUrl = new URL(item.article_url);
        } catch {
            return [];
        }
        if (articleUrl.protocol !== "https:" || !item.title || !item.summary) return [];

        const slide = makeElement("article", "section-card it-news-card");
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "diapositive");
        slide.hidden = true;

        const meta = makeElement("div", "it-news-meta");
        meta.append(
            makeElement("span", "it-news-category", item.category),
            makeElement("span", "it-news-source", item.source_name),
            makeElement("time", "it-news-date", formatNewsDate(item.published_at))
        );

        const title = makeElement("h3", "it-news-card-title", item.title);
        const summary = makeElement("p", "it-news-summary", item.summary);
        const sourceLink = makeElement("a", "text-link", "Lire la source →");
        sourceLink.href = articleUrl.href;
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";

        slide.append(meta, title, summary, sourceLink);
        const dot = makeElement("button", "it-news-dot", String(index + 1));
        dot.type = "button";
        dot.setAttribute("aria-label", `Afficher l’actualité ${index + 1}`);
        dot.setAttribute("aria-pressed", "false");
        dot.addEventListener("click", () => {
            showSlide(index);
            startRotation();
        });
        newsDots.append(dot);
        return [slide];
    });

    newsTrack.replaceChildren(...slides);
    if (!slides.length) {
        newsStatus.textContent = "Aucune actualité récente n’est disponible pour le moment.";
        controls.hidden = true;
        return;
    }

    newsStatus.hidden = true;
    newsCarousel.hidden = false;
    controls.hidden = slides.length < 2;
    showSlide(0);
    startRotation();
}

previousButton.addEventListener("click", () => {
    showSlide(currentSlide - 1);
    startRotation();
});

nextButton.addEventListener("click", () => {
    showSlide(currentSlide + 1);
    startRotation();
});

pauseButton.addEventListener("click", () => {
    rotationPaused = !rotationPaused;
    pauseButton.textContent = rotationPaused ? "Reprendre" : "Pause";
    pauseButton.setAttribute(
        "aria-label",
        rotationPaused ? "Reprendre le défilement automatique" : "Mettre le défilement automatique en pause"
    );
    if (rotationPaused) stopRotation();
    else startRotation();
});

newsCarousel.addEventListener("pointerenter", stopRotation);
newsCarousel.addEventListener("pointerleave", startRotation);
newsCarousel.addEventListener("focusin", stopRotation);
newsCarousel.addEventListener("focusout", event => {
    if (!newsCarousel.contains(event.relatedTarget)) startRotation();
});
document.addEventListener("visibilitychange", startRotation);
reduceMotion.addEventListener?.("change", startRotation);

window.PortfolioData.loadITNews()
    .then(renderNews)
    .catch(error => {
        console.error("Erreur lors du chargement des actualités IT :", error);
        newsStatus.textContent = error.message.startsWith("La table it_news")
            ? "La veille IT est en cours de configuration. Les articles apparaîtront bientôt."
            : "Les actualités IT ne peuvent pas être chargées pour le moment.";
        newsStatus.classList.add("is-error");
        controls.hidden = true;
    });
