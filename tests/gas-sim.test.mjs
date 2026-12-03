// tests/gas-sim.test.mjs -- BH1-SC1 phase 1: the piston velocity is in sim
// units per sim second, and the thermostat can be switched off so the
// adiabatic temperature change is visible.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");

function loadGasSim() {
    const out = mkdtempSync(path.join(tmpdir(), "gas-sim-"));
    execFileSync(process.execPath, [
        path.join(rootDir, "node_modules", "typescript", "lib", "tsc.js"),
        "--ignoreConfig", "--target", "ES2020", "--module", "commonjs", "--strict",
        "--skipLibCheck", "--outDir", out,
        path.join(rootDir, "Scenarios", "GasTheory", "scripts", "helpers", "GasSim.ts"),
    ], { stdio: "inherit" });
    return createRequire(path.join(out, "x.js"))("./GasSim.js");
}

const { GasSim } = loadGasSim();

test("DW-1.2: the thermostat is on by default", () => {
    assert.equal(new GasSim(1).thermostatEnabled, true);
});

test("DW-1.3: compressing the gas heats it when the thermostat is off", () => {
    const sim = new GasSim(1);
    sim.thermostatEnabled = false;

    const t0 = sim.temperature;
    sim.setVolumeFraction(0.7);
    for (let i = 0; i < 60; i++) sim.step(1 / 60);

    assert.ok(
        sim.temperature > 1.05 * t0,
        `compression did not heat the gas: ${t0} K -> ${sim.temperature} K`,
    );
});

test("DW-1.3: expanding the gas cools it when the thermostat is off", () => {
    const sim = new GasSim(2);
    sim.thermostatEnabled = false;

    // Fill the compressed state first: that is where the piston is when the
    // slider is pushed back outwards. The piston moves faster than the mean
    // molecular speed here, so the gas needs a moment at the compressed volume
    // to settle before expansion can do work on it — otherwise the piston
    // simply outruns the molecules (free expansion, no work, no cooling).
    sim.setVolumeFraction(0.7);
    for (let i = 0; i < 60; i++) sim.step(1 / 60);
    for (let i = 0; i < 900; i++) sim.step(1 / 60);
    const compressed = sim.temperature;

    sim.setVolumeFraction(1);
    for (let i = 0; i < 60; i++) sim.step(1 / 60);

    assert.ok(
        sim.temperature < compressed,
        `expansion did not cool the gas: ${compressed} K -> ${sim.temperature} K`,
    );
});
