// Canonical store: load + validate keys/*.yaml, and lower the canonical ICU
// placeholders down to each platform's format-specifier dialect.
//
// The store is the single source of truth for every app string. See ../README.md
// for the schema.
import fs from "fs";
import path from "path";
import * as yaml from "js-yaml";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.join(__dirname, "..");
export const KEYS_DIR = path.join(REPO, "keys");

// Sibling repos. Override with URNETWORK_ROOT when the checkouts live elsewhere.
export const ROOT = process.env.URNETWORK_ROOT
	? path.resolve(process.env.URNETWORK_ROOT)
	: path.resolve(REPO, "..");

// ---------------------------------------------------------------- locales
// The store's locale codes are BCP-47, except that Simplified Chinese is `zh`
// (what android's values-zh and the published web package already use).
export const LOCALES = [
	"en", "ar", "cs", "de", "el", "es", "es-419", "es-MX", "fa", "fr", "he",
	"hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "pt-BR", "pt-PT", "ru",
	"sv", "sw", "th", "tr", "uk", "vi", "zh", "zh-HK",
];

// android: derived from the res/values-* directories that exist today. Adding a
// locale to android == adding it to this list (and the translations follow).
export const ANDROID_LOCALE_DIR = {
	en: "values", ar: "values-ar", cs: "values-cs", de: "values-de",
	el: "values-el", es: "values-es", "es-MX": "values-es-rMX",
	fa: "values-fa", fr: "values-fr", hi: "values-hi", ja: "values-ja",
	ko: "values-ko", nl: "values-nl", pl: "values-pl", pt: "values-pt",
	"pt-BR": "values-pt-rBR", ru: "values-ru", sw: "values-sw", th: "values-th",
	tr: "values-tr", vi: "values-vi", zh: "values-zh",
};

// android: the BCP-47 tag of a values-* directory's locale ("values-es-rMX" is
// es-MX), as res/xml/locales_config.xml lists it: the app's languages in the
// system's per-app language settings (Android 13 and later) and in the app's
// own language picker.
export const androidLocaleTag = (dir) => {
	if (dir === "values") return "en";
	const [language, region] = dir.slice("values-".length).split("-r");
	return region ? `${language}-${region}` : language;
};

// apple: the locale set the string catalog already carries. `sw` is absent here
// and from the xcode project's knownRegions, so it is not emitted (adding it
// means adding "sw" here and to knownRegions).
export const APPLE_LOCALE = {
	en: "en", ar: "ar", cs: "cs", de: "de", el: "el", es: "es",
	"es-419": "es-419", "es-MX": "es-MX", fa: "fa", fr: "fr", he: "he",
	hi: "hi", id: "id", it: "it", ja: "ja", ko: "ko", nl: "nl", pl: "pl",
	pt: "pt", "pt-BR": "pt-BR", "pt-PT": "pt-PT", ru: "ru", sv: "sv",
	th: "th", tr: "tr", uk: "uk", vi: "vi", zh: "zh-Hans", "zh-HK": "zh-HK",
};

// apple: the string tables. A key names its table with `table:` (default
// Localizable). AppShortcuts holds the App Shortcuts phrases Siri matches
// (Shortcuts.swift's AppShortcutsProvider): Apple reads them only from a table
// of that name, generated as one AppShortcuts.strings per language next to
// Localizable.xcstrings. Advanced is a second string catalog,
// Advanced.xcstrings, for the Advanced editor's words whose English another of
// the app's strings already has with another meaning: a catalog keys a string
// by its English, one entry per table, so the same English with its own
// translations needs its own table (advanced_speed_waiting's "Waiting", a speed
// check's row, beside the menu badge's network_menu_badge_waiting). The app
// looks it up with tableName: "Advanced"; the other platforms read the key as
// any other.
// Sidecar is a third catalog, Sidecar.xcstrings, for the five-tab app's words:
// about two thousand, which Android looks up by key id and which repeat each
// other's English with different meanings. Its entries are keyed by the id, so
// none can collide, and the app looks one up by its id (SidecarWords).
// Fill is the words of the AutoFill extension, keyed by id as well (FillWords).
// It lies beside the extension's sources, and the app doesn't have it: the
// system gives that extension little memory, too little for the app's tables.
export const APPLE_TABLES = ["Localizable", "AppShortcuts", "Advanced", "Sidecar", "Fill"];
// the tables generated as a string catalog, <table>.xcstrings
export const APPLE_CATALOG_TABLES = ["Localizable", "Advanced", "Sidecar", "Fill"];
// the folder of apple's repo that a catalog is written to
export const appleCatalogDir = (table) => (table === "Fill" ? "app/fill" : "app/network/Shared/Resources");
export const appleTable = (k) => k.table ?? "Localizable";
// whether apple's catalog names the key by its id, not by its English
export const isAppleKeyedById = (k) => ["Sidecar", "Fill"].includes(appleTable(k));

