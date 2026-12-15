import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isTrackablePagePath } from "./logic.mjs";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const allowedOrigins = new Set([
    "https://ngouneivan.github.io",
    "http://localhost:8000",
    "http://127.0.0.1:8000"
]);

function response(
    body: unknown,
    status: number,
    origin: string
) {
    return new Response(body === null ? null : JSON.stringify(body), {
        status,
        headers: {
            "access-control-allow-headers": "authorization, apikey, content-type",
            "access-control-allow-methods": "POST, OPTIONS",
            "access-control-allow-origin": origin,
            "content-type": "application/json; charset=utf-8",
            "vary": "Origin"
        }
    });
}

Deno.serve(async request => {
    const origin = request.headers.get("origin") || "";
    if (!allowedOrigins.has(origin)) {
        return new Response(null, { status: 403 });
    }

    if (request.method === "OPTIONS") return response(null, 204, origin);
    if (request.method !== "POST") return response({ error: "Méthode non autorisée." }, 405, origin);
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
        return response({ error: "Format de requête invalide." }, 415, origin);
    }
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 256) return response({ error: "Requête trop volumineuse." }, 413, origin);
    if (!supabaseUrl || !serviceRoleKey) {
        console.error("Configuration serveur incomplète pour les statistiques.");
        return response({ error: "Les statistiques ne sont pas disponibles." }, 503, origin);
    }

    let payload: unknown;
    try {
        const body = await request.text();
        if (body.length > 256) return response({ error: "Requête trop volumineuse." }, 413, origin);
        payload = JSON.parse(body);
    } catch {
        return response({ error: "Requête JSON invalide." }, 400, origin);
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload) || !("page" in payload)) {
        return response({ error: "Page non autorisée pour le comptage." }, 400, origin);
    }

    const pagePath = payload.page;
    if (typeof pagePath !== "string" || !isTrackablePagePath(pagePath)) {
        return response({ error: "Page non autorisée pour le comptage." }, 400, origin);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { error } = await supabase.rpc("record_portfolio_page_view", {
        p_page_path: pagePath
    });

    if (error) {
        console.error("Enregistrement d’une vue de page impossible.");
        return response({ error: "La vue de page n’a pas pu être enregistrée." }, 503, origin);
    }

    return response({ success: true }, 200, origin);
});
