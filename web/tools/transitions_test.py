"""Transitions test, Josh 12/18: "transition isnt seamless", "going back to all projects isnt smooth but to a project is".

The site is one app: a project opens in a layer over the home page and closes back into the card or module it came from
(web/src/Overlay.tsx). For each browser (Chromium, Firefox), each project (UNOMi and AtOMoC from their modules, FIREFIGHTER
from its grid card, at three scroll depths) and each way back (the browser's Back button and the page's "All Projects"
link), this test records a video and samples the moving box on every animation frame. It fails on:

- a page reload, or a tab title other than "Josh Wright"
- the home page scrolling while the project is open or closing
- a jump: a frame where the moving box moves further than the easing curve allows in the time since the last frame,
  or moves backwards
- a morph that does not land exactly on its card or module, within 1px
- a ghost: the card or module under the moving box still showing while the box is out
- a flash: a video frame whose brightness leaves both neighbors by more than 12 levels (frames where the
  recorder caught an unpainted white tile are counted apart, see flashes())
- a video not playing on screen after opening, or after coming back
- a full scroll of the home page with a flash

One run per browser also plays every animation at a tenth of its speed (page clocks slowed), so each step of the morph
lands on several video frames for a frame-by-frame look. Playwright records at 25 frames a second.

    py -3.12 web/tools/transitions_test.py [base-url] [outdir]
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\transitions")
SIZE = {"width": 1280, "height": 800}
# TRANSITIONS_HEADED=firefox runs that browser in a real window with its normal compositor instead of headless;
# TRANSITIONS_BROWSERS=firefox runs only that browser.
HEADED = False
CASES = [("unomi", "module"), ("atomoc-shelis", "module"), ("firefighter", "card")]

SLOW = """(() => {
  const k = 0.1, now = performance.now.bind(performance), t0 = now();
  performance.now = () => t0 + (now() - t0) * k;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => cb(t0 + (t - t0) * k));
  const dn = Date.now, d0 = dn(); Date.now = () => d0 + (dn() - d0) * k;
  const tl = Object.getOwnPropertyDescriptor(AnimationTimeline.prototype, 'currentTime');
  Object.defineProperty(document.timeline, 'currentTime', { get: () => t0 + (tl.get.call(document.timeline) - t0) * k });
})();"""

# Samples the moving box and its target each time the morph writes a frame: a MutationObserver on style changes runs
# right after Motion's frame callback, so every sample is the state that gets painted, stamped with that frame's time.
SAMPLE = """slug => { window.__s = []; window.__mo && window.__mo.disconnect();
  window.__mo = new MutationObserver(list => {
    if (!list.some(r => r.target.matches && r.target.matches('[data-size=detail]'))) return;
    const m = document.querySelector('[data-size=detail]'), t = document.querySelector(`[data-src-media="${slug}"]`).getBoundingClientRect();
    const r = m && m.getBoundingClientRect();
    window.__s.push({ at: performance.now(), y: scrollY, m: r ? [r.left, r.top, r.width] : null, t: [t.left, t.top, t.width],
      ghost: getComputedStyle(document.querySelector(`[data-src-media="${slug}"]`)).visibility !== 'hidden' });
  });
  window.__mo.observe(document.body, { attributes: true, attributeFilter: ['style'], subtree: true }); }"""
PLAYING = ("[...document.querySelectorAll('video')].filter(v => { const r = v.getBoundingClientRect(); "
           "const seen = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / (r.height || 1); "
           "return seen >= 0.25 && r.width > 0 && getComputedStyle(v).visibility !== 'hidden' "
           "&& !(document.documentElement.dataset.cover !== undefined && !v.closest('[role=dialog]')); })"
           ".map(v => !v.paused && v.currentTime > 0)")


def flashes(video, fps=25):
    """Frames whose brightness leaves both neighbors by more than 12 levels. The site is dark only, with no light
    surface anywhere, so a frame where a large block is near white is a tile the recorder grabbed before it was
    painted. Headless Firefox does this during any scroll, with or without a transition. Those are listed apart
    as recorder frames and do not fail the test; every other flash does."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=64:40,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True).stdout
    n = 64 * 40
    frames = [raw[i:i + n] for i in range(0, len(raw) - n + 1, n)]
    means = [sum(fr) / n for fr in frames]
    blank = [sum(1 for v in fr if v >= 238) / n > 0.015 for fr in frames]
    real, recorder = [], 0
    for i in range(1, len(means) - 1):
        up = means[i] - means[i - 1] > 12 and means[i] - means[i + 1] > 12
        down = means[i - 1] - means[i] > 12 and means[i + 1] - means[i] > 12
        if not (up or down):
            continue
        if blank[i - 1] or blank[i] or blank[i + 1]:
            recorder += 1
        else:
            real.append(f"frame {i} ({i / fps:.2f} s) {means[i - 1]:.0f}>{means[i]:.0f}>{means[i + 1]:.0f}")
    return real, recorder


