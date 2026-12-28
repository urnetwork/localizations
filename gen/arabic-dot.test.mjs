// The zero of Arabic-Indic and Persian digits is a small dot at the height of
// the middle dot: "Mail records to fix · 1" was read as 10. So in Arabic and
// Persian no " · " stands beside a number, or beside a place that may hold
// one; "، " stands there, or a colon between a label and its one value. The
// apps' own functions that join facts follow the same rule.
import assert from "node:assert/strict";
import test from "node:test";

import { loadStore } from "./store.mjs";

const DIGIT = "[\\d٠-٩۰-۹]";
const BESIDE = new RegExp(`(\\}|${DIGIT}[%٪]?\\)?) · | · [(#$≈]?(\\{|${DIGIT})`, "u");

// shipped before the new screens, and left as they are until the owner decides
const SHIPPED = [
	"allowed_blocked_counts", "dns_summary_ad_blocking", "dns_summary_family", "dns_summary_malware_blocking", "dns_summary_no_filtering",
	"dns_summary_personal", "earnings_top200_projected", "extender_active", "leaderboard_protocol_line", "referral_summary",
	"top200_bound_status", "top200_sign_chain", "vpn_notification_protected", "widget_provider_mode_title",
];

const texts = (v) => (v == null ? [] : typeof v === "string" ? [v] : Object.values(v));

test("no middle dot stands beside a number in Arabic and Persian", () => {
	const found = loadStore().filter((k) => ["ar", "fa"].some((l) => texts(k.localizations[l]).some((t) => BESIDE.test(t)))).map((k) => k.id);
	assert.deepEqual(found.sort(), SHIPPED, "write ، instead, or a colon after a label");
});

test("a dot between words is no number", () => {
	for (const t of ["سجلات · {count}", "{plan} · كل شهر", "۳۰ · روز", "المجموع (٢٠) · الآن", "النتيجة · #{rank}"]) assert.match(t, BESIDE);
	for (const t of ["محلي · مجاني", "سجلات: {count}", "{input}، {output}", "في 60 يومًا · فُتحت {opened} منها"]) assert.doesNotMatch(t, BESIDE);
});
