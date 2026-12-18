"""After a deploy: checks the live site the way a visitor gets it, at 1440 and 390, in Chromium and Firefox.

    py -3.12 web/tools/live_check.py [base-url] [outdir]

For each browser and width it checks that:
- the home page and every project page have the tab title "Josh Wright"
- the tab icon is the square photo (pfp-32.png), and the file it points to loads
- the YouTube link goes to @JoshWrightDev
- every video on screen plays
- a project opens over the home page and closes back with no page load

It saves a screenshot of the top of the home page and of an open project for each.
The full frame-by-frame motion test is transitions_test.py, which also takes a base URL.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://joshwright22.github.io").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\live")
WIDTHS = {1440: 900, 390: 844}
PLAYING = ("[...document.querySelectorAll('video')].filter(v => { const r = v.getBoundingClientRect(); "
           "return r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.25 && r.width > 0 && getComputedStyle(v).visibility !== 'hidden' "
           "&& !(document.documentElement.dataset.cover !== undefined && !v.closest('[role=dialog]')); })"
           ".map(v => !v.paused && v.currentTime > 0)")


def playing(page):
    """Videos on screen that play. On a first visit each clip still has to come over the network, so this allows
    up to 8 seconds for them to start."""
    p = None
    for _ in range(16):
        p = page.evaluate(PLAYING)
        if p and all(p):
            return p
        page.wait_for_timeout(500)
    return p


def check(pw, kind, w, h):
    problems = []
    b = getattr(pw, kind).launch()
    ctx = b.new_context(viewport={"width": w, "height": h})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(3000)
    if page.title() != "Josh Wright":
        problems.append(f"home title {page.title()!r}")
    icon = page.evaluate("[...document.querySelectorAll('link[rel=icon]')].map(l => l.href)")
    if not any(i.endswith("/assets/pfp-32.png") for i in icon):
        problems.append(f"tab icons {icon}")
    elif page.request.get(BASE + "/assets/pfp-32.png").status != 200:
        problems.append("pfp-32.png does not load")
    yt = page.evaluate("[...document.querySelectorAll('a[href*=\"youtube.com\"]')].map(a => a.href)")
    if not yt or any("@JoshWrightDev" not in u for u in yt):
        problems.append(f"youtube links {sorted(set(yt))}")
    page.screenshot(path=str(OUT / f"site-{kind}-{w}-home.png"))
    page.evaluate("window.__marker = 1")
    link = page.locator("#unomi a[href='/projects/unomi/']").first
    link.scroll_into_view_if_needed()
    page.wait_for_timeout(1500)
    on = playing(page)
    if not on or not all(on):
        problems.append(f"home videos {on}")
    y0 = page.evaluate("scrollY")
    link.click()
    page.wait_for_timeout(1500)
    if not page.url.endswith("/projects/unomi/") or page.title() != "Josh Wright":
        problems.append(f"open: {page.url} {page.title()!r}")
    on = playing(page)
    if not on or not all(on):
        problems.append(f"project videos {on}")
    page.screenshot(path=str(OUT / f"site-{kind}-{w}-project.png"))
    page.go_back(wait_until="commit")
    page.wait_for_timeout(1500)
    if page.evaluate("window.__marker") != 1 or page.evaluate("!!document.querySelector('[role=dialog]')"):
        problems.append("back did not return to the same page")
    if abs(page.evaluate("scrollY") - y0) > 1:
        problems.append("back changed the scroll position")
    for slug in ("trust-no-one", "firefighter"):
        page.goto(f"{BASE}/projects/{slug}/", wait_until="domcontentloaded")
        page.wait_for_timeout(1500)
        if page.title() != "Josh Wright" or not page.locator("[role=dialog]").count():
            problems.append(f"/projects/{slug}/ direct visit")
    page.goto(BASE + "/profile/", wait_until="domcontentloaded")
    page.wait_for_timeout(1200)
    if not page.url.rstrip("/").endswith("/#about") and "#about" not in page.url:
        problems.append(f"/profile/ went to {page.url}")
    try:
        ctx.close()  # Playwright's Firefox driver sometimes throws here; that is the driver, not the page
    except Exception:
        pass
    b.close()
    return problems


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as pw:
        for kind in ("chromium", "firefox"):
            for w, h in WIDTHS.items():
                p = check(pw, kind, w, h)
                failed += bool(p)
                print(f"{'ok  ' if not p else 'FAIL'} {kind} {w}: {'; '.join(p) or 'clean'}", flush=True)
    print(f"{'all clean' if not failed else f'{failed} failed'}; screenshots in {OUT}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
