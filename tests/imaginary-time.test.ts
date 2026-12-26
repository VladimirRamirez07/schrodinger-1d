import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { harmonic } from "../src/potentials";
import { broadGuess, ImaginaryTimePropagator } from "../src/groundstate";
import { energy, norm } from "../src/wavefunction";

describe("ImaginaryTimePropagator", () => {
  it("keeps the state normalized every step", () => {
    const grid = new Grid(512, -20, 20);
    const prop = new ImaginaryTimePropagator(grid, harmonic(grid, { omega: 1 }), 0.02);
    let psi = broadGuess(grid);
    for (let i = 0; i < 50; i += 1) psi = prop.step(psi);
    expect(norm(psi, grid)).toBeCloseTo(1, 6);
  });

  it("drives the energy down toward the ground state", () => {
    const grid = new Grid(512, -20, 20);
    const omega = 1;
    const prop = new ImaginaryTimePropagator(grid, harmonic(grid, { omega }), 0.02);
    let psi = broadGuess(grid);
    const start = energy(psi, grid, harmonic(grid, { omega }));
    for (let i = 0; i < 400; i += 1) psi = prop.step(psi);
    const relaxed = energy(psi, grid, harmonic(grid, { omega }));
    expect(relaxed).toBeLessThan(start);
    expect(relaxed).toBeCloseTo(omega / 2, 2);
  });

  it("rejects a potential of the wrong length", () => {
    const grid = new Grid(512, -20, 20);
    expect(() => new ImaginaryTimePropagator(grid, [0, 0], 0.02)).toThrow();
  });
});
