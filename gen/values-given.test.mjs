// A text may take no value that its key doesn't give. storage_enclave_provider says {provider} twice, and Windows and Linux got "{}" twice for
// one value: std::vformat throws on that, and a printf format reads a value that nobody passed. Here every word is read as each platform gets it.
import assert from "node:assert/strict";
import test from "node:test";

import { isDead, loadStore, lowerAndroid, lowerApple, lowerCpp } from "./store.mjs";

/** What is wrong with the places of a format, for `given` values. `places`: an index for a place that names its value, null for "the next one". */
function wrong(places, given) {
	const next = places.filter((p) => p === null).length;
	const named = places.filter((p) => p !== null);
	if (next && named.length) return "names some values and counts others";
	if (next > given) return `takes ${next} values, is given ${given}`;
	const over = named.find((p) => p < 0 || p >= given);
	return over === undefined ? null : `asks for value ${over + 1} of ${given}`;
}

/** std::format's places; a brace that is none of them throws too. */
function cppPlaces(text) {
	const places = [];
	const rest = text.replace(/\{\{|\}\}/g, "").replace(/\{(\d*)\}/g, (_, n) => {
		places.push(n === "" ? null : Number(n));
		return "";
	});
	return { places, stray: /[{}]/.test(rest) };
}

/** printf's places; a percent sign that is neither one nor "%%" is a fault. */
function printfPlaces(text) {
	const places = [];
	const rest = text.replace(/%%/g, "").replace(/%(?:(\d+)\$)?(?:\.\d+)?(?:@|lld|ld|lf|[sdf])/g, (_, n) => {
		places.push(n === undefined ? null : Number(n) - 1);
		return "";
	});
	return { places, stray: rest.includes("%") };
}

const DIALECTS = [
	["windows", lowerCpp, cppPlaces],
	["linux", lowerCpp, cppPlaces],
	["android", lowerAndroid, printfPlaces],
	["apple", lowerApple, printfPlaces],
];

/** The desktop catalogs hold every live word, marked or not. */
const written = (k, platform) => platform === "windows" || platform === "linux" || k.platforms.includes(platform);

/** Every fault of a key's texts, as each platform gets them. A key that gives no value is never formatted. */
function faults(k) {
	const given = k.placeholders.length;
	if (!given) return [];
	const out = [];
	for (const [platform, lower, read] of DIALECTS) {
		if (!written(k, platform)) continue;
		for (const [locale, value] of Object.entries(k.localizations)) {
			for (const text of typeof value === "string" ? [value] : Object.values(value)) {
				const { places, stray } = read(lower(text, k));
				const fault = stray ? "has a sign that the formatter can't read" : wrong(places, given);
				if (fault) out.push(`${k.id} (${platform}, ${locale}) ${fault}`);
			}
		}
	}
	return out;
}

test("no word takes a value that its key doesn't give, on any platform, in any language", () => {
	const found = loadStore().filter((k) => !isDead(k)).flatMap(faults);
	assert.deepEqual(found, []);
});

test("the check finds a value that nobody gives", () => {
	assert.equal(wrong(cppPlaces("{} sees it. {} keeps it.").places, 1), "takes 2 values, is given 1");
	assert.equal(wrong(cppPlaces("{0} sees it. {0} keeps it.").places, 1), null);
	assert.equal(wrong(cppPlaces("{0} and {}").places, 2), "names some values and counts others");
	assert.equal(wrong(cppPlaces("{0} of {1}").places, 1), "asks for value 2 of 1");
	assert.equal(cppPlaces("{name} sees it.").stray, true);
	assert.equal(wrong(printfPlaces("%@ sees it. %@ keeps it.").places, 1), "takes 2 values, is given 1");
	assert.equal(wrong(printfPlaces("%1$@ sees it. %1$@ keeps it, 100%%.").places, 1), null);
	assert.equal(printfPlaces("100% of %1$d").stray, true);
});
