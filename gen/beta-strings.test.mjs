// The Burner and Bot beta's strings (mmm/SIDECAR-BETA.md section 5, the beta
// handoff's section 4.4): the request card, the waitlist with its place in
// line, the pause, the member's links, the /products note and ur.io/app's beta
// mode.
//
// The owner set some of the English on 2026-12-16: the card's title and its
// button, the channel line (SB-4, word for word) and the place-in-line lines
// (SB-3). Every other public string is approved in English before anyone
// translates it (G13 in mmm/GROWTH-GUARDRAILS.md). The owner approved the rest
// as written on 2026-12-26, so each now carries every locale it needs. One
// written later is a draft until it is approved: English alone, its
// description opening with DRAFT_MARK.
import assert from "node:assert/strict";
import test from "node:test";

import { DRAFT_MARK, LOCALES, isDraft, loadStore, requiredLocales } from "./store.mjs";

const keys = loadStore();
const byId = new Map(keys.map((k) => [k.id, k]));
const beta = keys.filter((k) => k.id.startsWith("beta_"));

// every text of a localization: a plain string, or each plural form
const texts = (v) => (v == null ? [] : typeof v === "string" ? [v] : Object.values(v));
const english = (k) => texts(k.localizations.en);

const SB4 = "Beta builds come through TestFlight on iPhone, iPad and Mac, and Google Play testing on Android, and the web.";

// the owner-set lines, with their English as set
const SET = {
	beta_join_title: "Join the beta",
	beta_request: "Request beta",
	beta_channel_line: SB4,
	beta_place_position_label: "Your place in line",
	beta_place_waiting_label: "On the waitlist",
	beta_place_bar_front: "Front of the line",
	beta_place_bar_newest: "Newest request",
	beta_place_note:
		"Your place moves up as people ahead of you get in. Each day a few people are picked at random, so you could get in sooner.",
};

test("the channel line is the owner's, word for word (SB-4)", () => {
	const k = byId.get("beta_channel_line");
	assert.ok(k, "beta_channel_line is in the store");
	assert.equal(k.localizations.en, SB4);
	assert.equal(k.source, SB4);
	// the line names the channels and never a link: the TestFlight and Play
	// links reach admitted accounts only, through the API
	assert.doesNotMatch(SB4, /https?:|testflight\.apple\.com|play\.google\.com/);
});

test("the owner's set lines read as set", () => {
	for (const [id, en] of Object.entries(SET)) {
		const k = byId.get(id);
		assert.ok(k, `${id} is in the store`);
		assert.equal(k.localizations.en, en, id);
		assert.ok(!isDraft(k), `${id} is owner-set, not a draft`);
	}
});

test("the set lines are translated into every store locale", () => {
	for (const id of Object.keys(SET)) {
		const k = byId.get(id);
		assert.deepEqual(requiredLocales(k), LOCALES, id);
		assert.deepEqual(Object.keys(k.localizations).sort(), [...LOCALES].sort(), id);
	}
});

test("every approved beta line carries each locale it needs", () => {
	const approved = beta.filter((k) => !isDraft(k));
	assert.ok(approved.length >= 62, `${approved.length} approved`);
	for (const k of approved)
		assert.deepEqual(Object.keys(k.localizations).sort(), [...requiredLocales(k)].sort(), k.id);
});

test("no draft key carries a translation", () => {
	// a translation of English the owner has not approved would ship words
	// nobody approved (G13); the whole store, not only the beta's keys
	const translated = keys
		.filter(isDraft)
		.filter((k) => Object.keys(k.localizations).join() !== "en")
		.map((k) => `${k.id}: ${Object.keys(k.localizations).filter((l) => l !== "en").join(" ")}`);
	assert.deepEqual(translated, []);
	for (const k of beta.filter(isDraft)) assert.ok(k.description.startsWith(`${DRAFT_MARK}. `), k.id);
});

test("a draft needs only English, and stays live for its platforms", () => {
	for (const k of beta.filter(isDraft)) {
		assert.deepEqual(requiredLocales(k), ["en"], k.id);
		assert.ok(k.platforms.length > 0 && k.deprecated.length === 0, `${k.id} is tagged and live`);
		assert.ok(k.translatable, `${k.id} is translatable once approved`);
	}
});

