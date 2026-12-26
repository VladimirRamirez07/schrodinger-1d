# Roadmap

Built in small, verifiable phases. Each phase ends with passing tests and a
commit; feature phases are developed on their own branch and merged through a
pull request. The solver core has no browser dependency and is fully
unit-tested.

- [x] Phase 0 - Foundation: TypeScript, Vite, Vitest, complex-number math, CI.
- [ ] Phase 1 - FFT from scratch (Cooley-Tukey) with an inverse, tested against a
      direct DFT.
- [ ] Phase 2 - Grid and wavefunction: complex field, probability density,
      normalization and observables (norm, <x>, <p>).
- [ ] Phase 3 - Potentials (free, barrier, well, harmonic) and Gaussian wave
      packets.
- [ ] Phase 4 - Split-step Fourier TDSE propagator; verify norm conservation and
      free-packet spreading.
- [ ] Phase 5 - Ground state via imaginary-time evolution; check the harmonic
      oscillator energy.
- [ ] Phase 6 - Interactive animation: a canvas view of the probability density
      with the potential overlaid and controls.
- [ ] Phase 7 - Scenarios (tunneling, harmonic, scattering) and an observables
      panel.
- [ ] Phase 8 - Polish: README gallery, animation GIF and documentation.
