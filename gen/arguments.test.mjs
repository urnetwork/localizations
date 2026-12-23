// The generator's command line. It writes into the app repos beside this one,
// so a word it does not know must stop it: `--help` used to be ignored, and
// wrote every app's files.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { USAGE, readArgs } from "./generate.mjs";

const every = ["android", "apple", "windows", "linux"];

test("no target means every target", () => {
	assert.deepEqual(readArgs([]), { check: false, targets: every });
	assert.deepEqual(readArgs(["--check"]), { check: true, targets: every });
});

test("a named target is the only one", () => {
	assert.deepEqual(readArgs(["android"]), { check: false, targets: ["android"] });
	assert.deepEqual(readArgs(["linux", "--check", "apple"]), { check: true, targets: ["linux", "apple"] });
});

test("a word that is not known is refused, wherever it stands", () => {
	for (const args of [["--hlep"], ["--check", "--dry-run"], ["android", "--force"], ["--"], [""], ["andriod"], ["android", "toString"]]) {
		const read = readArgs(args);
		assert.match(read.error, /^unknown (option|target): /, args.join(" "));
		assert.equal(read.targets, undefined, args.join(" "));
	}
});

test("help generates nothing", () => {
	for (const args of [["--help"], ["-h"], ["android", "--help"]]) assert.deepEqual(readArgs(args), { help: true });
});

// always with --check, which writes nothing whatever becomes of the other word
test("the command says how it is used, and stops", () => {
	const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL("./generate.mjs", import.meta.url)), "--check", ...args], { encoding: "utf8" });
	const help = run("--help");
	assert.equal(help.status, 0);
	assert.equal(help.stdout.trim(), USAGE);
	const unknown = run("--hlep");
	assert.equal(unknown.status, 2);
	assert.match(unknown.stderr, /^unknown option: --hlep\nusage: /);
});
