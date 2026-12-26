/**
 * Ground state by imaginary-time evolution.
 *
 * Substituting t -> -i*tau in the Schrodinger equation turns the oscillating
 * factors exp(-i E tau) into decaying ones exp(-E tau). Propagating any starting
 * guess in imaginary time therefore damps every energy eigenstate by its own
 * energy, so the lowest one survives relative to the rest; renormalizing after
 * each step keeps it finite and converges to the ground state. The split-step
 * structure is reused, but the phase factors become real decays.
 */
import { Complex } from "./math/complex";
import { fft, ifft } from "./math/fft";
import { Grid } from "./grid";
import { energy, normalize } from "./wavefunction";

/**
 * One imaginary-time step of the split-step method: half a potential decay, FFT,
 * a kinetic decay, inverse FFT, the other half of the potential decay, then
 * renormalize so the surviving state stays a probability distribution.
 */
export class ImaginaryTimePropagator {
  readonly dt: number;
  private readonly grid: Grid;
  private readonly halfPotential: number[];
  private readonly kinetic: number[];

  constructor(grid: Grid, potential: readonly number[], dt: number, mass = 1) {
    if (potential.length !== grid.n) {
      throw new Error("Potential length must match the grid size.");
    }
    this.dt = dt;
    this.grid = grid;
    this.halfPotential = potential.map((v) => Math.exp((-v * dt) / 2));
    this.kinetic = grid.k.map((k) => Math.exp((-(k * k) / (2 * mass)) * dt));
  }

  step(psi: readonly Complex[]): Complex[] {
    let a = psi.map((z, i) => z.scale(this.halfPotential[i]));
    const phi = fft(a).map((z, i) => z.scale(this.kinetic[i]));
    a = ifft(phi).map((z, i) => z.scale(this.halfPotential[i]));
    return normalize(a, this.grid);
  }
}

/** A broad Gaussian overlaps every reasonable ground state. */
export function broadGuess(grid: Grid): Complex[] {
  const sigma = (grid.xmax - grid.xmin) / 8;
  return normalize(
    grid.x.map((x) => Complex.real(Math.exp(-(x * x) / (2 * sigma * sigma)))),
    grid,
  );
}

export interface GroundStateOptions {
  dt?: number;
  maxSteps?: number;
  tolerance?: number;
  mass?: number;
}

export interface GroundStateResult {
  psi: Complex[];
  energy: number;
  iterations: number;
  converged: boolean;
}

export function groundState(
  grid: Grid,
  potential: readonly number[],
  options: GroundStateOptions = {},
): GroundStateResult {
  if (potential.length !== grid.n) {
    throw new Error("Potential length must match the grid size.");
  }
  const { dt = 0.02, maxSteps = 5000, tolerance = 1e-9, mass = 1 } = options;

  const propagator = new ImaginaryTimePropagator(grid, potential, dt, mass);
  let psi = broadGuess(grid);

  let previousEnergy = Infinity;
  let iterations = 0;
  let converged = false;
  for (; iterations < maxSteps; iterations += 1) {
    psi = propagator.step(psi);
    const current = energy(psi, grid, potential, mass);
    if (Math.abs(current - previousEnergy) < tolerance) {
      iterations += 1;
      converged = true;
      previousEnergy = current;
      break;
    }
    previousEnergy = current;
  }

  return { psi, energy: previousEnergy, iterations, converged };
}
