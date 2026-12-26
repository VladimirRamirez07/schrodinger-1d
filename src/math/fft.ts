/**
 * Fast Fourier Transform, radix-2 Cooley-Tukey, written from scratch.
 *
 * The split-step propagator moves the wavefunction between position and momentum
 * space thousands of times, so this is the solver's workhorse. The transform is
 * iterative and in-place on a copy: a bit-reversal permutation followed by
 * butterfly stages. Lengths must be a power of two.
 *
 * Convention: the forward transform uses e^{-2*pi*i*k/N}; the inverse uses the
 * conjugate factor and divides by N, so ifft(fft(x)) == x.
 */
import { Complex } from "./complex";

export function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

function transform(input: readonly Complex[], inverse: boolean): Complex[] {
  const n = input.length;
  if (!isPowerOfTwo(n)) {
    throw new Error(`FFT length must be a power of two, got ${n}.`);
  }
  const a = input.slice();

  // Bit-reversal permutation.
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
  }

  // Butterfly stages.
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len;
    const wLen = Complex.expI(angle);
    for (let start = 0; start < n; start += len) {
      let w = Complex.ONE;
      for (let k = 0; k < len / 2; k += 1) {
        const u = a[start + k];
        const v = a[start + k + len / 2].mul(w);
        a[start + k] = u.add(v);
        a[start + k + len / 2] = u.sub(v);
        w = w.mul(wLen);
      }
    }
  }

  if (inverse) {
    for (let i = 0; i < n; i += 1) {
      a[i] = a[i].scale(1 / n);
    }
  }
  return a;
}

export function fft(input: readonly Complex[]): Complex[] {
  return transform(input, false);
}

export function ifft(input: readonly Complex[]): Complex[] {
  return transform(input, true);
}

/** Naive O(n^2) DFT, used as a reference to test the FFT against. */
export function dft(input: readonly Complex[]): Complex[] {
  const n = input.length;
  const out: Complex[] = [];
  for (let k = 0; k < n; k += 1) {
    let sum = Complex.ZERO;
    for (let j = 0; j < n; j += 1) {
      sum = sum.add(input[j].mul(Complex.expI((-2 * Math.PI * k * j) / n)));
    }
    out.push(sum);
  }
  return out;
}

/** Convenience: wrap an array of reals as Complex. */
export function fromReal(values: readonly number[]): Complex[] {
  return values.map((v) => Complex.real(v));
}