// Whether a key's description says that a screen of the five-tab app shows it:
// DESIGN-UI.md, or one of its screens in brackets, "(T7)" or "(A1, UI-86)". On
// apple such a key is in the Sidecar table. In Localizable it would be one more
// English text of the shipped app, "{amount}" and all, that nothing looks up.
export const isSidecarKey = (k) =>
	/DESIGN-UI\.md|five-tab app|\((?:A|B|BR|CL|CN|S|ST|T|TM)\d{1,2}(?:[),]| to | and )/.test(k.description ?? "");

// The store locales Siri speaks, which App Shortcuts phrases are translated
// into: the store's languages among Apple's Siri languages. es-419 serves
// Siri's Spanish (Chile, United States), zh Mandarin (China mainland), zh-HK
// Cantonese (Hong Kong), and pt with pt-BR Portuguese (Brazil). Siri has no
// cs, el, fa, hi, id, pl, pt-PT, sw, uk or vi voice to match a phrase in.
export const SIRI_LOCALES = [
	"en", "ar", "de", "es", "es-419", "es-MX", "fr", "he", "it", "ja", "ko",
	"nl", "pt", "pt-BR", "ru", "sv", "th", "tr", "zh", "zh-HK",
];

// The app's name in an App Shortcuts phrase, which Siri fills in (with the
// name's synonyms too). Xcode extracts \(.applicationName) as this, and the
// build rejects a phrase that does not carry it exactly once.
export const APPLICATION_NAME = "${applicationName}";

// windows MRT resource folders (BCP-47)
export const WINDOWS_LOCALE = Object.fromEntries(
	LOCALES.map((l) => [l, l === "zh" ? "zh-Hans" : l]),
);

// gettext locale names
export const LINUX_LOCALE = Object.fromEntries(
	LOCALES.map((l) => [
		l,
		{ "es-419": "es_419", "es-MX": "es_MX", "pt-BR": "pt_BR", "pt-PT": "pt_PT",
		  zh: "zh_CN", "zh-HK": "zh_HK" }[l] || l,
	]),
);

// CLDR cardinal categories that an integer count can select, per locale.
export const CLDR_CATEGORIES = {
	en: ["one", "other"], ar: ["zero", "one", "two", "few", "many", "other"],
	cs: ["one", "few", "many", "other"], de: ["one", "other"],
	el: ["one", "other"], es: ["one", "other"], "es-419": ["one", "other"],
	"es-MX": ["one", "other"], fa: ["one", "other"], fr: ["one", "other"],
	he: ["one", "two", "many", "other"], hi: ["one", "other"], id: ["other"],
	it: ["one", "other"], ja: ["other"], ko: ["other"], nl: ["one", "other"],
	pl: ["one", "few", "many", "other"], pt: ["one", "other"],
	"pt-BR": ["one", "other"], "pt-PT": ["one", "other"],
	ru: ["one", "few", "many", "other"], sv: ["one", "other"],
	sw: ["one", "other"], th: ["other"], tr: ["one", "other"],
	uk: ["one", "few", "many", "other"], vi: ["other"], zh: ["other"],
	"zh-HK": ["other"],
};
export const CAT_ORDER = ["zero", "one", "two", "few", "many", "other"];

