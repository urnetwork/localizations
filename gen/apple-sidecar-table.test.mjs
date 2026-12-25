// The Sidecar table (keys with `table: Sidecar`): the five-tab app's words on
// Apple, Sidecar.xcstrings, whose entries are keyed by the store's id and not
// by their English, so two that read the same in English stay two.
import assert from "node:assert/strict";
import test from "node:test";

import { build } from "./generate.mjs";
import {
	APPLE_CATALOG_TABLES, APPLE_TABLES, isAppleKeyedById, isAppleTableOnly, isSidecarKey, loadStore, lowerApple, lowerCpp,
} from "./store.mjs";
import { tagAppleSidecar } from "./tag-apple-sidecar.mjs";

const CATALOG = "apple/app/network/Shared/Resources/Sidecar.xcstrings";

test("the Sidecar table is a catalog keyed by id, not apple's alone", () => {
	assert.ok(APPLE_TABLES.includes("Sidecar"));
	assert.ok(APPLE_CATALOG_TABLES.includes("Sidecar"));
	assert.equal(isAppleKeyedById({ id: "k", table: "Sidecar" }), true);
	assert.equal(isAppleKeyedById({ id: "k", table: "Advanced" }), false);
	assert.equal(isAppleKeyedById({ id: "k" }), false);
	assert.equal(isAppleTableOnly({ id: "k", table: "Sidecar" }), false);
});

test("every key of the table is in the catalog by its id, with its English and its languages", () => {
	const catalog = JSON.parse(build(["apple"])[CATALOG]);
	const keys = loadStore().filter((k) => k.table === "Sidecar");
	assert.ok(keys.length > 0);
	assert.deepEqual(new Set(Object.keys(catalog.strings)), new Set(keys.map((k) => k.id)));
	for (const k of keys) {
		const entry = catalog.strings[k.id];
		// the name is not the text, so the English is always written
		assert.ok(entry.localizations.en, k.id);
		assert.equal(entry.shouldTranslate, k.translatable ? undefined : false, k.id);
		if (!k.plurals) assert.equal(entry.localizations.en.stringUnit.value, lowerApple(k.localizations.en, k), k.id);
	}
	// an untranslatable name still reads as its English
	assert.equal(catalog.strings.tab_burner.localizations.en.stringUnit.value, "Burner");
});

test("a key looked up by id formats by its placeholders' types", () => {
	const key = {
		id: "k", table: "Sidecar", source: "%1$s of {total}",
		placeholders: [{ name: "name", type: "string" }, { name: "total", type: "int" }],
	};
	assert.equal(lowerApple("{total} for {name}, 100%", key), "%2$lld for %1$@, 100%%");
});

test("a text that says its one value twice names it at each place", () => {
	const key = { id: "k", table: "Sidecar", source: "s", placeholders: [{ name: "name", type: "string" }] };
	assert.equal(lowerApple("{name} sees it. {name} keeps it.", key), "%1$@ sees it. %1$@ keeps it.");
	assert.equal(lowerApple("{name} sees it.", key), "%@ sees it.");
	assert.equal(lowerCpp("{name} sees it. {name} keeps it.", key), "{0} sees it. {0} keeps it.");
	assert.equal(lowerCpp("{name} sees it.", key), "{} sees it.");
});

test("a key of a five-tab screen is apple's by id, never one more English text of the shipped app", () => {
	for (const description of [
		"The compute balance page (T7 in DESIGN-UI.md): the charges.", "Account (A1): the row.", "Settings (S1, UI-87): a row.",
		"Support (ST15 to ST18): a title.", "The Burner tab, in the five-tab app.",
	]) assert.ok(isSidecarKey({ id: "k", description }), description);
	for (const description of ["A title (T-shirt).", "A price (USD).", "The Bot tab's beta page.", undefined]) {
		assert.equal(isSidecarKey({ id: "k", description }), false, description);
	}
	// loadStore refuses one without the table; its words must not reach Localizable either
	const localizable = JSON.parse(build(["apple"])["apple/app/network/Shared/Resources/Localizable.xcstrings"]).strings;
	const keys = loadStore().filter((k) => k.platforms.includes("apple") && isSidecarKey(k));
	assert.ok(keys.length > 0);
	const others = new Set(loadStore().filter((k) => k.platforms.includes("apple") && !isSidecarKey(k)).map((k) => k.source));
	assert.deepEqual(keys.filter((k) => k.source in localizable && !others.has(k.source)).map((k) => k.id), []);
});

test("tagging adds apple and the table and changes nothing else", () => {
	const text = 'description: "d"\nsource: "s"\nplatforms:\n  - android\n  - linux\nlocalizations:\n  en: "s"\n';
	const tagged = tagAppleSidecar("k", text);
	assert.equal(tagged, 'description: "d"\nsource: "s"\nplatforms:\n  - android\n  - linux\n  - apple\ntable: Sidecar\nlocalizations:\n  en: "s"\n');
	assert.equal(tagAppleSidecar("k", tagged), tagged);
	assert.throws(() => tagAppleSidecar("k", text.replace("linux", "apple")), /by its English/);
	assert.throws(() => tagAppleSidecar("k", tagged.replace("Sidecar", "Advanced")), /Advanced table/);
	assert.throws(() => tagAppleSidecar("k", 'source: "s"\n'), /no platforms/);
});
