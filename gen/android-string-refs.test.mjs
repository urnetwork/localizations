// Every string the Android app's code asks for is one the store generates.
//
// The release build regenerates android's res/values*/strings.xml from the
// store on every run (build/all/run.sh, `npm run gen`), so a string added to
// those files by hand and not to keys/ is dropped by the next build, and the
// code's R.string reference no longer compiles. On 2026-12-17 android main
// carried system_stop_notice ("VPN stopped by Android", 22 locales) that way,
// with no key in the store: the nightly's Android compile would have failed.
// The apple app draws the same notice in its own words, as its own keys.
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

import { build } from "./generate.mjs";
import { ROOT, LOCALES, loadStore, requiredLocales } from "./store.mjs";

const ANDROID_SRC = path.join(ROOT, "android/app/app/src");
// the generated catalogs: main's res/values*/strings.xml
const GENERATED = /^main\/res\/values[^/]*\/strings\.xml$/;

function walk(dir, visit, rel = "") {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const file = path.join(dir, entry.name);
		const name = rel ? `${rel}/${entry.name}` : entry.name;
		if (entry.isDirectory()) walk(file, visit, name);
		else if (entry.isFile()) visit(file, name);
	}
}

// R.string.x and R.plurals.x in the app's source sets, its test sets left out
// (their sources quote retired ids in strings, to assert they are gone)
function androidReferences() {
	const refs = new Set();
	for (const set of fs.readdirSync(ANDROID_SRC)) {
		if (/test/i.test(set)) continue;
		walk(path.join(ANDROID_SRC, set), (file) => {
			if (!/\.(kt|java)$/.test(file)) return;
			for (const m of fs.readFileSync(file, "utf8").matchAll(/R\.(string|plurals)\.([A-Za-z0-9_]+)/g))
				refs.add(`${m[1]} ${m[2]}`);
		});
	}
	return refs;
}

// the string resources the app keeps outside the generated catalogs (google.xml,
// google_billing.xml, a flavor's own values)
function androidHandKeptResources() {
	const names = new Set();
	walk(ANDROID_SRC, (file, rel) => {
		if (!/\/res\/values[^/]*\/[^/]+\.xml$/.test(rel) || GENERATED.test(rel) || /test/i.test(rel.split("/")[0])) return;
		for (const m of fs.readFileSync(file, "utf8").matchAll(/<(string|plurals)\s+name="([A-Za-z0-9_]+)"/g))
			names.add(`${m[1]} ${m[2]}`);
	});
	return names;
}

test("every R.string and R.plurals the android app uses is generated from the store or kept outside the generated catalogs", () => {
	const base = build(["android"])["android/app/app/src/main/res/values/strings.xml"];
	const generated = new Set([...base.matchAll(/<(string|plurals) name="([A-Za-z0-9_]+)"/g)].map((m) => `${m[1]} ${m[2]}`));
	const kept = androidHandKeptResources();
	const missing = [...androidReferences()].filter((ref) => !generated.has(ref) && !kept.has(ref)).sort();
	assert.deepEqual(missing, [], "add each to keys/ (tagged android), then `npm run gen`; never hand-edit the generated strings.xml");
});

// The desktop apps show apple's two keys after an administrator stops the URnetwork
// service (owner 2026-12-18, "Yes, admin stop lifts it"): windows and linux use them
// as they are.
test("the system stop notice is android's key in every locale, and apple's two keys, which the desktop apps share", () => {
	const keys = new Map(loadStore().map((k) => [k.id, k]));
	const android = keys.get("system_stop_notice");
	assert.ok(android, "system_stop_notice");
	assert.deepEqual(android.platforms, ["android"]);
	assert.equal(android.localizations.en, "VPN stopped by Android");
	for (const [id, source] of [
		["system_stop_notice_outside_app", "VPN turned off outside the app"],
		["system_stop_notice_outside_app_accessibility", "VPN turned off outside the app. Connect to turn it back on."],
	]) {
		const k = keys.get(id);
		assert.ok(k, id);
		assert.deepEqual(k.platforms, ["apple", "linux", "windows"]);
		// the xcstrings key is the swift literal: Text("…") in SystemStopNotice
		assert.equal(k.source, source);
		assert.equal(k.localizations.en, source);
	}
	for (const id of ["system_stop_notice", "system_stop_notice_outside_app", "system_stop_notice_outside_app_accessibility"]) {
		const k = keys.get(id);
		assert.deepEqual(requiredLocales(k), LOCALES);
		assert.deepEqual(Object.keys(k.localizations).sort(), [...LOCALES].sort(), id);
	}
	const catalog = JSON.parse(build(["apple"])["apple/app/network/Shared/Resources/Localizable.xcstrings"]).strings;
	for (const source of ["VPN turned off outside the app", "VPN turned off outside the app. Connect to turn it back on."])
		assert.ok(catalog[source], source);
});
