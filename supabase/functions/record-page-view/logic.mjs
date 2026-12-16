const TRACKED_PAGES = new Set([
    "index.html",
    "about.html",
    "skills.html",
    "projects.html",
    "project.html",
    "project-details.html",
    "experience.html",
    "scripts.html",
    "script-details.html",
    "contact.html",
    "actualites.html",
    "blog.html",
    "blog-post.html",
    "cv.html"
]);

export function isTrackablePagePath(value) {
    return typeof value === "string" && TRACKED_PAGES.has(value);
}
