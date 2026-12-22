// Tags store keys for the Apple app's Sidecar table, by id:
//
//	node gen/tag-apple-sidecar.mjs <id>...
//
// Each key gains `- apple` and `table: Sidecar`, in place, nothing else in its
// file changed; one already there stays as it is. A key Apple already has in
// another table is refused, since the app looks that one up by its English.
// Then: npm run gen:apple
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { KEYS_DIR } from "./store.mjs";

/** The key file's text tagged, or throws why it can't be. */
export function tagAppleSidecar(id, text) {
	if (/^table: Sidecar$/m.test(text)) return text;
	const table = text.match(/^table: (.*)$/m);
	if (table) throw new Error(`${id} is in apple's ${table[1]} table`);
	const platforms = text.match(/^platforms:\n(?:  - .*\n)+/m);
	if (!platforms) throw new Error(`${id} lists no platforms`);
	if (/^  - apple$/m.test(platforms[0]))
		throw new Error(`${id} is already apple's: look it up by its English, as the rest of the app does`);
	return text.replace(platforms[0], () => `${platforms[0]}  - apple\ntable: Sidecar\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const failures = [];
	const tagged = new Map();
	for (const id of process.argv.slice(2)) {
		const file = path.join(KEYS_DIR, `${id}.yaml`);
		try {
			tagged.set(file, tagAppleSidecar(id, fs.readFileSync(file, "utf8")));
		} catch (e) {
			failures.push(e.code === "ENOENT" ? `${id} is not in the store` : e.message);
		}
	}
	if (failures.length) {
		// all or nothing, so a corrected list can run again as it is
		console.error(failures.join("\n"));
		process.exit(1);
	}
	for (const [file, text] of tagged) fs.writeFileSync(file, text);
	console.log(`${tagged.size} keys in the Sidecar table`);
}
