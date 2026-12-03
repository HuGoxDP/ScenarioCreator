// tests/molecules-data.test.mjs -- BH1-SC1 phase 3: ethane is staggered, not
// eclipsed, and the F2 fact does not call the bond the weakest halogen bond.
//
// molecules.ts has no engine import; it is compiled with geometry.ts the same
// way the data modules themselves are.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const dataDir = path.join(rootDir, "Scenarios", "Molecules", "scripts", "data");

function loadMolecules() {
    const out = mkdtempSync(path.join(tmpdir(), "molecules-data-"));
    execFileSync(process.execPath, [
        path.join(rootDir, "node_modules", "typescript", "lib", "tsc.js"),
        "--ignoreConfig", "--target", "ES2020", "--module", "commonjs", "--strict",
        "--skipLibCheck", "--outDir", out,
        path.join(dataDir, "molecules.ts"), path.join(dataDir, "geometry.ts"),
    ], { stdio: "inherit" });
    return createRequire(path.join(out, "x.js"))("./molecules.js");
}

const { MOLECULES } = loadMolecules();

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.sqrt(dot(a, a));

/** H-C1-C2-H torsion in degrees, folded into (-180, 180]. */
function dihedral(h1, c1, c2, h2) {
    const b1 = sub(c1, h1);
    const b2 = sub(c2, c1);
    const b3 = sub(h2, c2);
    const n1 = cross(b1, b2);
    const n2 = cross(b2, b3);
    const m = cross(n1, b2.map((v) => v / len(b2)));
    const x = dot(n1, n2);
    const y = dot(m, n2);
    return Math.atan2(y, x) * 180 / Math.PI;
}

test("DW-3.2: ethane's H-C-C-H dihedrals are 60 +- 1 modulo 120 (staggered)", () => {
    const ethane = MOLECULES.find((m) => m.formula === "C₂H₆");
    assert.ok(ethane, "ethane is missing from the catalogue");
    const { atoms, bonds } = ethane.frag;

    const carbonIndices = atoms
        .map((a, i) => (a.element === "C" ? i : -1))
        .filter((i) => i >= 0);
    assert.equal(carbonIndices.length, 2, "ethane should have exactly two carbons");
    const [c1, c2] = carbonIndices;

    const hydrogensOn = (carbon) => bonds
        .filter((b) => (b.a === carbon && atoms[b.b].element === "H") || (b.b === carbon && atoms[b.a].element === "H"))
        .map((b) => (b.a === carbon ? b.b : b.a));
    const hs1 = hydrogensOn(c1);
    const hs2 = hydrogensOn(c2);
    assert.equal(hs1.length, 3);
    assert.equal(hs2.length, 3);

    for (const h1 of hs1) {
        for (const h2 of hs2) {
            const d = dihedral(atoms[h1].pos, atoms[c1].pos, atoms[c2].pos, atoms[h2].pos);
            const folded = ((d % 120) + 120) % 120;
            assert.ok(
                Math.abs(folded - 60) <= 1,
                `H${h1}-C${c1}-C${c2}-H${h2} is ${d.toFixed(2)} deg, eclipsed`,
            );
        }
    }
});

test("DW-3.3: the F2 fact no longer calls the bond the weakest", () => {
    const f2 = MOLECULES.find((m) => m.formula === "F₂");
    assert.ok(f2, "F2 is missing from the catalogue");
    assert.doesNotMatch(f2.fact, /найслабш/i);
});
