// The switch "Use nearby locations": one title and one note for the four apps'
// Advanced editor and for ur.io, in the words the owner approved (2026-12-29).
import assert from "node:assert/strict";
import test from "node:test";

import { isTaggedFor, loadStore, requiredLocales } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const title = keys.get("use_nearby_locations");
const note = keys.get("use_nearby_locations_note");
// off: the chip on the four apps' Advanced row, and the line that says the
// chosen place has no provider, which ur.io shows too
const chip = keys.get("advanced_chip_nearby_locations_off");
const none = keys.get("advanced_no_location_supply");

test("the English words are the approved ones", () => {
	assert.equal(title.localizations.en, "Use nearby locations");
	assert.equal(
		note.localizations.en,
		"If no provider is available in the place you chose, connect through one in the same region or country.",
	);
	assert.equal(chip.localizations.en, "Nearby locations off");
	assert.equal(none.localizations.en, "No provider is available here right now.");
	// apple's catalog key is the literal in the Swift code
	for (const key of [title, note, chip, none]) {
		assert.equal(key.source, key.localizations.en);
	}
});

test("every platform that draws them has them, in every language", () => {
	for (const key of [title, note, chip, none]) {
		for (const platform of ["android", "apple", "windows", "linux"]) {
			assert.ok(isTaggedFor(key, platform), `${key.id} is ${platform}'s`);
		}
		// ur.io has no Advanced row, so no chip
		assert.equal(isTaggedFor(key, "site"), key !== chip, `${key.id} and ur.io`);
		for (const locale of requiredLocales(key)) {
			assert.ok(key.localizations[locale], `${key.id} has no ${locale}`);
			if (locale !== "en") {
				assert.notEqual(key.localizations[locale], key.localizations.en, `${key.id}[${locale}] is English`);
			}
		}
	}
});
