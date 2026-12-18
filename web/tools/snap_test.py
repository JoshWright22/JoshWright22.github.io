"""Snap test, Josh 12/18: "we want each project to fill up the page and nothing to get cut off while scrolling
especially when I click projects it should go to unomi not the projects text".

    py -3.12 web/tools/snap_test.py [base-url] [outdir]

On each landscape size, in Chromium and Firefox:
- every project module is exactly one screen tall under the nav;
- the nav's "Projects" link lands with UNOMi's module right under the nav, not on the "Projects." headline;
- a short wheel scroll from each module settles with a whole module on screen, the same one or the next;
- a wheel scroll past the last module settles on More Projects instead of pulling back.
Screenshots of where each scroll settled go to outdir. Exits 1 on any failure.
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
  const more = document.getElementById('more').getBoundingClientRect().top;
  return {nav, H: innerHeight, y: scrollY, mods, more};
}"""


def settle(page):
    """Waits until the scroll position has not moved for half a second."""
    last, still = None, 0
    for _ in range(80):
        y = page.evaluate("scrollY")
        still = still + 1 if y == last else 0
        if still >= 5:
            return
        last = y
        page.wait_for_timeout(100)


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

                page.click("header nav a[href='/#work'], header a[href='/#work']")
                settle(page)
                s = page.evaluate(STATE)
                first = s["mods"][0]
                if abs(first["top"] - s["nav"]) > 2:
                    problems.append(f"{tag}: Projects link left {first['id']} at {first['top']:.0f}px, not under the nav at {s['nav']:.0f}px")
                page.screenshot(path=str(OUT / f"{name}-{w}x{h}-projects-link.png"))

                page.mouse.move(w / 2, h / 2)
                for i, m in enumerate(s["mods"]):
                    for step, label in ((full * 0.3, "short"), (full * 0.7, "long")):
                        # Start from this module sitting under the nav.
                        page.evaluate("([id, nav]) => window.scrollTo(0, document.getElementById(id).getBoundingClientRect().top + scrollY - nav)",
                                      [m["id"], s["nav"]])
                        settle(page)
                        page.mouse.wheel(0, step)
                        settle(page)
                        t = page.evaluate(STATE)
                        on = [x for x in t["mods"] if abs(x["top"] - t["nav"]) <= 2]
                        last = i == len(s["mods"]) - 1
                        if last and label == "long":
                            if abs(t["more"] - t["nav"]) > 2:
                                problems.append(f"{tag}: a long scroll from the last module settled with More Projects at {t['more']:.0f}px")
                        elif not on:
                            tops = ", ".join(f"{x['id']} {x['top']:.0f}" for x in t["mods"] if -full < x["top"] < t["H"])
                            problems.append(f"{tag}: {label} scroll from {m['id']} settled between projects ({tops})")
                            page.screenshot(path=str(OUT / f"{name}-{w}x{h}-{m['id']}-{label}.png"))
                page.close()
            browser.close()
    for p in problems:
        print("FAIL", p)
    print("all snaps clean" if not problems else f"{len(problems)} problems; screenshots in {OUT}")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
