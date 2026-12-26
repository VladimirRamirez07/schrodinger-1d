import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { gaussianPacket } from "../src/packet";
import { barrier, freeParticle, harmonic, step, well } from "../src/potentials";
import { expectationP, expectationX, norm } from "../src/wavefunction";

const grid = new Grid(512, -30, 30);

describe("potentials", () => {
  it("free particle is zero everywhere", () => {
    expect(freeParticle(grid).every((v) => v === 0)).toBe(true);
  });

  it("barrier is the height inside and zero outside", () => {
    const v = barrier(grid, { height: 5, width: 4, center: 0 });
    const inside = grid.x.findIndex((x) => Math.abs(x) < 1);
    const outside = grid.x.findIndex((x) => x > 10);
    expect(v[inside]).toBe(5);
    expect(v[outside]).toBe(0);
  });

  it("well is negative inside", () => {
    const v = well(grid, { depth: 3, width: 6 });
    const inside = grid.x.findIndex((x) => Math.abs(x) < 1);
    expect(v[inside]).toBe(-3);
  });

  it("harmonic is a parabola centered at the minimum", () => {
    // center 0 lands exactly on a grid point for this grid.
    const v = harmonic(grid, { omega: 2, center: 0 });
    const center = grid.x.findIndex((x) => Math.abs(x) < 1e-9);
    expect(v[center]).toBeCloseTo(0, 6);
    // V(a) = 1/2 * omega^2 * a^2 with a = 2 -> 0.5 * 4 * 4 = 8
    const near2 = grid.x.reduce((best, x, i) => (Math.abs(x - 2) < Math.abs(grid.x[best] - 2) ? i : best), 0);
    expect(v[near2]).toBeCloseTo(8, 0);
  });

  it("step is high on one side only", () => {
    const v = step(grid, { height: 2, position: 0 });
    expect(v[grid.x.findIndex((x) => x >= 5)]).toBe(2);
    expect(v[grid.x.findIndex((x) => x >= -5)]).toBe(0);
  });
});

describe("gaussian packet", () => {
  it("is normalized and centered with the right momentum", () => {
    const psi = gaussianPacket(grid, { center: -8, momentum: 2.5, width: 2 });
    expect(norm(psi, grid)).toBeCloseTo(1);
    expect(expectationX(psi, grid)).toBeCloseTo(-8, 2);
    expect(expectationP(psi, grid)).toBeCloseTo(2.5, 1);
  });

  it("has position spread equal to its width", () => {
    const width = 3;
    const psi = gaussianPacket(grid, { center: 0, momentum: 0, width });
    const mean = expectationX(psi, grid);
    let variance = 0;
    for (let i = 0; i < psi.length; i += 1) {
      variance += (grid.x[i] - mean) ** 2 * psi[i].absSq() * grid.dx;
    }
    expect(Math.sqrt(variance)).toBeCloseTo(width, 1);
  });

  it("rejects a non-positive width", () => {
    expect(() => gaussianPacket(grid, { center: 0, momentum: 0, width: 0 })).toThrow();
  });
});
