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
	hosted_proxies_pro_required: { en: "Get hosted proxies with UR Pro.", platforms: [...APPS, "site"], kept: ["UR Pro"] },
	hosted_proxies_pro_required_message: {
		en: "Use hosted proxies again with UR Pro: HTTPS, SOCKS, WireGuard and OpenVPN.",
		platforms: [...APPS, "site"],
		kept: ["UR Pro", "HTTPS", "SOCKS", "WireGuard", "OpenVPN"],
	},
	hosted_proxies_grace: {
		en: "Your hosted proxies work until {date}. Keep them with UR Pro.",
		source: "Your hosted proxies work until %@. Keep them with UR Pro.",
		platforms: [...APPS, "site"],
		kept: ["UR Pro", "{date}"],
	},
	pro_features_stopped_grace_message: {
		en: "SOCKS, WireGuard and OpenVPN are part of Pro, so they no longer work on your proxies. HTTP and HTTPS are moving to Pro too: they work until {date}. Upgrade to keep using all of them. WireGuard can take up to 30 minutes to reconnect, and OpenVPN devices need to connect again.",
		source:
			"SOCKS, WireGuard and OpenVPN are part of Pro, so they no longer work on your proxies. HTTP and HTTPS are moving to Pro too: they work until %@. Upgrade to keep using all of them. WireGuard can take up to 30 minutes to reconnect, and OpenVPN devices need to connect again.",
		platforms: [...APPS, "site"],
		kept: ["SOCKS", "WireGuard", "OpenVPN", "HTTP", "HTTPS", "Pro", "{date}"],
	},
	opens_ur_io_in_browser: { en: "Opens ur.io in your browser.", platforms: APPS, kept: ["ur.io"] },
	pro_benefits_with_extension: {
		en: "UR Pro adds 10 TiB a month, the quality tier of providers, the browser extension, and hosted proxies: HTTPS, SOCKS, WireGuard and OpenVPN.",
		platforms: [...APPS, "site", "web"],
		kept: ["UR Pro", "10 TiB", "HTTPS", "SOCKS", "WireGuard", "OpenVPN"],
	},
	special_proxy_needs: {
		en: "Special proxy needs? Tell us about your use case: {address}",
		source: "Special proxy needs? Tell us about your use case: %@",
		platforms: ["apple", "windows", "linux", "site"],
		kept: ["{address}"],
	},
	extension_pro_required: { en: "Connect this browser with UR Pro.", platforms: ["web", "site"], kept: ["UR Pro"] },
	extension_grace: {
		en: "Your browser extension works until {date}. Keep it with UR Pro.",
		platforms: ["web", "site"],
		kept: ["UR Pro", "{date}"],
	},
	extension_traffic_direct_now: {
		en: "URnetwork is off in this browser right now, so sites see your own IP address.",
		platforms: ["web"],
		kept: ["URnetwork", "IP"],
	},
	extension_icon_get_ur_pro: { en: "Get UR Pro to connect this browser", platforms: ["web"], kept: ["UR Pro"] },
	become_supporter: { en: "Get UR Pro", platforms: ["android", "web"], kept: ["UR Pro"] },
	extension_pro_trial_cancel: {
		en: "Cancel at {address} before the trial ends and you won't be charged.",
		platforms: ["web"],
		kept: ["{address}"],
	},
	extension_pro_price_on_site: {
		en: "You'll see the price on ur.io before you pay.",
		platforms: ["web"],
		kept: ["ur.io"],
	},
	extension_pro_opens_site: {
		en: "Opens ur.io in a new tab, signed in to {name}.",
		platforms: ["web"],
		kept: ["ur.io", "{name}"],
	},
	extension_pro_finish_on_site: {
		en: "Complete your purchase on ur.io. Your plan updates here automatically once payment is confirmed.",
		platforms: ["web"],
		kept: ["ur.io"],
	},
	extension_payment_not_made: { en: "I haven't paid", platforms: ["web"] },
	site_connect_free_app_title: { en: "Connect with the free app", platforms: ["site", "web"] },
	site_connect_free_app_body: {
		en: "The URnetwork app is free, and it covers this whole device. Install it and sign in to this account to connect.",
		platforms: ["site", "web"],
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

// The store of a phone app restricts pointing at other ways to get what it sells,
// so the line for special needs never reaches the Android app (the Apple and
// desktop apps decide by build).
test("the line for special needs is not in the Android app", () => {
	assert.ok(!all.special_proxy_needs.platforms.includes("android"));
});

// Its words ask what somebody wants to do, with an email address at the end, and
// name no plan.
test("the line for special needs names no plan and ends with the address", () => {
	for (const [locale, value] of Object.entries(all.special_proxy_needs.localizations)) {
		assert.doesNotMatch(value, /embed|ur\.io|\bPro\b/i, `special_proxy_needs[${locale}]`);
		assert.match(value, /[:：] ?\{address\}$/, `special_proxy_needs[${locale}]`);
	}
});

// What pro_features_stopped_grace_message ends with as pro_features_stopped_message
// does: how long WireGuard and OpenVPN take to come back after an upgrade.
function backOnHint(locale) {
	const before = all.pro_features_stopped_message.localizations[locale];
	const value = all.pro_features_stopped_grace_message.localizations[locale];
	let length = 0;
	while (length < before.length && before.at(-1 - length) === value.at(-1 - length)) length += 1;
	return value.slice(value.length - length);
}

test("the text of the 30 days keeps the hint about coming back after an upgrade", () => {
	for (const locale of LOCALES) {
		const hint = backOnHint(locale);
		for (const token of ["WireGuard", "30", "OpenVPN"]) assert.ok(hint.includes(token), `[${locale}] ${token}: ${hint}`);
	}
});

// Each is an offer of UR Pro in every language. The two that say it to an
// account that had something before are not the plain offer again.
test("the texts of an account that needs Pro offer UR Pro", () => {
	for (const locale of LOCALES) {
		const text = (id) => all[id].localizations[locale];
		assert.notEqual(text("hosted_proxies_pro_required_message"), text("hosted_proxies_pro_required"), `[${locale}]`);
		assert.notEqual(text("extension_grace"), text("extension_pro_required"), `[${locale}]`);
		// the date comes first: until then nothing changes for the account
		for (const id of ["hosted_proxies_grace", "extension_grace"]) {
			const value = text(id);
			assert.ok(value.indexOf("{date}") < value.indexOf("UR Pro"), `${id}[${locale}]: ${value}`);
		}
	}
});

// The one line about the browser itself says that URnetwork is off and names the
// address sites see, and it sells nothing.
test("the line that says URnetwork is off sells nothing", () => {
	for (const locale of LOCALES) {
		assert.doesNotMatch(all.extension_traffic_direct_now.localizations[locale], /Pro/, `[${locale}]`);
	}
});

// The Pro step of the extension's sign-in says what a trial costs, when it turns
// into a year and that it can be cancelled in the apps' own words, so they reach
// the extension ("web") too. Its catalog has no plurals: loadAllKeys hands it the
// "other" form.
test("the extension has the apps' words for the trial, its price and a payment on its way", () => {
	const web = loadAllKeys();
	const EN = {
		start_free_trial: "Start free trial",
		get_pro: "Get Pro",
		not_now: "Not now",
		switch_account: "Switch Account",
		sign_out: "Sign out",
		plan_terms_yearly: "{days} days free, then {price}/year. Cancel anytime.",
		offer_terms_first_year:
			"{days} days free, then {offer_price} for your first year, then {regular_price}/year. Cancel anytime.",
		plan_terms_yearly_billed_today: "{yearly_price} billed today, then every year. Cancel anytime.",
		plan_terms_first_year_billed_today:
			"{first_year_price} billed today for your first year, then {yearly_price}/year. Cancel anytime.",
		checking_payment: "Checking payment",
		payment_confirmation_processing:
			"We're confirming your payment now. Your plan will update automatically — you don't need to do anything.",
		purchase_confirmation_timeout:
			"We couldn't confirm your purchase yet. If you completed checkout, your plan will update automatically in a few minutes — there's no need to buy again.",
	};
	for (const [id, en] of Object.entries(EN)) {
		assert.ok(web[id], `${id} reaches the extension`);
		assert.equal(web[id].localizations.en, en, id);
		for (const locale of LOCALES) assert.equal(typeof web[id].localizations[locale], "string", `${id}[${locale}]`);
	}
});

// The welcome offer in that step, as in the apps: what it takes off the first
// year, and until when.
test("the extension has the apps' words for the welcome offer", () => {
	const web = loadAllKeys();
	const EN = {
		welcome_offer_eyebrow: "Welcome offer",
		offer_percent_off_first_year: "{percent}% off your first year",
		offer_available_until: "Available until {date}",
		offer_cta_start_trial_percent_off: "Start free trial with {percent}% off your first year",
	};
	for (const [id, en] of Object.entries(EN)) {
		assert.ok(web[id], `${id} reaches the extension`);
		assert.equal(web[id].localizations.en, en, id);
		for (const locale of LOCALES) {
			const value = web[id].localizations[locale];
			assert.ok(value?.trim(), `${id}[${locale}]`);
			for (const token of en.match(/\{\w+\}/g) ?? []) assert.ok(value.includes(token), `${id}[${locale}] keeps ${token}: ${value}`);
		}
	}
});

// Its sign-in screen shows them too; an untagged key is an empty line there.
test("the extension's sign-in screen has its words", () => {
	const web = loadAllKeys();
	for (const [id, en] of Object.entries({
		stay_completely_private_and_anonymous: "Stay completely private and anonymous",
		with_urnetwork: "with URnetwork",
		or: "or",
	})) {
		assert.ok(web[id], `${id} reaches the extension`);
		assert.equal(web[id].localizations.en, en, id);
		for (const locale of LOCALES) assert.ok(web[id].localizations[locale]?.trim(), `${id}[${locale}]`);
	}
});

// No string of the change promises a date, a price or a trial length: digits
// appear only in Pro's data, in the names of what it adds, and in the hint that
// WireGuard takes up to 30 minutes to come back.
test("no string names a date, a price or a length of time", () => {
	for (const [id, want] of Object.entries(KEYS)) {
		for (const locale of want.locales ?? LOCALES) {
			let value = all[id].localizations[locale].replace("10 TiB", "");
			if (id === "pro_features_stopped_grace_message") value = value.slice(0, -backOnHint(locale).length);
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
			// Japanese writes "a day" with a 1
			const counts = value.replace("10 TiB", "").replace("20", "").replace("1日", "");
			assert.doesNotMatch(counts, /\p{Nd}/u, `${id}[${locale}]: ${value}`);
		}
	}
});
