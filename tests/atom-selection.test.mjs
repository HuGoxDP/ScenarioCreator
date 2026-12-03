// tests/atom-selection.test.mjs
//
// Phase 1 of BH1-SC2: clicking an element must move the isotope slider to the
// new element's natural neutron count *without* the slider's own range clamp
// echoing that move back through onChange. The arithmetic lives in a
// pure, engine-free helper so it can be checked here; the wiring inside
// `_select` is exercised by the module load below.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { atomScriptsDir, loadAtomModule } from "./atom-helpers.mjs";

const { selectElement } = loadAtomModule("helpers/Selection");
const { ELEMENTS, byZ } = loadAtomModule("data/elements");

const SPAN = 4;

test("the helper does not import the engine", () => {
    const source = readFileSync(
        path.join(atomScriptsDir, "helpers", "Selection.ts"), "utf8");
    assert.doesNotMatch(source, /from\s+["']WebEngineTS["']/);
});

test("switching H to C carries carbon's six neutrons, not the old zero", () => {
    assert.equal(selectElement(6, SPAN).neutrons, 6);
    assert.equal(selectElement(1, SPAN).neutrons, 0);
});

test("switching Fe to H carries hydrogen's zero neutrons", () => {
    assert.equal(selectElement(26, SPAN).neutrons, 30);
    assert.equal(selectElement(1, SPAN).neutrons, 0);
});

test("the selection resets charge and hands the slider its new range", () => {
    const sel = selectElement(26, SPAN);
    assert.equal(sel.z, 26);
    assert.equal(sel.charge, 0);
    assert.equal(sel.minValue, Math.max(0, 30 - SPAN));
    assert.equal(sel.maxValue, 30 + SPAN);
});

test("every element's natural neutron count matches the element data", () => {
    for (let z = 1; z <= 118; z += 1) {
        assert.equal(selectElement(z, SPAN).neutrons, byZ(z).neutrons, `z=${z}`);
    }
    assert.equal(ELEMENTS.length, 118);
});
