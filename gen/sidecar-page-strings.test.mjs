// The ur.io /burner and /bot pages' own copy (keys site_burner_page_* and
// site_bot_page_*), drawn from the site mockup (sidecar/design/mocks/
// ui-site.html #w-burner and #w-bot) for the pages that come with the release
// (Q16, 2026-12-16). Every public string is approved
// in English before anyone translates it (G13 in mmm/GROWTH-GUARDRAILS.md). The
// owner approved these as written on 2026-12-26, and the words of the new pages
// on 2026-12-29, so each carries the site's languages. One written later is a
// draft until it is approved.
// The line on what is audited is a key of its own (burner_bot_audit_line),
// never repeated here.
import assert from "node:assert/strict";
import test from "node:test";

import { SITE_LOCALES, isDraft, loadStore, requiredLocales } from "./store.mjs";

const keys = loadStore();
const byId = new Map(keys.map((k) => [k.id, k]));
const pages = keys.filter((k) => /^site_(burner|bot)_page_/.test(k.id));

test("both pages have their copy in the store", () => {
	assert.ok(pages.some((k) => k.id === "site_burner_page_title"));
	assert.ok(pages.some((k) => k.id === "site_bot_page_title"));
	assert.equal(byId.get("site_burner_page_title").localizations.en, "Email you own");
	assert.equal(byId.get("site_bot_page_title").localizations.en, "AI that finishes the job");
});

test("every page key is the site's, in each of the site's languages once it is approved", () => {
	assert.ok(pages.filter((k) => !isDraft(k)).length >= 109);
	for (const k of pages) {
		assert.deepEqual(k.platforms, ["site"], `${k.id} is the site's`);
		assert.deepEqual(k.deprecated, [], k.id);
		assert.ok(k.translatable, `${k.id} is translatable`);
		assert.deepEqual(requiredLocales(k), isDraft(k) ? ["en"] : SITE_LOCALES, k.id);
		assert.deepEqual(Object.keys(k.localizations).sort(), [...requiredLocales(k)].sort(), k.id);
		assert.equal(k.source, k.localizations.en, `${k.id}'s source is its English`);
	}
});

test("a page key's placeholders are declared, and each one appears in its English", () => {
	for (const k of pages) {
		const named = [...k.localizations.en.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]);
		assert.deepEqual(k.placeholders.map((p) => p.name), named, k.id);
	}
});

test("the pages speak of no beta and give no test build's link", () => {
	for (const k of pages) {
		const en = k.localizations.en;
		assert.doesNotMatch(en, /beta|waitlist|early access/i, k.id);
		assert.doesNotMatch(en, /testflight\.apple\.com|play\.google\.com/i, k.id);
	}
});
