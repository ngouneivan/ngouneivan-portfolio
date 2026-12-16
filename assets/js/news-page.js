const newsPageGrid = document.getElementById("it-news-page-grid");
const newsPageStatus = document.getElementById("it-news-page-status");
const newsSearchInput = document.getElementById("it-news-search");
const newsCategorySelect = document.getElementById("it-news-category");
const newsClearButton = document.getElementById("it-news-clear");
let newsPageItems = [];

function normalizeNewsSearch(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function createNewsCard(item) {
    if (!item || typeof item.title !== "string" || typeof item.article_url !== "string") return null;

    let articleUrl;
    const publishedAt = new Date(item.published_at);
    if (!Number.isFinite(publishedAt.getTime())) return null;

    try {
        articleUrl = new URL(item.article_url);
    } catch {
        return null;
    }
    if (articleUrl.protocol !== "https:") return null;

    const card = document.createElement("article");
    card.className = "section-card it-news-card";

    const meta = document.createElement("div");
    meta.className = "it-news-meta";
    [
        ["it-news-category", item.category],
        ["it-news-source", item.source_name],
        ["it-news-date", publishedAt.toLocaleDateString("fr-FR", { dateStyle: "medium" })]
    ].forEach(([className, value]) => {
        if (typeof value !== "string" || !value.trim()) return;
        const label = document.createElement("span");
        label.className = className;
        label.textContent = value;
        meta.append(label);
    });

    const title = document.createElement("h2");
    title.className = "it-news-card-title";
    title.textContent = item.title;

    card.append(meta, title);
    if (typeof item.summary === "string" && item.summary.trim()) {
        const summary = document.createElement("p");
        summary.className = "it-news-summary";
        summary.textContent = item.summary;
        card.append(summary);
    }

    const sourceLink = document.createElement("a");
    sourceLink.className = "text-link";
    sourceLink.href = articleUrl.href;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = "Lire la source";
    card.append(sourceLink);
    return card;
}

function renderNewsPage() {
    if (!newsPageGrid || !newsPageStatus || !newsSearchInput || !newsCategorySelect) return;

    const query = normalizeNewsSearch(newsSearchInput.value);
    const selectedCategory = newsCategorySelect.value;
    const cards = newsPageItems
        .filter(item => {
            if (selectedCategory && item.category !== selectedCategory) return false;
            if (!query) return true;
            return normalizeNewsSearch([
                item.title,
                item.summary,
                item.source_name,
                item.category
            ].join(" ")).includes(query);
        })
        .map(createNewsCard)
        .filter(Boolean);

    newsPageGrid.replaceChildren(...cards);
    if (!cards.length) {
        newsPageStatus.textContent = newsPageItems.length
            ? "Aucune actualité ne correspond à ces filtres."
            : "Aucune actualité récente n’est disponible pour le moment.";
        return;
    }

    newsPageStatus.textContent = `${cards.length} ${cards.length === 1 ? "actualité affichée" : "actualités affichées"}.`;
}

function populateNewsCategories(items) {
    if (!newsCategorySelect) return;
    const categories = [...new Set(items
        .map(item => item.category)
        .filter(category => typeof category === "string" && category.trim()))]
        .sort((left, right) => left.localeCompare(right, "fr"));

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        newsCategorySelect.append(option);
    });
}

if (newsSearchInput && newsCategorySelect && newsClearButton) {
    newsSearchInput.addEventListener("input", renderNewsPage);
    newsCategorySelect.addEventListener("change", renderNewsPage);
    newsClearButton.addEventListener("click", () => {
        newsSearchInput.value = "";
        newsCategorySelect.value = "";
        renderNewsPage();
        newsSearchInput.focus();
    });
}

if (newsPageStatus && newsPageGrid && window.PortfolioData?.loadITNews) {
    window.PortfolioData.loadITNews(500)
        .then(items => {
            newsPageItems = Array.isArray(items)
                ? items.filter(item => item && typeof item === "object")
                : [];
            populateNewsCategories(newsPageItems);
            renderNewsPage();
        })
        .catch(error => {
            console.error("Chargement de la veille impossible :", error);
            newsPageStatus.textContent = "Impossible de charger les actualités. Réessaie plus tard.";
        });
}