// gettext Plural-Forms, and the CLDR category each msgstr[i] slot maps to.
export const GETTEXT_PLURALS = {
	en: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	de: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	el: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	es: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	"es-419": ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	"es-MX": ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	it: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	nl: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	sv: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	sw: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	hi: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	tr: ["nplurals=2; plural=(n != 1);", ["one", "other"]],
	// CLDR: one is i = 0 or n = 1, as in French
	fa: ["nplurals=2; plural=(n > 1);", ["one", "other"]],
	fr: ["nplurals=2; plural=(n > 1);", ["one", "other"]],
	pt: ["nplurals=2; plural=(n > 1);", ["one", "other"]],
	"pt-BR": ["nplurals=2; plural=(n > 1);", ["one", "other"]],
	"pt-PT": ["nplurals=2; plural=(n > 1);", ["one", "other"]],
	ja: ["nplurals=1; plural=0;", ["other"]],
	ko: ["nplurals=1; plural=0;", ["other"]],
	th: ["nplurals=1; plural=0;", ["other"]],
	vi: ["nplurals=1; plural=0;", ["other"]],
	id: ["nplurals=1; plural=0;", ["other"]],
	zh: ["nplurals=1; plural=0;", ["other"]],
	"zh-HK": ["nplurals=1; plural=0;", ["other"]],
	ru: ["nplurals=3; plural=(n%10==1 && n%100!=11 ? 0 : n%10>=2 && n%10<=4 && (n%100<12 || n%100>14) ? 1 : 2);", ["one", "few", "many"]],
	uk: ["nplurals=3; plural=(n%10==1 && n%100!=11 ? 0 : n%10>=2 && n%10<=4 && (n%100<12 || n%100>14) ? 1 : 2);", ["one", "few", "many"]],
	pl: ["nplurals=3; plural=(n==1 ? 0 : n%10>=2 && n%10<=4 && (n%100<12 || n%100>14) ? 1 : 2);", ["one", "few", "many"]],
	cs: ["nplurals=3; plural=(n==1) ? 0 : (n>=2 && n<=4) ? 1 : 2;", ["one", "few", "other"]],
	ar: ["nplurals=6; plural=(n==0 ? 0 : n==1 ? 1 : n==2 ? 2 : n%100>=3 && n%100<=10 ? 3 : n%100>=11 ? 4 : 5);", ["zero", "one", "two", "few", "many", "other"]],
	he: ["nplurals=4; plural=(n==1 ? 0 : n==2 ? 1 : (n%10==0 && n!=0) ? 2 : 3);", ["one", "two", "many", "other"]],
};

// ------------------------------------------------------------------- loading
export function loadStore() {
	const keys = [];
	for (const f of fs.readdirSync(KEYS_DIR).filter((f) => f.endsWith(".yaml")).sort()) {
		const id = f.slice(0, -5);
		const k = yaml.load(fs.readFileSync(path.join(KEYS_DIR, f), "utf8"), { schema: yaml.YAML11_SCHEMA });
		k.id = id;
		k.platforms = k.platforms || [];
		k.aliases = k.aliases || [];
		k.deprecated = k.deprecated || [];
		k.placeholders = k.placeholders || [];
		k.translatable = k.translatable !== false;
		keys.push(k);
	}
	validate(keys);
	return keys;
}

