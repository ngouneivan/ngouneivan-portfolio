export const NEWS_SOURCES = Object.freeze([
    {
        id: "cert-fr",
        name: "CERT-FR",
        feedUrl: "https://www.cert.ssi.gouv.fr/feed/",
        articleHosts: ["cert.cyber.gouv.fr", "www.cert.cyber.gouv.fr", "www.cert.ssi.gouv.fr"]
    },
    {
        id: "cisa",
        name: "CISA",
        feedUrl: "https://www.cisa.gov/cybersecurity-advisories/all.xml",
        articleHosts: ["www.cisa.gov", "cisa.gov"]
    },
    {
        id: "ubuntu",
        name: "Ubuntu Security",
        feedUrl: "https://ubuntu.com/security/notices/rss.xml",
        articleHosts: ["ubuntu.com", "www.ubuntu.com"]
    }
]);

const NEWS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_SKEW_MS = 24 * 60 * 60 * 1000;

function decodeXmlEntities(value) {
    return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
        const key = entity.toLowerCase();
        if (key === "amp") return "&";
        if (key === "lt") return "<";
        if (key === "gt") return ">";
        if (key === "quot") return "\"";
        if (key === "apos") return "'";
        if (key === "nbsp") return " ";
        const codePoint = key.startsWith("#x")
            ? Number.parseInt(key.slice(2), 16)
            : Number.parseInt(key.slice(1), 10);
        return Number.isFinite(codePoint) && codePoint <= 0x10ffff
            ? String.fromCodePoint(codePoint)
            : match;
    });
}

function textContent(value) {
    let text = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1");
    text = decodeXmlEntities(decodeXmlEntities(text));
    return text
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function extractTag(xml, tagName) {
    const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = xml.match(new RegExp(`<${escapedTag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escapedTag}\\s*>`, "i"));
    return match ? textContent(match[1]) : "";
}

export function isAllowedArticleUrl(value, source) {
    try {
        const url = new URL(value);
        return url.protocol === "https:"
            && !url.username
            && !url.password
            && source.articleHosts.includes(url.hostname.toLowerCase());
    } catch {
        return false;
    }
}

export function parseRssItems(xml, source) {
    const items = [];
    for (const match of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item\s*>/gi)) {
        if (items.length >= 250) break;
        const block = match[1];
        const title = extractTag(block, "title").slice(0, 300);
        const link = extractTag(block, "link");
        const description = extractTag(block, "description").slice(0, 1200);
        const publishedAt = new Date(extractTag(block, "pubDate"));

        if (!title || !Number.isFinite(publishedAt.getTime()) || !isAllowedArticleUrl(link, source)) {
            continue;
        }

        items.push({
            articleUrl: new URL(link).href,
            title,
            description,
            sourceId: source.id,
            sourceName: source.name,
            sourceUrl: source.feedUrl,
            publishedAt: publishedAt.toISOString()
        });
    }
    return items;
}

export function isFreshNewsItem(item, now = Date.now()) {
    const publishedAt = Date.parse(item.publishedAt);
    return Number.isFinite(publishedAt)
        && publishedAt <= now + MAX_FUTURE_SKEW_MS
        && publishedAt >= now - NEWS_MAX_AGE_MS;
}