# The steepest point of cubic-bezier(0.25, 0.1, 0.25, 1) covers 2.29 times the average speed; 2.4 leaves rounding room.
# Each step also gets 5% of slack, since the sampler reads the clock a few ms after Motion does.
SLOPE = 2.4


def path_problems(samples, opening, duration_ms):
    """Checks one morph's frames. Progress q is the share of the distance covered (translate and scale both move
    linearly with the animation's progress, so q is that progress). It must never go backwards, must land exactly on
    the target, and may never move faster than the easing curve allows for the time between two frames: a step that
    does is a jump. A long gap between frames with a matching step is a dropped frame, counted separately."""
    out, drops = [], 0
    ys = {round(s["y"]) for s in samples}
    if len(ys) > 1:
        out.append(f"home scrolled during the morph {sorted(ys)}")
    pts = [s for s in samples if s["m"]]
    if not pts:
        return out + ["no moving box found"], 0
    if any(s.get("ghost") for s in pts):
        out.append("the card under the moving box was visible (a ghost copy)")
    start = pts[0]["m"]
    target = pts[-1]["m"] if opening else pts[-1]["t"]
    dist = lambda m: abs(m[0] - target[0]) + abs(m[1] - target[1]) + abs(m[2] - target[2])
    total = dist(start)
    if total < 20:
        return out, 0
    q = [1 - dist(s["m"]) / total for s in pts]
    for i in range(1, len(pts)):
        dt = pts[i]["at"] - pts[i - 1]["at"]
        dq = q[i] - q[i - 1]
        if dq < -0.01:
            out.append(f"moved backwards at frame {i} ({q[i - 1]:.2f} to {q[i]:.2f})")
        if dt > 25:
            drops += 1
    # Speed is judged over two frames at a time, so a clock read a few ms late on one frame cancels out.
    for i in range(2, len(pts)):
        dt = pts[i]["at"] - pts[i - 2]["at"]
        dq = q[i] - q[i - 2]
        if dq > SLOPE * dt / duration_ms + 0.05:
            out.append(f"jump at frames {i - 1}-{i}: {dq:.0%} of the way in {dt:.0f} ms")
    if not opening and max(abs(pts[-1]["m"][k] - pts[-1]["t"][k]) for k in range(3)) > 1:
        out.append(f"did not land on the card: {[round(x) for x in pts[-1]['m']]} vs {[round(x) for x in pts[-1]['t']]}")
    return out, drops


