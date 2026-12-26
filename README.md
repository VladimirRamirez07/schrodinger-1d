# schrodinger-1d

A 1D Schrodinger equation solver built from scratch in TypeScript: a hand-written
FFT, a split-step Fourier propagator for the dynamics, ground states by
imaginary-time evolution, and an interactive animation (tunneling, wells, the
harmonic oscillator). No numerical libraries.

Part of a computational-science series alongside a CPU ray tracer, a CHIP-8
emulator, a 2D physics engine, a quantum simulator and a quantum VM.

## Status

Phase 0 (foundation) is in place: the TypeScript + Vite + Vitest toolchain,
complex-number math and continuous integration. See `docs/ROADMAP.md` for the
plan.

## Getting started

Requires Node.js 20 or newer.

    npm install
    npm run dev        # start the demo at http://localhost:5173

Development tasks:

    npm test           # run the test suite
    npm run typecheck
    npm run build

## License

MIT. See `LICENSE`.
