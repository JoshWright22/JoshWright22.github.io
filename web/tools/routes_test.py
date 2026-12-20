"""Every route through the one-app site, checked frame by frame (Josh 12/20: "go through every possible user route
through the page and make sure the transitions are smooth").

Each route is a script of steps (click, key, Back, Forward, deep link, nav link, lightbox). During every step the page
is sampled on each animation frame: the home page scroll, the dark ground, the moving video box and the card it came
from. A route fails on:

- the home page scrolling where it can be seen (the ground is not fully covering it)
- a close whose moving box neither lands on its card (within 2px of where the card really is afterwards) nor fades out
- an open whose box neither starts on its card nor fades in
- layout shift over the route above 0.1, Google's line for good CLS (Chromium's layout-shift entries; the hero's
  0.057 at 375px is Inter arriving on load and re-wrapping the name, not a transition)
- after the last step: the wrong URL, a layer left open, page scrolling still paused, the page left inert, a card left
  hidden, a video on screen not playing, focus left on nothing, history entries the route did not ask for,
  or a page reload

    py -3.12 web/tools/routes_test.py [base-url] [WxH ...] [--reduced] [--browser chromium|firefox] [--only name]
"""
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from transitions_test import PLAYING, serve_ranges  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith("--")]
BASE = (args[0] if args and args[0].startswith("http") else "http://127.0.0.1:8802").rstrip("/")
SIZES = [tuple(int(x) for x in a.split("x")) for a in args if re.fullmatch(r"\d+x\d+", a)] or [(1440, 900), (735, 900), (375, 812)]
REDUCED = "--reduced" in sys.argv
BROWSER = sys.argv[sys.argv.index("--browser") + 1] if "--browser" in sys.argv else "chromium"
ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
WAIT = 1100

# Samples every frame. `src` is the slug whose card the layer belongs to, read live, since Next Project changes it.
SAMPLER = """() => { window.__f = []; window.__on = true; window.__last = location.pathname.match(/projects\\/([a-z0-9-]+)/)?.[1] || window.__last;
  const tick = () => { if (!window.__on) return;
    const d = document.querySelector('[role=dialog][aria-labelledby=detail-title]');
    const m = d && d.querySelector('[data-size=detail]'), g = d && d.firstElementChild;
    const slug = location.pathname.match(/projects\\/([a-z0-9-]+)/)?.[1] || window.__last;
    if (slug) window.__last = slug;
    const t = slug && document.querySelector(`[data-src-media="${slug}"]`);
    const r = m && m.getBoundingClientRect(), tr = t && t.getBoundingClientRect();
    window.__f.push({ at: performance.now(), y: scrollY, g: g ? +getComputedStyle(g).opacity : null,
      m: r ? [r.left, r.top, r.width] : null, mo: m ? +getComputedStyle(m).opacity : null,
      ao: d ? +getComputedStyle(d.querySelector('article')).opacity : null,
      t: tr ? [tr.left, tr.top, tr.width] : null, slug: d ? d.querySelector('#detail-title').textContent : null });
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick); }"""

STATE = """() => { const h = document.documentElement;
  return { url: location.pathname + location.hash, y: Math.round(scrollY), layer: !!document.querySelector('[aria-labelledby=detail-title]'),
    paused: 'layer' in h.dataset || 'cover' in h.dataset || h.classList.contains('lenis-stopped'),
    inert: document.querySelector('#main').inert, hidden: [...document.querySelectorAll('[data-src-media],[data-src-title]')].filter(e => e.style.opacity === '0').length,
    focus: document.activeElement === document.body || !document.activeElement ? 'body' : document.activeElement.tagName + ':' + (document.activeElement.textContent || '').trim().slice(0, 30),
    hist: window.navigation ? navigation.currentEntry.index : null, marker: window.__marker, lightbox: !!document.querySelector('[role=dialog][aria-label*=lighthouse]') }; }"""


def near(a, b, tol=2):
    return a and b and all(abs(x - y) <= tol for x, y in zip(a, b))


