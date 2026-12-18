"""Scroll test: scrolls the whole page at a steady speed at 1440 and 390 wide, with a Chrome performance trace and a video.
Reports dropped frames, layout-shift entries, sideways overflow and failed requests. Target: all about zero.

    py -3.12 web/tools/scroll_test.py [url] [outdir]
"""
import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8802/"
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\awsom\Downloads\site-redo-2026-12-18\opus\scroll-test")
SIZES = [("1440", 1440, 900), ("390", 390, 844)]
STEP, PAUSE = 50, 0.025  # about 2000 px a second

PROBE = """() => {
  window.__shifts = []; window.__frames = [];
  new PerformanceObserver(l => l.getEntries().forEach(e => window.__shifts.push({
      value: e.value, recent: e.hadRecentInput, t: e.startTime,
      sources: (e.sources || []).map(s => s.node ? ((s.node.nodeType === 3 ? 'text:' + s.node.textContent.slice(0, 30) + ' in ' + (s.node.parentElement && s.node.parentElement.className) : s.node.className) + ' ' + JSON.stringify([s.previousRect.y, s.currentRect.y, s.previousRect.height, s.currentRect.height])) : '?')
  }))).observe({ type: 'layout-shift', buffered: true });
}"""
START_FRAMES = """() => { window.__rec = true; const f = t => { if (!window.__rec) return; window.__frames.push(t); (window.__ys = window.__ys || []).push(scrollY); requestAnimationFrame(f); }; requestAnimationFrame(f); }"""
STOP_FRAMES = """() => { window.__rec = false; const f = window.__frames, d = [];
  for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]);
  const dropped = d.reduce((n, x) => n + Math.max(0, Math.round(x / 16.667) - 1), 0);
  const long = d.filter(x => x > 25).length;
  const ys = window.__ys, where = {};
  for (let i = 1; i < f.length; i++) { const k = Math.round(Math.max(0, Math.round(d[i - 1] / 16.667) - 1)); if (k) { const b = Math.floor(ys[i] / 1000) * 1000; where[b] = (where[b] || 0) + k; } }
  const marks = [...document.querySelectorAll('section[id], section[aria-label], footer')].map(s => [(s.id || s.getAttribute('aria-label') || s.tagName.toLowerCase()).slice(0, 20), Math.round(s.getBoundingClientRect().top + scrollY)]);
  return { droppedBy1000px: where, sectionTops: marks, frames: f.length, seconds: (f[f.length - 1] - f[0]) / 1000, fps: f.length / ((f[f.length - 1] - f[0]) / 1000),
           dropped, longFrames: long, worstMs: Math.max(...d) }; }"""


def run(pw, name, w, h):
    browser = pw.chromium.launch()
    ctx = browser.new_context(viewport={"width": w, "height": h}, record_video_dir=str(OUT / f"video-{name}"),
                              record_video_size={"width": min(w, 1280), "height": int(h * min(w, 1280) / w)})
    page = ctx.new_page()
    bad = []
    page.on("response", lambda r: r.status >= 400 and bad.append(f"{r.status} {r.url}"))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(f"({PROBE})()")
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(1200)
    load_shifts = page.evaluate("window.__shifts.length")
    browser.start_tracing(page=page, path=str(OUT / f"trace-{name}.json"), screenshots=False)
    page.mouse.move(w / 2, h / 2)
    page.evaluate(START_FRAMES)
    height = page.evaluate("document.documentElement.scrollHeight")
    t0 = time.time()
    while page.evaluate("scrollY + innerHeight") < height - 2 and time.time() - t0 < 40:
        page.mouse.wheel(0, STEP)
        time.sleep(PAUSE)
    page.wait_for_timeout(800)
    frames = page.evaluate(STOP_FRAMES)
    browser.stop_tracing()
    shifts = page.evaluate("window.__shifts")
    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    ctx.close()
    browser.close()
    return {
        "width": w, "pageHeight": height, "scrollSeconds": round(time.time() - t0, 1), **frames,
        "layoutShifts": len(shifts), "layoutShiftsAtLoad": load_shifts, "cls": round(sum(s["value"] for s in shifts if not s["recent"]), 4),
        "shiftSources": shifts[:10], "sidewaysOverflowPx": overflow, "failedRequests": bad, "pageErrors": errors,
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"url": URL, "when": time.strftime("%Y-%m-%d %H:%M")}
    with sync_playwright() as pw:
        for name, w, h in SIZES:
            report[name] = run(pw, name, w, h)
    (OUT / "report.json").write_text(json.dumps(report, indent=2))
    for name, _, _ in SIZES:
        r = report[name]
        print(f"{name}: {r['fps']:.1f} fps, {r['dropped']} dropped, {r['longFrames']} long, worst {r['worstMs']:.0f} ms, "
              f"CLS {r['cls']} ({r['layoutShifts']} shifts), overflow {r['sidewaysOverflowPx']}px, "
              f"{len(r['failedRequests'])} failed, {len(r['pageErrors'])} errors")
        print("   dropped by scroll position", r["droppedBy1000px"])
        print("   sections", r["sectionTops"])
        for s in r["shiftSources"]:
            print("   shift", s)
        for b in r["failedRequests"] + r["pageErrors"]:
            print("   ", b)


if __name__ == "__main__":
    main()
