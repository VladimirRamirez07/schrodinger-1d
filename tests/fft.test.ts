import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";
import { dft, fft, fromReal, ifft, isPowerOfTwo } from "../src/math/fft";

function expectClose(a: Complex[], b: Complex[]): void {
  expect(a.length).toBe(b.length);
  a.forEach((z, i) => {
    expect(z.re).toBeCloseTo(b[i].re, 8);
    expect(z.im).toBeCloseTo(b[i].im, 8);
  });
}

describe("FFT", () => {
  it("transforms a delta into a flat spectrum", () => {
    const out = fft(fromReal([1, 0, 0, 0]));
    out.forEach((z) => {
      expect(z.re).toBeCloseTo(1);
      expect(z.im).toBeCloseTo(0);
    });
  });

  it("transforms a constant into a single DC peak", () => {
    const out = fft(fromReal([1, 1, 1, 1]));
    expect(out[0].re).toBeCloseTo(4);
    expect(out[1].abs()).toBeCloseTo(0);
    expect(out[2].abs()).toBeCloseTo(0);
    expect(out[3].abs()).toBeCloseTo(0);
  });

  it("matches the naive DFT", () => {
    const signal = fromReal([3, 1, -2, 5, 0, 7, -1, 4]);
    expectClose(fft(signal), dft(signal));
  });

  it("round-trips through the inverse", () => {
    const signal = Array.from({ length: 16 }, (_, i) => new Complex(Math.sin(i), Math.cos(i * 0.7)));
    expectClose(ifft(fft(signal)), signal);
  });

  it("is linear", () => {
    const x = fromReal([1, 2, 3, 4]);
    const y = fromReal([5, 6, 7, 8]);
    const sum = x.map((z, i) => z.add(y[i]));
    const lhs = fft(sum);
    const rhs = fft(x).map((z, i) => z.add(fft(y)[i]));
    expectClose(lhs, rhs);
  });

  it("recognizes powers of two and rejects other lengths", () => {
    expect(isPowerOfTwo(1)).toBe(true);
    expect(isPowerOfTwo(8)).toBe(true);
    expect(isPowerOfTwo(6)).toBe(false);
    expect(() => fft(fromReal([1, 2, 3]))).toThrow(/power of two/);
  });
});