def check_frames(f, step, final_target):
    """Problems in one step's frames."""
    out = []
    # The home page may only move while the ground fully covers it.
    for i in range(1, len(f)):
        if abs(f[i]["y"] - f[i - 1]["y"]) > 1:
            g = min(x if x is not None else 0 for x in (f[i]["g"], f[i - 1]["g"]))
            if g < 0.99 and not step.get("scrolls"):
                out.append(f"home scrolled {f[i - 1]['y']:.0f}->{f[i]['y']:.0f} while visible (ground {g:.2f})")
                break
    boxed = [s for s in f if s["m"]]
    if not boxed:
        return out
    kind = step.get("kind")
    # Reduced motion swaps at once (VISUAL-SPEC.md): the box shows only in its own place, never on the way there.
    # A step where the visitor scrolls the project moves the box by hand, and each project's box is judged on its own.
    if REDUCED:
        if kind == "none":
            return out
        for slug in {s["slug"] for s in boxed}:
            mine = [s for s in boxed if s["slug"] == slug]
            spots = {tuple(round(v) for v in s["m"]) for s in mine}
            if len(spots) > 1 or any(s["mo"] not in (None, 1.0) or s["ao"] not in (None, 1.0) for s in mine):
                out.append(f"animated under reduced motion: {slug}, {len(spots)} box positions")
        return out
    if kind == "close":
        last = boxed[-1]
        if not (last["mo"] is not None and last["mo"] < 0.05) and not near(last["m"], final_target):
            out.append(f"close landed at {[round(v) for v in last['m']]}, card is at {[round(v) for v in final_target] if final_target else None}")
    if kind == "open":
        first = boxed[0]
        if not (first["mo"] is not None and first["mo"] < 0.05) and not near(first["m"], first["t"]):
            out.append(f"open started at {[round(v) for v in first['m']]}, card at {[round(v) for v in first['t']] if first['t'] else None}")
    return out


def home_at(page, slug, where="module"):
    link = page.locator(f"#{slug} a[href='/projects/{slug}/']" if where == "module" else f"#more a[href='/projects/{slug}/']").first
    link.scroll_into_view_if_needed()
    page.evaluate("scrollBy(0, -60)")
    page.wait_for_timeout(700)
    return link


def dialog_link(page, text):
    return page.locator("[aria-labelledby=detail-title] a", has_text=text).first


