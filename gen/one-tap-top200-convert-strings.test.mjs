import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore } from "./store.mjs";

// The texts of two screens every app has: claiming a Top 200 spot with one tap
// (top200_claim_*) and converting SN25α to TAO (bittensor_convert_*). The sdk
// picks the key and the arguments, so a key an app lacks is a blank screen.

const APPS = ["android", "apple", "windows", "linux"];
const flow = loadStore().filter((k) => /^(top200_claim|bittensor_convert)_/.test(k.id));
const forms = (v) => (typeof v === "string" ? [v] : Object.values(v));

test("every text is tagged for the four apps and written in every locale", () => {
	assert.ok(flow.length >= 105, `${flow.length} keys`);
	for (const k of flow) {
		assert.deepEqual([...k.platforms].sort(), [...APPS].sort(), k.id);
		assert.deepEqual(Object.keys(k.localizations).sort(), [...LOCALES].sort(), k.id);
	}
});

test("a translation keeps the English's arguments, product names and sample amount", () => {
	const words = ["URnetwork", "Bittensor", "TAO", "SN25α", "btcli", "1.5"];
	const args = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
	for (const k of flow) {
		const en = forms(k.localizations.en).at(-1);
		for (const [l, v] of Object.entries(k.localizations)) {
			for (const s of forms(v)) {
				assert.deepEqual(args(s), args(en), `${k.id}[${l}]: ${s}`);
				for (const w of words) assert.equal(s.includes(w), en.includes(w), `${k.id}[${l}] ${w}: ${s}`);
			}
		}
	}
});

test("no text names one platform's key store or device", () => {
	for (const k of flow)
		for (const [l, v] of Object.entries(k.localizations))
			for (const s of forms(v)) assert.doesNotMatch(s, /keychain|keystore|credential locker|secret service|iphone/i, `${k.id}[${l}]`);
});

test("the bound spot's line says in every locale that a binding ends after 12 epochs", () => {
	const line = loadStore().find((k) => k.id === "top200_bound_detail");
	assert.deepEqual(Object.keys(line.localizations).sort(), [...LOCALES].sort());
	for (const [l, v] of Object.entries(line.localizations)) assert.match(v, /12/, l);
});
