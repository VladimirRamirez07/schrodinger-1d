/**
 * A 1D periodic spatial grid and its matching momentum grid.
 *
 * The domain [xmin, xmax) is sampled at n equally spaced points (n a power of two
 * for the FFT). The last point is excluded so the grid is periodic, which is what
 * the FFT assumes. The momentum grid holds the angular wavenumbers k in FFT order
 * (0, positive, then negative), so fft(psi)[i] corresponds to k[i].
 */
import { isPowerOfTwo } from "./math/fft";

export class Grid {
  readonly n: number;
  readonly xmin: number;
  readonly xmax: number;
  readonly length: number;
  readonly dx: number;
  readonly x: number[];
  /** Angular wavenumbers in FFT order; use with fft(psi). */
  readonly k: number[];

  constructor(n: number, xmin: number, xmax: number) {
    if (!isPowerOfTwo(n)) {
      throw new Error(`Grid size must be a power of two, got ${n}.`);
    }
    if (xmax <= xmin) {
      throw new Error("xmax must be greater than xmin.");
    }
    this.n = n;
    this.xmin = xmin;
    this.xmax = xmax;
    this.length = xmax - xmin;
    this.dx = this.length / n;

    this.x = new Array<number>(n);
    for (let i = 0; i < n; i += 1) {
      this.x[i] = xmin + i * this.dx;
    }

    this.k = new Array<number>(n);
    const dk = (2 * Math.PI) / this.length;
    for (let i = 0; i < n; i += 1) {
      this.k[i] = (i < n / 2 ? i : i - n) * dk;
    }
  }
}