export function validate(keys) {
	const errs = [];
	const bySource = new Map();
	const ids = new Set(keys.map((k) => k.id));
	for (const k of keys) {
		if (!/^[a-z][a-z0-9_]*$/.test(k.id)) errs.push(`${k.id}: id is not snake_case`);
		if (typeof k.source !== "string") errs.push(`${k.id}: missing source`);
		if (!k.description) errs.push(`${k.id}: missing description`);
		if (!k.localizations || k.localizations.en === undefined) errs.push(`${k.id}: missing en`);
		for (const a of k.aliases) if (ids.has(a)) errs.push(`${k.id}: alias ${a} collides with a key`);
		for (const l of Object.keys(k.localizations || {}))
			if (!LOCALES.includes(l)) errs.push(`${k.id}: unknown locale ${l}`);
		// one xcstrings key per source text, in each table keyed by it
		if (k.platforms.includes("apple") && !isAppleKeyedById(k)) {
			const tableSource = `${appleTable(k)}\n${k.source}`;
			if (bySource.has(tableSource))
				errs.push(`${k.id}: source collides with ${bySource.get(tableSource)} on apple: ${JSON.stringify(k.source)}`);
			bySource.set(tableSource, k.id);
		}
		if (k.table !== undefined) {
			if (!APPLE_TABLES.includes(k.table)) errs.push(`${k.id}: unknown apple table ${k.table}`);
			// a table other than Localizable is apple's
			if (!k.platforms.includes("apple")) errs.push(`${k.id}: a key of the ${k.table} table is tagged apple`);
			// App Shortcuts phrases are Siri's alone
			if (k.table === "AppShortcuts" && k.platforms.join() !== "apple") errs.push(`${k.id}: a key of the ${k.table} table is tagged apple only`);
		}
		if (k.platforms.includes("apple") && isSidecarKey(k) && !isAppleKeyedById(k))
			errs.push(`${k.id}: a key of the five-tab app names its apple table, table: Sidecar`);
		if (k.table === "AppShortcuts") {
			const count = (t) => t.split(APPLICATION_NAME).length - 1;
			if (count(k.source) !== 1) errs.push(`${k.id}: an App Shortcuts phrase carries ${APPLICATION_NAME} once`);
			for (const [loc, v] of Object.entries(k.localizations || {}))
				if (typeof v !== "string" || count(v) !== 1)
					errs.push(`${k.id}[${loc}]: an App Shortcuts phrase carries ${APPLICATION_NAME} once: ${JSON.stringify(v)}`);
		}
		// every declared placeholder must appear in every localization. plural
		// categories other than `other` may omit it -- several languages spell the
		// count out ("مضيف واحد" = "one host") rather than printing the digit.
		const names = k.placeholders.map((p) => p.name);
		// a name listed twice would shift the numbers of those after it, past what the app passes
		if (new Set(names).size !== names.length) errs.push(`${k.id}: a placeholder is listed twice: ${names.join(", ")}`);
		for (const [loc, v] of Object.entries(k.localizations || {})) {
			const texts = k.plurals ? [v.other] : [v];
			for (const t of texts)
				for (const n of names)
					if (t == null || !t.includes(`{${n}}`))
						errs.push(`${k.id}[${loc}]: missing placeholder {${n}} in ${JSON.stringify(t)}`);
		}
		if (k.plurals) {
			if (!names.includes(k.plurals.select)) errs.push(`${k.id}: plurals.select is not a placeholder`);
			for (const [loc, v] of Object.entries(k.localizations || {})) {
				const want = CLDR_CATEGORIES[loc];
				const got = Object.keys(v);
				if (!want) { errs.push(`${k.id}: no CLDR categories for ${loc}`); continue; }
				for (const c of want) if (!got.includes(c)) errs.push(`${k.id}[${loc}]: missing plural category ${c}`);
				for (const c of got) if (!want.includes(c)) errs.push(`${k.id}[${loc}]: category ${c} is not a CLDR category for ${loc}`);
			}
		}
		// product names are never translated
		for (const p of PRODUCT_NAMES) {
			if (!k.localizations || !k.localizations.en) continue;
			const en = k.plurals ? Object.values(k.localizations.en).join(" ") : k.localizations.en;
			if (!en.includes(p)) continue;
			for (const [loc, v] of Object.entries(k.localizations)) {
				const t = k.plurals ? Object.values(v).join(" ") : v;
				if (!t.includes(p)) errs.push(`${k.id}[${loc}]: product name "${p}" is missing (never translate product names)`);
			}
		}
	}
	if (errs.length) {
		console.error("store validation failed:");
		for (const e of errs.slice(0, 40)) console.error("  " + e);
		if (errs.length > 40) console.error(`  ... and ${errs.length - 40} more`);
		process.exit(1);
	}
}

export const PRODUCT_NAMES = [
	"URnetwork", "Bittensor", "Solana", "USDC", "TAO", "Polygon", "Stripe",
	"Zcash", "Monero", "ZEC", "XMR", "Bitcoin", "Ethereum", "ETH", "SOL",
	"Arbitrum",
];

