import assert from "node:assert/strict";
import test from "node:test";

import { loadAllKeys } from "../index.js";

// A harness that runs URnetwork's MCP server is a connected harness in
// everything a person reads (sidecar DESIGN-MCP.md §51.13; CO-153, D-AG-19;
// AGENT-21 step 1). The design's own name for it, "attached session", is never
// user-facing text. The term joins the store with the first screen that names
// such a harness, tagged for the platforms that show it.
function englishTexts(key) {
	const out = [["source", key.source], ["en", key.localizations?.en]];
	for (const [form, value] of Object.entries(key.plurals?.forms?.en || {})) out.push([`en.${form}`, value]);
	return out.filter(([, value]) => typeof value === "string");
}

test("no string says attached session", () => {
	const hits = [];
	for (const [id, key] of Object.entries(loadAllKeys({ platform: null }))) {
		for (const [where, value] of englishTexts(key)) {
			if (/\battached\s+sessions?\b/i.test(value)) hits.push(`${id} ${where}: ${value}`);
		}
	}
	assert.deepEqual(hits, []);
});
