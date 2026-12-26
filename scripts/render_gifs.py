#!/usr/bin/env python3
"""
Render README gallery GIFs for schrodinger-1d.

This reproduces the project's split-step Fourier physics with numpy (same FFT
convention and parameters as the TypeScript engine) and draws each scenario with
cairo in the same visual language as the web UI: an amber potential curve, an
indigo-to-teal probability band, a faint real-part phase line and a dashed mean
position marker. Frames are assembled into GIFs with ffmpeg.
"""
import math
import os
import shutil
import subprocess
import tempfile

import cairocffi as cairo
import numpy as np

# --- Grid and engine (mirrors src/) ---------------------------------------
N = 1024
XMIN, XMAX = -50.0, 50.0
LENGTH = XMAX - XMIN
DX = LENGTH / N
DT = 0.004

X = XMIN + np.arange(N) * DX
_idx = np.arange(N)
K = np.where(_idx < N / 2, _idx, _idx - N) * (2 * math.pi / LENGTH)


def gaussian_packet(center, momentum, width):
    envelope = np.exp(-((X - center) ** 2) / (4 * width * width))
    psi = envelope * np.exp(1j * momentum * X)
    nrm = math.sqrt(np.sum(np.abs(psi) ** 2) * DX)
    return psi / nrm


def make_step_factors(potential):
    half_v = np.exp(-1j * potential * DT / 2)
    kin = np.exp(-1j * (K * K / 2) * DT)
    return half_v, kin


def step(psi, half_v, kin):
    a = psi * half_v
    a = np.fft.fft(a) * kin
    a = np.fft.ifft(a) * half_v
    return a


def observables(psi, potential):
    dens = np.abs(psi) ** 2
    total = np.sum(dens)
    norm = math.sqrt(total * DX)
    x_mean = np.sum(X * dens) / total
    phi = np.fft.fft(psi)
    pw = np.abs(phi) ** 2
    pden = np.sum(pw)
    p_mean = np.sum(K * pw) / pden
    v_mean = np.sum(potential * dens) / total
    t_mean = np.sum((K * K / 2) * pw) / pden
    return norm, x_mean, p_mean, v_mean + t_mean


# --- Potentials ------------------------------------------------------------
def free_particle():
    return np.zeros(N)


def barrier(height, width, center=0.0):
    return np.where(np.abs(X - center) <= width / 2, height, 0.0)


def well(depth, width, center=0.0):
    return np.where(np.abs(X - center) <= width / 2, -depth, 0.0)


def harmonic(omega, center=0.0):
    return 0.5 * omega * omega * (X - center) ** 2


def step_potential(height, position=0.0):
    return np.where(X >= position, height, 0.0)


# --- Scenarios -------------------------------------------------------------
SCENARIOS = [
    dict(id="free", label="Free particle", desc="Drifts right and spreads",
         V=free_particle(), center=-22, k=3.0, sigma=2.0, vmax=10,
         scatter=None, total=15.0, frames=100),
    dict(id="barrier", label="Tunneling barrier", desc="Part tunnels, part reflects",
         V=barrier(6, 1.4), center=-24, k=3.0, sigma=3.0, vmax=9,
         scatter=0.0, total=17.0, frames=110),
    dict(id="well", label="Attractive well", desc="Scatters through a dip",
         V=well(5, 6), center=-24, k=3.0, sigma=2.5, vmax=9,
         scatter=4.0, total=17.0, frames=110),
    dict(id="step", label="Potential step", desc="Slows over a rising floor",
         V=step_potential(4), center=-24, k=3.4, sigma=2.5, vmax=9,
         scatter=0.0, total=16.0, frames=105),
    dict(id="harmonic", label="Harmonic trap", desc="Swings back and forth",
         V=harmonic(0.35), center=16, k=0.0, sigma=2.2, vmax=55,
         scatter=None, total=18.0, frames=110),
]

# --- Rendering -------------------------------------------------------------
W, H = 760, 400
PAD = 18
PLOT_TOP = 70
PLOT_BOTTOM = H - 36
PLOT_H = PLOT_BOTTOM - PLOT_TOP
BASELINE = PLOT_TOP + 0.86 * PLOT_H
PSI_H = 0.80 * PLOT_H
V_H = 0.66 * PLOT_H

BG = (10 / 255, 12 / 255, 18 / 255)
TEXT = (232 / 255, 235 / 255, 244 / 255)
MUTED = (154 / 255, 163 / 255, 184 / 255)
FAINT = (100 / 255, 110 / 255, 134 / 255)
AMBER = (242 / 255, 180 / 255, 91 / 255)
INDIGO = (124 / 255, 147 / 255, 255 / 255)
TEAL = (52 / 255, 211 / 255, 180 / 255)


def x_px(i):
    return PAD + (i / (N - 1)) * (W - 2 * PAD)


