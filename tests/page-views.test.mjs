import test from "node:test";
import assert from "node:assert/strict";
import { isTrackablePagePath } from "../supabase/functions/record-page-view/logic.mjs";

test("allows only public portfolio page filenames", () => {
    assert.equal(isTrackablePagePath("index.html"), true);
    assert.equal(isTrackablePagePath("project-details.html"), true);
    assert.equal(isTrackablePagePath("actualites.html"), true);
    assert.equal(isTrackablePagePath("admin.html"), false);
    assert.equal(isTrackablePagePath("privacy.html"), false);
});

test("rejects URLs, query strings, and malformed page paths", () => {
    assert.equal(isTrackablePagePath("/projects.html"), false);
    assert.equal(isTrackablePagePath("projects.html?id=private"), false);
    assert.equal(isTrackablePagePath("https://example.com/projects.html"), false);
    assert.equal(isTrackablePagePath(null), false);
});
