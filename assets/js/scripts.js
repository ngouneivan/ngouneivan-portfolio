function setScriptStatus(message, isError = false) {
    const status = document.getElementById("script-status");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", isError);
}

async function loadScripts() {
    const container = document.getElementById("scripts-container");
    if (!container) return;

    try {
        const scripts = await window.PortfolioData.load("script", "assets/data/scripts.json");
        if (!Array.isArray(scripts)) throw new Error("Le format des scripts n’est pas valide.");
        container.replaceChildren();

        scripts.forEach(script => {
            const card = document.createElement("article");
            card.className = "script-card";
            const title = document.createElement("h2");
            title.textContent = script.nom || script.title || "Script";
            const description = document.createElement("p");
            description.textContent = script.description || "";
            const category = document.createElement("span");
            category.className = "badge";
            category.textContent = script.categorie || script.type || "Script";
            const link = document.createElement("a");
            link.className = "btn-script";
            link.href = `script-details.html?id=${encodeURIComponent(script.id)}`;
            link.textContent = "Voir le script";
            card.append(title, description, category, link);
            container.append(card);
        });

        if (!scripts.length) setScriptStatus("Aucun script publié pour le moment.");
    } catch (error) {
        console.error("Erreur lors du chargement des scripts :", error);
        setScriptStatus("Les scripts n’ont pas pu être chargés. Réessaie plus tard.", true);
    }
}

async function loadScriptDetails() {
    const title = document.getElementById("script-title");
    if (!title) return;

    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
        setScriptStatus("Aucun script n’a été sélectionné.", true);
        return;
    }

    try {
        const scripts = await window.PortfolioData.load("script", "assets/data/scripts.json");
        if (!Array.isArray(scripts)) throw new Error("Le format des scripts n’est pas valide.");
        const script = scripts.find(item => String(item.id) === id);
        if (!script) {
            title.textContent = "Script introuvable";
            setScriptStatus("Ce script est introuvable ou n’est pas publié.", true);
            return;
        }

        title.textContent = script.nom || script.title || "Script";
        document.getElementById("script-description").textContent = script.description || "";
        const meta = document.getElementById("script-meta");
        const category = document.createElement("strong");
        category.textContent = `Catégorie : ${script.categorie || "—"}`;
        const type = document.createElement("strong");
        type.textContent = `Type : ${script.type || script.categorie || "—"}`;
        meta.replaceChildren(category, document.createTextNode(" · "), type);

        let code = script.code;
        const extension = {
            bash: "sh",
            powershell: "ps1",
            python: "py",
            txt: "txt",
            yml: "yml",
            yaml: "yaml"
        }[String(script.type || script.categorie || "").toLowerCase()] || "txt";
        let downloadName = `${String(script.id).replace(/[^a-z0-9-]/gi, "-")}.${extension}`;
        if (typeof code !== "string" || !code) {
            const fileUrl = new URL(script.fichier || "", window.location.href);
            const scriptsDirectory = new URL("assets/SCRIPTS/", window.location.href);
            if (fileUrl.origin !== window.location.origin || !fileUrl.pathname.startsWith(scriptsDirectory.pathname)) {
                throw new Error("Le fichier référencé n’est pas un script local autorisé.");
            }
            const response = await fetch(fileUrl);
            if (!response.ok) throw new Error(`Chargement du fichier impossible (${response.status}).`);
            code = await response.text();
            document.getElementById("download-btn").href = fileUrl.href;
        } else {
            const downloadUrl = URL.createObjectURL(new Blob([code], { type: "text/plain;charset=utf-8" }));
            document.getElementById("download-btn").href = downloadUrl;
            document.getElementById("download-btn").download = downloadName;
            window.addEventListener("pagehide", () => URL.revokeObjectURL(downloadUrl), { once: true });
        }

        document.getElementById("download-btn").download = downloadName;
        document.getElementById("script-code").textContent = code;
        const copyButton = document.getElementById("copy-btn");
        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code);
                copyButton.textContent = "Copié !";
                window.setTimeout(() => {
                    copyButton.textContent = "Copier";
                }, 1500);
            } catch (error) {
                console.error("Copie du script impossible :", error);
                setScriptStatus("La copie n’est pas autorisée par ce navigateur.", true);
            }
        });
        setScriptStatus("");
    } catch (error) {
        console.error("Erreur lors du chargement du détail du script :", error);
        setScriptStatus("Le script n’a pas pu être chargé. Réessaie plus tard.", true);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadScripts();
    loadScriptDetails();
});
