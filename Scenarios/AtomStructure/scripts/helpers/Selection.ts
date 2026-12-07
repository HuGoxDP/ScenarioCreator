// scripts/helpers/Selection.ts
// ============================================================
// The arithmetic behind an element click, kept free of the engine so it can be
// tested directly.
//
// The bug this exists to avoid: `_select` used to move the isotope slider's
// range *before* writing the new value. The slider re-clamps the old handle to
// the new range, and that clamp fires `onChange`, which overwrites the neutron
// count and rebuilds the atom once more. Computing the whole target state first
// lets the scenario wrap the range writes in a `_syncing` guard: the echo is
// ignored and the handle is then moved silently.
// ============================================================

import { byZ } from "../data/elements";

export interface Selection {
    /** Proton count of the selected element. */
    z: number;
    /** That element's natural neutron count. */
    neutrons: number;
    /** A new selection always starts neutral. */
    charge: 0;
    /** Lowest neutron count the isotope slider may reach. */
    minValue: number;
    /** Highest neutron count the isotope slider may reach. */
    maxValue: number;
}

/**
 * The state a click on element `z` must produce, with the isotope slider's
 * range `span` neutrons either side of the natural count and never below zero.
 */
export function selectElement(z: number, span: number): Selection {
    const neutrons = byZ(z).neutrons;
    return {
        z,
        neutrons,
        charge: 0,
        minValue: Math.max(0, neutrons - span),
        maxValue: neutrons + span,
    };
}
