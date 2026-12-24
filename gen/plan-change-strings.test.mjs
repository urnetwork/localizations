import assert from "node:assert/strict";
import test from "node:test";

import { appleConversions, loadStore } from "./store.mjs";

// The screen Change to yearly says its amounts and its date through
// placeholders. On Apple the source is the catalog's key, and Swift looks up
// "Pay \(amount)" as "Pay %@", so a source that names a placeholder is a key no
// lookup finds: the line would stay in English.
test("the lines of Change to yearly have the key Swift looks them up by", () => {
	const byId = new Map(loadStore().map((k) => [k.id, k]));
	for (const id of ["plan_change_to_pay_today", "plan_change_credit", "plan_change_year_ends", "plan_change_pay"]) {
		const key = byId.get(id);
		assert.ok(key.platforms.includes("apple"), id);
		assert.deepEqual(appleConversions(key), key.placeholders.map(() => "@"), `${id}: ${key.source}`);
		assert.doesNotMatch(key.source, /[{}]/, id);
	}
});
