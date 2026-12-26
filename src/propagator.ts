/**
 * Time-dependent Schrodinger equation propagator by the split-step Fourier method
 * (symmetric Strang splitting), in natural units (hbar = 1).
 *
 *   i d/dt psi = (p^2/2m + V) psi
 *
 * The potential acts in position space and the kinetic term in momentum space, so
 * each step is: half a potential phase, FFT, a full kinetic phase, inverse FFT,
 * then the other half of the potential phase. Every factor is a pure phase or an
 * FFT, so the method is unitary and conserves the norm, and the symmetric split is
 * second-order accurate in dt. Phase factors are precomputed once.
 */
import { Complex } from "./math/complex";
import { fft, ifft } from "./math/fft";
import { Grid } from "./grid";

export class Propagator {
  readonly dt: number;
  private readonly halfPotential: Complex[];
  private readonly kinetic: Complex[];

  constructor(grid: Grid, potential: readonly number[], dt: number, mass = 1) {
    if (potential.length !== grid.n) {
      throw new Error("Potential length must match the grid size.");
    }
    this.dt = dt;
    // exp(-i V dt/2) in position space.
    this.halfPotential = potential.map((v) => Complex.expI((-v * dt) / 2));
    // exp(-i (k^2 / 2m) dt) in momentum space.
    this.kinetic = grid.k.map((k) => Complex.expI((-(k * k) / (2 * mass)) * dt));
  }

  /** Advance the wavefunction by one time step; returns a new array. */
  step(psi: readonly Complex[]): Complex[] {
    let a = psi.map((z, i) => z.mul(this.halfPotential[i]));
    const phi = fft(a).map((z, i) => z.mul(this.kinetic[i]));
    a = ifft(phi).map((z, i) => z.mul(this.halfPotential[i]));
    return a;
  }

  /** Advance by `count` steps. */
  steps(psi: readonly Complex[], count: number): Complex[] {
    let a = psi.slice();
    for (let s = 0; s < count; s += 1) {
      a = this.step(a);
    }
    return a;
  }
}
