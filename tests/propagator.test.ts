import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { gaussianPacket } from "../src/packet";
import { freeParticle, harmonic } from "../src/potentials";
import { Propagator } from "../src/propagator";
import { expectationP, expectationX, norm } from "../src/wavefunction";

const grid = new Grid(1024, -60, 60);

function spread(psi: { absSq(): number }[]): number {
  let mean = 0;
  let total = 0;
  for (let i = 0; i < psi.length; i += 1) {
    mean += grid.x[i] * psi[i].absSq();
    total += psi[i].absSq();
  }
  mean /= total;
  let variance = 0;
  for (let i = 0; i < psi.length; i += 1) {
    variance += (grid.x[i] - mean) ** 2 * psi[i].absSq();
  }
  return Math.sqrt(variance / total);
}

describe("propagator", () => {
  it("conserves the norm", () => {
    const psi = gaussianPacket(grid, { center: -20, momentum: 2, width: 2 });
    const prop = new Propagator(grid, freeParticle(grid), 0.01);
    const out = prop.steps(psi, 500);
    expect(norm(out, grid)).toBeCloseTo(1, 6);
  });

  it("moves a free packet at its group velocity", () => {
    // Ehrenfest: <x>(t) = x0 + (k0/m) t for a free particle.
    const x0 = -20;
    const k0 = 2;
    const psi = gaussianPacket(grid, { center: x0, momentum: k0, width: 2 });
    const prop = new Propagator(grid, freeParticle(grid), 0.01);
    const out = prop.steps(psi, 500); // t = 5
    expect(expectationX(out, grid)).toBeCloseTo(x0 + k0 * 5, 1);
    // Mean momentum is conserved in free space.
    expect(expectationP(out, grid)).toBeCloseTo(k0, 1);
  });

  it("spreads a free packet over time", () => {
    const psi = gaussianPacket(grid, { center: 0, momentum: 0, width: 2 });
    const prop = new Propagator(grid, freeParticle(grid), 0.01);
    const before = spread(psi);
    const after = spread(prop.steps(psi, 400));
    expect(after).toBeGreaterThan(before * 1.1);
  });

  it("oscillates a displaced packet in a harmonic trap and returns after one period", () => {
    const omega = 1;
    const period = (2 * Math.PI) / omega;
    const dt = 0.005;
    const steps = Math.round(period / dt);
    const psi = gaussianPacket(grid, { center: 6, momentum: 0, width: 1 });
    const prop = new Propagator(grid, harmonic(grid, { omega }), dt);
    // Halfway through a period the packet swings to the opposite side.
    const half = prop.steps(psi, Math.round(steps / 2));
    expect(expectationX(half, grid)).toBeCloseTo(-6, 0);
    // After a full period it returns near the start.
    const full = prop.steps(half, Math.round(steps / 2));
    expect(expectationX(full, grid)).toBeCloseTo(6, 0);
    expect(norm(full, grid)).toBeCloseTo(1, 6);
  });

  it("rejects a potential of the wrong length", () => {
    expect(() => new Propagator(grid, [0, 0, 0], 0.01)).toThrow();
  });
});
