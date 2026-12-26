import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { harmonic } from "../src/potentials";
import { groundState } from "../src/groundstate";
import { expectationX, norm } from "../src/wavefunction";

describe("groundState", () => {
  it("recovers the harmonic ground-state energy hbar*omega/2", () => {
    const grid = new Grid(512, -20, 20);
    const omega = 1;
    const result = groundState(grid, harmonic(grid, { omega }), { dt: 0.02 });
    expect(result.converged).toBe(true);
    // Exact ground-state energy of the quantum harmonic oscillator is omega/2.
    expect(result.energy).toBeCloseTo(omega / 2, 2);
    expect(norm(result.psi, grid)).toBeCloseTo(1, 6);
  });

  it("scales with omega (E0 = omega/2)", () => {
    const grid = new Grid(512, -20, 20);
    const omega = 2;
    const result = groundState(grid, harmonic(grid, { omega }), { dt: 0.01 });
    expect(result.energy).toBeCloseTo(omega / 2, 2);
  });

  it("produces a nodeless state centered on the trap minimum", () => {
    const grid = new Grid(512, -20, 20);
    const center = 3;
    const result = groundState(grid, harmonic(grid, { omega: 1, center }), {
      dt: 0.02,
    });
    expect(expectationX(result.psi, grid)).toBeCloseTo(center, 1);
    // Ground state has no nodes: where the density is appreciable, the real
    // part keeps a single sign. (Far in the tails the amplitude is ~0 and its
    // sign is numerical noise, so only sample the meaningful region.)
    const maxDensity = Math.max(...result.psi.map((z) => z.absSq()));
    const signs = result.psi
      .filter((z) => z.absSq() > maxDensity * 1e-6)
      .map((z) => Math.sign(z.re));
    const positive = signs.filter((s) => s > 0).length;
    const negative = signs.filter((s) => s < 0).length;
    expect(Math.min(positive, negative)).toBe(0);
  });

  it("rejects a potential of the wrong length", () => {
    const grid = new Grid(512, -20, 20);
    expect(() => groundState(grid, [0, 0, 0])).toThrow();
  });
});