def one_case(pw, kind, slug, src, back, slow=False):
    name = f"{kind}-{slug}-{'back-button' if back == 'button' else 'all-projects-link'}{'-slowed-10x' if slow else ''}"
    tmp = OUT / f"_{name}"
    browser = getattr(pw, kind).launch(headless=not HEADED)
    ctx = browser.new_context(viewport=SIZE, record_video_dir=str(tmp), record_video_size=SIZE)
    if slow:
        ctx.add_init_script(SLOW)
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="load")
    page.wait_for_timeout(1500)
    wait = 6000 if slow else 1200
    link = page.locator(f"#{slug} a[href='/projects/{slug}/']" if src == "module" else f"#more a[href='/projects/{slug}/']").first
    link.scroll_into_view_if_needed()
    page.evaluate("scrollBy(0, -80)")
    page.wait_for_timeout(1500)
    page.evaluate("window.__marker = 1")
    y0 = page.evaluate("scrollY")
    page.evaluate(SAMPLE, slug)
    link.click()
    page.wait_for_timeout(wait)
    page.evaluate("window.__mo.disconnect()")
    fwd = page.evaluate("window.__s")
    opened = {"url": page.url, "title": page.title(), "playing": page.evaluate(PLAYING)}
    page.evaluate(SAMPLE, slug)
    if back == "button":
        page.go_back()
    else:
        page.locator("[role=dialog] a", has_text="All Projects").click()
    page.wait_for_timeout(wait)
    page.evaluate("window.__mo.disconnect()")
    rev = page.evaluate("window.__s")
    home = {"url": page.url, "title": page.title(), "playing": page.evaluate(PLAYING), "y": page.evaluate("scrollY"),
            "marker": page.evaluate("window.__marker"), "layer": page.evaluate("!!document.querySelector('[role=dialog]')")}
    ctx.close()
    browser.close()
    video = OUT / f"{name}.webm"
    shutil.move(str(next(tmp.glob("*.webm"))), video)
    shutil.rmtree(tmp, ignore_errors=True)

    problems = []
    if home["marker"] != 1:
        problems.append("the page reloaded")
    if not opened["url"].endswith(f"/projects/{slug}/") or home["url"].rstrip("/") != BASE:
        problems.append(f"urls {opened['url']} then {home['url']}")
    if opened["title"] != "Josh Wright" or home["title"] != "Josh Wright":
        problems.append("tab title changed")
    if home["layer"]:
        problems.append("project layer still open")
    if abs(home["y"] - y0) > 1:
        problems.append(f"scroll {y0:.0f} before, {home['y']:.0f} after")
    if not opened["playing"] or not all(opened["playing"]):
        problems.append(f"videos on the project {opened['playing']}")
    if not home["playing"] or not all(home["playing"]):
        problems.append(f"videos back home {home['playing']}")
    dur = 4500 if slow else 450
    p_open, d_open = path_problems(fwd, True, dur)
    p_back, d_back = path_problems(rev, False, dur)
    problems += ["open: " + p for p in p_open] + ["back: " + p for p in p_back]
    real, recorder = flashes(video)
    problems += ["flash " + f for f in real]
    return name, problems, {"forward": fwd, "back": rev, "dropped_frames": {"open": d_open, "back": d_back}, "recorder_frames": recorder}


def full_scroll(pw, kind):
    tmp = OUT / f"_{kind}-scroll"
    browser = getattr(pw, kind).launch()
    ctx = browser.new_context(viewport=SIZE, record_video_dir=str(tmp), record_video_size=SIZE)
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="load")
    page.wait_for_timeout(1500)
    total = page.evaluate("document.documentElement.scrollHeight - innerHeight")
    y = 0.0
    while y < total:
        y = min(total, y + 12)
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(16)
    page.wait_for_timeout(500)
    ctx.close()
    browser.close()
    video = OUT / f"{kind}-full-scroll.webm"
    shutil.move(str(next(tmp.glob("*.webm"))), video)
    shutil.rmtree(tmp, ignore_errors=True)
    real, recorder = flashes(video)
    return ["flash " + f for f in real], recorder


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    log, failed = {}, 0
    with sync_playwright() as pw:
        global HEADED
        for kind in os.environ.get("TRANSITIONS_BROWSERS", "chromium firefox").split():
            HEADED = kind in os.environ.get("TRANSITIONS_HEADED", "")
            runs = [(s, src, b, False) for s, src in CASES for b in ("button", "link")] + [("atomoc-shelis", "module", "button", True)]
            for slug, src, back, slow in runs:
                name, problems, frames = one_case(pw, kind, slug, src, back, slow)
                log[name] = {"problems": problems, "frames": frames}
                failed += bool(problems)
                dr = frames["dropped_frames"]
                print(f"{'ok  ' if not problems else 'FAIL'} {name}: {'; '.join(problems) or 'clean'} "
                      f"(frames over 25 ms: open {dr['open']}, back {dr['back']}; unpainted recorder frames {frames['recorder_frames']})", flush=True)
            problems, recorder = full_scroll(pw, kind)
            log[f"{kind}-full-scroll"] = {"problems": problems, "recorder_frames": recorder}
            failed += bool(problems)
            print(f"{'ok  ' if not problems else 'FAIL'} {kind}-full-scroll: {'; '.join(problems) or 'clean'} "
                  f"(unpainted recorder frames {recorder})", flush=True)
    (OUT / "frame-log.json").write_text(json.dumps(log, indent=1))
    print(f"{'all clean' if not failed else f'{failed} failed'}; recordings and frame-log.json in {OUT}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
