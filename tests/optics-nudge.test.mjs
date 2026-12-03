// tests/optics-nudge.test.mjs -- BH1-SC1 phase 2: the arrow keys move the
// object per second, not per frame, so the speed does not depend on the
// refresh rate. Reads the source: Scenario.ts imports the engine, which a
// bare Node test cannot load.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const src = readFileSync(
    path.join(rootDir, "Scenarios", "Optics", "scripts", "Scenario.ts"),
    "utf8",
);

test("DW-2.1: the nudge constant is 7.2 per second", () => {
    const m = src.match(/NUDGE_PER_SECOND\s*=\s*([\d.]+)/);
    assert.ok(m, "NUDGE_PER_SECOND is not declared");
    assert.equal(Number(m[1]), 7.2);
});

test("DW-2.1: both arrow branches scale by Time.deltaTime", () => {
    const calls = src
        .split(/\r?\n/)
        .filter((line) => line.includes("this._nudge("));
    assert.equal(calls.length, 2, `expected two _nudge calls, got ${calls.length}`);
    for (const line of calls) {
        assert.match(line, /Time\.deltaTime/, `call is not per second: ${line.trim()}`);
        assert.doesNotMatch(line, /0\.12/, `call still nudges a bare 0.12: ${line.trim()}`);
    }
});
