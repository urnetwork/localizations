// The Advanced table (keys with `table: Advanced`): a second apple string
// catalog, Advanced.xcstrings, for the Advanced editor's words whose English
// another of the app's strings already has with another meaning. A catalog
// keys a string by its English, one entry per table, so a slow provider's
// "Slow" (advanced_speed_slow) cannot share Localizable with the Dynamic
// Island's "Slow" (slow_internet_short), whose translations are the internet's
// (Russian "Медленно", slowly, where a provider is "Медленный"). The app looks
// it up with tableName: "Advanced"; Windows and Linux read the key as any
// other.
import assert from "node:assert/strict";
import test from "node:test";

import { build } from "./generate.mjs";
import { APPLE_CATALOG_TABLES, APPLE_TABLES, appleTable, isAppleTableOnly } from "./store.mjs";

test("the Advanced table is an apple string catalog, not apple's alone", () => {
	assert.ok(APPLE_TABLES.includes("Advanced"));
	assert.ok(APPLE_CATALOG_TABLES.includes("Advanced"));
	assert.equal(appleTable({ id: "k", table: "Advanced" }), "Advanced");
	assert.equal(isAppleTableOnly({ id: "k", table: "Advanced" }), false);
	assert.equal(isAppleTableOnly({ id: "k", table: "AppShortcuts" }), true);
	assert.equal(isAppleTableOnly({ id: "k" }), false);
});

test("a slow provider's Slow is in Advanced.xcstrings in every language, the Dynamic Island's in Localizable", () => {
	const files = build(["apple"]);
	const advanced = JSON.parse(files["apple/app/network/Shared/Resources/Advanced.xcstrings"]);
	const localizable = JSON.parse(files["apple/app/network/Shared/Resources/Localizable.xcstrings"]);
	assert.deepEqual(Object.keys(advanced.strings), ["Slow", "Waiting"]);
	assert.ok(Object.keys(advanced.strings.Slow.localizations).length >= 29);
	assert.equal(advanced.strings.Slow.localizations.ru.stringUnit.value, "Медленный");
	assert.equal(localizable.strings.Slow.localizations.ru.stringUnit.value, "Медленно");
});

// A speed check row waiting for its test reads as the speed check's
// (advanced_speed_waiting, German "Wartet"), not as the desktop menu's badge
// (network_menu_badge_waiting, "Ausstehend", pending), which keeps Localizable's
// "Waiting".
test("a speed check row's Waiting is in Advanced.xcstrings, the menu badge's in Localizable", () => {
	const files = build(["apple"]);
	const advanced = JSON.parse(files["apple/app/network/Shared/Resources/Advanced.xcstrings"]);
	const localizable = JSON.parse(files["apple/app/network/Shared/Resources/Localizable.xcstrings"]);
	assert.ok(Object.keys(advanced.strings.Waiting.localizations).length >= 29);
	assert.equal(advanced.strings.Waiting.localizations.de.stringUnit.value, "Wartet");
	assert.equal(localizable.strings.Waiting.localizations.de.stringUnit.value, "Ausstehend");
});

test("the Windows and Linux catalogs keep a key of the Advanced table", () => {
	const files = build(["windows", "linux"]);
	assert.ok(files["windows/app/src/App/Strings/en/Resources.resw"].includes('"advanced_speed_slow"'));
	assert.ok(Object.entries(files).some(([rel, text]) => rel.startsWith("linux/app/po/") && rel.endsWith(".po") && text.includes("advanced_speed_slow")));
});
