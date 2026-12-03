// tests/mechanics-slide.test.mjs
//
// Phase 2 of BH1-SC2: a paused block can still be on the slope (`moving`), so
// `_toggleRun` must ask whether the slide is *running*, not whether it is on
// the ramp. Compiles the engine-free Slide helper with the repo's tsc, the same
// way helpers.mjs does for Circuits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { rootDir } from "./helpers.mjs";

const slidePath = path.join(rootDir, "Scenarios", "Mechanics", "scripts", "helpers", "Slide.ts");

function loadSlide() {
    const out = mkdtempSync(path.join(tmpdir(), "mechanics-slide-"));
    try {
        execFileSync(process.execPath, [
            path.join(rootDir, "node_modules", "typescript", "lib", "tsc.js"),
            "--ignoreConfig", "--target", "ES2020", "--module", "commonjs", "--strict",
            "--skipLibCheck", "--outDir", out, slidePath,
        ], { stdio: "inherit" });
        return createRequire(path.join(out, "x.js"))("./Slide.js");
    } finally {
        rmSync(out, { recursive: true, force: true });
    }
}

const { Slide } = loadSlide();

const CONFIG = {
    gravity: 9.81,
    angleDeg: 30,
    mu: 0.2,
    slopeLength: 5,
    groundLength: 5,
};

test("Slide.ts is engine-free", () => {
    const source = readFileSync(slidePath, "utf8");
    assert.doesNotMatch(source, /from\s+["']WebEngineTS["']/);
});

test("pause clears running while the block is still on the slope", () => {
    const slide = new Slide({ ...CONFIG });
    slide.start();
    assert.equal(slide.running, true);
    assert.equal(slide.moving, true);

    slide.pause();
    assert.equal(slide.running, false, "a paused slide is not running");
    assert.equal(slide.moving, true, "but it is still on the slope");
});

test("start resumes a paused slide and step advances the distance", () => {
    const slide = new Slide({ ...CONFIG });
    slide.start();
    slide.pause();
    const before = slide.distance;

    slide.start();
    assert.equal(slide.running, true);
    slide.step(0.1);
    assert.ok(slide.distance > before, "the resumed block moved");
});
