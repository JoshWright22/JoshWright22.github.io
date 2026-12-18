"""Renders the two project clips that had no footage, as seamless 16:9 loops in the site's colors.

  nanoTSFM     the real GIFT-Eval series from data/forecast.json: the past 48 hours draw in, then the median forecast and
               its quantile bands grow over the next 48 hours beside what happened, while the two leaderboard CRPS
               scores from data/projects.json count in.
  FIREFIGHTER  its explainer diagram, animated: agent jobs run on the shared GPU, CPU and RAM, pause and requeue while
               the owner uses the PC, then resume. (A recording of the live `firefighter status` would show private job names.)

Writes assets/<name>.webm (VP9), assets/<name>.mp4 (H.264) and assets/<name>-poster.jpg.
    py -3.12 web/tools/make_clips.py
"""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch, Polygon, Rectangle

ROOT = Path(__file__).resolve().parents[2]
W, H, FPS, DPI = 1280, 720, 24, 100
BG, FG, GREY, SKY, LINE = "#15171c", "#f5f5f7", "#86868b", "#4cb2ff", "#26292f"
GOLD = "#e0b43c"
plt.rcParams.update({"font.family": "Segoe UI", "text.color": FG})


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ramp(t, a, b):
    return ease((t - a) / (b - a))


def canvas():
    fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI, facecolor=BG)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, W); ax.set_ylim(H, 0); ax.axis("off")
    return fig, ax


def encode(name, frames_dir, n, poster_index):
    out = ROOT / "assets"
    src = ["-framerate", str(FPS), "-i", str(frames_dir / "f%04d.png")]
    subprocess.run(["ffmpeg", "-v", "error", "-y", *src, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-row-mt", "1",
                    "-pix_fmt", "yuv420p", "-an", str(out / f"{name}.webm")], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", *src, "-c:v", "libx264", "-crf", "24", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(out / f"{name}.mp4")], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(frames_dir / f"f{poster_index:04d}.png"), "-q:v", "3",
                    str(out / f"{name}-poster.jpg")], check=True)
    sizes = {e: (out / f"{name}.{e}").stat().st_size / 1e6 for e in ("webm", "mp4")}
    print(f"{name}: {n} frames, {n / FPS:.1f} s, webm {sizes['webm']:.2f} MB, mp4 {sizes['mp4']:.2f} MB")


def render(name, seconds, draw, poster_t):
    """Draws every frame, crossfading the last 0.75 s back into the first so the loop has no seam."""
    n = int(seconds * FPS)
    fade = int(0.75 * FPS)
    tmp = Path(tempfile.mkdtemp())
    first = None
    for i in range(n):
        fig, ax = canvas()
        draw(ax, i / FPS)
        fig.canvas.draw()
        img = np.asarray(fig.canvas.buffer_rgba())[:, :, :3].astype(float)
        plt.close(fig)
        if i == 0:
            first = img
        k = i - (n - fade)
        if k >= 0:
            a = ease((k + 1) / fade)
            img = img * (1 - a) + first * a
        plt.imsave(tmp / f"f{i:04d}.png", img.astype(np.uint8))
    encode(name, tmp, n, int(poster_t * FPS))
    shutil.rmtree(tmp)


# ---------- nanoTSFM ----------
F = json.loads((ROOT / "data" / "forecast.json").read_text())
P = {p["slug"]: p for p in json.loads((ROOT / "data" / "projects.json").read_text(encoding="utf-8"))
     if isinstance(p, dict)} if isinstance(json.loads((ROOT / "data" / "projects.json").read_text(encoding="utf-8")), list) else {}
past = F["history"][-48:]
allv = past + F["actual"] + F["q10"] + F["q90"]
lo, hi = min(allv), max(allv)
L, R, T, B = 90, 1190, 230, 610


def X(i):
    return L + (R - L) * i / 95


def Y(v):
    return B - (B - T) * (v - lo) / (hi - lo)


def nano(ax, t):
    ax.add_patch(Rectangle((0, 0), W, H, color=BG))
    for g in (0.25, 0.5, 0.75):
        y = T + (B - T) * g
        ax.plot([L, R], [y, y], color=LINE, lw=1)
    p1 = ramp(t, 0.2, 2.4)                    # the past draws in
    p2 = ramp(t, 2.4, 6.4)                    # the forecast grows
    k = int(round(47 * p1)) + 1
    xs = [X(i) for i in range(k)]
    ax.plot(xs, [Y(v) for v in past[:k]], color=FG, lw=2, ls=(0, (4, 3.5)), alpha=.9)
    if p2 > 0:
        m = max(2, int(round(48 * p2)))
        fx = [X(48 + i) for i in range(m)]
        for lo_q, hi_q, a in (("q10", "q90", .14), ("q30", "q70", .26)):
            top = [Y(v) for v in F[hi_q][:m]]
            bot = [Y(v) for v in F[lo_q][:m]]
            ax.add_patch(Polygon(list(zip(fx, top)) + list(zip(fx[::-1], bot[::-1])), color=SKY, alpha=a, lw=0))
        ax.plot(fx, [Y(v) for v in F["actual"][:m]], color=FG, lw=2, ls=(0, (4, 3.5)), alpha=.9)
        ax.plot(fx, [Y(v) for v in F["q50"][:m]], color=SKY, lw=3, solid_capstyle="round")
    ax.plot([X(47.5)] * 2, [T - 20, B + 14], color=GREY, lw=1, alpha=ramp(t, 2.0, 2.6))
    ax.text(L, B + 48, "Previous 48 hours", color=GREY, fontsize=15, va="center")
    ax.text(X(48) + 14, B + 48, "Forecast", color=GREY, fontsize=15, va="center", alpha=ramp(t, 2.2, 2.8))
    # The two leaderboard scores. Lower is better.
    a4, a6 = ramp(t, 0.4, 1.2), ramp(t, 5.2, 6.0)
    ax.text(L, 92, "Record 4", color=GREY, fontsize=16, alpha=a4, va="center")
    ax.text(L, 150, "0.5811", color=FG, fontsize=46, weight="semibold", alpha=a4, va="center")
    ax.text(L + 300, 92, "Record 6", color=GREY, fontsize=16, alpha=a6, va="center")
    ax.text(L + 300, 150, "0.5325", color=SKY, fontsize=46, weight="semibold", alpha=a6, va="center")
    ax.text(R, 92, "CRPS on GIFT-Eval", color=GREY, fontsize=16, ha="right", va="center", alpha=a4)
    ax.text(R, 128, "lower is better", color=GREY, fontsize=14, ha="right", va="center", alpha=a4 * .8)


