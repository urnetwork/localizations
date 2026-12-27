import assert from "node:assert/strict";
import test from "node:test";

import { loadAllKeys } from "../index.js";

// A harness has zero or more sessions, and a session has one or more agents (sidecar's DESIGN-UI.md, Bot). What a person
// starts, opens, joins, stops, shares or counts on a harness is a session, never an agent and never a "harness session".
// "Agent" is right for one agent inside a session, for the actor that asks or changes something, and for AI agents in
// general, so only the ways of saying the first are looked for here.
const BROKEN = [
	/\bharness sessions?\b/i,
	/\b(?:start|stop|end|open|close|join|share|rename|resume|reopen|run|attach to|switch to)(?:s|ing|ed)? (?:(?:an?|the|your|all|new|another|more|remote) )*agents?\b/i,
	/(?:\b(?:no|active|running|open|idle)|\{(?:count|running|total)\}) agents?\b/i,
	/\bagents? (?:is|are) (?:still )?(?:busy|idle|active|running|at work)\b/i,
	/\bagents? (?:limit|at once|per (?:device|plan|network|harness))\b/i,
];

// Texts that match and are right: the reason is in the comment.
const RIGHT = new Set([
	// helpers can be started from another device too
	"approval_word_may_run_agents",
	// the agents of a program, and the boxes of its graph
	"bot_work_agents_running", "program_status_agents_running", "programs_row_agents", "approval_field_running_agents",
	// what a program or an enclave is for
	"approval_word_runs_agents", "go_app_area_agents",
	// a mention names one agent of a session
	"bot_agents_to_unknown",
	// "No agent on this device can buy for you"
	"compute_buy_sign_in", "compute_paygo_sign_in",
	// Bot, told in general
	"email_ob_rl2_p3",
]);

// Not right yet: the number behind them, or the card they stand on, still takes in the helpers of a session. Their words
// change together with it, and then they leave this list.
const WAITING = new Set(["bot_harnesses_agents", "bot_run_agents_active", "bot_run_agents_waiting", "bot_agent_end"]);

function englishTexts(key) {
	const english = key.localizations?.en;
	const texts = [["source", key.source], ["en", english]];
	for (const [form, value] of Object.entries(key.plurals?.forms?.en || (typeof english === "object" && english) || {})) texts.push([`en.${form}`, value]);
	return texts.filter(([, value]) => typeof value === "string");
}

test("a session is called a session", () => {
	const hits = [];
	for (const [id, key] of Object.entries(loadAllKeys({ platform: null }))) {
		if (RIGHT.has(id) || WAITING.has(id)) continue;
		for (const [where, value] of englishTexts(key)) {
			if (BROKEN.some((pattern) => pattern.test(value))) hits.push(`${id} ${where}: ${value}`);
		}
	}
	assert.deepEqual(hits, []);
});
