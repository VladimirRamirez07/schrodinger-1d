import { describe, expect, it } from "vitest";
import { Grid } from "../src/grid";
import { gaussianPacket } from "../src/packet";
import { probabilityBeyond, transmissionReflection } from "../src/analysis";

const grid = new Grid(1024, -60, 60);

describe("scattering analysis", () => {
  it("counts a packet sitting on the far side as fully transmitted", () => {
    const psi = gaussianPacket(grid, { center: 25, momentum: 0, width: 2 });
    expect(probabilityBeyond(psi, grid, 0)).toBeCloseTo(1, 4);
  });

  it("counts a packet sitting behind the boundary as fully reflected", () => {
    const psi = gaussianPacket(grid, { center: -25, momentum: 0, width: 2 });
    const { transmission, reflection } = transmissionReflection(psi, grid, 0);
    expect(transmission).toBeCloseTo(0, 4);
    expect(reflection).toBeCloseTo(1, 4);
  });

  it("splits a packet straddling the boundary in half", () => {
    // Centered on the boundary: the grid point at x=0 is excluded from x>0, so
    // the share is just under half rather than exactly 0.5.
    const psi = gaussianPacket(grid, { center: 0, momentum: 0, width: 2 });
    expect(probabilityBeyond(psi, grid, 0)).toBeCloseTo(0.5, 1);
  });

  it("always has transmission and reflection summing to one", () => {
    const psi = gaussianPacket(grid, { center: -5, momentum: 1, width: 3 });
    const { transmission, reflection } = transmissionReflection(psi, grid, 2);
    expect(transmission + reflection).toBeCloseTo(1, 10);
  });
});
