import assert from "node:assert/strict";
import test from "node:test";

import { loadAllKeys } from "../index.js";

// What the ur.io Top 200 page tells a customer once binding opens: nothing about
// publishing opening later, and the limits they meet, with their numbers, in every
// language the page ships.

const all = loadAllKeys({ platform: null });
const SITE_LOCALES = ["en", "de", "es", "ru", "zh", "ar"];

const PUBLISHING_OPENS_LATER = {
	en: "Publishing on mainnet opens once",
	de: "Das Veröffentlichen im Mainnet ist möglich, sobald",
	es: "La publicación en mainnet se abrirá",
	ru: "Публикация в mainnet откроется",
	zh: "主网的发布将在",
	ar: "يُفتح النشر على الشبكة الرئيسية",
};

test("no locale of the manifest hint says publishing opens later", () => {
	const key = all.site_app_top200_manifest_hint;
	for (const locale of SITE_LOCALES) {
		assert.ok(!key.localizations[locale].includes(PUBLISHING_OPENS_LATER[locale]), `${locale}: ${key.localizations[locale]}`);
	}
	assert.ok(!key.source.includes(PUBLISHING_OPENS_LATER.en), key.source);
});

test("every locale of the customer limits carries their numbers", () => {
	const limits = {
		site_app_top200_limit_devices: [/\b7\b/],
		site_app_top200_limit_timing: [/\b3\b/, /\b7\b/],
		site_app_top200_limit_republish: [/\b14\b/],
		site_app_top200_limit_commitment_age: [/\b14\b/],
	};
	for (const [id, patterns] of Object.entries(limits)) {
		assert.ok(all[id], `${id} is in the store`);
		assert.deepEqual(all[id].platforms, ["site"], id);
		for (const locale of SITE_LOCALES) {
			for (const pattern of patterns) assert.match(all[id].localizations[locale], pattern, `${id} ${locale}`);
		}
	}
});

// ur.io doesn't say what miners get: no share of emission, no rate, no amount.
// ur.xyz does, and the page links the word ur.xyz to it.
test("no locale of the pay limit gives a share or an amount, and every one names ur.xyz", () => {
	const key = all.site_app_top200_limit_pay;
	for (const text of [key.source, ...SITE_LOCALES.map((locale) => key.localizations[locale])]) {
		assert.deepEqual(text.match(/\d+/g), ["25"], text); // SN25 and no other number
		assert.doesNotMatch(text, /[%٪α]/, text);
		assert.equal(text.split("ur.xyz").length, 2, text);
	}
});

const EMISSION = /emission|emisi[oó]n|эмисси|释放量|排放|إصدار/i;
const SHARE = /\d\s?[%٪]|[%٪]\s?\d|\d\s?\/\s?\d/;

test("no text ur.io shows gives a share of the miners' emission", () => {
	const wrong = [];
	for (const [id, key] of Object.entries(all)) {
		if (!key.platforms?.includes("site")) continue;
		for (const text of [key.source, ...Object.values(key.localizations ?? {})]) {
			if (typeof text === "string" && EMISSION.test(text) && SHARE.test(text)) wrong.push(`${id}: ${text}`);
		}
	}
	assert.deepEqual(wrong, []);
});

test("every locale of the authority line names both flags verbatim", () => {
	for (const locale of SITE_LOCALES) {
		const text = all.site_app_top200_authority.localizations[locale];
		assert.match(text, /--mainnet-runtime-authority\b/, locale);
		assert.match(text, /--mainnet-runtime-authority-sha256\b/, locale);
	}
});
