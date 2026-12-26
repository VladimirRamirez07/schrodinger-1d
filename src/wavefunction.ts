/**
 * Operations on a wavefunction: a Complex[] of amplitudes sampled on a Grid.
 *
 * The probability density is |psi(x)|^2. Observables use natural units (hbar = 1):
 * <x> is the density-weighted mean position, and <p> is computed in momentum space
 * from the FFT (Parseval), which is both exact for plane waves and cheap.
 */
import { Complex } from "./math/complex";
import { fft } from "./math/fft";
import { Grid } from "./grid";

export function probabilityDensity(psi: readonly Complex[]): number[] {
  return psi.map((a) => a.absSq());
}

/** L2 norm: sqrt(integral |psi|^2 dx). */
export function norm(psi: readonly Complex[], grid: Grid): number {
  let sum = 0;
  for (const a of psi) {
    sum += a.absSq();
  }
  return Math.sqrt(sum * grid.dx);
}

/** Return a copy scaled to unit norm. */
export function normalize(psi: readonly Complex[], grid: Grid): Complex[] {
  const z = norm(psi, grid);
  if (z < 1e-15) {
    throw new Error("Cannot normalize a zero wavefunction.");
  }
  return psi.map((a) => a.scale(1 / z));
}

/** Expectation of position, <x> = integral x |psi|^2 dx / integral |psi|^2 dx. */
export function expectationX(psi: readonly Complex[], grid: Grid): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < psi.length; i += 1) {
    const w = psi[i].absSq();
    num += grid.x[i] * w;
    den += w;
  }
  return num / den;
}

/** Expectation of momentum, <p> = integral k |psi_tilde(k)|^2 / integral |psi_tilde|^2. */
export function expectationP(psi: readonly Complex[], grid: Grid): number {
  const phi = fft(psi);
  let num = 0;
  let den = 0;
  for (let i = 0; i < phi.length; i += 1) {
    const w = phi[i].absSq();
    num += grid.k[i] * w;
    den += w;
  }
  return num / den;
}

/**
 * Total energy <H> = <p^2/2m> + <V>, in natural units (hbar = 1). The kinetic part
 * is evaluated in momentum space and the potential part in position space; both are
 * ratio-normalized, so the result is independent of the wavefunction's overall
 * scale.
 */
export function energy(
  psi: readonly Complex[],
  grid: Grid,
  potential: readonly number[],
  mass = 1,
): number {
  let vNum = 0;
  let den = 0;
  for (let i = 0; i < psi.length; i += 1) {
    const w = psi[i].absSq();
    vNum += potential[i] * w;
    den += w;
  }
  const phi = fft(psi);
  let tNum = 0;
  let tDen = 0;
  for (let i = 0; i < phi.length; i += 1) {
    const w = phi[i].absSq();
    tNum += ((grid.k[i] * grid.k[i]) / (2 * mass)) * w;
    tDen += w;
  }
  return vNum / den + tNum / tDen;
}
