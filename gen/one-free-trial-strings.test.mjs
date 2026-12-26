import assert from "node:assert/strict";
import test from "node:test";

import { appleConversions, loadStore } from "./store.mjs";

const byId = new Map(loadStore().map((k) => [k.id, k]));

// One free trial per card and per account: the owner approved these sentences on
// 2026-12-22, and those about paying at once (plan_skip_trial_pay_now,
// trial_start_with_card, and the first of trial_rule_note) on 2026-12-23, as they
// stand here. They say what is charged, so another wording
// needs a new approval.
const approved = {
	trial_used_title: "Free trial already used",
	trial_used_card_body: "This card already had a free trial, so we didn't start a new one. Nothing was charged. Do you want to subscribe now?",
	trial_used_account_body: "This account already had a free trial, so we didn't start a new one. Nothing was charged. Do you want to subscribe now?",
	plan_terms_first_year_billed_today: "{first_year_price} billed today for your first year, then {yearly_price}/year. Cancel anytime.",
	trial_question_not_now_notice: "Nothing was charged. You're on the free plan.",
	trial_needs_card_title: "Free trials need a card",
	trial_needs_card_body: "This isn't a card, so we didn't start a free trial. Nothing was charged. Do you want to subscribe now?",
	checkout_error_trial_used_card: "This card already had a free trial, so nothing was charged. Try again to subscribe without the free days.",
	checkout_error_trial_used_account: "This account already had a free trial, so nothing was charged. Try again to subscribe without the free days.",
	trial_rule_note: "The free trial needs a card. One free trial per account and per card.",
	trial_used_account_note: "This account already had its free trial.",
	plan_skip_trial_pay_now: "Skip the trial and pay now",
	trial_start_with_card: "Start the free trial with a card",
};

test("the free trial's sentences are the approved ones", () => {
	for (const [id, text] of Object.entries(approved)) {
		assert.equal(byId.get(id)?.localizations.en, text, id);
	}
	// the question's other buttons, and today's charge under plan_skip_trial_pay_now
	assert.equal(byId.get("plan_change_pay").localizations.en, "Pay {amount}");
	assert.equal(byId.get("crypto_invoice_pay_another_way").localizations.en, "Pay another way");
	assert.equal(byId.get("not_now").localizations.en, "Not now");
	assert.equal(byId.get("plan_terms_yearly_billed_today").localizations.en, "{yearly_price} billed today, then every year. Cancel anytime.");
});

// The Windows and Linux builds refuse a key tagged for them that they don't look
// up, so these two get their tag with the app version that shows the sentences.
test("the site and the phone apps have the free trial's sentences, and Swift finds them", () => {
	for (const id of Object.keys(approved)) {
		const key = byId.get(id);
		for (const platform of ["android", "apple", "site"]) {
			assert.ok(key.platforms.includes(platform), `${id} ${platform}`);
		}
		for (const platform of ["windows", "linux"]) {
			assert.ok(!key.platforms.includes(platform), `${id} ${platform}`);
		}
		assert.deepEqual(appleConversions(key), (key.placeholders ?? []).map(() => "@"), `${id}: ${key.source}`);
	}
});

test("the browser extension has the lines of its Pro step", () => {
	for (const id of ["plan_terms_first_year_billed_today", "trial_rule_note", "trial_used_account_note"]) {
		assert.ok(byId.get(id).platforms.includes("web"), id);
	}
});
