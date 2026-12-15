const adminStatus = document.getElementById("admin-status");
const loginPanel = document.getElementById("admin-login");
const dashboard = document.getElementById("admin-dashboard");
const loginForm = document.getElementById("admin-login-form");
const kindSelect = document.getElementById("admin-kind");
const recordList = document.getElementById("admin-record-list");
const editor = document.getElementById("admin-editor");
const slugInput = document.getElementById("record-slug");
const titleInput = document.getElementById("record-title");
const payloadInput = document.getElementById("record-payload");
const publishedInput = document.getElementById("record-published");
const orderInput = document.getElementById("record-order");
const deleteButton = document.getElementById("admin-delete");
const importButton = document.getElementById("admin-import");
const imageTools = document.getElementById("admin-image-tools");
const imageInput = document.getElementById("record-image");
const messagesContainer = document.getElementById("admin-messages");
let supabase;
let records = [];
let selectedRecordId = null;

function setAdminStatus(message, isError = false) {
    adminStatus.textContent = message;
    adminStatus.classList.toggle("is-error", isError);
}

function recordTitle(record) {
    return record.title || record.content.titre || record.content.nom || record.content.title || record.id;
}

function newContentTemplate(kind, slug = "nouveau-contenu") {
    if (kind === "project") {
        return {
            id: slug,
            titre: "",
            date: String(new Date().getFullYear()),
            type: "Infrastructure",
            descriptionCourte: "",
            descriptionLongue: "",
            resultats: [],
            technologies: [],
            competences: [],
            image: "",
            images: [],
            lien: ""
        };
    }

    if (kind === "script") {
        return {
            id: slug,
            nom: "",
            categorie: "powershell",
            description: "",
            type: "powershell",
            technologies: [],
            fichier: "",
            code: ""
        };
    }

    return {
        id: slug,
        titre: "",
        date: new Date().toISOString().slice(0, 10),
        resume: "",
        contenu: "",
        tags: []
    };
}

function clearEditor(kind = kindSelect.value) {
    selectedRecordId = null;
    slugInput.readOnly = false;
    slugInput.value = "";
    titleInput.value = "";
    payloadInput.value = JSON.stringify(newContentTemplate(kind, ""), null, 2);
    publishedInput.checked = true;
    orderInput.value = String(records.filter(record => record.kind === kind).length);
    deleteButton.hidden = true;
    imageTools.hidden = !["project", "post"].includes(kind);
}

function renderRecordList() {
    recordList.replaceChildren();
    const currentRecords = records.filter(record => record.kind === kindSelect.value);
    importButton.disabled = records.length > 0;
    importButton.title = records.length > 0
        ? "L’import initial n’est disponible que lorsque la base est vide."
        : "";

    if (!currentRecords.length) {
        const empty = document.createElement("p");
        empty.className = "text-muted";
        empty.textContent = "Aucun contenu de ce type. Crée un élément ou importe les données existantes.";
        recordList.append(empty);
        return;
    }

    currentRecords.forEach(record => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "admin-record-button";
        button.textContent = `${record.is_published ? "●" : "○"} ${recordTitle(record)}`;
        button.setAttribute("aria-pressed", String(selectedRecordId === record.id));
        button.addEventListener("click", () => selectRecord(record));
        recordList.append(button);
    });
}

function selectRecord(record) {
    selectedRecordId = record.id;
    slugInput.value = record.id.slice(record.kind.length + 1);
    slugInput.readOnly = true;
    titleInput.value = recordTitle(record);
    payloadInput.value = JSON.stringify(record.content, null, 2);
    publishedInput.checked = record.is_published;
    orderInput.value = String(record.sort_order);
    deleteButton.hidden = false;
    imageTools.hidden = !["project", "post"].includes(record.kind);
    renderRecordList();
}

async function loadRecords() {
    const { data, error } = await supabase
        .from("portfolio_content")
        .select("id, kind, title, content, is_published, sort_order")
        .order("kind")
        .order("sort_order");
    if (error) throw new Error(`Chargement des contenus impossible : ${error.message}`);
    records = data;
    renderRecordList();
    if (selectedRecordId) {
        const selected = records.find(record => record.id === selectedRecordId);
        if (selected) selectRecord(selected);
        else clearEditor();
    }
}

