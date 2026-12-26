/**
 * Initial states. A Gaussian wave packet is the standard starting point: a lump
 * of probability of width sigma centered at x0, carrying mean momentum k0. It is
 * built from the minimum-uncertainty form and normalized on the grid.
 *
 *   psi(x) = exp(-(x - x0)^2 / (4 sigma^2)) * e^{i k0 x}
 */
import { Complex } from "./math/complex";
import { Grid } from "./grid";
import { normalize } from "./wavefunction";

export interface PacketOptions {
  /** Center position. */
  center: number;
  /** Mean momentum (hbar = 1, so the de Broglie wavenumber). */
  momentum: number;
  /** Position standard deviation. */
  width: number;
}

export function gaussianPacket(grid: Grid, { center, momentum, width }: PacketOptions): Complex[] {
  if (width <= 0) {
    throw new Error("Packet width must be positive.");
  }
  const raw = grid.x.map((x) => {
    const envelope = Math.exp(-((x - center) ** 2) / (4 * width * width));
    return Complex.expI(momentum * x).scale(envelope);
  });
  return normalize(raw, grid);
}
