/**
 * Immutable complex number.
 *
 * The wavefunction is a complex field and the FFT, propagator and observables are
 * all built on complex arithmetic, so this is the foundation of the solver. Every
 * operation returns a new instance rather than mutating.
 */
export class Complex {
  constructor(
    public readonly re: number,
    public readonly im: number = 0,
  ) {}

  static readonly ZERO = new Complex(0, 0);
  static readonly ONE = new Complex(1, 0);
  static readonly I = new Complex(0, 1);

  static real(re: number): Complex {
    return new Complex(re, 0);
  }

  /** e^(i*theta), the unit-length phase factor used throughout. */
  static expI(theta: number): Complex {
    return new Complex(Math.cos(theta), Math.sin(theta));
  }

  add(other: Complex): Complex {
    return new Complex(this.re + other.re, this.im + other.im);
  }

  sub(other: Complex): Complex {
    return new Complex(this.re - other.re, this.im - other.im);
  }

  mul(other: Complex): Complex {
    return new Complex(
      this.re * other.re - this.im * other.im,
      this.re * other.im + this.im * other.re,
    );
  }

  /** Multiply by a real scalar. */
  scale(scalar: number): Complex {
    return new Complex(this.re * scalar, this.im * scalar);
  }

  conjugate(): Complex {
    return new Complex(this.re, -this.im);
  }

  /** Squared magnitude |z|^2 (the probability density weight). */
  absSq(): number {
    return this.re * this.re + this.im * this.im;
  }

  abs(): number {
    return Math.hypot(this.re, this.im);
  }

  phase(): number {
    return Math.atan2(this.im, this.re);
  }

  equals(other: Complex, epsilon = 1e-9): boolean {
    return Math.abs(this.re - other.re) <= epsilon && Math.abs(this.im - other.im) <= epsilon;
  }

  toString(): string {
    const sign = this.im >= 0 ? "+" : "-";
    return `${this.re}${sign}${Math.abs(this.im)}i`;
  }
}