test("runtime values are placeholders, never typed into the copy", () => {
	const want = {
		beta_how_people_get_in: ["count"],
		beta_waiting_account: ["network_name"],
		beta_waiting_asked_on: ["date"],
		beta_in_body: ["network_name"],
		beta_paused: ["reason"],
		beta_products_waiting: ["position", "waiting"],
		beta_app_burner_waiting: ["position", "waiting"],
		beta_app_bot_waiting: ["position", "waiting"],
	};
	for (const k of beta) {
		const names = k.placeholders.map((p) => p.name);
		assert.deepEqual(names, want[k.id] ?? [], k.id);
		for (const s of english(k)) for (const n of names) assert.ok(s.includes(`{${n}}`), `${k.id} shows {${n}}`);
	}
	// the daily count picks its words by number in other languages
	assert.equal(byId.get("beta_how_people_get_in").plurals?.select, "count");
	// no figure is typed in: the honesty line's audit facts are the only digits
	const digits = beta.filter((k) => k.id !== "beta_honesty_line" && english(k).some((s) => /\d/.test(s)));
	assert.deepEqual(digits.map((k) => k.id), []);
});

test("the pause names one of the three approved reasons, never free text", () => {
	const reasons = beta.filter((k) => k.id.startsWith("beta_pause_reason_")).map((k) => k.id).sort();
	assert.deepEqual(reasons, ["beta_pause_reason_capacity", "beta_pause_reason_fixing", "beta_pause_reason_review"]);
	for (const id of reasons) {
		const k = byId.get(id);
		assert.deepEqual(k.platforms, byId.get("beta_paused").platforms, `${id} is wherever the paused line is`);
		assert.match(k.localizations.en, /^while /, `${id} completes the paused line`);
	}
});

test("the beta's copy keeps the owner's copy rules", () => {
	const rules = [
		[/\bexclusive\b|\blimited (spots?|places?|seats?)\b|\bjoin thousands\b/i, "no exclusivity or crowd claims"],
		[/\bcount ?down\b|\bhurry\b|\blast chance\b|\bending soon\b|\bonly \d+ left\b/i, "no countdowns or fake urgency"],
		[/\b(best|fastest|safest|most secure|most private|ultimate|unbeatable|world['’]s)\b/i, "no superlatives"],
		[/\d+\+?\s+(countries|cities|regions)\b/i, "no fixed country or city counts"],
		[/\bsidecar\b/i, "\"sidecar\" stays an internal name (Q2)"],
		[/testflight\.apple\.com\/join|play\.google\.com\/apps\/testing/i, "no beta link in the store, which is public"],
		[/\b(we noticed|we saw|we know)\b/i, "nothing implies tracking"],
	];
	const broken = [];
	for (const k of beta)
		for (const s of english(k)) for (const [re, rule] of rules) if (re.test(s)) broken.push(`${k.id}: ${rule}`);
	assert.deepEqual(broken, []);
	// Cure53 is named only by what its audit covered
	for (const k of beta.filter((k) => english(k).some((s) => /Cure53/.test(s))))
		for (const s of english(k)) assert.match(s, /Cure53’s [A-Z][a-z]+ \d{4} audit covered /, k.id);
});

test("the store never carries a beta link, in any language", () => {
	const linked = keys.filter((k) =>
		Object.values(k.localizations).some((v) => texts(v).some((s) => /testflight\.apple\.com\/join/i.test(s))),
	);
	assert.deepEqual(linked.map((k) => k.id), []);
});

test("an apple source is the Swift literal: %@ for each string placeholder, %lld for the count", () => {
	for (const k of beta.filter((k) => k.platforms.includes("apple"))) {
		const strings = k.placeholders.filter((p) => p.type === "string").length;
		const ints = k.placeholders.filter((p) => p.type === "int").length;
		assert.equal((k.source.match(/%@/g) || []).length, strings, k.id);
		assert.equal((k.source.match(/%lld/g) || []).length, ints, k.id);
		assert.doesNotMatch(k.source, /\{\w+\}/, `${k.id}: no ICU placeholder in an apple source`);
		// the source is the English with the conversions in place of the names
		let en = english(k)[english(k).length - 1];
		for (const p of k.placeholders) en = en.replace(`{${p.name}}`, p.type === "int" ? "%lld" : "%@");
		assert.equal(k.source, en, k.id);
	}
});
