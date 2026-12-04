// Every readout line of GasTheory fits the panel it is drawn on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = readFileSync(path.resolve(import.meta.dirname, "..", "Scenarios", "GasTheory", "scripts", "Scenario.ts"), "utf8");
const CHAR_PX = 6.6; // measured at fontSize 13

test("the readout is no wider than its panel", () => {
    const panel = /makePanel\(canvas, \{ anchor: "top-left"[^}]*width: (\d+)/.exec(src);
    const readout = /makeReadout\(canvas, \{[^}]*x: (\d+)[^}]*width: (\d+)/.exec(src);
    assert.ok(panel && readout);
    assert.ok(Number(readout[1]) + Number(readout[2]) <= 16 + Number(panel[1]));
});

test("every fixed readout line fits the readout width", () => {
    const width = Number(/makeReadout\(canvas, \{[^}]*width: (\d+)/.exec(src)[1]);
    const lines = [...src.matchAll(/_setRow\(\d+, "([^"]+)"\)/g)].map((m) => m[1]);
    assert.ok(lines.length >= 5);
    for (const line of lines) assert.ok(line.length * CHAR_PX <= width, `too wide: ${line}`);
});
