import assert from "node:assert/strict";
import test from "node:test";

import { appleConversions, loadStore, requiredLocales } from "./store.mjs";

const byId = new Map(loadStore().map((k) => [k.id, k]));

// The server refused to start the free trial because it was started too often: the line
// on the plan screen, and the question that "Skip the trial and pay now" asks then. The
// owner approved these sentences on 2026-12-29 as they stand here. They say what is
// charged and what isn't, so another wording needs a new approval.
const approved = {
	trial_refused_try_after: "The free trial was started too many times in the last 24 hours. You can start it again after {time}. Nothing was charged, and you still have your free trial.",
	trial_refused_pay_title: "Pay {price} today, without the free trial?",
	trial_refused_wait: "Wait for the free trial",
	trial_refused_pay_now: "Pay {price} now",
};
// one approved text, in the two lines it is drawn in
const approvedBody = "You can start the free trial again after {time}. If you pay now, {price} is charged today, then every year.";
const bodyLines = ["trial_refused_pay_time", "trial_refused_pay_charge"];
const ids = [...Object.keys(approved), ...bodyLines];

test("the sentences about a refused trial are the approved ones", () => {
	for (const [id, text] of Object.entries(approved)) {
		assert.equal(byId.get(id)?.localizations.en, text, id);
	}
	assert.equal(bodyLines.map((id) => byId.get(id)?.localizations.en).join(" "), approvedBody);
	// the button that asks the question
	assert.equal(byId.get("plan_skip_trial_pay_now").localizations.en, "Skip the trial and pay now");
});

// The price is what the buyer agrees to, and the time what they wait for: no language
// may drop either.
test("every language names the price and the time", () => {
	for (const id of ids) {
		const key = byId.get(id);
		const names = (key.placeholders ?? []).map((p) => p.name);
		assert.equal(names.length, id === "trial_refused_wait" ? 0 : 1, id);
		for (const locale of requiredLocales(key)) {
			const text = key.localizations[locale];
			assert.deepEqual([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), names, `${id} ${locale}`);
		}
	}
});

// The Windows and Linux builds refuse a key tagged for them that they don't look up, so
// these get their tag with the app version that shows the question.
test("the site and the phone apps have the sentences, and Swift finds them", () => {
	for (const id of ids) {
		const key = byId.get(id);
		assert.deepEqual([...key.platforms].sort(), ["android", "apple", "site"], id);
		assert.deepEqual(appleConversions(key), (key.placeholders ?? []).map(() => "@"), `${id}: ${key.source}`);
	}
});
