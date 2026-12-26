/**
 * Scattering observables. For a packet launched toward an obstacle at some
 * boundary, the probability that ends up on the far side is the transmission
 * coefficient and the probability that stays behind is the reflection
 * coefficient. These are only physically meaningful once the packet has finished
 * interacting and the transmitted and reflected parts have separated.
 */
import { Complex } from "./math/complex";
import { Grid } from "./grid";
import { probabilityDensity } from "./wavefunction";

/** Probability found at positions x > boundary, normalized by the total. */
export function probabilityBeyond(
  psi: readonly Complex[],
  grid: Grid,
  boundary: number,
): number {
  const density = probabilityDensity(psi);
  let beyond = 0;
  let total = 0;
  for (let i = 0; i < grid.n; i += 1) {
    const w = density[i];
    total += w;
    if (grid.x[i] > boundary) beyond += w;
  }
  return total === 0 ? 0 : beyond / total;
}

export interface Scattering {
  transmission: number;
  reflection: number;
}

/**
 * Split the probability about `boundary` into the part that has crossed it
 * (transmission) and the part that has not (reflection). The two sum to 1.
 */
export function transmissionReflection(
  psi: readonly Complex[],
  grid: Grid,
  boundary = 0,
): Scattering {
  const transmission = probabilityBeyond(psi, grid, boundary);
  return { transmission, reflection: 1 - transmission };
}
