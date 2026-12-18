"""Scroll test for the project modules. Josh 12/18: "we want each project to fill up the page and nothing to get cut off
while scrolling especially when I click projects it should go to unomi not the projects text", then "the more projects
gets cut off I dont like the magent effect is to ostrong", then "I like normal scrolling". There is no snapping.

    py -3.12 web/tools/snap_test.py [base-url] [outdir]

On each landscape size, in Chromium and Firefox:
- every project module is exactly one screen tall under the nav;
- the nav's "Projects" link lands with UNOMi's module right under the nav, not on the "Projects" headline;
- no snapping: a small nudge and a scroll of 40% of the screen from each module both rest exactly where the wheel
  left them, with nothing pulling the page onto a module;
- a steady run of wheel steps never moves backwards;
- scrolling down through More Projects, every stop stays where the wheel left it, and the whole grid, down to the
  bottom of its last card, can be brought fully on screen.
Screenshots of More Projects at each size go to outdir. Exits 1 on any failure.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\snap")
SIZES = [(1366, 768), (1440, 900), (1600, 900), (1920, 1080)]

STATE = """() => {
  const nav = parseFloat(getComputedStyle(document.documentElement).fontSize) * 3;
  const mods = [...document.querySelectorAll('#work > section')].map(m => {
    const r = m.getBoundingClientRect(); return {id: m.id, top: r.top, h: r.height}; });
  const cards = [...document.querySelectorAll('#more a[href^="/projects/"]')];
  const last = cards[cards.length - 1].getBoundingClientRect();
  return {nav, H: innerHeight, y: scrollY, mods, more: document.getElementById('more').getBoundingClientRect().top,
          lastCard: last.bottom, maxY: document.documentElement.scrollHeight - innerHeight};
}"""


def settle(page):
    """Waits until the scroll position has not moved for 0.8 s, long enough for any eased scroll to finish."""
    last, still = None, 0
    for _ in range(100):
        y = page.evaluate("scrollY")
        still = still + 1 if y == last else 0
        if still >= 8:
            return y
        last = y
        page.wait_for_timeout(100)
    return page.evaluate("scrollY")


def put(page, y):
    page.evaluate(f"window.scrollTo(0, {y})")
    settle(page)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    problems = []
    with sync_playwright() as pw:
        for name in ("chromium", "firefox"):
            browser = getattr(pw, name).launch()
            for w, h in SIZES:
                tag = f"{name} {w}x{h}"
                page = browser.new_page(viewport={"width": w, "height": h})
                page.goto(BASE + "/", wait_until="load")
                page.wait_for_timeout(1200)
                s = page.evaluate(STATE)
                full = s["H"] - s["nav"]
                for m in s["mods"]:
                    if abs(m["h"] - full) > 1.5:
                        problems.append(f"{tag}: {m['id']} is {m['h']:.0f}px tall, not one screen ({full:.0f}px)")

                page.click("header a[href='/#work']")
                settle(page)
                s = page.evaluate(STATE)
                first = s["mods"][0]
                if abs(first["top"] - s["nav"]) > 2:
                    problems.append(f"{tag}: Projects link left {first['id']} at {first['top']:.0f}px, not under the nav at {s['nav']:.0f}px")
                page.screenshot(path=str(OUT / f"{name}-{w}x{h}-projects-link.png"))

                page.mouse.move(w / 2, h / 2)
                starts = [round(m["top"] + s["y"] - s["nav"]) for m in s["mods"]]
                for start, m in zip(starts, s["mods"]):
                    put(page, start)
                    d = round(full * 0.08)
                    page.mouse.wheel(0, d)
                    y = settle(page)
                    if abs(y - (start + d)) > 3:
                        problems.append(f"{tag}: a small nudge from {m['id']} rested {y - start - d:+.0f}px from where the wheel left it; something snapped")
                    put(page, start)
                    d = round(full * 0.4)
                    page.mouse.wheel(0, d)
                    y = settle(page)
                    if abs(y - (start + d)) > 3:
                        problems.append(f"{tag}: a 40% scroll from {m['id']} rested {y - start - d:+.0f}px from where the wheel left it")

                # A steady run of wheel steps, 120 ms apart, must only ever go down.
                put(page, starts[0])
                trail = []
                for _ in range(14):
                    page.mouse.wheel(0, 90)
                    page.wait_for_timeout(120)
                    trail.append(page.evaluate("scrollY"))
                back = [b - a for a, b in zip(trail, trail[1:]) if b < a - 1]
                if back:
                    problems.append(f"{tag}: a steady wheel run moved back {len(back)} times ({back[:3]})")

                # Down through More Projects in wheel steps: each rest stays put, and the last card comes fully into view.
                put(page, starts[-1])
                seen_all, step, prev = False, round(full * 0.35), starts[-1]
                for _ in range(40):
                    page.mouse.wheel(0, step)
                    y = settle(page)
                    t = page.evaluate(STATE)
                    want = min(prev + step, t["maxY"])
                    if abs(y - want) > 3 and t["more"] < t["H"]:
                        problems.append(f"{tag}: in More Projects a wheel step rested {y - want:+.0f}px from where the wheel left it")
                        break
                    prev = y
                    if t["more"] < t["H"] and t["lastCard"] <= t["H"] + 0.5 and t["lastCard"] > t["nav"]:
                        seen_all = True
                        page.screenshot(path=str(OUT / f"{name}-{w}x{h}-more-projects.png"))
                    if t["more"] < t["nav"] - t["H"] or y >= t["maxY"]:
                        break
                if not seen_all:
                    problems.append(f"{tag}: the bottom of the last More Projects card never came fully on screen")
                page.close()
            browser.close()
    for p in problems:
        print("FAIL", p)
    print("normal scrolling, no snapping, all clean" if not problems else f"{len(problems)} problems; screenshots in {OUT}")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