# ---------- FIREFIGHTER ----------
FX0, FX1 = 380, 1150             # the time axis
HUMAN = (0.42, 0.62)             # the stretch where the owner uses the PC, as a share of the axis
RES = [("GPU", 170, [(0.0, .42, 3), (.62, .95, 3)]), ("CPU", 260, [(0.0, .42, 2), (.62, .95, 2)]), ("RAM", 350, [(0.0, .42, 2), (.62, .95, 2)])]
AGENTS = [("Claude Code", 450, [(0.0, .42), (.62, .88)], None), ("Codex", 505, [(0.08, .42), (.62, 1.0)], .42),
          ("Gemini CLI", 560, [(0.17, .42), (.62, .80)], None)]


def fx(s):
    return FX0 + (FX1 - FX0) * s


def fire(ax, t):
    ax.add_patch(Rectangle((0, 0), W, H, color=BG))
    cur = ramp(t, 0.3, 7.6)                   # the time cursor sweeps the axis
    ax.text(90, 78, "Agents sharing one GPU, CPU and RAM", color=GREY, fontsize=17)
    hx0, hx1 = fx(HUMAN[0]), fx(HUMAN[1])
    on = min(1.0, max(0.0, (cur - HUMAN[0]) / .03))
    if cur > HUMAN[0]:
        ax.add_patch(Rectangle((hx0, 120), min(cur, HUMAN[1]) * (FX1 - FX0) + FX0 - hx0, 470, color=GOLD, alpha=.10 * on, lw=0))
        ax.text((hx0 + hx1) / 2, 108, "You use the PC", color=GOLD, fontsize=17, ha="center", alpha=on)
    for label, y, runs in RES:
        ax.text(90, y, label, color=FG, fontsize=20, va="center")
        ax.plot([FX0, FX1], [y + 24, y + 24], color=LINE, lw=1)
        for a, b, depth in runs:
            if cur <= a:
                continue
            e = min(b, cur)
            for d in range(depth):
                ax.add_patch(FancyBboxPatch((fx(a), y + 14 - d * 14), fx(e) - fx(a), 9, boxstyle="round,pad=0,rounding_size=3",
                                            color=SKY, alpha=.85 - d * .28, lw=0))
        if cur > HUMAN[0]:
            e = min(HUMAN[1], cur)
            ax.add_patch(FancyBboxPatch((hx0, y - 16), fx(e) - hx0, 34, boxstyle="round,pad=0,rounding_size=3", color=GOLD, alpha=.9, lw=0))
    for label, y, runs, saved in AGENTS:
        ax.text(90, y, label, color=FG, fontsize=18, va="center")
        ax.plot([FX0, FX1], [y, y], color=LINE, lw=1)
        for a, b in runs:
            if cur <= a:
                continue
            e = min(b, cur)
            ax.plot([fx(a), fx(e)], [y, y], color=SKY, lw=9, solid_capstyle="round")
        if cur > HUMAN[0]:
            e = min(HUMAN[1], cur)
            ax.plot([hx0, fx(e)], [y, y], color=GOLD, lw=2.5, ls=(0, (3, 3)))
        if saved and cur > saved:
            ax.plot([fx(saved)], [y], marker="D", markersize=11, color=GOLD)
    ax.plot([fx(cur)] * 2, [120, 590], color=FG, lw=1, alpha=.35)
    ax.annotate("", xy=(FX1 + 10, 630), xytext=(FX0, 630), arrowprops=dict(arrowstyle="->", color=GREY, lw=1))
    ax.text(FX1, 662, "Time", color=GREY, fontsize=16, ha="right", va="center")
    keys = [("Agent jobs", SKY, "-"), ("Paused", GOLD, "--"), ("Saved and requeued", GOLD, "D"), ("Your share", GOLD, "s")]
    x = 90
    for text, col, mk in keys:
        if mk in ("-", "--"):
            ax.plot([x, x + 30], [690, 690], color=col, lw=3 if mk == "-" else 2.5, ls="-" if mk == "-" else (0, (3, 3)))
        else:
            ax.plot([x + 15], [690], marker="D" if mk == "D" else "s", markersize=9, color=col)
        ax.text(x + 42, 690, text, color=GREY, fontsize=14, va="center")
        x += 42 + len(text) * 8.6 + 40


if __name__ == "__main__":
    render("nanotsfm", 9.0, nano, 7.4)
    render("firefighter", 10.0, fire, 8.0)
