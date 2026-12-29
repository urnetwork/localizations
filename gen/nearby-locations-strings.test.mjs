// The switch "Use nearby locations": one title and one note for the four apps'
// Advanced editor and for ur.io, in the words the owner approved (2026-12-29).
import assert from "node:assert/strict";
import test from "node:test";

import { isTaggedFor, loadStore, requiredLocales } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const title = keys.get("use_nearby_locations");
const note = keys.get("use_nearby_locations_note");

test("the English words are the approved ones", () => {
	assert.equal(title.localizations.en, "Use nearby locations");
	assert.equal(
		note.localizations.en,
		"If no provider is available in the place you chose, connect through one in the same region or country.",
	);
	// apple's catalog key is the literal in the Swift code
	assert.equal(title.source, title.localizations.en);
	assert.equal(note.source, note.localizations.en);
});

test("every platform that draws the switch has both, in every language", () => {
	for (const key of [title, note]) {
		for (const platform of ["android", "apple", "windows", "linux", "site"]) {
			assert.ok(isTaggedFor(key, platform), `${key.id} is ${platform}'s`);
		}
		for (const locale of requiredLocales(key)) {
			assert.ok(key.localizations[locale], `${key.id} has no ${locale}`);
			if (locale !== "en") {
				assert.notEqual(key.localizations[locale], key.localizations.en, `${key.id}[${locale}] is English`);
			}
		}
	}
});