// placeholder description for keys we have no context for; not worth emitting as
// a developer comment
export const GENERIC_DESCRIPTION = "General UI string.";
export const comment = (k) => (k.description === GENERIC_DESCRIPTION ? null : k.description);

// A key is dead when every platform that carries it has stopped referencing it,
// or when its last platform retired it outright (an empty `platforms` list with
// a non-empty `deprecated` list: android drops itself from `platforms` because
// its emitter has no stale state). Apple still emits its own dead keys (as
// `extractionState: stale`, so nothing is lost); the greenfield platforms and
// the translators should never see them. A key with no tags at all is alive.
export const isDead = (k) =>
	k.platforms.length > 0
		? k.platforms.every((p) => k.deprecated.includes(p))
		: k.deprecated.length > 0;

// Platforms with no generated catalog: their strings are rendered straight from
// the store by another tool. `email` is the onboarding mail, rendered per locale
// into Brevo templates by mmm/onboarding/build.mjs. A key that only these
// platforms reference is left out of the Windows and Linux outputs (which
// otherwise carry every live key), since no app ever asks for it.
export const CATALOG_FREE_PLATFORMS = ["email"];
export const isCatalogFreeOnly = (k) =>
	k.platforms.length > 0 && k.platforms.every((p) => CATALOG_FREE_PLATFORMS.includes(p));

// The locales the ur.io account panel ships (SITE_LOCALES in
// mmm/ur.io/react/scripts/build-locales.mjs).
export const SITE_LOCALES = ["en", "de", "es", "ru", "zh", "ar"];

// How the description of a draft opens: a key whose English waits for the
// owner's approval. Growth copy is approved in English before anyone
// translates it (G13 in mmm/GROWTH-GUARDRAILS.md), so a draft carries English
// alone until then. Approval drops the mark and adds the translations in one
// change. gen/beta-strings.test.mjs holds every draft to English alone.
export const DRAFT_MARK = "DRAFT (G13, owner approval pending)";
export const isDraft = (k) => typeof k.description === "string" && k.description.startsWith(DRAFT_MARK);

// The locales a key must carry. A missing one fails no build: every platform
// shows the English text for that string instead, in an otherwise translated
// screen. So a live key needs all of LOCALES, even on android and apple, which
// emit fewer today: windows and linux carry every live key, keys move between
// platforms, and adding a locale to a platform should need only its map above.
// A key that only the ur.io site uses needs the site's six, and an App Shortcuts
// phrase the languages Siri speaks (SIRI_LOCALES). A dead key needs nothing,
// and an untranslatable one or a draft (DRAFT_MARK) only English.
export const requiredLocales = (k) => {
	if (isDead(k)) return [];
	if (!k.translatable) return ["en"];
	if (isDraft(k)) return ["en"];
	if (k.table === "AppShortcuts") return SIRI_LOCALES;
	const live = k.platforms.filter((p) => !k.deprecated.includes(p));
	return live.length > 0 && live.every((p) => p === "site") ? SITE_LOCALES : LOCALES;
};

// A key the platform references today: tagged for it and not deprecated by it.
export const isTaggedFor = (k, platform) =>
	k.platforms.includes(platform) && !k.deprecated.includes(platform);

// A key only an apple table reads: an App Shortcuts phrase, which means
// nothing outside Siri, so the Windows and Linux outputs, which otherwise carry
// every live key, leave it out. A key of the Advanced or the Sidecar table is
// any platform's.
export const isAppleTableOnly = (k) => appleTable(k) === "AppShortcuts";

// -------------------------------------------------------------- ICU lowering
// The canonical text carries named ICU placeholders: "{count} hosts".
// Each platform gets its own specifier dialect.

const SPEC = /%(?:(\d+)\$)?(?:\.(\d+))?(@|lld|ld|lf|[sdf])/g;

/** the raw conversion each placeholder uses in `source` (the apple key), in
 *  placeholder order -- this is what keeps the apple key byte-exact. */