async function loadMessages() {
    const { data, error } = await supabase
        .from("contact_messages")
        .select("id, name, email, message, delivery_status, read_at, created_at")
        .order("created_at", { ascending: false });
    if (error) throw new Error(`Chargement des messages impossible : ${error.message}`);

    messagesContainer.replaceChildren();
    if (!data.length) {
        const empty = document.createElement("p");
        empty.className = "text-muted";
        empty.textContent = "Aucun message reçu.";
        messagesContainer.append(empty);
        return;
    }

    data.forEach(message => {
        const card = document.createElement("article");
        card.className = "admin-message-card";
        const heading = document.createElement("h3");
        heading.textContent = message.name;
        const email = document.createElement("a");
        email.href = `mailto:${encodeURIComponent(message.email)}`;
        email.textContent = message.email;
        const date = document.createElement("p");
        date.className = "text-muted";
        date.textContent = new Date(message.created_at).toLocaleString("fr-FR");
        const delivery = document.createElement("p");
        delivery.textContent = `Envoi email : ${message.delivery_status}`;
        const body = document.createElement("p");
        body.className = "admin-message-body";
        body.textContent = message.message;
        const actions = document.createElement("div");
        actions.className = "admin-editor-actions";

        if (!message.read_at) {
            const markRead = document.createElement("button");
            markRead.type = "button";
            markRead.className = "btn btn-ghost";
            markRead.textContent = "Marquer comme lu";
            markRead.addEventListener("click", async () => {
                try {
                    const { error: updateError } = await supabase
                        .from("contact_messages")
                        .update({ read_at: new Date().toISOString() })
                        .eq("id", message.id);
                    if (updateError) throw updateError;
                    await loadMessages();
                } catch (error) {
                    setAdminStatus(`Impossible de mettre à jour le message : ${error.message}`, true);
                }
            });
            actions.append(markRead);
        }

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn-ghost";
        remove.textContent = "Supprimer";
        remove.addEventListener("click", async () => {
            if (!window.confirm("Supprimer définitivement ce message ?")) return;
            try {
                const { error: deleteError } = await supabase
                    .from("contact_messages")
                    .delete()
                    .eq("id", message.id);
                if (deleteError) throw deleteError;
                await loadMessages();
            } catch (error) {
                setAdminStatus(`Impossible de supprimer le message : ${error.message}`, true);
            }
        });
        actions.append(remove);
        card.append(heading, email, date, delivery, body, actions);
        messagesContainer.append(card);
    });
}

async function importLegacyContent() {
    if (records.length) throw new Error("L’import initial est désactivé : la base contient déjà du contenu.");

    const [projectResponse, scriptResponse] = await Promise.all([
        fetch("assets/data/projects.json"),
        fetch("assets/data/scripts.json")
    ]);
    if (!projectResponse.ok || !scriptResponse.ok) {
        throw new Error("Les fichiers de données existants n’ont pas pu être chargés.");
    }
    const [projectData, scriptData] = await Promise.all([
        projectResponse.json(),
        scriptResponse.json()
    ]);
    if (!Array.isArray(projectData.projects) || !Array.isArray(scriptData.scripts)) {
        throw new Error("Le format des données existantes est invalide.");
    }

    const entries = [
        ...projectData.projects.map((content, index) => ({
            id: `project:${content.id}`,
            kind: "project",
            title: content.titre,
            content,
            is_published: true,
            sort_order: index
        })),
        ...scriptData.scripts.map((content, index) => ({
            id: `script:${content.id}`,
            kind: "script",
            title: content.nom,
            content,
            is_published: true,
            sort_order: index
        }))
    ];

    const { error } = await supabase.from("portfolio_content").insert(entries);
    if (error) throw new Error(`Import impossible : ${error.message}`);
    await loadRecords();
    setAdminStatus(`${projectData.projects.length} projets et ${scriptData.scripts.length} scripts importés.`);
}

async function authorizeAdmin() {
    const { data, error } = await supabase
        .from("portfolio_admins")
        .select("user_id")
        .limit(1);
    if (error) throw new Error(`Vérification des droits impossible : ${error.message}`);
    if (!data.length) {
        await supabase.auth.signOut();
        throw new Error("Ce compte n’a pas les droits d’administration du portfolio.");
    }

    loginPanel.hidden = true;
    dashboard.hidden = false;
    await Promise.all([loadRecords(), loadMessages()]);
}

if (!window.PortfolioData?.isConfigured()) {
    setAdminStatus("L’espace admin attend la configuration du projet Supabase. Le site public reste disponible.", true);
    loginForm.querySelectorAll("input, button").forEach(control => {
        control.disabled = true;
    });
} else {
    window.PortfolioData.getClient()
        .then(async client => {
            supabase = client;
            const { data, error } = await supabase.auth.getSession();
            if (error) throw new Error(`Lecture de session impossible : ${error.message}`);
            if (data.session) await authorizeAdmin();
            else setAdminStatus("Connecte-toi avec le compte administrateur.");
        })
        .catch(error => {
            console.error("Erreur d’initialisation de l’administration :", error);
            setAdminStatus(error.message, true);
        });
}

loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!supabase) return;
    const submitButton = loginForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: document.getElementById("admin-email").value.trim(),
            password: document.getElementById("admin-password").value
        });
        if (error) throw new Error(`Connexion impossible : ${error.message}`);
        await authorizeAdmin();
        setAdminStatus("Connexion réussie.");
    } catch (error) {
        console.error("Erreur de connexion admin :", error);
        setAdminStatus(error.message, true);
    } finally {
        submitButton.disabled = false;
    }
});

