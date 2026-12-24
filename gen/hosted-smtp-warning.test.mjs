import assert from "node:assert/strict";
import test from "node:test";

import { loadAllKeys } from "../index.js";
import { LOCALES } from "./store.mjs";

// The hosted proxy port 25 warning: the device lists of the four apps and the
// proxies list on ur.io. It states the port rule hosted proxies enforce, what
// happened, that it is a warning, what is kept, how to send email instead and
// what a repeat does, and never reads as if the network's traffic were watched
// (owner 2026-12-21). The server's email says the same
// (server controller/email_templates/hosted_proxy_smtp_warning.txt).

const all = loadAllKeys({ platform: null });

const TITLE = "Port 25 is blocked on hosted proxies";
const MESSAGE =
	"Hosted proxies block SMTP port 25, the port mail servers use to deliver to each other. " +
	"On {warn}, a hosted proxy on this network hit this block. " +
	"This is a warning: your network is not suspended. " +
	"The block checks only the port number, and we keep only the time of this warning. " +
	"To send email through a hosted proxy, use your email provider's submission port (587 or 465) or an email service. " +
	"Please make that change before {start}.";
const REPEAT =
	"If a hosted proxy on this network hits the block again between {start} and {end}, the network will be suspended. " +
	"From {end}, the next one gets a new warning instead.";

const APP_KEYS = {
	hosted_proxy_smtp_warning_title: { english: TITLE, placeholders: [] },
	hosted_proxy_smtp_warning_message: { english: MESSAGE, placeholders: ["warn", "start"] },
	hosted_proxy_smtp_warning_repeat: { english: REPEAT, placeholders: ["start", "end"] },
};
const SITE_KEYS = {
	site_hosted_smtp_warning_title: { english: TITLE, placeholders: [] },
	site_hosted_smtp_warning_message: { english: `${MESSAGE} ${REPEAT}`, placeholders: ["warn", "start", "end"] },
};
const SITE_LOCALES = ["ar", "de", "en", "es", "ru", "zh"];

// the first wording, which told the admin what a proxy "tried" to do
const GONE = ["tried to send email", "tries again", "isn't allowed", "find the app or tool"];

test("the warning states the port rule in English, in the apps and on ur.io", () => {
	for (const [id, { english }] of Object.entries({ ...APP_KEYS, ...SITE_KEYS })) {
		const key = all[id];
		assert.ok(key, `${id} is in the store`);
		assert.equal(key.localizations.en, english, id);
		for (const gone of GONE) {
			assert.ok(!key.localizations.en.toLowerCase().includes(gone), `${id} no longer says "${gone}"`);
			assert.ok(!key.source.toLowerCase().includes(gone), `${id}'s source no longer says "${gone}"`);
		}
	}
	// apple's key is the swift literal: each interpolation is a %@
	assert.equal(all.hosted_proxy_smtp_warning_message.source, MESSAGE.replace("{warn}", "%@").replace("{start}", "%@"));
	assert.equal(all.hosted_proxy_smtp_warning_repeat.source, REPEAT.replaceAll(/\{(start|end)\}/g, "%@"));
});

test("every app and ur.io look the warning up", () => {
	for (const id of Object.keys(APP_KEYS)) {
		for (const platform of ["android", "apple", "windows", "linux"]) {
			assert.ok((all[id].platforms || []).includes(platform), `${id} is tagged ${platform}`);
		}
	}
	for (const id of Object.keys(SITE_KEYS)) {
		assert.ok((all[id].platforms || []).includes("site"), `${id} is tagged site`);
	}
});

test("every locale says the whole warning, with its times and ports", () => {
	const cases = [
		...Object.entries(APP_KEYS).map(([id, spec]) => [id, spec, LOCALES]),
		...Object.entries(SITE_KEYS).map(([id, spec]) => [id, spec, SITE_LOCALES]),
	];
	for (const [id, { placeholders }, locales] of cases) {
		for (const locale of locales) {
			const value = all[id].localizations[locale];
			assert.equal(typeof value, "string", `${id} has ${locale}`);
			if (!id.endsWith("_repeat")) {
				assert.ok(value.includes("25"), `${id} ${locale} names port 25`);
			}
			for (const name of placeholders) {
				assert.ok(value.includes(`{${name}}`), `${id} ${locale} keeps {${name}}`);
			}
			if (id.endsWith("_message")) {
				assert.ok(value.includes("587") && value.includes("465"), `${id} ${locale} names 587 and 465`);
			}
		}
	}
});