# Routes: (name, start path, [steps]). A step is (label, action, kind) with kind open/close/swap/none.
def routes():
    R = []
    def add(name, start, steps, expect_url, expect_hist=None, extra=None):
        R.append({"name": name, "start": start, "steps": steps, "url": expect_url, "hist": expect_hist, "extra": extra})
    click_unomi = ("click Learn More on UNOMi", lambda p: link_of(p, "unomi").click(), "open", lambda p: home_at(p, "unomi"))
    all_link = ("click All Projects", lambda p: dialog_link(p, "All Projects").click(), "close")
    esc = ("press Esc", lambda p: p.keyboard.press("Escape"), "close")
    back = ("browser Back", lambda p: p.go_back(), "close")
    nxt = ("click Next Project", lambda p: dialog_link(p, "Next Project").click(), "swap")
    add("module click, All Projects", "/", [click_unomi, all_link], "/", 0)
    add("module click, Esc", "/", [click_unomi, esc], "/", 0)
    add("module click, Back", "/", [click_unomi, back], "/", 0)
    add("Back then Forward then Back", "/", [click_unomi, back, ("browser Forward", lambda p: p.go_forward(), "open"), back], "/", 0)
    add("grid card click, Esc", "/", [("click FIREFIGHTER card", lambda p: link_of(p, "firefighter", "card").click(), "open", lambda p: home_at(p, "firefighter", "card")), esc], "/", 0)
    add("keyboard Enter on Learn More, Esc", "/", [("focus Learn More + Enter", lambda p: (link_of(p, "atomoc-shelis").focus(), p.keyboard.press("Enter")), "open", lambda p: home_at(p, "atomoc-shelis")), esc], "/", 0)
    add("deep link, All Projects", "/projects/unomi/", [all_link], "/", 0)
    add("deep link, Esc", "/projects/nanotsfm-forecasting/", [esc], "/", 0)
    add("Next Project, All Projects (reported bug)", "/", [click_unomi, nxt, all_link], "/", 0)
    add("Next Project, Esc", "/", [click_unomi, nxt, esc], "/", 0)
    add("Next Project, Back, Back", "/", [click_unomi, nxt, ("browser Back", lambda p: p.go_back(), "swap"), back], "/", 0)
    add("Next Project twice, All Projects", "/", [click_unomi, nxt, nxt, all_link], "/", 0)
    add("Next Project around all 11, All Projects", "/", [click_unomi] + [nxt] * 11 + [all_link], "/", 0)
    add("deep link, Next Project, All Projects", "/projects/atomoc-shelis/", [nxt, all_link], "/", 0)
    add("scroll down project, Back", "/", [click_unomi, ("scroll the project down", lambda p: (p.mouse.move(200, 400), [p.mouse.wheel(0, 500) or p.wait_for_timeout(120) for _ in range(8)]), "none"), back], "/", 0)
    add("nav About from inside a project, Back", "/", [click_unomi, ("click nav About", lambda p: nav(p, "About"), "close-scroll"), ("browser Back", lambda p: p.go_back(), "open")], "/projects/unomi/", 1)
    add("open, Back, Forward to the project", "/", [click_unomi, back, ("browser Forward", lambda p: p.go_forward(), "open")], "/projects/unomi/", 1)
    add("open, All Projects, scroll away, Forward", "/", [click_unomi, all_link, ("scroll home to Contact", lambda p: (p.evaluate("scrollTo(0, document.documentElement.scrollHeight)"), p.wait_for_timeout(300)), "scroll"),
                                                         ("browser Forward", lambda p: p.go_forward(), "open"), ("press Esc", lambda p: p.keyboard.press("Escape"), "close")], "/", 0)
    add("Next Project then Esc mid-swap", "/", [click_unomi, ("Next then Esc at once", lambda p: (dialog_link(p, "Next Project").click(), p.wait_for_timeout(80), p.keyboard.press("Escape")), "close")], "/", 0)
    add("nav Projects/Skills/Contact/About on home", "/", [("nav " + t, (lambda t: lambda p: nav(p, t))(t), "scroll") for t in ("Projects", "Skills", "Contact", "About")], "/#about", 0)
    add("lightbox click open, click close", "/", [("open photo", lambda p: p.locator("button[aria-label^='Open the photo']").click(), "none"),
                                                  ("click to close", lambda p: p.locator("[role=dialog][aria-label*=lighthouse]").click(), "none")], "/", 0)
    add("lightbox open, Esc", "/", [("open photo", lambda p: p.locator("button[aria-label^='Open the photo']").click(), "none"), esc[:2] + ("none",)], "/", 0)
    add("far down: last grid card, Back", "/", [("click 3D Animation Reel card", lambda p: link_of(p, "3d-animation-reel", "card").click(), "open", lambda p: home_at(p, "3d-animation-reel", "card")), back], "/", 0)
    return R


def link_of(page, slug, where="module"):
    return page.locator(f"#{slug} a[href='/projects/{slug}/']" if where == "module" else f"#more a[href='/projects/{slug}/']").first


def nav(page, text):
    w = page.viewport_size["width"]
    if w < 735:
        page.locator("button[aria-controls=menu]").click()
        page.wait_for_timeout(300)
        page.locator("#menu a", has_text=text).click()
    else:
        page.locator("header nav[aria-label=Main] a", has_text=text).click()


