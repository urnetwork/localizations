// The hotspot proxy's devices (sdk PROXY-DEVICES.md, owner 2026-12-05): the
// screen's sections, the device sheet and its confirmation, the blocked list,
// the notify switch and the join notification. Every one is in the four apps,
// in every locale, and the English and the android forms are the interface's.
import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore, lowerAndroid, lowerApple, lowerCpp } from "./store.mjs";

const keys = new Map(loadStore().map((k) => [k.id, k]));
const APPS = ["android", "apple", "linux", "windows"];

// the interface's table, in its android form
const INTERFACE = {
	hotspot_proxy_connected_devices: "Connected devices",
	hotspot_proxy_no_devices: "No devices connected",
	hotspot_proxy_device_count_full: "%1$d of %2$d devices",
	hotspot_proxy_data_usage: "Data usage",
	hotspot_proxy_blocked_devices: "Blocked devices",
	hotspot_proxy_disconnect: "Disconnect",
	hotspot_proxy_disconnect_confirm: "Disconnect %1$s? It can't reconnect until you allow it.",
	hotspot_proxy_allow: "Allow",
	hotspot_proxy_blocked_note: "A blocked device that gets a new address can connect again.",
	hotspot_proxy_rename_device: "Rename",
	hotspot_proxy_notify_on_join: "Notify when a device joins",
	hotspot_proxy_notify_on_join_help: "Get a notification when a device starts using your proxy.",
	hotspot_proxy_device_joined_title: "Device joined your proxy",
	hotspot_proxy_device_joined_body: "%1$s is using your hotspot proxy.",
};

// apple keys its catalog by the source text, and these two texts are older
// keys' there: the new keys are not tagged apple, and apple shows the older
// ones' translations
const APPLE_SHARED = {
	hotspot_proxy_disconnect: "disconnect",
	hotspot_proxy_allow: "direct_update_allow",
};

test("the interface's fourteen strings, in the android form it gives", () => {
	assert.equal(Object.keys(INTERFACE).length, 14);
	for (const [id, android] of Object.entries(INTERFACE)) {
		const k = keys.get(id);
		assert.ok(k, `${id} is missing`);
		assert.equal(lowerAndroid(k.localizations.en, k), android, `${id} en`);
	}
});

test("every string is in the four apps and every locale", () => {
	for (const id of Object.keys(INTERFACE)) {
		const k = keys.get(id);
		// ur.io shows some of them too
		const platforms = k.platforms.filter((name) => name !== "site").sort();
		if (APPLE_SHARED[id]) {
			assert.deepEqual(platforms, ["android", "linux", "windows"], `${id} platforms`);
		} else {
			assert.deepEqual(platforms, APPS, `${id} platforms`);
		}
		for (const loc of LOCALES) assert.ok(k.localizations[loc], `${id}[${loc}] is missing`);
	}
});

test("apple shows the two shared texts from the older keys", () => {
	for (const [id, appleId] of Object.entries(APPLE_SHARED)) {
		const k = keys.get(id);
		const apple = keys.get(appleId);
		assert.ok(apple.platforms.includes("apple"), `${appleId} is not on apple`);
		assert.equal(apple.source, k.source, `${appleId} source`);
		for (const loc of LOCALES) assert.ok(apple.localizations[loc], `${appleId}[${loc}] is missing`);
	}
});

// The device sheet's buttons on apple are the older keys' labels, so they read
// as a button that acts on the device: Czech a verb, not the noun "Odpojení",
// and Ukrainian the transitive verb, not the reflexive "Відключитися" (owner,
// 2026-12-05); the VPN's Disconnect reads the same, and the other apps' device
// buttons agree.
test("Disconnect and Allow read as buttons on a device in Czech and Ukrainian", () => {
	const labels = {
		disconnect: { cs: "Odpojit", uk: "Відключити" },
		direct_update_allow: { cs: "Povolit", uk: "Дозволити" },
	};
	for (const [id, want] of Object.entries(labels)) {
		for (const [loc, label] of Object.entries(want)) {
			assert.equal(keys.get(id).localizations[loc], label, `${id}[${loc}]`);
		}
	}
	for (const [id, appleId] of Object.entries(APPLE_SHARED)) {
		for (const loc of ["cs", "uk"]) {
			assert.equal(keys.get(id).localizations[loc], keys.get(appleId).localizations[loc], `${id}[${loc}]`);
		}
	}
});

