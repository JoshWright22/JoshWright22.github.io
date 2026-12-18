"""Review pass: screenshots every section at 1440, 1024, 768 and 390, checks that nothing leaves the viewport
and that every card in the More projects grid is the same height.

    py -3.12 web/tools/review.py [base-url] [outdir]

Fails (exit 1) when document.scrollWidth is wider than the viewport (it is narrower by the reserved scrollbar gutter) or any visible element's box
reaches past the left or right edge of the viewport.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\design\review")
SIZES = [(1440, 900), (1024, 768), (768, 1024), (390, 844)]
PAGES = ["/projects/unomi/", "/projects/firefighter/"]
CARDS = "() => [...document.querySelectorAll('#more li > a')].map(a => Math.round(a.getBoundingClientRect().height))"

BOUNDS = """() => {
  const W = innerWidth, bad = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.skip, .sr-only, [aria-hidden="true"], [inert]')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed' && el.closest('nav#menu')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > W + 0.5 || r.left < -0.5)
      bad.push({ el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className).slice(0, 50), left: Math.round(r.left), right: Math.round(r.right) });
  }
  return { scrollWidth: document.documentElement.scrollWidth, width: W, bad: bad.slice(0, 15), count: bad.length };
}"""


def settle(page):
    page.wait_for_timeout(700)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report, failed = {}, False
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for w, h in SIZES:
            page = browser.new_page(viewport={"width": w, "height": h})
            page.goto(BASE + "/", wait_until="networkidle")
            settle(page)
            page.screenshot(path=str(OUT / f"{w}-00-hero.png"))
            checks = [page.evaluate(BOUNDS)]
            sections = ["#about"] + page.evaluate("[...document.querySelectorAll('#work > section')].map(s => '#' + s.id)") + ["#more", "#skills", "#contact"]
            for n, sel in enumerate(sections, 1):
                page.evaluate(f"(() => {{ const e = document.querySelector('{sel}'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 48); }})()")
                settle(page)
                page.screenshot(path=str(OUT / f"{w}-{n:02d}-{sel.strip('#')}.png"))
                checks.append(page.evaluate(BOUNDS))
            for path in PAGES:
                page.goto(BASE + path, wait_until="networkidle")
                settle(page)
                page.screenshot(path=str(OUT / f"{w}-page-{path.strip('/').replace('/', '-')}.png"))
                checks.append(page.evaluate(BOUNDS))
            page.goto(BASE + "/", wait_until="networkidle")
            cards = page.evaluate(CARDS)
            worst = max(checks, key=lambda c: c["count"])
            ok = all(c["scrollWidth"] <= c["width"] and c["count"] == 0 for c in checks) and len(set(cards)) == 1
            failed |= not ok
            report[w] = {"ok": ok, "scrollWidths": sorted({c["scrollWidth"] for c in checks}), "outside": worst["bad"]}
            print(f"{w}: {'ok' if ok else 'FAIL'} scrollWidth {report[w]['scrollWidths']} vs {w}; outside {worst['count']}; card heights {sorted(set(cards))}")
            for b in worst["bad"][:6]:
                print("   ", b)
            page.close()
        browser.close()
    (OUT / "bounds.json").write_text(json.dumps(report, indent=2))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
