import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, SITE_LOCALES, loadStore } from "./store.mjs";

// The consent the product-updates tick records with an email address (sdk
// product_updates_email.go, owner 2026-11-30). The server keeps the text
// version with every consent, as evidence of what the person agreed to, so a
// version must keep meaning the same words. These are the words of each
// version, in English, per surface: the tick's label and the line under the
// email field. Changing any of them needs a new version (sdk
// ProductUpdatesConsentTextVersion) and a new entry here; the old entry stays.

const keys = new Map(loadStore().map((k) => [k.id, k]));

const VERSIONS = {
	product_updates_email_1: {
		// the apps' account Settings row
		apps: {
			tick: ["send_product_updates", "Send me product updates"],
			line: ["product_updates_email_consent", "We'll email product news and tips to this address once you confirm it from the link we send. Unsubscribe anytime."],
		},
		// ur.io's account panel
		site: {
			tick: ["site_product_updates_optin", "You can send me occasional product updates"],
			line: ["product_updates_email_consent", "We'll email product news and tips to this address once you confirm it from the link we send. Unsubscribe anytime."],
		},
	},
};

test("each consent text version keeps its English words", () => {
	for (const [version, surfaces] of Object.entries(VERSIONS)) {
		for (const [surface, parts] of Object.entries(surfaces)) {
			for (const [part, [id, english]] of Object.entries(parts)) {
				const k = keys.get(id);
				assert.ok(k, `${version} ${surface} ${part}: ${id} is missing`);
				assert.equal(k.localizations.en, english, `${version} ${surface} ${part}: ${id}`);
			}
		}
	}
});

test("the consent line ships to every app and the site, in every locale", () => {
	const k = keys.get("product_updates_email_consent");
	for (const platform of ["android", "apple", "windows", "linux", "site"]) {
		assert.ok(k.platforms.includes(platform), platform);
	}
	assert.deepEqual(Object.keys(k.localizations).sort(), [...LOCALES].sort());
	for (const id of ["send_product_updates"]) {
		assert.deepEqual(Object.keys(keys.get(id).localizations).sort(), [...LOCALES].sort(), id);
	}
	for (const locale of SITE_LOCALES) {
		assert.ok(keys.get("site_product_updates_optin").localizations[locale], `site_product_updates_optin[${locale}]`);
	}
});

test("the pending and confirmed lines name the address", () => {
	for (const id of ["product_updates_email_pending", "product_updates_email_confirmed"]) {
		const k = keys.get(id);
		assert.deepEqual(k.placeholders.map((p) => p.name), ["email"], id);
		for (const [locale, value] of Object.entries(k.localizations)) {
			assert.ok(value.includes("{email}"), `${id}[${locale}]`);
		}
	}
});
