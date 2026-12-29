// The Post Quantum Encryption switch is the last row of the Advanced editor,
// which the connect drawer's Advanced row opens. A line that says where it is
// names the switch, the row and the screen in the apps' own words, in every
// language, and the chip on the row while the switch is off is a plain state:
// the pill's word and "off", never the notice's action.
import assert from "node:assert/strict";
import test from "node:test";

import { isDead, isTaggedFor, loadStore } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const text = (id, loc) => keys.get(id)?.localizations[loc];
const LOCS = Object.keys(keys.get("post_quantum_encryption").localizations);

test("the English words are the approved ones", () => {
	assert.equal(text("advanced_chip_post_quantum_off", "en"), "Post-quantum off");
	assert.equal(
		text("reengage_reminder_post_quantum", "en"),
		"Post Quantum Encryption is on by default. Find it under Advanced in the connection options on the Connect screen.",
	);
	assert.equal(
		text("email_re_highlight_post_quantum", "en"),
		"Post Quantum Encryption is on by default in the app. It seals your session between your device and the provider.",
	);
	assert.equal(
		text("email_re_n1trust_seal", "en"),
		"With Post Quantum Encryption on (under Advanced in the connection options on the Connect screen), your session is sealed between your device and the provider, so our servers relay it without reading it.",
	);
});

test("a line that says where the switch is names it, the Advanced row and the Connect screen", () => {
	const wrong = [];
	for (const id of ["reengage_reminder_post_quantum", "email_re_n1trust_seal"]) {
		for (const loc of LOCS) {
			for (const label of ["post_quantum_encryption", "advanced", "connect"]) {
				if (!text(id, loc)?.includes(text(label, loc))) {
					wrong.push(`${id}[${loc}] does not name ${label} ${JSON.stringify(text(label, loc))}: ${text(id, loc)}`);
				}
			}
		}
	}
	assert.deepEqual(wrong, []);
});

test("the item of what changed names the switch in every locale", () => {
	for (const loc of LOCS) {
		const line = text("email_re_highlight_post_quantum", loc);
		assert.ok(line?.includes(text("post_quantum_encryption", loc)), `${loc}: ${line}`);
	}
});

test("the chip is the pill's word and a state, in every locale of the four apps", () => {
	const chip = keys.get("advanced_chip_post_quantum_off");
	for (const platform of ["android", "apple", "windows", "linux"]) {
		assert.ok(isTaggedFor(chip, platform), `the chip is ${platform}'s`);
	}
	for (const loc of LOCS) {
		const words = text("advanced_chip_post_quantum_off", loc);
		assert.ok(words?.startsWith(text("connect_pill_post_quantum", loc)), `${loc}: ${words}`);
		assert.notEqual(words, text("post_quantum_no_exits_turn_off", loc), `${loc} is the notice's action`);
	}
});

test("the note of a fallback is retired", () => {
	assert.ok(isDead(keys.get("post_quantum_encryption_fallback_note")));
});
