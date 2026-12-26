import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";

describe("Complex", () => {
  it("adds and subtracts", () => {
    expect(new Complex(1, 2).add(new Complex(3, -1)).equals(new Complex(4, 1))).toBe(true);
    expect(new Complex(1, 2).sub(new Complex(3, -1)).equals(new Complex(-2, 3))).toBe(true);
  });

  it("multiplies, including i * i = -1", () => {
    expect(Complex.I.mul(Complex.I).equals(new Complex(-1, 0))).toBe(true);
    expect(new Complex(1, 2).mul(new Complex(3, 4)).equals(new Complex(-5, 10))).toBe(true);
  });

  it("scales and conjugates", () => {
    expect(new Complex(2, -3).scale(2).equals(new Complex(4, -6))).toBe(true);
    expect(new Complex(2, 3).conjugate().equals(new Complex(2, -3))).toBe(true);
  });

  it("computes magnitude, squared magnitude and phase", () => {
    expect(new Complex(3, 4).abs()).toBeCloseTo(5);
    expect(new Complex(3, 4).absSq()).toBeCloseTo(25);
    expect(Complex.I.phase()).toBeCloseTo(Math.PI / 2);
  });

  it("builds e^(i*theta)", () => {
    expect(Complex.expI(Math.PI).equals(new Complex(-1, 0))).toBe(true);
    expect(Complex.expI(Math.PI / 2).equals(Complex.I)).toBe(true);
  });
});
