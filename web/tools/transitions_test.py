"""Page transitions and scroll test, Josh 12/18: "create apple style transitions for pages" and "transition isnt seamless".

In Chromium and Firefox:
1. Opens the home page, clicks a grid card through to its project page, waits, goes back. Recorded as a video.
   In Chromium the page animations also run at a tenth of their speed in a second recording, so every step of the
   morph lands on several video frames for a frame-by-frame look.
2. Scrolls the whole home page at a steady speed. Recorded as a video.

Each recording is then checked frame by frame for a flash: a frame whose brightness jumps away from both its neighbors
and back, which is what a blank page, a black box or a double fade looks like. Also reports the transition mode, the
page titles, whether videos play after each navigation, and whether going back lands on the same scroll position.
Playwright records at 25 frames a second; the slowed run covers the gaps between frames.

    py -3.12 web/tools/transitions_test.py [base-url] [outdir]
"""
import shutil
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802").rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\transitions")
SLUG = "firefighter"
SIZE = {"width": 1280, "height": 800}
PLAYING = ("[...document.querySelectorAll('video')].filter(v => { const r = v.getBoundingClientRect(); "
           "return r.bottom > 0 && r.top < innerHeight; }).map(v => !v.paused && v.currentTime > 0)")


def flashes(video):
    """Frames whose mean brightness leaves both neighbors by more than 12 levels in the same direction."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=64:40,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True).stdout
    n = 64 * 40
    means = [sum(raw[i:i + n]) / n for i in range(0, len(raw) - n + 1, n)]
    out = []
    for i in range(1, len(means) - 1):
        a, b, c = means[i - 1], means[i], means[i + 1]
        if (b - a > 12 and b - c > 12) or (a - b > 12 and c - b > 12):
            out.append(f"frame {i} ({i / 25:.2f} s): {a:.0f} -> {b:.0f} -> {c:.0f}")
    return out


def record(pw, kind, name, steps, slow=False):
    tmp = OUT / f"_{kind}_{name}"
    browser = getattr(pw, kind).launch()
    ctx = browser.new_context(viewport=SIZE, record_video_dir=str(tmp), record_video_size=SIZE)
    page = ctx.new_page()
    if slow:
        cdp = ctx.new_cdp_session(page)
        cdp.send("Animation.enable")
        cdp.send("Animation.setPlaybackRate", {"playbackRate": 0.1})
    page.goto(BASE + "/", wait_until="networkidle")
    info = steps(page)
    ctx.close()
    browser.close()
    video = OUT / f"{kind}-{name}.webm"
    shutil.move(str(next(tmp.glob("*.webm"))), video)
    shutil.rmtree(tmp, ignore_errors=True)
    return info, flashes(video)


def card_and_back(page):
    mode = page.evaluate("'onpagereveal' in window ? 'cross-document view transitions' : 'fade-in fallback'")
    card = page.locator(f"#more a[href='/projects/{SLUG}/']")
    card.scroll_into_view_if_needed()
    page.wait_for_timeout(1200)
    y0 = page.evaluate("scrollY")
    card.hover()
    page.wait_for_timeout(300)
    card.click()
    page.wait_for_url(f"**/projects/{SLUG}/")
    page.wait_for_timeout(2500)
    project = {"title": page.title(), "playing": page.evaluate(PLAYING)}
    page.go_back()
    page.wait_for_url(BASE + "/")
    page.wait_for_timeout(2500)
    home = {"title": page.title(), "playing": page.evaluate(PLAYING), "y": page.evaluate("scrollY")}
    return {"mode": mode, "y0": y0, "project": project, "home": home}


def full_scroll(page):
    total = page.evaluate("document.documentElement.scrollHeight - innerHeight")
    y = 0.0
    while y < total:
        y = min(total, y + 12)
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(16)
    page.wait_for_timeout(500)
    return {}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as pw:
        for kind in ("chromium", "firefox"):
            info, bad = record(pw, kind, "card-to-project-and-back", card_and_back)
            p, h = info["project"], info["home"]
            ok = (p["title"] == h["title"] == "Josh Wright" and p["playing"] and all(p["playing"]) and h["playing"]
                  and all(h["playing"]) and abs(h["y"] - info["y0"]) < 2 and not bad)
            failed += not ok
            print(f"{'ok  ' if ok else 'FAIL'} {kind} card to project and back: {info['mode']}; titles {p['title']!r} and "
                  f"{h['title']!r}; videos playing on project {p['playing']}, back home {h['playing']}; scroll before "
                  f"{info['y0']:.0f}, after back {h['y']:.0f}; flash frames {bad or 'none'}")
            if kind == "chromium":
                _, bad = record(pw, kind, "card-to-project-and-back-slowed-10x", card_and_back, slow=True)
                failed += bool(bad)
                print(f"{'ok  ' if not bad else 'FAIL'} {kind} same at a tenth speed: flash frames {bad or 'none'}")
            _, bad = record(pw, kind, "full-scroll", full_scroll)
            failed += bool(bad)
            print(f"{'ok  ' if not bad else 'FAIL'} {kind} full scroll: flash frames {bad or 'none'}")
    print(f"recordings in {OUT}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
