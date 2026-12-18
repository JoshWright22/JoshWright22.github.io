"""Fit test: every featured project module, scrolled to its start, must show its title, media and stats fully on screen.

    py -3.12 web/tools/fit_test.py [base-url] [outdir]

Checks 1440x900, 1440x760, 1280x720, 1024x768, 768x1024, 390x844 and 390x667, saves a screenshot of each module
at each size, and exits 1 if anything is cut off.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\fit")
SIZES = [(1440, 900), (1440, 760), (1280, 720), (1024, 768), (768, 1024), (390, 844), (390, 667)]

# The nav is 3rem, and the root size follows the window on desktop, so its height is read from the page.
CHECK = """slug => {
  const m = document.getElementById(slug), nav = parseFloat(getComputedStyle(document.documentElement).fontSize) * 3, W = innerWidth, H = innerHeight, bad = [];
  const parts = [['title', m.querySelector('h1, h2')], ['media', m.querySelector('.module-frame')],
                 ...[...m.querySelectorAll('.module-in > div:last-child p, .module-in > p:last-child')].map((e, i) => ['stat/note ' + i, e])];
  for (const [name, el] of parts) {
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.top < nav - 0.5 || r.bottom > H + 0.5 || r.left < -0.5 || r.right > W + 0.5)
      bad.push(`${name} ${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)}`);
  }
  return bad;
}"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for w, h in SIZES:
            page = browser.new_page(viewport={"width": w, "height": h})
            page.goto(BASE + "/", wait_until="networkidle")
            slugs = page.evaluate("[...document.querySelectorAll('#work > section')].map(s => s.id)")
            line = []
            for slug in slugs:
                page.evaluate(f"(() => {{ const s = document.getElementById('{slug}'); scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.documentElement).fontSize) * 3); }})()")
                page.wait_for_timeout(600)
                page.screenshot(path=str(OUT / f"{w}x{h}-{slug}.png"))
                bad = page.evaluate(CHECK, slug)
                failed += bool(bad)
                line.append(f"{slug}: {'ok' if not bad else 'CUT ' + '; '.join(bad)}")
            print(f"{w}x{h}  " + " | ".join(line))
            page.close()
        browser.close()
    print("all modules fit" if not failed else f"{failed} module views cut off")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
