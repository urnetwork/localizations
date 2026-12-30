// A number that a setting drives (sidecar's PickerSettings and its like, the sdk's and the server's) stands in digits in
// every language. Written in words, as ar's "ثماني مهام", it stays behind when the setting changes, and no test of the
// setting's repository finds it (sidecar's TestE2eUserPick2Strings looks for the picker's digits).
// Run: node --test gen/setting-numbers.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

import { loadStore } from "./store.mjs";

const DRIVEN = [
	"agent_prefs_busy_help", "amp_retries", "burner_cleanup_capacity", "burner_cleanup_stats", "burner_indexer_unfunded",
	"burner_records_history", "burner_records_unsigned", "burner_rotate_address_line", "coming_compute_balance_line",
	"compute_by_agent_month", "compute_by_agent_week", "compute_reserve_needs", "compute_tier_reserve", "compute_tier_retention",
	"compute_window_month", "compute_window_week", "models_cache_share", "name_reason_x_unread", "overrun_calls_none",
	"overrun_total", "picker_explanation", "picker_rounds", "site_consent_command_device_text",
];

// Each of a text's plural forms, without its placeholders.
const formsOf = (value) => (typeof value === "string" ? [value] : Object.values(value)).map((form) => form.replace(/\{[^}]*\}/g, " "));

// A language may write 5,000 as "5.000" or "5 000", and fa its own digits.
const numbersIn = (form) => {
	const western = form.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15));
	return (western.replace(/(?<=\d)[.,\s\u00a0\u202f](?=\d{3}(?!\d))/g, "").match(/\d+/g) ?? []);
};

test("numbers are found in each way of writing them", () => {
	assert.deepEqual(numbersIn("5.000 / 5,000 / 5\u00a0000 / 5000"), ["5000", "5000", "5000", "5000"]);
	assert.deepEqual(numbersIn("8 مهام، ۳۰ روز، Opus 5.5"), ["8", "30", "5", "5"]);
	assert.deepEqual(numbersIn("ثماني مهام"), []);
});

test("a number that a setting drives is in digits in every language", () => {
	const keys = new Map(loadStore().map((k) => [k.id, k]));
	for (const id of DRIVEN) {
		const k = keys.get(id);
		assert.ok(k, `${id} is missing`);
		const numbers = [...new Set(formsOf(k.localizations.en).flatMap(numbersIn))];
		assert.notEqual(numbers.length, 0, `${id} has no number in English`);
		for (const [locale, value] of Object.entries(k.localizations)) {
			for (const form of formsOf(value)) {
				for (const number of numbers) assert.ok(numbersIn(form).includes(number), `${id}[${locale}] has no ${number}: ${form}`);
			}
		}
	}
});
