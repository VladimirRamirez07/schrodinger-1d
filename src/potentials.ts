/**
 * Potentials V(x) sampled on a grid, returned as plain number arrays. These are
 * the stages a wave packet moves through: free space, a rectangular barrier (for
 * tunneling), a finite square well, and a harmonic trap.
 */
import { Grid } from "./grid";

/** V = 0 everywhere. */
export function freeParticle(grid: Grid): number[] {
  return grid.x.map(() => 0);
}

export interface BarrierOptions {
  height: number;
  width: number;
  center?: number;
}

/** A rectangular barrier of the given height and width. */
export function barrier(grid: Grid, { height, width, center = 0 }: BarrierOptions): number[] {
  const half = width / 2;
  return grid.x.map((x) => (Math.abs(x - center) <= half ? height : 0));
}

export interface WellOptions {
  depth: number;
  width: number;
  center?: number;
}

/** A finite square well of the given depth (V = -depth inside). */
export function well(grid: Grid, { depth, width, center = 0 }: WellOptions): number[] {
  const half = width / 2;
  return grid.x.map((x) => (Math.abs(x - center) <= half ? -depth : 0));
}

export interface HarmonicOptions {
  omega: number;
  center?: number;
  mass?: number;
}

/** A harmonic trap V = 1/2 m omega^2 (x - center)^2. */
export function harmonic(grid: Grid, { omega, center = 0, mass = 1 }: HarmonicOptions): number[] {
  return grid.x.map((x) => 0.5 * mass * omega * omega * (x - center) ** 2);
}

export interface StepOptions {
  height: number;
  position?: number;
}

/** A potential step: V = height for x >= position, else 0. */
export function step(grid: Grid, { height, position = 0 }: StepOptions): number[] {
  return grid.x.map((x) => (x >= position ? height : 0));
}
