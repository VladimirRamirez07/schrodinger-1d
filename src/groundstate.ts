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

  const halfPotential = potential.map((v) => Math.exp((-v * dt) / 2));
  const kinetic = grid.k.map((k) => Math.exp((-(k * k) / (2 * mass)) * dt));

  // A broad Gaussian overlaps every reasonable ground state, giving the
  // projection something to converge from.
  const sigma = (grid.xmax - grid.xmin) / 8;
  let psi = normalize(
    grid.x.map((x) => Complex.real(Math.exp(-(x * x) / (2 * sigma * sigma)))),
    grid,
  );

  let previousEnergy = Infinity;
  let iterations = 0;
  let converged = false;
  for (; iterations < maxSteps; iterations += 1) {
    let a = psi.map((z, i) => z.scale(halfPotential[i]));
    const phi = fft(a).map((z, i) => z.scale(kinetic[i]));
    a = ifft(phi).map((z, i) => z.scale(halfPotential[i]));
    psi = normalize(a, grid);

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
