/**
 * Interactive wave-packet laboratory. A Gaussian packet is evolved in real time
 * with the split-step propagator and drawn over the potential landscape, with a
 * handful of physics scenarios and a live readout of the observables.
 *
 * The rendering is deliberately hand-built on a 2D canvas: the potential is an
 * amber curve, the probability density a filled indigo-to-teal band, and the
 * real part of the wavefunction a faint tracing line so the phase is visible.
 */
import { Complex } from "../math/complex";
import { Grid } from "../grid";
import { gaussianPacket } from "../packet";
import { Propagator } from "../propagator";
import { ImaginaryTimePropagator } from "../groundstate";
import { transmissionReflection } from "../analysis";
import {
  barrier,
  freeParticle,
  harmonic,
  step,
  well,
} from "../potentials";
import {
  energy,
  expectationP,
  expectationX,
  norm,
  probabilityDensity,
} from "../wavefunction";

interface Launch {
  center: number;
  momentum: number;
  width: number;
}

interface Scenario {
  id: string;
  label: string;
  desc: string;
  potential: (grid: Grid) => number[];
  launch: Launch;
  /** Potential value mapped to the top of the plotting area. */
  vDisplayMax: number;
  /** Scattering scenarios report transmission/reflection about this boundary. */
  scattering?: number;
}

const GRID = new Grid(1024, -50, 50);
const DT = 0.004;

const SCENARIOS: Scenario[] = [
  {
    id: "free",
    label: "Free particle",
    desc: "Drifts right and spreads",
    potential: (g) => freeParticle(g),
    launch: { center: -22, momentum: 3, width: 2 },
    vDisplayMax: 10,
  },
  {
    id: "barrier",
    label: "Tunneling barrier",
    desc: "Part tunnels, part reflects",
    potential: (g) => barrier(g, { height: 6, width: 1.4, center: 0 }),
    launch: { center: -24, momentum: 3, width: 3 },
    vDisplayMax: 9,
    scattering: 0,
  },
  {
    id: "well",
    label: "Attractive well",
    desc: "Scatters through a dip",
    potential: (g) => well(g, { depth: 5, width: 6, center: 0 }),
    launch: { center: -24, momentum: 3, width: 2.5 },
    vDisplayMax: 9,
    scattering: 4,
  },
  {
    id: "step",
    label: "Potential step",
    desc: "Slows over a rising floor",
    potential: (g) => step(g, { height: 4, position: 0 }),
    launch: { center: -24, momentum: 3.4, width: 2.5 },
    vDisplayMax: 9,
    scattering: 0,
  },
  {
    id: "harmonic",
    label: "Harmonic trap",
    desc: "Swings back and forth",
    potential: (g) => harmonic(g, { omega: 0.35, center: 0 }),
    launch: { center: 16, momentum: 0, width: 2.2 },
    vDisplayMax: 55,
  },
];

interface State {
  scenario: Scenario;
  potential: number[];
  propagator: Propagator;
  imaginary: ImaginaryTimePropagator;
  psi: Complex[];
  momentum: number;
  width: number;
  speed: number;
  playing: boolean;
  relaxing: boolean;
  time: number;
  psiDisplayMax: number;
}