// Shown under the notify switch while the system blocks the app's
// notifications (the controller's GetNotificationsBlocked), over a button to
// the system's notification settings: the interface's two strings (sdk
// PROXY-DEVICES.md, owner 2026-12-05).
test("the blocked notifications line and its settings button, in the four apps and every locale", () => {
	const english = {
		hotspot_proxy_notifications_blocked: "Notifications are off for URnetwork. Turn them on in Settings to be told when a device joins.",
		hotspot_proxy_open_notification_settings: "Open Settings",
	};
	for (const [id, en] of Object.entries(english)) {
		const k = keys.get(id);
		assert.ok(k, `${id} is missing`);
		assert.deepEqual([...k.platforms].sort(), APPS, `${id} platforms`);
		assert.equal(k.source, en, `${id} source`);
		assert.equal(k.localizations.en, en, `${id} en`);
		assert.deepEqual(k.placeholders, [], `${id} placeholders`);
		for (const loc of LOCALES) {
			const v = k.localizations[loc];
			assert.ok(v, `${id}[${loc}] is missing`);
			assert.doesNotMatch(v, /[{}%]/, `${id}[${loc}]`);
		}
	}
	for (const loc of LOCALES) {
		assert.ok(keys.get("hotspot_proxy_notifications_blocked").localizations[loc].includes("URnetwork"), `[${loc}] names URnetwork`);
	}
});

test("apple keys each string by the literal its Text or notification uses", () => {
	const sources = {
		hotspot_proxy_device_count_full: "%lld of %lld devices",
		hotspot_proxy_disconnect_confirm: "Disconnect %@? It can't reconnect until you allow it.",
		hotspot_proxy_device_joined_body: "%@ is using your hotspot proxy.",
	};
	for (const id of Object.keys(INTERFACE)) {
		const k = keys.get(id);
		const english = sources[id] ?? INTERFACE[id];
		assert.equal(k.source, english, `${id} source`);
		if (!APPLE_SHARED[id]) {
			// the catalog's English value, positional where it takes two
			const value = lowerApple(k.localizations.en, k);
			assert.equal(value, id === "hotspot_proxy_device_count_full" ? "%1$lld of %2$lld devices" : english, `${id} apple`);
		}
	}
});

test("the arguments: a count and the limit, and a device's name", () => {
	const expect = {
		hotspot_proxy_device_count_full: [["count", "int"], ["max", "int"]],
		hotspot_proxy_disconnect_confirm: [["name", "string"]],
		hotspot_proxy_device_joined_body: [["name", "string"]],
	};
	for (const id of Object.keys(INTERFACE)) {
		const k = keys.get(id);
		const want = expect[id] ?? [];
		assert.deepEqual(k.placeholders.map((p) => [p.name, p.type]), want, `${id} placeholders`);
		assert.equal(k.plurals, undefined, `${id} is no plural`);
		for (const loc of LOCALES) {
			const v = k.localizations[loc];
			for (const [name] of want) assert.ok(v.includes(`{${name}}`), `${id}[${loc}] has no {${name}}`);
			if (want.length === 0) assert.doesNotMatch(v, /[{}%]/, `${id}[${loc}]`);
		}
	}
	// the desktops format the count with the limit by index, so a translation
	// may put the limit first
	const full = keys.get("hotspot_proxy_device_count_full");
	assert.equal(lowerCpp(full.localizations.en, full), "{0} of {1} devices");
	assert.equal(lowerCpp(full.localizations.ja, full), "{1} 台中 {0} 台");
});
