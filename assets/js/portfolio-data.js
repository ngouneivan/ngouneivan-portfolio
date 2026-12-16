const portfolioDataConfig = window.PORTFOLIO_CONFIG || {};
const portfolioJsonKeys = { project: "projects", script: "scripts", post: "posts" };
let portfolioSdkPromise;
let portfolioAdminClientPromise;
let portfolioPublicClientPromise;

function isPortfolioBackendConfigured() {
    return Boolean(portfolioDataConfig.supabaseUrl && portfolioDataConfig.supabaseAnonKey);
}

async function loadSupabaseSdk() {
    portfolioSdkPromise ||= import("https://esm.sh/@supabase/supabase-js@2");
    return portfolioSdkPromise;
}

async function getPortfolioClient() {
    if (!isPortfolioBackendConfigured()) return null;

    portfolioAdminClientPromise ||= loadSupabaseSdk()
        .then(({ createClient }) => createClient(
            portfolioDataConfig.supabaseUrl,
            portfolioDataConfig.supabaseAnonKey,
            {
                auth: {
                    autoRefreshToken: true,
                    detectSessionInUrl: true,
                    persistSession: true,
                    flowType: "pkce"
                }
            }
        ));

    return portfolioAdminClientPromise;
}

async function getPublicPortfolioClient() {
    if (!isPortfolioBackendConfigured()) return null;

    portfolioPublicClientPromise ||= loadSupabaseSdk()
        .then(({ createClient }) => createClient(
            portfolioDataConfig.supabaseUrl,
            portfolioDataConfig.supabaseAnonKey,
            {
                auth: {
                    autoRefreshToken: false,
                    detectSessionInUrl: false,
                    persistSession: false
                }
            }
        ));

    return portfolioPublicClientPromise;
}

async function loadPortfolioCollection(kind, fallbackPath) {
    const client = await getPublicPortfolioClient();
    if (client) {
        const { data, error } = await client
            .from("portfolio_content")
            .select("content")
            .eq("kind", kind)
            .eq("is_published", true)
            .order("sort_order", { ascending: true });

        if (error) throw new Error(`Impossible de charger le contenu ${kind} : ${error.message}`);
        return data.map(record => record.content);
    }

    if (!fallbackPath) return [];
    const response = await fetch(fallbackPath);
    if (!response.ok) throw new Error(`Chargement impossible (${response.status}) : ${fallbackPath}`);

    const data = await response.json();
    const collection = data[portfolioJsonKeys[kind]];
    if (!Array.isArray(collection)) throw new Error(`Format de données invalide pour ${kind}.`);
    return collection;
}

async function loadITNews(limit = 6) {
    const client = await getPublicPortfolioClient();
    if (!client) return [];

    const safeLimit = Number.isSafeInteger(limit) ? Math.min(Math.max(limit, 1), 500) : 6;
    const now = new Date().toISOString();
    const { data, error } = await client
        .from("it_news")
        .select("article_url, source_name, title, summary, category, published_at")
        .gt("expires_at", now)
        .lte("published_at", now)
        .order("published_at", { ascending: false })
        .limit(safeLimit);

    if (error?.code === "PGRST205") {
        throw new Error("La table it_news manque encore dans Supabase. Réexécute le script SQL de configuration mis à jour.");
    }
    if (error) throw new Error(`Impossible de charger les actualités IT : ${error.message}`);
    return data || [];
}

function getPortfolioImageUrl(value) {
    if (!value) return "assets/img/default.jpg";
    const rawValue = String(value).trim();
    const supabaseUrl = portfolioDataConfig.supabaseUrl;

    try {
        const imageUrl = new URL(rawValue, window.location.href);
        const localImageRoot = new URL("assets/img/", window.location.href).pathname;
        if (imageUrl.origin === window.location.origin && imageUrl.pathname.startsWith(localImageRoot)) {
            return imageUrl.href;
        }

        if (supabaseUrl) {
            const apiUrl = new URL(supabaseUrl);
            const storageRoot = `${apiUrl.pathname.replace(/\/$/, "")}/storage/v1/object/public/portfolio-media/`;
            if (imageUrl.origin === apiUrl.origin && imageUrl.pathname.startsWith(storageRoot)) {
                return imageUrl.href;
            }
        }
    } catch {
        return "assets/img/default.jpg";
    }

    const filename = rawValue.startsWith("assets/img/") ? rawValue.slice("assets/img/".length) : rawValue;
    const segments = filename.split("/");
    if (segments.some(segment => !segment || segment === "." || segment === "..")) {
        return "assets/img/default.jpg";
    }
    return `assets/img/${segments.map(encodeURIComponent).join("/")}`;
}

window.PortfolioData = Object.freeze({
    getClient: getPortfolioClient,
    imageUrl: getPortfolioImageUrl,
    isConfigured: isPortfolioBackendConfigured,
    load: loadPortfolioCollection,
    loadITNews
});
