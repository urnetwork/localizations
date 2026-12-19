// The ur.io /burner and /bot pages' own copy (keys site_burner_page_* and
// site_bot_page_*), drawn from the site mockup (sidecar/design/mocks/
// ui-site.html #w-burner and #w-bot) for the pages the owner publishes during
// the Burner and Bot beta (Q16, 2026-12-16). Every public string is approved
// in English before anyone translates it (G13 in mmm/GROWTH-GUARDRAILS.md), so
// each is a draft: English alone, its description opening with DRAFT_MARK.
// The pages' beta line and honesty line are the beta's own keys
// (gen/beta-strings.test.mjs), never repeated here.
import assert from "node:assert/strict";
import test from "node:test";

import { DRAFT_MARK, isDraft, loadStore, requiredLocales } from "./store.mjs";

const keys = loadStore();
const byId = new Map(keys.map((k) => [k.id, k]));
const pages = keys.filter((k) => /^site_(burner|bot)_page_/.test(k.id));

test("both pages have their copy in the store", () => {
	assert.ok(pages.some((k) => k.id === "site_burner_page_title"));
	assert.ok(pages.some((k) => k.id === "site_bot_page_title"));
	assert.equal(byId.get("site_burner_page_title").localizations.en, "Email only you can read");
	assert.equal(byId.get("site_bot_page_title").localizations.en, "A private bot that remembers");
});

test("every page key is a draft for the site, carrying English alone until the owner approves it", () => {
	for (const k of pages) {
		assert.ok(isDraft(k) && k.description.startsWith(`${DRAFT_MARK}. `), `${k.id} is a draft`);
		assert.deepEqual(k.platforms, ["site"], `${k.id} is the site's`);
		assert.deepEqual(k.deprecated, [], k.id);
		assert.ok(k.translatable, `${k.id} is translatable once approved`);
		assert.deepEqual(Object.keys(k.localizations), ["en"], `${k.id} carries English alone`);
		assert.deepEqual(requiredLocales(k), ["en"], k.id);
		assert.equal(k.source, k.localizations.en, `${k.id}'s source is its English`);
	}
});

test("a page key's placeholders are declared, and each one appears in its English", () => {
	for (const k of pages) {
		const named = [...k.localizations.en.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]);
		assert.deepEqual(k.placeholders.map((p) => p.name), named, k.id);
	}
});

test("the pages repeat neither the beta's lines nor its member-only links", () => {
	const beta = keys.filter((k) => k.id.startsWith("beta_")).map((k) => k.localizations.en);
	for (const k of pages) {
		const en = k.localizations.en;
		assert.ok(!beta.includes(en), `${k.id} repeats a beta key's English`);
		assert.doesNotMatch(en, /beta/i, `${k.id}: the beta's words come from the beta's keys`);
		assert.doesNotMatch(en, /testflight\.apple\.com|play\.google\.com/i, k.id);
	}
});
