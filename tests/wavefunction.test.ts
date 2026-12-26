import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { Complex } from "../src/math/complex";
import { expectationP, expectationX, norm, normalize, probabilityDensity } from "../src/wavefunction";

describe("Grid", () => {
  it("builds the spatial grid", () => {
    const g = new Grid(8, -4, 4);
    expect(g.length).toBeCloseTo(8);
    expect(g.dx).toBeCloseTo(1);
    expect(g.x[0]).toBeCloseTo(-4);
    expect(g.x[7]).toBeCloseTo(3); // last point excluded (periodic)
  });

  it("builds the momentum grid in FFT order", () => {
    const g = new Grid(4, 0, 4); // L = 4, dk = pi/2
    const dk = Math.PI / 2;
    expect(g.k[0]).toBeCloseTo(0);
    expect(g.k[1]).toBeCloseTo(dk);
    expect(g.k[2]).toBeCloseTo(-2 * dk); // Nyquist wraps negative
    expect(g.k[3]).toBeCloseTo(-dk);
  });

  it("rejects a non-power-of-two size", () => {
    expect(() => new Grid(6, -1, 1)).toThrow(/power of two/);
  });
});

describe("wavefunction", () => {
  const grid = new Grid(256, -20, 20);

  function gaussian(x0: number, k0: number, width: number): Complex[] {
    return grid.x.map((x) => {
      const envelope = Math.exp(-((x - x0) ** 2) / (2 * width * width));
      return Complex.expI(k0 * x).scale(envelope);
    });
  }

  it("computes and normalizes the norm", () => {
    const psi = gaussian(0, 0, 2);
    const unit = normalize(psi, grid);
    expect(norm(unit, grid)).toBeCloseTo(1);
  });

  it("probability density is |psi|^2", () => {
    const psi = [new Complex(3, 4), new Complex(0, 1)];
    expect(probabilityDensity(psi)).toEqual([25, 1]);
  });

  it("<x> recovers the packet center", () => {
    const psi = gaussian(5, 0, 2);
    expect(expectationX(psi, grid)).toBeCloseTo(5, 3);
  });

  it("<p> recovers the packet momentum", () => {
    // Center the momentum on an exact grid wavenumber for a clean comparison.
    const k0 = grid.k[6];
    const psi = gaussian(0, k0, 3);
    expect(expectationP(psi, grid)).toBeCloseTo(k0, 2);
  });

  it("a stationary real packet has zero mean momentum", () => {
    const psi = gaussian(0, 0, 3);
    expect(expectationP(psi, grid)).toBeCloseTo(0, 6);
  });
});
