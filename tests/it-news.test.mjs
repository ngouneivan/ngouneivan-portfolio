import test from "node:test";
import assert from "node:assert/strict";
import { isFreshNewsItem, NEWS_SOURCES, parseRssItems } from "../supabase/functions/sync-it-news/logic.mjs";

const certSource = NEWS_SOURCES.find(source => source.id === "cert-fr");

test("parses safe RSS items and strips escaped markup", () => {
    const xml = `
        <rss><channel><item>
            <title>Patch &amp; mise à jour</title>
            <link>https://cert.cyber.gouv.fr/avis/test-1/</link>
            <description>&lt;p&gt;Corrige plusieurs vulnérabilités.&lt;/p&gt;</description>
            <pubDate>Mon, 14 Dec 2026 10:00:00 +0000</pubDate>
        </item></channel></rss>`;

    const [item] = parseRssItems(xml, certSource);

    assert.equal(item.title, "Patch & mise à jour");
    assert.equal(item.description, "Corrige plusieurs vulnérabilités.");
    assert.equal(item.sourceId, "cert-fr");
    assert.equal(item.articleUrl, "https://cert.cyber.gouv.fr/avis/test-1/");
});

test("rejects RSS links outside the official source host allowlist", () => {
    const xml = `
        <rss><channel><item>
            <title>Un titre</title>
            <link>https://example.invalid/article</link>
            <description>Résumé.</description>
            <pubDate>Mon, 14 Dec 2026 10:00:00 +0000</pubDate>
        </item></channel></rss>`;

    assert.deepEqual(parseRssItems(xml, certSource), []);
});

test("limits parsed items per feed", () => {
    const items = Array.from({ length: 251 }, (_, index) => `
        <item>
            <title>Actualité ${index}</title>
            <link>https://cert.cyber.gouv.fr/avis/test-${index}/</link>
            <description>Résumé.</description>
            <pubDate>Mon, 14 Dec 2026 10:00:00 +0000</pubDate>
        </item>`).join("");

    assert.equal(parseRssItems(`<rss><channel>${items}</channel></rss>`, certSource).length, 250);
});

test("accepts only items published within the 30-day window", () => {
    const now = Date.parse("2026-12-15T12:00:00.000Z");
    assert.equal(isFreshNewsItem({ publishedAt: "2026-12-01T12:00:00.000Z" }, now), true);
    assert.equal(isFreshNewsItem({ publishedAt: "2026-11-14T11:59:59.000Z" }, now), false);
    assert.equal(isFreshNewsItem({ publishedAt: "2026-12-17T12:00:00.000Z" }, now), false);
});
