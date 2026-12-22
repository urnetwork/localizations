import assert from "node:assert/strict";
import test from "node:test";

import { loadAllKeys } from "../index.js";
import { LOCALES } from "./store.mjs";

// The words about hosted proxies and the browser extension once both are part of
// Pro. The server says when: before that, and with an older server, every
// surface keeps the strings it has (pro_benefits_tooltip, pro_features_*,
// use_on_tv_console_router_note), so those stay in the store. A date is always a
// placeholder: the server sends it, and no string names one.

const all = loadAllKeys({ platform: null });

const APPS = ["android", "apple", "windows", "linux"];
const SITE_LOCALES = ["ar", "de", "en", "es", "ru", "zh"];

const KEYS = {
	hosted_proxies: { en: "Hosted proxies", platforms: [...APPS, "site"] },
	hosted_proxies_pro_required: { en: "Hosted proxies are part of Pro.", platforms: [...APPS, "site"], kept: ["Pro"] },
	hosted_proxies_grace: {
		en: "Hosted proxies are moving to Pro. Yours works until {date}.",
		source: "Hosted proxies are moving to Pro. Yours works until %@.",
		platforms: [...APPS, "site"],
		kept: ["Pro", "{date}"],
	},
	pro_features_stopped_grace_message: {
		en: "SOCKS, WireGuard and OpenVPN are part of Pro, so they no longer work on your proxies. HTTP and HTTPS are moving to Pro too: they work until {date}. Upgrade to keep using all of them.",
		source:
			"SOCKS, WireGuard and OpenVPN are part of Pro, so they no longer work on your proxies. HTTP and HTTPS are moving to Pro too: they work until %@. Upgrade to keep using all of them.",
		platforms: [...APPS, "site"],
		kept: ["SOCKS", "WireGuard", "OpenVPN", "HTTP", "HTTPS", "Pro", "{date}"],
	},
	opens_ur_io_in_browser: { en: "Opens ur.io in your browser.", platforms: APPS, kept: ["ur.io"] },
	pro_benefits_with_extension: {
		en: "UR Pro adds 10 TiB a month, the quality tier of providers, the browser extension, and hosted proxies: HTTPS, SOCKS, WireGuard and OpenVPN.",
		platforms: [...APPS, "site"],
		kept: ["UR Pro", "10 TiB", "HTTPS", "SOCKS", "WireGuard", "OpenVPN"],
	},
	embed_plan_many_proxies: {
		en: "Running many proxies? Ask about the Embed plan: {address}",
		source: "Running many proxies? Ask about the Embed plan: %@",
		platforms: ["apple", "windows", "linux", "site"],
		kept: ["Embed", "{address}"],
	},
	extension_pro_required: { en: "The browser extension is part of Pro.", platforms: ["web", "site"], kept: ["Pro"] },
	extension_grace: {
		en: "The browser extension is moving to Pro. Yours works until {date}.",
		platforms: ["web", "site"],
		kept: ["Pro", "{date}"],
	},
	extension_traffic_direct_now: {
		en: "This browser's traffic now goes out directly, without URnetwork.",
		platforms: ["web"],
		kept: ["URnetwork"],
	},
	site_connect_free_app_title: { en: "Connect with the free app", platforms: ["site"], locales: SITE_LOCALES },
	site_connect_free_app_body: {
		en: "The URnetwork app is free, and it covers this whole device. Install it and sign in to this account to connect.",
		platforms: ["site"],
		locales: SITE_LOCALES,
		kept: ["URnetwork"],
	},
	site_proxy_type_part_of_pro: {
		en: "{type} proxies are part of UR Pro.",
		platforms: ["site"],
		locales: SITE_LOCALES,
		kept: ["{type}", "UR Pro"],
	},
};

test("each says the agreed words, on the surfaces that show it", () => {
	for (const [id, want] of Object.entries(KEYS)) {
		const key = all[id];
		assert.ok(key, `${id} is in the store`);
		assert.equal(key.source, want.source ?? want.en, id);
		assert.equal(key.localizations.en, want.en, id);
		assert.deepEqual([...key.platforms].sort(), [...want.platforms].sort(), `${id}: its platforms`);
		assert.deepEqual(key.deprecated ?? [], [], `${id} is live`);
	}
});

test("each is translated into every language its surfaces have, keeping names and placeholders", () => {
	for (const [id, want] of Object.entries(KEYS)) {
		for (const locale of want.locales ?? LOCALES) {
			const value = all[id].localizations[locale];
			assert.equal(typeof value, "string", `${id}[${locale}]`);
			assert.notEqual(value.trim(), "", `${id}[${locale}]`);
			if (locale !== "en") assert.notEqual(value, want.en, `${id}[${locale}] is translated`);
			for (const token of want.kept ?? []) assert.ok(value.includes(token), `${id}[${locale}] keeps ${token}: ${value}`);
		}
	}
});

// The store of a phone app restricts pointing at other ways to pay, so the Embed
// line never reaches the Android app (the Apple and desktop apps decide by build).
test("the Embed line is not in the Android app", () => {
	assert.ok(!all.embed_plan_many_proxies.platforms.includes("android"));
});

// No string of the change promises a date, a price or a trial length: digits
// appear only in Pro's data and in the names of what it adds.
test("no string names a date, a price or a length of time", () => {
	for (const [id, want] of Object.entries(KEYS)) {
		for (const locale of want.locales ?? LOCALES) {
			const value = all[id].localizations[locale].replace("10 TiB", "");
			assert.doesNotMatch(value, /[\p{Nd}$€£¥]/u, `${id}[${locale}]: ${value}`);
		}
	}
});

test("the words from before stay, for shipped apps and an older server", () => {
	for (const id of ["pro_benefits_tooltip", "pro_features_stopped_message", "use_on_tv_console_router_note"]) {
		for (const platform of APPS) assert.ok(all[id].platforms.includes(platform), `${id} on ${platform}`);
	}
});

// These two emails go out before and after the change, so they say what Pro has
// and nothing about a hosted proxy on the free plan.
test("the Pro emails do not count the free plan's hosted proxies", () => {
	assert.equal(
		all.email_pro_value.localizations.en,
		"Pro gives you 10 TiB of data a month, plus {daily_data_gb} a day, and up to 20 hosted proxies.",
	);
	assert.equal(all.email_re_t1_proxies.localizations.en, "Hosted proxies: up to {pro_proxies} at a time.");
	for (const id of ["email_pro_value", "email_re_t1_proxies"]) {
		assert.equal(all[id].source, all[id].localizations.en, id);
		for (const locale of LOCALES) {
			const value = all[id].localizations[locale];
			assert.doesNotMatch(value.replace("10 TiB", "").replace("20", ""), /\p{Nd}/u, `${id}[${locale}]: ${value}`);
		}
	}
});
