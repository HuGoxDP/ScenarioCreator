// tests/manifest-glob.test.mjs -- BH1-SC1 phase 4: `**` matches whole
// segments, so `**/earth.jpg` does not reach into `textures/notearth.jpg`
// the way `.*` did.
//
// build-manifest.mjs is a script, not a module: extract globToRegExp by the
// same source-slice trick the repro test uses, no export needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const src = readFileSync(path.join(rootDir, "build-manifest.mjs"), "utf8");

const start = src.indexOf("function globToRegExp");
const end = src.indexOf("function matchPriority");
assert.ok(start >= 0 && end > start, "globToRegExp not found in build-manifest.mjs");
const globToRegExp = new Function(`${src.slice(start, end)}; return globToRegExp;`)();

test("DW-4.1: `**/` matches zero or more whole segments", () => {
    const r = globToRegExp("**/earth.jpg");
    assert.ok(r.test("earth.jpg"), "root level");
    assert.ok(r.test("a/b/earth.jpg"), "nested");
    assert.ok(!r.test("textures/notearth.jpg"), "must not reach inside a name");
});

test("DW-4.1: a/**/b matches a/b, a/x/y/b, not a/xb", () => {
    const r = globToRegExp("a/**/b");
    assert.ok(r.test("a/b"), "zero directories in between");
    assert.ok(r.test("a/x/y/b"), "nested");
    assert.ok(!r.test("a/xb"), "must not match a segment named xb");
});

test("DW-4.1: trailing `**` matches the file itself", () => {
    const r = globToRegExp("skybox/**");
    assert.ok(r.test("skybox/s.ktx2"));
});

test("DW-4.1: `**/*.glb` matches x.glb at any depth", () => {
    const r = globToRegExp("**/*.glb");
    assert.ok(r.test("x.glb"));
    assert.ok(r.test("m/x.glb"));
});

test("DW-4.1: a bare `*` still never crosses a /", () => {
    const r = globToRegExp("*.jpg");
    assert.ok(!r.test("a/b.jpg"));
});