document.getElementById("admin-logout").addEventListener("click", async () => {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        dashboard.hidden = true;
        loginPanel.hidden = false;
        supabase = null;
        setAdminStatus("Tu es déconnecté.");
    } catch (error) {
        setAdminStatus(`Déconnexion impossible : ${error.message}`, true);
    }
});

kindSelect.addEventListener("change", () => {
    clearEditor();
    renderRecordList();
});

document.getElementById("admin-new").addEventListener("click", () => clearEditor());
document.getElementById("admin-upload-image").addEventListener("click", async () => {
    const file = imageInput.files[0];
    if (!file) {
        setAdminStatus("Choisis d’abord une image.", true);
        return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        setAdminStatus("Image invalide : seuls JPEG, PNG et WebP jusqu’à 5 Mo sont acceptés.", true);
        return;
    }
    const slug = slugInput.value.trim();
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
        setAdminStatus("Renseigne un identifiant valide avant de téléverser une image.", true);
        return;
    }

    const filename = file.name.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "-")
        || `image.${file.type.split("/")[1]}`;
    const storagePath = `${kindSelect.value}/${slug}/${filename}`;
    const uploadButton = document.getElementById("admin-upload-image");
    uploadButton.disabled = true;
    try {
        const { error } = await supabase.storage
            .from("portfolio-media")
            .upload(storagePath, file, { contentType: file.type, upsert: true });
        if (error) throw new Error(`Téléversement impossible : ${error.message}`);

        const { data } = supabase.storage.from("portfolio-media").getPublicUrl(storagePath);
        const content = JSON.parse(payloadInput.value);
        content.id = slug;
        content.image = data.publicUrl;
        if (kindSelect.value === "project") {
            content.images = [...new Set([...(Array.isArray(content.images) ? content.images : []), data.publicUrl])];
        }
        payloadInput.value = JSON.stringify(content, null, 2);
        imageInput.value = "";
        setAdminStatus("Image téléversée. Enregistre le contenu pour la publier.");
    } catch (error) {
        console.error("Erreur de téléversement d’image :", error);
        setAdminStatus(error instanceof SyntaxError ? "Le contenu JSON doit être valide avant le téléversement." : error.message, true);
    } finally {
        uploadButton.disabled = false;
    }
});
importButton.addEventListener("click", async () => {
    importButton.disabled = true;
    try {
        await importLegacyContent();
    } catch (error) {
        console.error("Erreur d’import des données initiales :", error);
        setAdminStatus(error.message, true);
    } finally {
        importButton.disabled = records.length > 0;
    }
});

editor.addEventListener("submit", async event => {
    event.preventDefault();
    if (!supabase) return;
    try {
        const kind = kindSelect.value;
        const slug = slugInput.value.trim();
        if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
            throw new Error("L’identifiant doit contenir uniquement des minuscules, chiffres et tirets.");
        }
        const content = JSON.parse(payloadInput.value);
        const contentId = String(content.id || content.slug || "");
        if (selectedRecordId && selectedRecordId !== `${kind}:${slug}`) {
            throw new Error("L’identifiant d’un contenu existant ne peut pas être modifié.");
        }
        if (contentId && contentId !== slug) {
            throw new Error("L’identifiant dans le JSON doit correspondre au slug.");
        }
        content.id = slug;
        const titleKey = kind === "script" ? "nom" : "titre";
        content[titleKey] = titleInput.value.trim();
        if (kind === "script" && !content.code && !content.fichier) {
            throw new Error("Un script doit contenir du code ou référencer un fichier.");
        }
        if (kind === "post" && !String(content.contenu || content.body || "").trim()) {
            throw new Error("Un article doit contenir un texte.");
        }

        const row = {
            id: `${kind}:${slug}`,
            kind,
            title: titleInput.value.trim(),
            content,
            is_published: publishedInput.checked,
            sort_order: Number.parseInt(orderInput.value, 10) || 0
        };
        const { error } = await supabase.from("portfolio_content").upsert(row, { onConflict: "id" });
        if (error) throw new Error(`Enregistrement impossible : ${error.message}`);
        selectedRecordId = row.id;
        await loadRecords();
        setAdminStatus("Contenu enregistré.");
    } catch (error) {
        console.error("Erreur d’enregistrement du contenu :", error);
        setAdminStatus(error instanceof SyntaxError ? "Le contenu JSON est invalide." : error.message, true);
    }
});

deleteButton.addEventListener("click", async () => {
    if (!supabase || !selectedRecordId || !window.confirm("Supprimer définitivement ce contenu ?")) return;
    try {
        const { error } = await supabase.from("portfolio_content").delete().eq("id", selectedRecordId);
        if (error) throw error;
        selectedRecordId = null;
        clearEditor();
        await loadRecords();
        setAdminStatus("Contenu supprimé.");
    } catch (error) {
        setAdminStatus(`Suppression impossible : ${error.message}`, true);
    }
});

document.getElementById("admin-refresh-messages").addEventListener("click", async () => {
    try {
        await loadMessages();
        setAdminStatus("Messages actualisés.");
    } catch (error) {
        setAdminStatus(error.message, true);
    }
});
