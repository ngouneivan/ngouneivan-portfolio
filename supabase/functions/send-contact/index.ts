import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const resendApiKey = Deno.env.get("RESEND_API_KEY");
const siteOrigin = Deno.env.get("SITE_ORIGIN")?.replace(/\/$/, "");
const contactFrom = Deno.env.get("CONTACT_FROM");
const contactTo = Deno.env.get("CONTACT_TO");
const rateLimitSalt = Deno.env.get("RATE_LIMIT_SALT");

function jsonResponse(body: unknown, status: number, origin: string | null) {
    const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
    if (origin && origin === siteOrigin) {
        headers.set("access-control-allow-origin", origin);
        headers.set("access-control-allow-methods", "POST, OPTIONS");
        headers.set("access-control-allow-headers", "authorization, apikey, content-type, x-client-info");
        headers.set("vary", "Origin");
    }
    return new Response(JSON.stringify(body), { status, headers });
}

async function hashIp(ip: string, salt: string) {
    const bytes = new TextEncoder().encode(`${salt}:${ip}`);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async request => {
    const origin = request.headers.get("origin");
    if (!siteOrigin || origin !== siteOrigin) {
        return jsonResponse({ error: "Origine non autorisée." }, 403, origin);
    }

    if (request.method === "OPTIONS") {
        return new Response(null, {
            status: 204,
            headers: {
                "access-control-allow-origin": origin,
                "access-control-allow-methods": "POST, OPTIONS",
                "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
                "vary": "Origin"
            }
        });
    }

    if (request.method !== "POST") {
        return jsonResponse({ error: "Méthode non autorisée." }, 405, origin);
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 12000) {
        return jsonResponse({ error: "Le message est trop volumineux." }, 413, origin);
    }

    if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !contactFrom || !contactTo
        || !rateLimitSalt || rateLimitSalt.length < 32) {
        console.error("Configuration serveur incomplète pour le formulaire de contact.");
        return jsonResponse({ error: "Le formulaire n’est pas encore configuré." }, 503, origin);
    }

    let payloadValue: unknown;
    try {
        payloadValue = await request.json();
    } catch {
        return jsonResponse({ error: "Requête invalide." }, 400, origin);
    }
    if (!payloadValue || typeof payloadValue !== "object" || Array.isArray(payloadValue)) {
        return jsonResponse({ error: "Requête invalide." }, 400, origin);
    }
    const payload = payloadValue as Record<string, unknown>;

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    const message = typeof payload.message === "string" ? payload.message.trim() : "";
    const website = typeof payload.website === "string" ? payload.website.trim() : "";

    if (website) return jsonResponse({ error: "Soumission invalide." }, 400, origin);
    if (!name || name.length > 120 || /[\r\n]/.test(name)
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return jsonResponse({ error: "Vérifie ton nom et ton adresse email." }, 400, origin);
    }
    if (!message || message.length > 5000) {
        return jsonResponse({ error: "Le message doit contenir entre 1 et 5 000 caractères." }, 400, origin);
    }

    const clientIp = request.headers.get("cf-connecting-ip")
        || request.headers.get("x-forwarded-for")?.split(",")[0].trim()
        || "unknown";
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: allowed, error: rateLimitError } = await supabase.rpc(
        "claim_contact_rate_limit",
        { p_ip_hash: await hashIp(clientIp, rateLimitSalt) }
    );
    if (rateLimitError) {
        console.error("Vérification de limite de contact impossible.");
        return jsonResponse({ error: "Envoi temporairement indisponible. Réessaie plus tard." }, 503, origin);
    }
    if (!allowed) return jsonResponse({ error: "Trop de messages envoyés. Réessaie dans une heure." }, 429, origin);

    const { data: savedMessage, error: saveError } = await supabase
        .from("contact_messages")
        .insert({ name, email, message })
        .select("id")
        .single();
    if (saveError) {
        console.error("Enregistrement du message impossible.");
        return jsonResponse({ error: "Le message n’a pas pu être enregistré. Réessaie plus tard." }, 503, origin);
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "authorization": `Bearer ${resendApiKey}`,
            "content-type": "application/json"
        },
        body: JSON.stringify({
            from: contactFrom,
            to: [contactTo],
            reply_to: email,
            subject: `Message portfolio de ${name}`,
            text: `Nom : ${name}\nEmail : ${email}\n\n${message}`
        })
    });

    if (!emailResponse.ok) {
        await supabase.from("contact_messages")
            .update({ delivery_status: "failed" })
            .eq("id", savedMessage.id);
        console.error(`Envoi du message par email refusé (${emailResponse.status}).`);
        return jsonResponse({ error: "Le message a été enregistré, mais l’email n’a pas pu être envoyé." }, 502, origin);
    }

    const { error: statusError } = await supabase.from("contact_messages")
        .update({ delivery_status: "sent" })
        .eq("id", savedMessage.id);
    if (statusError) console.error("Email envoyé, mais le statut du message n’a pas pu être actualisé.");

    return jsonResponse({ success: true }, 200, origin);
});