def render(ctx, psi, sc, t):
    # Background.
    ctx.set_source_rgb(*BG)
    ctx.rectangle(0, 0, W, H)
    ctx.fill()

    # Header.
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(19)
    ctx.set_source_rgb(*TEXT)
    ctx.move_to(PAD, 32)
    ctx.show_text(sc["label"])
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(12)
    ctx.set_source_rgb(*FAINT)
    ctx.move_to(PAD, 50)
    ctx.show_text(sc["desc"])

    # Observables strip (right aligned, monospace).
    norm, xm, pm, en = observables(psi, sc["V"])
    parts = [f"t {t:5.2f}", f"norm {norm:.4f}", f"<x> {xm:6.2f}",
             f"<p> {pm:5.2f}", f"E {en:6.3f}"]
    if sc["scatter"] is not None:
        dens = np.abs(psi) ** 2
        tr = np.sum(dens[X > sc["scatter"]]) / np.sum(dens)
        parts.append(f"T {tr:.2f}")
        parts.append(f"R {1 - tr:.2f}")
    line = "   ".join(parts)
    ctx.select_font_face("DejaVu Sans Mono", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(11)
    ext = ctx.text_extents(line)
    ctx.set_source_rgb(*MUTED)
    ctx.move_to(W - PAD - ext[2], 44)
    ctx.show_text(line)

    # Gridlines + baseline.
    ctx.set_line_width(1)
    ctx.set_source_rgba(1, 1, 1, 0.05)
    for i in range(1, 5):
        y = BASELINE - PSI_H * i / 4
        ctx.move_to(PAD, y)
        ctx.line_to(W - PAD, y)
        ctx.stroke()
    ctx.set_source_rgba(1, 1, 1, 0.14)
    ctx.move_to(PAD, BASELINE)
    ctx.line_to(W - PAD, BASELINE)
    ctx.stroke()

    # Potential.
    vmax = sc["vmax"]
    V = np.clip(sc["V"], 0, vmax)
    ctx.new_path()
    for i in range(N):
        y = BASELINE - (V[i] / vmax) * V_H
        (ctx.move_to if i == 0 else ctx.line_to)(x_px(i), y)
    ctx.set_source_rgba(*AMBER, 0.85)
    ctx.set_line_width(1.5)
    ctx.stroke_preserve()
    ctx.line_to(W - PAD, BASELINE)
    ctx.line_to(PAD, BASELINE)
    ctx.close_path()
    ctx.set_source_rgba(*AMBER, 0.06)
    ctx.fill()

    dens = np.abs(psi) ** 2
    psi_max = render.psi_max

    # Real-part phase line.
    re_scale = math.sqrt(psi_max) * 1.1
    ctx.new_path()
    for i in range(N):
        y = BASELINE - (psi[i].real / re_scale) * (PSI_H * 0.5)
        (ctx.move_to if i == 0 else ctx.line_to)(x_px(i), y)
    ctx.set_source_rgba(*INDIGO, 0.28)
    ctx.set_line_width(1)
    ctx.stroke()

    # Probability density band (gradient fill).
    grad = cairo.LinearGradient(0, BASELINE - PSI_H, 0, BASELINE)
    grad.add_color_stop_rgba(0, *TEAL, 0.55)
    grad.add_color_stop_rgba(1, *INDIGO, 0.12)
    ctx.new_path()
    ctx.move_to(PAD, BASELINE)
    for i in range(N):
        d = min(dens[i] / psi_max, 1.15)
        ctx.line_to(x_px(i), BASELINE - d * PSI_H)
    ctx.line_to(W - PAD, BASELINE)
    ctx.close_path()
    ctx.set_source(grad)
    ctx.fill()

    ctx.new_path()
    for i in range(N):
        d = min(dens[i] / psi_max, 1.15)
        (ctx.move_to if i == 0 else ctx.line_to)(x_px(i), BASELINE - d * PSI_H)
    ctx.set_source_rgba(*INDIGO, 0.95)
    ctx.set_line_width(1.6)
    ctx.stroke()

    # Mean-position marker.
    idx = (xm - XMIN) / (XMAX - XMIN) * (N - 1)
    mx = x_px(max(0, min(idx, N - 1)))
    ctx.set_source_rgba(*TEAL, 0.7)
    ctx.set_dash([3, 4])
    ctx.set_line_width(1)
    ctx.move_to(mx, BASELINE - PSI_H)
    ctx.line_to(mx, BASELINE)
    ctx.stroke()
    ctx.set_dash([])

    # Legend.
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(10.5)
    ctx.set_source_rgb(*MUTED)
    ctx.move_to(PAD, H - 12)
    ctx.show_text("|psi(x)|\u00b2 probability    V(x) potential    Re psi(x)    <x> mean position")


def build_scenario(sc, outdir):
    psi = gaussian_packet(sc["center"], sc["k"], sc["sigma"])
    render.psi_max = float(np.max(np.abs(psi) ** 2) * 1.08)
    half_v, kin = make_step_factors(sc["V"])
    spf = max(1, round(sc["total"] / (sc["frames"] * DT)))

    frames_dir = os.path.join(outdir, f"_frames_{sc['id']}")
    os.makedirs(frames_dir, exist_ok=True)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)

    t = 0.0
    for f in range(sc["frames"]):
        render(ctx, psi, sc, t)
        surface.write_to_png(os.path.join(frames_dir, f"f{f:04d}.png"))
        for _ in range(spf):
            psi = step(psi, half_v, kin)
        t += spf * DT

    gif_path = os.path.join(outdir, f"{sc['id']}.gif")
    palette = os.path.join(frames_dir, "palette.png")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "18",
         "-i", os.path.join(frames_dir, "f%04d.png"),
         "-vf", "palettegen=max_colors=128", palette], check=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "18",
         "-i", os.path.join(frames_dir, "f%04d.png"), "-i", palette,
         "-lavfi", "paletteuse=dither=bayer:bayer_scale=3", gif_path], check=True)
    shutil.rmtree(frames_dir)
    size_kb = os.path.getsize(gif_path) // 1024
    print(f"  {sc['id']:9s} -> {gif_path}  ({size_kb} KB, {sc['frames']} frames, {spf} steps/frame)")


def main():
    outdir = os.path.join(os.path.dirname(__file__), "..", "docs")
    outdir = os.path.abspath(outdir)
    os.makedirs(outdir, exist_ok=True)
    print("Rendering gallery GIFs:")
    for sc in SCENARIOS:
        build_scenario(sc, outdir)
    print("Done.")


if __name__ == "__main__":
    main()
