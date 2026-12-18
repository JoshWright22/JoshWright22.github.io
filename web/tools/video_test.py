"""Video test, Josh 12/18: "standardize the size of the videos and make sure they play when I scroll onto them".

In Chromium and Firefox, at 1440x900 and 390x844, scrolls the home page top to bottom at a steady reading speed and,
for every video, records when a quarter of it came on screen and when it was first playing (not paused, currentTime past 0).
Pass: playing within 500 ms of coming on screen, and the box is its size class exactly: every module box the same size
and 16:9, every grid card box the same size and 16:9, the video filling its box, the file 1280x720, object-fit cover.

    py -3.12 web/tools/video_test.py [base-url]
"""
import sys

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
LIMIT_MS = 500
SPEED = 700  # px per second, a steady scroll

WATCH = """
window.__vt = {};
const start = () => document.querySelectorAll('video[data-clip]').forEach(v => {
  const r = window.__vt[v.dataset.clip + '|' + v.closest('[data-size]').dataset.size] = { enter: null, play: null };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && r.enter === null) r.enter = performance.now(); },
                           { threshold: 0.25 }).observe(v);
  const tick = () => {
    if (r.enter !== null && r.play === null && !v.paused && v.currentTime > 0) r.play = performance.now();
    if (r.play === null) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
"""

SIZES = """(() => [...document.querySelectorAll('[data-size]')].map(b => {
  const v = b.querySelector('video'), r = b.getBoundingClientRect(), q = v.getBoundingClientRect();
  return { key: v.dataset.clip + '|' + b.dataset.size, size: b.dataset.size, w: r.width, h: r.height,
           fills: Math.abs(q.width - r.width) < 0.5 && Math.abs(q.height - r.height) < 0.5,
           fit: getComputedStyle(v).objectFit, vw: v.videoWidth, vh: v.videoHeight };
}))()"""


def run(pw, kind, width, height):
    browser = getattr(pw, kind).launch()
    page = browser.new_page(viewport={"width": width, "height": height})
    page.add_init_script(WATCH)
    page.goto(BASE + "/", wait_until="load")
    page.wait_for_timeout(800)
    total = page.evaluate("document.documentElement.scrollHeight - innerHeight")
    step, y = SPEED / 60, 0.0
    while y < total:
        y = min(total, y + step)
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(16)
    page.wait_for_timeout(1000)
    times = page.evaluate("window.__vt")
    boxes = page.evaluate(SIZES)
    browser.close()

    ref = {}
    for b in boxes:
        ref.setdefault(b["size"], (round(b["w"]), round(b["h"])))
    rows, failed = [], 0
    for b in boxes:
        t = times.get(b["key"], {})
        lat = (t["play"] - t["enter"]) if t.get("play") is not None and t.get("enter") is not None else None
        problems = []
        if lat is None:
            problems.append("never played" if t.get("enter") is not None else "never on screen")
        elif lat > LIMIT_MS:
            problems.append(f"slow start {lat:.0f} ms")
        if (round(b["w"]), round(b["h"])) != ref[b["size"]]:
            problems.append(f"size {b['w']:.0f}x{b['h']:.0f} differs from the other {b['size']} boxes")
        if abs(b["w"] / b["h"] - 16 / 9) > 0.01:
            problems.append(f"box not 16:9 ({b['w']:.0f}x{b['h']:.0f})")
        if not b["fills"] or b["fit"] != "cover":
            problems.append("video does not fill its box")
        if (b["vw"], b["vh"]) != (1280, 720):
            problems.append(f"file {b['vw']}x{b['vh']}")
        failed += bool(problems)
        name = b["key"].split("|")[0]
        rows.append(f"{'ok  ' if not problems else 'FAIL'} {b['size']:6} {name:32} "
                    f"{'-' if lat is None else f'{lat:4.0f} ms'}  {b['w']:.0f}x{b['h']:.0f}  {'; '.join(problems)}")
    print(f"\n{kind} {width}x{height}: {len(boxes)} videos, module box {ref.get('module')}, card box {ref.get('card')}")
    print("\n".join("   " + r for r in rows))
    return failed


def main():
    failed = 0
    with sync_playwright() as pw:
        for kind in ("chromium", "firefox"):
            for w, h in ((1440, 900), (390, 844)):
                failed += run(pw, kind, w, h)
    print("\nall videos play within 500 ms at their standard size" if not failed else f"\n{failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
