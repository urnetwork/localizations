// The connect drawer's Always use extenders switch (sdk EXTENDER-ALWAYS.md,
// owner 2026-12-04): its label, the help line under it and the line shown
// while no extender is reachable. Every one is shown in the four apps, in
// every locale, and the English is the interface's own.
import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const APPS = ["android", "apple", "linux", "windows"];

const ENGLISH = {
	always_use_extenders: "Always use extenders",
	always_use_extenders_help: "Connect only through extenders, never directly.",
	no_extender_reachable: "No extender reachable",
};

test("every always use extenders string is in the four apps and every locale", () => {
	for (const id of Object.keys(ENGLISH)) {
		const k = keys.get(id);
		assert.ok(k, `${id} is missing`);
		assert.deepEqual([...k.platforms].sort(), APPS, `${id} platforms`);
		for (const loc of LOCALES) assert.ok(k.localizations[loc], `${id}[${loc}] is missing`);
	}
});

test("the English is the interface's, and apple keys it by that source", () => {
	for (const [id, english] of Object.entries(ENGLISH)) {
		const k = keys.get(id);
		assert.equal(k.source, english, `${id} source`);
		assert.equal(k.localizations.en, english, `${id} en`);
	}
});

test("no translation takes an argument", () => {
	for (const id of Object.keys(ENGLISH)) {
		const k = keys.get(id);
		assert.deepEqual(k.placeholders, [], `${id} placeholders`);
		for (const loc of LOCALES) assert.doesNotMatch(k.localizations[loc], /[{}%]/, `${id}[${loc}]`);
	}
});
