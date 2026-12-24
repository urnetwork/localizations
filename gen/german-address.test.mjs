// The apps speak German to the person with "du". The words of the new screens
// came from several hands, and 38 of them said "Sie" beside 1,100 that say
// "du". Only what can be nothing else counts here: "Sie", "Ihnen" or "Ihr"
// with its capital inside a sentence, and a text that begins with "Ihr" where
// the English one begins with "Your". Any other "Ihr" that begins a sentence
// may mean "its" or "their", so it isn't read. This fails before that change.
import assert from "node:assert/strict";
import test from "node:test";

import { loadStore } from "./store.mjs";

const INSIDE = /(?<=[\p{Ll}\d,;})]\s)(Sie|Ihnen|Ihr(e|en|er|em|es)?)(?!\p{L})/u;
const FIRST = /^Ihr(e|en|er|em|es)?(?!\p{L})/u;

// shipped before the new screens, and left as they are until the owner decides
const SHIPPED = ["referral_panel_detail", "referral_panel_heading", "referral_panel_none", "your_referral_code"];

const texts = (v) => (v == null ? [] : typeof v === "string" ? [v] : Object.values(v));
const formal = (source, german) => INSIDE.test(german) || (/^Your\b/.test(source) && FIRST.test(german));

test("German speaks to the person with du", () => {
	const found = loadStore().filter((k) => texts(k.localizations.de).some((t) => formal(k.source, t))).map((k) => k.id);
	assert.deepEqual(found.sort(), SHIPPED, "say du, as the other texts do");
});

test("only what can be nothing but the formal address is refused", () => {
	for (const [source, german] of [
		["Open {address} and enter this code:", "Öffnen Sie {address} und geben Sie diesen Code ein:"],
		["{name}, your enclave", "{name}, Ihre Enklave"],
		["Your plans couldn’t be read.", "Ihre Abos konnten nicht gelesen werden."],
	]) assert.ok(formal(source, german), german);
	for (const [source, german] of [
		["It wasn’t sent.", "Sie wurde nicht gesendet. Ihr Text wird entfernt."],
		["Its enclaves run in Ohio.", "Ihre Enklaven laufen in Ohio."],
		["Your friend gets it too.", "Dein Freund bekommt es auch."],
	]) assert.ok(!formal(source, german), german);
});
