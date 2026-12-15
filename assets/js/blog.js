function createBlogElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function blogPostId(post) {
    return String(post.id || post.slug || "");
}

async function loadBlog() {
    const grid = document.getElementById("blog-grid");
    const status = document.getElementById("blog-status");
    const articlePage = document.getElementById("blog-article");
    const isDetail = Boolean(articlePage);

    try {
        const posts = await window.PortfolioData.load("post");
        if (!isDetail) {
            if (!posts.length) {
                status.textContent = "Aucun article publié pour le moment.";
                return;
            }

            posts.forEach(post => {
                const card = createBlogElement("article", "section-card blog-card");
                const date = createBlogElement("p", "project-date", post.date || "");
                const title = createBlogElement("h2", "", post.titre || post.title || "Article");
                const excerpt = createBlogElement("p", "", post.resume || post.excerpt || "");
                const link = createBlogElement("a", "text-link", "Lire l’article →");
                link.href = `blog-post.html?id=${encodeURIComponent(blogPostId(post))}`;
                if (post.image) {
                    const image = createBlogElement("img", "blog-card-image");
                    image.src = window.PortfolioData.imageUrl(post.image);
                    image.alt = "";
                    image.loading = "lazy";
                    card.append(image);
                }
                card.append(date, title, excerpt, link);
                grid.append(card);
            });
            return;
        }

        const id = new URLSearchParams(window.location.search).get("id");
        const post = posts.find(item => blogPostId(item) === id);
        if (!post) {
            status.textContent = id ? "Cet article est introuvable ou n’est pas publié." : "Aucun article n’a été sélectionné.";
            articlePage.querySelectorAll("#blog-date, #blog-title, #blog-excerpt, #blog-body").forEach(element => {
                element.hidden = true;
            });
            return;
        }

        const title = post.titre || post.title || "Article";
        document.title = `${title} – Actualités d’Ivan Tonfack`;
        document.querySelector('meta[name="description"]')?.setAttribute(
            "content",
            String(post.resume || post.excerpt || title).slice(0, 160)
        );
        document.getElementById("blog-date").textContent = post.date || "";
        document.getElementById("blog-title").textContent = title;
        document.getElementById("blog-excerpt").textContent = post.resume || post.excerpt || "";
        document.getElementById("blog-body").textContent = post.contenu || post.body || "";
        if (post.image) {
            const image = createBlogElement("img", "blog-article-image");
            image.src = window.PortfolioData.imageUrl(post.image);
            image.alt = title;
            image.fetchPriority = "high";
            document.getElementById("blog-date").after(image);
        }
    } catch (error) {
        console.error("Erreur lors du chargement du blog :", error);
        status.textContent = "Les articles n’ont pas pu être chargés. Réessaie plus tard.";
        status.classList.add("is-error");
    }
}

loadBlog();