export function mountApp(root: HTMLElement): void {
  root.innerHTML = SHELL;

  const canvas = root.querySelector<HTMLCanvasElement>("#scene")!;
  const ctx = canvas.getContext("2d")!;
  const scenarioList = root.querySelector<HTMLDivElement>("#scenarios")!;
  const playBtn = root.querySelector<HTMLButtonElement>("#play")!;
  const resetBtn = root.querySelector<HTMLButtonElement>("#reset")!;
  const relaxBtn = root.querySelector<HTMLButtonElement>("#relax")!;
  const speedInput = root.querySelector<HTMLInputElement>("#speed")!;
  const momentumInput = root.querySelector<HTMLInputElement>("#momentum")!;
  const widthInput = root.querySelector<HTMLInputElement>("#width")!;
  const speedVal = root.querySelector<HTMLSpanElement>("#speed-val")!;
  const momentumVal = root.querySelector<HTMLSpanElement>("#momentum-val")!;
  const widthVal = root.querySelector<HTMLSpanElement>("#width-val")!;

  const mTime = root.querySelector<HTMLSpanElement>("#m-time")!;
  const mNorm = root.querySelector<HTMLSpanElement>("#m-norm")!;
  const mX = root.querySelector<HTMLSpanElement>("#m-x")!;
  const mP = root.querySelector<HTMLSpanElement>("#m-p")!;
  const mE = root.querySelector<HTMLSpanElement>("#m-e")!;
  const mT = root.querySelector<HTMLSpanElement>("#m-t")!;
  const mR = root.querySelector<HTMLSpanElement>("#m-r")!;

  const state: State = {
    scenario: SCENARIOS[0],
    potential: [],
    propagator: new Propagator(GRID, freeParticle(GRID), DT),
    imaginary: new ImaginaryTimePropagator(GRID, freeParticle(GRID), DT),
    psi: [],
    momentum: SCENARIOS[0].launch.momentum,
    width: SCENARIOS[0].launch.width,
    speed: 4,
    playing: true,
    relaxing: false,
    time: 0,
    psiDisplayMax: 1,
  };

  // Scenario buttons.
  for (const scenario of SCENARIOS) {
    const btn = document.createElement("button");
    btn.className = "scenario";
    btn.dataset.id = scenario.id;
    btn.innerHTML = `<span class="label">${scenario.label}</span><span class="desc">${scenario.desc}</span>`;
    btn.addEventListener("click", () => selectScenario(scenario));
    scenarioList.appendChild(btn);
  }

  function rebuildPacket(): void {
    const psi = gaussianPacket(GRID, {
      center: state.scenario.launch.center,
      momentum: state.momentum,
      width: state.width,
    });
    state.psi = psi;
    state.time = 0;
    const density = probabilityDensity(psi);
    state.psiDisplayMax = Math.max(...density) * 1.08;
  }

  function setRelaxing(on: boolean): void {
    state.relaxing = on;
    relaxBtn.textContent = on ? "Relaxing…" : "Relax to ground state";
    relaxBtn.classList.toggle("primary", on);
  }

  function selectScenario(scenario: Scenario): void {
    state.scenario = scenario;
    state.potential = scenario.potential(GRID);
    state.propagator = new Propagator(GRID, state.potential, DT);
    state.imaginary = new ImaginaryTimePropagator(GRID, state.potential, DT);
    state.momentum = scenario.launch.momentum;
    state.width = scenario.launch.width;
    momentumInput.value = String(state.momentum);
    widthInput.value = String(state.width);
    setRelaxing(false);
    syncLabels();
    rebuildPacket();
    for (const el of scenarioList.querySelectorAll(".scenario")) {
      el.classList.toggle(
        "active",
        (el as HTMLElement).dataset.id === scenario.id,
      );
    }
  }

  function syncLabels(): void {
    speedVal.textContent = `${state.speed} steps/frame`;
    momentumVal.textContent = state.momentum.toFixed(1);
    widthVal.textContent = state.width.toFixed(1);
  }

  playBtn.addEventListener("click", () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? "Pause" : "Play";
    playBtn.classList.toggle("primary", !state.playing);
  });

  resetBtn.addEventListener("click", () => {
    setRelaxing(false);
    rebuildPacket();
  });

  relaxBtn.addEventListener("click", () => {
    setRelaxing(!state.relaxing);
    if (state.relaxing && !state.playing) {
      state.playing = true;
      playBtn.textContent = "Pause";
      playBtn.classList.remove("primary");
    }
  });

  speedInput.addEventListener("input", () => {
    state.speed = Number(speedInput.value);
    syncLabels();
  });

  momentumInput.addEventListener("input", () => {
    state.momentum = Number(momentumInput.value);
    syncLabels();
    rebuildPacket();
  });

  widthInput.addEventListener("input", () => {
    state.width = Number(widthInput.value);
    syncLabels();
    rebuildPacket();
  });

  // --- Rendering ---------------------------------------------------------
  const CSS_W = 880;
  const CSS_H = 420;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CSS_W * dpr;
  canvas.height = CSS_H * dpr;
  canvas.style.aspectRatio = `${CSS_W} / ${CSS_H}`;
  ctx.scale(dpr, dpr);

  const PAD = 12;
  const baselineY = CSS_H * 0.84;
  const psiHeight = CSS_H * 0.66;
  const vHeight = CSS_H * 0.58;

  function xToPixel(index: number): number {
    return PAD + (index / (GRID.n - 1)) * (CSS_W - 2 * PAD);
  }

  function draw(): void {
    ctx.clearRect(0, 0, CSS_W, CSS_H);

    // Faint horizontal grid + zero baseline.
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i += 1) {
      const y = baselineY - (psiHeight * i) / 4;
      ctx.beginPath();
      ctx.moveTo(PAD, y);
      ctx.lineTo(CSS_W - PAD, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(PAD, baselineY);
    ctx.lineTo(CSS_W - PAD, baselineY);
    ctx.stroke();

    // Potential landscape (amber).
    const vMax = state.scenario.vDisplayMax;
    ctx.beginPath();
    for (let i = 0; i < GRID.n; i += 1) {
      const v = Math.max(0, Math.min(state.potential[i], vMax));
      const y = baselineY - (v / vMax) * vHeight;
      const px = xToPixel(i);
      if (i === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = "rgba(242,180,91,0.85)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineTo(CSS_W - PAD, baselineY);
    ctx.lineTo(PAD, baselineY);
    ctx.closePath();
    ctx.fillStyle = "rgba(242,180,91,0.06)";
    ctx.fill();

    const density = probabilityDensity(state.psi);

    // Faint real-part tracing (phase).
    ctx.beginPath();
    const reScale = Math.sqrt(state.psiDisplayMax) * 1.1;
    for (let i = 0; i < GRID.n; i += 1) {
      const y = baselineY - (state.psi[i].re / reScale) * (psiHeight * 0.5);
      const px = xToPixel(i);
      if (i === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = "rgba(124,147,255,0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Probability density (filled indigo-to-teal band).
    const grad = ctx.createLinearGradient(0, baselineY - psiHeight, 0, baselineY);
    grad.addColorStop(0, "rgba(52,211,180,0.55)");
    grad.addColorStop(1, "rgba(124,147,255,0.12)");
    ctx.beginPath();
    ctx.moveTo(PAD, baselineY);
    for (let i = 0; i < GRID.n; i += 1) {
      const d = Math.min(density[i] / state.psiDisplayMax, 1.15);
      const y = baselineY - d * psiHeight;
      ctx.lineTo(xToPixel(i), y);
    }
    ctx.lineTo(CSS_W - PAD, baselineY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < GRID.n; i += 1) {
      const d = Math.min(density[i] / state.psiDisplayMax, 1.15);
      const y = baselineY - d * psiHeight;
      const px = xToPixel(i);
      if (i === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = "rgba(124,147,255,0.95)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mean-position marker.
    const xm = expectationX(state.psi, GRID);
    const idx = ((xm - GRID.xmin) / (GRID.xmax - GRID.xmin)) * (GRID.n - 1);
    const mx = xToPixel(Math.max(0, Math.min(idx, GRID.n - 1)));
    ctx.strokeStyle = "rgba(52,211,180,0.7)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(mx, baselineY - psiHeight);
    ctx.lineTo(mx, baselineY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function updateMetrics(): void {
    const n = norm(state.psi, GRID);
    mTime.textContent = state.time.toFixed(2);
    mNorm.textContent = n.toFixed(4);
    mNorm.classList.toggle("warn", Math.abs(n - 1) > 0.01);
    mX.textContent = expectationX(state.psi, GRID).toFixed(2);
    mP.textContent = expectationP(state.psi, GRID).toFixed(2);
    mE.textContent = energy(state.psi, GRID, state.potential).toFixed(3);

    if (state.scenario.scattering !== undefined && !state.relaxing) {
      const { transmission, reflection } = transmissionReflection(
        state.psi,
        GRID,
        state.scenario.scattering,
      );
      mT.textContent = transmission.toFixed(3);
      mR.textContent = reflection.toFixed(3);
    } else {
      mT.textContent = "—";
      mR.textContent = "—";
    }
  }

  let frame = 0;
  function loop(): void {
    if (state.playing) {
      for (let s = 0; s < state.speed; s += 1) {
        state.psi = state.relaxing
          ? state.imaginary.step(state.psi)
          : state.propagator.step(state.psi);
      }
      state.time += state.speed * DT;
      if (state.relaxing) {
        // The ground state can peak higher than the launch packet; grow the
        // vertical scale to fit it without jitter.
        const peak = Math.max(...probabilityDensity(state.psi));
        state.psiDisplayMax = Math.max(state.psiDisplayMax, peak * 1.08);
      }
    }
    draw();
    // The observable readout is cheaper to refresh a few times a second.
    frame += 1;
    if (frame % 4 === 0) updateMetrics();
    requestAnimationFrame(loop);
  }

  selectScenario(SCENARIOS[0]);
  updateMetrics();
  requestAnimationFrame(loop);
}

const SHELL = `
  <header class="masthead">
    <div>
      <h1>Schrodinger 1D <span>— wave packet laboratory</span></h1>
    </div>
    <p>A Gaussian packet evolved in real time by the split-step Fourier method, drawn over its potential.</p>
  </header>
  <div class="layout">
    <section class="stage">
      <div class="canvas-frame">
        <canvas id="scene"></canvas>
      </div>
      <div class="legend">
        <span class="key"><span class="swatch fill" style="background:linear-gradient(180deg,#34d3b4,#7c93ff)"></span>|psi(x)|&sup2; probability density</span>
        <span class="key"><span class="swatch" style="background:#f2b45b"></span>V(x) potential</span>
        <span class="key"><span class="swatch" style="background:rgba(124,147,255,0.4)"></span>Re psi(x)</span>
        <span class="key"><span class="swatch" style="background:#34d3b4"></span>&lt;x&gt; mean position</span>
      </div>
    </section>
    <aside class="panel">
      <div class="card">
        <h2>Scenario</h2>
        <div class="scenarios" id="scenarios"></div>
      </div>
      <div class="card">
        <h2>Transport</h2>
        <div class="transport">
          <button class="btn primary" id="play">Pause</button>
          <button class="btn" id="reset">Reset</button>
        </div>
        <div class="control">
          <label>Speed <span class="value" id="speed-val">4 steps/frame</span></label>
          <input type="range" id="speed" min="1" max="12" step="1" value="4" />
        </div>
        <button class="btn wide" id="relax">Relax to ground state</button>
      </div>
      <div class="card">
        <h2>Initial packet</h2>
        <div class="control">
          <label>Momentum k&#8320; <span class="value" id="momentum-val">3.0</span></label>
          <input type="range" id="momentum" min="-6" max="6" step="0.1" value="3" />
        </div>
        <div class="control">
          <label>Width &sigma; <span class="value" id="width-val">2.0</span></label>
          <input type="range" id="width" min="0.8" max="6" step="0.1" value="2" />
        </div>
      </div>
      <div class="card">
        <h2>Observables</h2>
        <div class="readout">
          <div class="metric"><div class="name">Time</div><div class="num" id="m-time">0.00</div></div>
          <div class="metric"><div class="name">Norm</div><div class="num" id="m-norm">1.0000</div></div>
          <div class="metric"><div class="name">&lt;x&gt;</div><div class="num" id="m-x">0.00</div></div>
          <div class="metric"><div class="name">&lt;p&gt;</div><div class="num" id="m-p">0.00</div></div>
          <div class="metric"><div class="name">Energy</div><div class="num" id="m-e">0.000</div></div>
          <div class="metric"></div>
          <div class="metric"><div class="name">Transmission</div><div class="num" id="m-t">&mdash;</div></div>
          <div class="metric"><div class="name">Reflection</div><div class="num" id="m-r">&mdash;</div></div>
        </div>
      </div>
    </aside>
  </div>
`;
