// A translation keeps its English source's links: the same number of well-formed
// [label](https://...) links, to the same addresses. The Arabic terms lines had
// a word and a space between each label and its address, so every app showed the
// brackets and the addresses as plain text (fixed 2026-12-22).
import assert from "node:assert/strict";
import test from "node:test";

import { loadStore } from "./store.mjs";

const links = (text) => [...text.matchAll(/\[[^\[\]]+\]\((https?:\/\/[^()\s]+)\)/g)].map((m) => m[1]).sort();

test("every translation keeps its source's links", () => {
	const broken = [];
	let checked = 0;
	for (const k of loadStore()) {
		const want = links(k.source);
		if (!want.length) continue;
		for (const [lang, value] of Object.entries(k.localizations || {})) {
			checked++;
			if (links(value).join(" ") !== want.join(" ")) broken.push(`${k.id} ${lang}`);
		}
	}
	assert.ok(checked > 0, "no key with links was checked");
	assert.deepEqual(broken, []);
});
