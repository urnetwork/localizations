import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore } from "./store.mjs";

// The Optimize line under "Connected to N providers": one line in a box that is
// always reserved, on screens down to 320 wide, so every text shown there is
// short in every language; and it says what was done, never what it is worth.

const keys = new Map(loadStore().map((k) => [k.id, k]));
const texts = (id) =>
	Object.entries(keys.get(id).localizations).flatMap(([loc, v]) =>
		(typeof v === "string" ? [v] : Object.values(v)).map((s) => [loc, s]));

const SHOWN = [
	"connect_optimize",
	"connect_optimizing",
	"connect_optimize_removed",
	"connect_optimize_none",
	"connect_optimize_failed",
];
const ALL = [...SHOWN, "connect_optimize_hint"];

test("every Optimize text is in every language, for every app that draws the line", () => {
	for (const id of ALL) {
		const key = keys.get(id);
		assert.ok(key, id);
		assert.deepEqual(Object.keys(key.localizations).sort(), [...LOCALES].sort(), id);
		for (const platform of ["android", "apple", "linux", "windows", "site"]) {
			assert.ok(key.platforms.includes(platform), `${id}: ${platform}`);
		}
	}
});

test("the texts of the line fit on it in every language", () => {
	const long = SHOWN.flatMap((id) =>
		texts(id)
			.map(([loc, s]) => [loc, s.replace("{count}", "12")])
			.filter(([, s]) => [...s].length > 42)
			.map(([loc, s]) => `${id}[${loc}]: ${[...s].length}: ${s}`));
	assert.deepEqual(long, []);
});

test("the running line is not the button's label, and says that it goes on", () => {
	const label = keys.get("connect_optimize").localizations;
	for (const [loc, s] of texts("connect_optimizing")) {
		assert.notEqual(s, label[loc], loc);
		assert.ok(s.endsWith("…"), `${loc}: ${s}`);
	}
});

test("no Optimize text promises speed", () => {
	for (const id of ALL) {
		for (const [loc, s] of texts(id).filter(([l]) => l === "en")) {
			assert.doesNotMatch(s, /fast|quick|boost|improv|better|speed/i, `${id}[${loc}]`);
		}
	}
});

// A bare "no providers to remove" reads as if none were connected. So the text
// says "slow", or, where that is too long for the line, that none was removed.
const SLOW = {
	ar: "بطي", cs: "pomal", de: "langsam", en: "slow", es: "lent", "es-419": "lent", "es-MX": "lent",
	fa: "کند", fr: "lent", he: "איטי", hi: "धीम", id: "lambat", it: "lent", ko: "느린", nl: "trage",
	pl: "woln", pt: "lent", "pt-BR": "lent", "pt-PT": "lent", sv: "långsam", th: "ช้า", tr: "yavaş",
	vi: "chậm", zh: "较慢", "zh-HK": "較慢",
};
const NONE_REMOVED = { el: "αφαιρέθηκε", ja: "外した", ru: "убран", sw: "aliyeondolewa", uk: "прибрано" };

test("the result without a removal does not read as if there were no providers", () => {
	const bare = texts("connect_optimize_none")
		.filter(([loc, s]) => !s.includes(SLOW[loc] ?? NONE_REMOVED[loc] ?? "?"))
		.map(([loc, s]) => `${loc}: ${s}`);
	assert.deepEqual(bare, []);
});
