import assert from "node:assert/strict";
import test from "node:test";

import { loadStore } from "./store.mjs";

// The identity key panel names its key plainly (owner, 2026-12-09: "Rename to
// "Identity key" now"). The panel shows a fingerprint of this device's identity
// key, a classical key, but its title read "Post Quantum Provider Identity" in
// every locale, so every app called the classical key post-quantum.

const keys = new Map(loadStore().map((k) => [k.id, k]));

// the panel's strings: its title, explanation, copy toast, provider list title
// and peer count
const IDENTITY_KEY_PANEL = [
	"post_quantum_identity",
	"post_quantum_identity_explanation",
	"identity_key_hash_copied",
	"provider_identities",
	"peer_count_one",
	"peer_count_other",
];

// "quantum" in the store's languages, as the post-quantum strings spell it
const QUANTUM = /quant|kvant|kwant|kuant|cuánt|quânt|κβαντ|квант|كموم|کوانتوم|קוונט|क्वांटम|量子|양자|ควอนตัม|lượng tử/iu;

const texts = (value) => (typeof value === "string" ? [value] : Object.values(value));

test("the identity key panel's title is Identity key", () => {
	const title = keys.get("post_quantum_identity");
	assert.ok(title, "post_quantum_identity is not in the store");
	assert.equal(title.source, "Identity key");
	assert.equal(title.localizations.en, "Identity key");
});

test("no string of the identity key panel calls the key post-quantum, in any locale", () => {
	const wrong = [];
	for (const id of IDENTITY_KEY_PANEL) {
		const k = keys.get(id);
		if (!k) {
			wrong.push(`${id}: not in the store`);
			continue;
		}
		for (const [loc, value] of Object.entries(k.localizations)) {
			for (const text of texts(value)) {
				if (QUANTUM.test(text)) wrong.push(`${id} [${loc}]: ${text}`);
			}
		}
	}
	assert.deepEqual(wrong, []);
});

test("the quantum pattern finds the post-quantum label in every locale", () => {
	// the switch's label says post-quantum in every language, so a pattern that
	// misses one would let that language's title say it unseen
	const missed = Object.entries(keys.get("post_quantum_encryption").localizations)
		.filter(([, text]) => !QUANTUM.test(text))
		.map(([loc, text]) => `${loc}: ${text}`);
	assert.deepEqual(missed, []);
});
