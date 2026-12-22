// The two harness strengths and the line that explains them (DESIGN-COMPUTE.md 42.5, HSTR-2). A strong harness gives a
// model more structure, so it goes with the smaller models: "mode for strong models" says the opposite. The model
// picker and the run's details use keys of their own, which read the same in every locale.
import assert from "node:assert/strict";
import test from "node:test";

import { LOCALES, loadStore } from "./store.mjs";

const byId = new Map(loadStore().map((k) => [k.id, k]));

const SAME = {
	picker_strong: ["bot_harness_strong", "Strong harness"],
	picker_weak: ["bot_harness_weak", "Weak harness"],
	picker_harness_note: ["bot_harness_strength_explanation", "More structure for smaller models, less for strong ones."],
};

for (const [picker, [run, english]] of Object.entries(SAME)) {
	test(`${picker} reads as ${run} does in every locale`, () => {
		assert.equal(byId.get(run).localizations.en, english);
		for (const locale of LOCALES) {
			assert.ok(byId.get(run).localizations[locale], `${run} has no ${locale}`);
			assert.equal(byId.get(picker).localizations[locale], byId.get(run).localizations[locale], locale);
		}
	});
}
