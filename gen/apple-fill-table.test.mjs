// The Fill table (keys with `table: Fill`): the words of Apple's AutoFill
// extension, Fill.xcstrings beside its sources and nowhere else, since the
// extension has too little memory for the app's tables.
import assert from "node:assert/strict";
import test from "node:test";

import { build } from "./generate.mjs";
import { appleTable, isAppleKeyedById, loadStore, lowerApple } from "./store.mjs";

const CATALOG = "apple/app/fill/Fill.xcstrings";
const built = build(["apple"]);

test("the extension's catalog holds its words by id, each with its English", () => {
	const catalog = JSON.parse(built[CATALOG]);
	const keys = loadStore().filter((k) => k.platforms.includes("apple") && appleTable(k) === "Fill");
	assert.ok(keys.length > 0);
	assert.deepEqual(new Set(Object.keys(catalog.strings)), new Set(keys.map((k) => k.id)));
	for (const k of keys) {
		assert.equal(isAppleKeyedById(k), true, k.id);
		assert.equal(catalog.strings[k.id].localizations.en.stringUnit.value, lowerApple(k.localizations.en, k), k.id);
	}
});

test("the app's own catalogs stay where the app is, without them", () => {
	const others = Object.keys(built).filter((path) => path.endsWith(".xcstrings") && path !== CATALOG).sort();
	assert.deepEqual(others.map((path) => path.split("/").pop()), ["Advanced.xcstrings", "Localizable.xcstrings", "Sidecar.xcstrings"]);
	for (const path of others) {
		assert.ok(path.startsWith("apple/app/network/Shared/Resources/"), path);
		assert.deepEqual(Object.keys(JSON.parse(built[path]).strings).filter((id) => id in JSON.parse(built[CATALOG]).strings), [], path);
	}
	assert.ok(built[CATALOG].length < 1024 * 1024, "the extension reads this whole");
});
