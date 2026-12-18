"""Desktop screen sizes: screenshots of the same four views at each of Josh's monitor sizes plus two common laptops,
so a small screen can be checked to show the big-screen layout scaled down, not cropped (Josh 12/18).

    py -3.12 web/tools/screens.py [base-url] [outdir]

Prints, per size, the root font size and whether the UNOMi module (title, stats, links and video) fits one screen.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\small-screens\after")
SIZES = [(1366, 768), (1440, 900), (1600, 900), (1920, 1080), (2560, 1440)]
VIEWS = {"top": None, "about": "#about", "unomi": "#unomi", "more": "#more"}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for w, h in SIZES:
            page = b.new_page(viewport={"width": w, "height": h})
            page.goto(BASE + "/", wait_until="networkidle")
            page.wait_for_timeout(800)
            root = page.evaluate("getComputedStyle(document.documentElement).fontSize")
            for name, sel in VIEWS.items():
                if sel:
                    page.evaluate(f"document.querySelector('{sel}').scrollIntoView({{block:'start'}})")
                    page.evaluate("scrollBy(0, -parseFloat(getComputedStyle(document.documentElement).fontSize) * 3)")
                else:
                    page.evaluate("scrollTo(0, 0)")
                page.wait_for_timeout(900)
                page.screenshot(path=str(OUT / f"{w}x{h}-{name}.png"))
            fit = page.evaluate("""() => { const s = document.querySelector('#unomi'); const r = s.getBoundingClientRect();
                const kids = [...s.querySelectorAll('h2, h3, video, a, dl, ul')].map(e => e.getBoundingClientRect()).filter(k => k.height);
                return { section: Math.round(r.height), content: Math.round(Math.max(...kids.map(k => k.bottom)) - Math.min(...kids.map(k => k.top))) }; }""")
            print(f"{w}x{h}: root {root}, UNOMi content {fit['content']}px in a {h}px screen "
                  f"({'fits' if fit['content'] <= h else 'DOES NOT FIT'})", flush=True)
            page.close()
        b.close()
    print("screenshots in", OUT)


if __name__ == "__main__":
    main()