export function appleConversions(k) {
	const out = [];
	let auto = 0;
	for (const m of k.source.matchAll(SPEC)) {
		const idx = m[1] ? parseInt(m[1], 10) - 1 : auto++;
		out[idx] = m[3];
	}
	return out;
}

function substitute(text, names, render, escapeLiteral = (s) => s) {
	// the literal segments between placeholders are escaped, the rendered
	// placeholders never are
	let out = names.length ? escapeLiteral(text) : text;
	names.forEach((n, i) => {
		out = out.split(escapeLiteral(`{${n}}`)).join(render(i));
	});
	return out;
}

/** A literal percent sign in a printf-style format string is `%%`: a lone `%`
 *  next to a real conversion ("Save %1$d%") is a format error at runtime
 *  (Android: UnknownFormatConversionException; Foundation: garbage). Strings
 *  without placeholders are never run through the formatter, so they keep a
 *  bare `%`. */
const escapePrintfPercent = (s) => s.replace(/%/g, "%%");

export function lowerAndroid(text, k) {
	const names = k.placeholders.map((p) => p.name);
	return substitute(text, names, (i) => {
		const p = k.placeholders[i];
		const prec = p.precision != null ? `.${p.precision}` : "";
		const conv = { string: "s", int: "d", float: "f" }[p.type];
		return `%${i + 1}$${prec}${conv}`;
	}, escapePrintfPercent);
}

/** Whether a text says the one value it is given more than once: "{provider}
 *  sees it. {provider} keeps it." Each place then names the value, or the
 *  formatter takes a second value that nobody gave. */
const repeatsItsOne = (text, names) => names.length === 1 && text.split(`{${names[0]}}`).length > 2;

export function lowerApple(text, k) {
	const names = k.placeholders.map((p) => p.name);
	// a key looked up by id is formatted by its placeholders' types alone
	const convs = isAppleKeyedById(k) ? [] : appleConversions(k);
	// xcode positionalises multi-arg values
	const positional = names.length > 1 || (isAppleKeyedById(k) && repeatsItsOne(text, names));
	return substitute(text, names, (i) => {
		const conv = convs[i] || { string: "@", int: "lld", float: "lf" }[k.placeholders[i].type];
		const prec = /^\d+$/.test(String(k.placeholders[i].precision ?? "")) && !convs[i]
			? `.${k.placeholders[i].precision}` : "";
		return positional ? `%${i + 1}$${prec}${conv}` : `%${prec}${conv}`;
	}, escapePrintfPercent);
}

/** C++ std::format: a single argument is `{}`, several are indexed so that a
 *  translation may reorder them, and so is one that the text says twice. */
export function lowerCpp(text, k) {
	const names = k.placeholders.map((p) => p.name);
	const indexed = names.length > 1 || repeatsItsOne(text, names);
	return substitute(text, names, (i) => (indexed ? `{${i}}` : "{}"));
}

// ------------------------------------------------------------------ escaping
export function androidEscape(v) {
	let s = v
		.replace(/\\/g, "\\\\")
		.replace(/"/g, '\\"')
		.replace(/'/g, "\\'")
		.replace(/\n/g, "\\n")
		.replace(/\t/g, "\\t");
	s = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	// aapt2 trims and collapses whitespace outside quotes; quote to keep it
	if (v !== v.trim() || /\s\s/.test(v)) s = `"${s}"`;
	return s;
}

export function xmlText(v) {
	return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function poEscape(v) {
	return v
		.replace(/\\/g, "\\\\")
		.replace(/"/g, '\\"')
		.replace(/\n/g, "\\n")
		.replace(/\t/g, "\\t");
}

// ------------------------------------------------------------------- sorting
// xcode sorts the catalog with a locale-aware collation; reproduce it, with a
// code-unit tiebreak so the output is byte-stable run to run.
const COLLATOR = new Intl.Collator("en");
export function collate(a, b) {
	const c = COLLATOR.compare(a, b);
	return c !== 0 ? c : a < b ? -1 : a > b ? 1 : 0;
}

export function localesFor(k, map) {
	return Object.keys(k.localizations)
		.filter((l) => map[l])
		.sort((a, b) => collate(map[a], map[b]));
}