def run_route(pw, route, size):
    browser = getattr(pw, BROWSER).launch()
    ctx = browser.new_context(viewport={"width": size[0], "height": size[1]}, reduced_motion="reduce" if REDUCED else "no-preference")
    serve_ranges(ctx)
    # Layout shift over the whole route, from the browser's own layout-shift entries (Chromium only).
    ctx.add_init_script("""window.__cls = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries())
        if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}""")
    page = ctx.new_page()
    page.goto(BASE + route["start"], wait_until="load")
    page.wait_for_timeout(1200)
    page.evaluate("window.__marker = 1")
    h0 = page.evaluate(STATE)["hist"]
    problems = []
    for step in route["steps"]:
        label, act, kind = step[:3]
        if len(step) > 3:
            step[3](page)
        page.evaluate(SAMPLER)
        act(page)
        page.wait_for_timeout(1800 if "scroll" in kind else WAIT)
        page.evaluate("window.__on = false")
        f = page.evaluate("window.__f")
        slug = page.evaluate("window.__last")
        target = page.evaluate(f"""(() => {{ const t = document.querySelector('[data-src-media="{slug}"]'); if (!t) return null;
            const r = t.getBoundingClientRect(); return [r.left, r.top, r.width]; }})()""") if slug else None
        # A close that then glides to a section is judged on its frames up to the layer going away.
        if kind == "close-scroll":
            f = f[:next((i for i, s in enumerate(f) if s["m"] is None and i > 0), len(f))]
        for p in check_frames(f, {"kind": kind.split("-")[0], "scrolls": kind == "scroll"}, target):
            problems.append(f"{label}: {p}")
    s = page.evaluate(STATE)
    playing = page.evaluate(PLAYING)
    if not REDUCED and playing and not all(playing):
        problems.append(f"videos on screen not playing {playing}")
    if s["url"] != route["url"]:
        problems.append(f"ended at {s['url']}, wanted {route['url']}")
    if s["marker"] != 1:
        problems.append("the page reloaded")
    want_layer = route["url"].startswith("/projects/")
    if s["layer"] != want_layer:
        problems.append(f"layer {'open' if s['layer'] else 'closed'}")
    if not want_layer and (s["paused"] or s["inert"]):
        problems.append(f"page left paused={s['paused']} inert={s['inert']}")
    if not want_layer and s["hidden"]:
        problems.append(f"{s['hidden']} cards left hidden")
    cls = page.evaluate("window.__cls")
    if cls > 0.1:
        problems.append(f"layout shift {cls:.3f}")
    if s["lightbox"]:
        problems.append("lightbox left open")
    if s["focus"] == "body" and any(st[2].split("-")[0] in ("close", "swap", "open") for st in route["steps"]):
        problems.append("focus lost (on body)")
    if route["hist"] is not None and s["hist"] is not None and s["hist"] - h0 != route["hist"]:
        problems.append(f"history position moved by {s['hist'] - h0}, wanted {route['hist']}")
    if not want_layer:
        y = s["y"]
        page.mouse.move(size[0] // 2, size[1] // 2)
        page.mouse.wheel(0, 300)
        page.wait_for_timeout(400)
        if page.evaluate("scrollY") == y and y < page.evaluate("document.documentElement.scrollHeight - innerHeight") - 5:
            problems.append("home page does not scroll after closing")
    browser.close()
    return problems, s


def main():
    failed = 0
    results = {}
    with sync_playwright() as pw:
        for size in SIZES:
            for r in routes():
                if ONLY and ONLY.lower() not in r["name"].lower():
                    continue
                problems, s = run_route(pw, r, size)
                key = f"{BROWSER} {size[0]}x{size[1]}{' reduced' if REDUCED else ''} | {r['name']}"
                results[key] = {"problems": problems, "end": s}
                failed += bool(problems)
                print(f"{'ok  ' if not problems else 'FAIL'} {key}: {'; '.join(problems) or 'clean'}", flush=True)
    print("all clean" if not failed else f"{failed} failed")
    out = Path(__file__).parent / "__pycache__" / "routes-log.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(results, indent=1))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
