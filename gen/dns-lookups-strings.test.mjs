// The DNS screen's recent lookups list (sdk dns_lookup.go and
// dns_lookup_view_controller.go): the list's own words and the result and
// source keys DescribeDnsLookup returns beside the DNS presets' (whose keys
// dns-presets-strings.test.mjs pins). Every one is shown in the four apps, in
// every locale, and a lookup's words never claim more than the sdk does.
import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const APPS = ["android", "apple", "linux", "windows"];

const FEATURE = [
	"dns_lookups_title",
	"dns_lookups_empty",
	"dns_lookups_note",
	"dns_lookup_no_records",
	"dns_lookup_blocked",
	"dns_lookup_failed",
	"dns_lookup_truncated",
	"dns_lookup_cached",
	"dns_lookup_stale",
	"dns_lookup_source_failover",
	"dns_lookup_source_local",
	"dns_lookup_latency",
];

test("every recent lookups string is in the four apps and every locale", () => {
	for (const id of FEATURE) {
		const k = keys.get(id);
		assert.ok(k, `${id} is missing`);
		assert.deepEqual([...k.platforms].sort(), APPS, `${id} platforms`);
		for (const loc of LOCALES) assert.ok(k.localizations[loc], `${id}[${loc}] is missing`);
	}
});

test("the latency prints its milliseconds in every locale", () => {
	const k = keys.get("dns_lookup_latency");
	assert.deepEqual(k.placeholders, [{ name: "ms", type: "int" }]);
	for (const loc of LOCALES) assert.match(k.localizations[loc], /\{ms\}/, loc);
});

test("the privacy note says the list stays on the device", () => {
	assert.equal(keys.get("dns_lookups_note").localizations.en, "Kept only on this device for a few minutes. Never sent anywhere.");
});
