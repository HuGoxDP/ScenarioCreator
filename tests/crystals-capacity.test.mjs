// tests/crystals-capacity.test.mjs -- BH1-SC1 phase 3: five cells of NaCl
// hold 11^3 = 1331 ions, so the instance capacity must hold all of them
// rather than silently dropping the last 31.
//
// LatticeBuilder imports the engine, so a minimal WebEngineTS stands in for
// it: every class the builder constructs, nothing more.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import Module, { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const crystalDir = path.join(rootDir, "Scenarios", "Crystals", "scripts");

function stubWebEngine() {
    class Color {
        constructor(r = 0, g = 0, b = 0, a = 1) { Object.assign(this, { r, g, b, a }); }
    }
    class Vector3 {
        constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
        set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
        static get zero() { return new Vector3(); }
    }
    class Quaternion { static get identity() { return new Quaternion(); } }
    class GameObject {
        constructor(name) {
            this.name = name;
            this.transform = { parent: null };
            this.active = true;
            this.components = [];
        }
        addComponent(Type) {
            const c = new Type(this);
            this.components.push(c);
            return c;
        }
        setActive(v) { this.active = v; }
    }
    class InstancedMeshRenderer {
        constructor(gameObject) { this.gameObject = gameObject; this.count = 0; this.instances = []; }
        setInstanceTransform(i, p, q, s) { this.instances[i] = { p: [p.x, p.y, p.z], s: [s.x, s.y, s.z] }; }
        setInstanceColor(i, color) { (this.colors ??= [])[i] = color; }
        apply() { this.applied = true; }
    }
    class LineRenderer {
        constructor(gameObject) { this.gameObject = gameObject; }
        setPositions(points) { this.points = points; }
    }
    class Mesh {
        static createSphere() { return { kind: "sphere" }; }
        static createCylinder() { return { kind: "cylinder" }; }
    }
    class StandardMaterial {}
    return { Color, Vector3, Quaternion, GameObject, InstancedMeshRenderer, LineRenderer, Mesh, StandardMaterial };
}

function loadBuilder() {
    const out = mkdtempSync(path.join(tmpdir(), "crystals-builder-"));
    execFileSync(process.execPath, [
        path.join(rootDir, "node_modules", "typescript", "lib", "tsc.js"),
        "--ignoreConfig", "--target", "ES2020", "--module", "commonjs", "--strict",
        "--skipLibCheck", "--outDir", out,
        path.join(crystalDir, "helpers", "LatticeBuilder.ts"),
        path.join(crystalDir, "data", "elements.ts"),
        path.join(crystalDir, "data", "structures.ts"),
    ], { stdio: "inherit" });
    const require = createRequire(path.join(out, "x.js"));
    const originalLoad = Module._load;
    Module._load = function loadCrystal(request, parent, isMain) {
        if (request === "WebEngineTS") return stubWebEngine();
        return originalLoad.call(this, request, parent, isMain);
    };
    try {
        return {
            LatticeBuilder: require("./helpers/LatticeBuilder.js").LatticeBuilder,
            STRUCTURES: require("./data/structures.js").STRUCTURES,
        };
    } finally {
        Module._load = originalLoad;
    }
}

const { LatticeBuilder, STRUCTURES } = loadBuilder();

test("DW-3.1: five cells of NaCl draw all 1331 ions", () => {
    const nacl = STRUCTURES.find((s) => s.key === "nacl");
    assert.ok(nacl, "the NaCl structure is missing");

    const builder = new LatticeBuilder({ transform: {} });
    const result = builder.build(nacl, {
        cells: 5,
        spaceFilling: false,
        bonds: false,
        highlightCell: false,
        cut: 1,
    });
    assert.equal(result.atoms, 1331);
});
