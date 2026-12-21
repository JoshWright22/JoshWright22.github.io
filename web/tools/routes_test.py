"""Every route through the one-app site, checked frame by frame (Josh 12/20: "go through every possible user route
through the page and make sure the transitions are smooth").

Each route is a script of steps (click, key, Back, Forward, deep link, nav link, lightbox). During every step the page
is sampled on each animation frame: the home page scroll, the dark ground, the moving video box and the card it came
from. A route fails on:

- the home page scrolling where it can be seen (the ground is not fully covering it)
- a close whose moving box turns back or stalls on its way to the card (it must close in on it every frame), or that
  heads for the card of a project other than the one on screen
- a jump: the box moving further in one frame than the 450 ms curve allows, including when Back or Forward turns
  a transition around halfway (it must turn from where the box is)
- a ghost: the card under a moving box showing before the box has landed on it
- a frame after the layer has gone with the card still hidden, or with no page at all (dark ground, no project text,
  no box) for more than two frames
- a still frame from the video handoff left over the clip after the step (a frozen picture that later jumps)
- in Chromium, a screencast of every composited frame: a video box that goes blank (flat, no picture) for one to
  three frames between frames that show a picture (Josh 12/20: the card flashed empty as the layer lifted after
  Next Project, on the live site)
- a close whose moving box neither lands on its card (within 2px of where the card really is afterwards) nor fades out
- an open whose box neither starts on its card nor fades in
- layout shift over the route above 0.1, Google's line for good CLS (Chromium's layout-shift entries; the hero's
  0.057 at 375px is Inter arriving on load and re-wrapping the name, not a transition)
- after the last step: the wrong URL, a layer left open, page scrolling still paused, the page left inert, a card left
  hidden, a video on screen not playing, focus left on nothing, history entries the route did not ask for,
  or a page reload
- a closing layer that is see-through but still takes clicks
- a step's own check failing, such as a card clicked during a close not opening its project
- the project page jumping back to its top while it shows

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
  // `at` is when the last frame step before this sample started (the motion's step, on its clock, performance.now),
  // so neither a stall between that step and this sample nor the layout reads below count as time the motion had.
  const tick = () => { if (!window.__on) return; const at = window.__step ?? performance.now();
    const d = document.querySelector('[role=dialog][aria-labelledby=detail-title]');
    const m = d && d.querySelector('[data-size=detail]'), g = d && d.firstElementChild;
    // The card a close heads for is the one of the project on screen, which mid-swap is not yet the one in the URL.
    const shown = d && [...document.querySelectorAll('[data-src-title]')].find(e => e.textContent === d.querySelector('#detail-title').textContent);
    const slug = shown?.dataset.srcTitle || location.pathname.match(/projects\\/([a-z0-9-]+)/)?.[1] || window.__last;
    if (slug) window.__last = slug;
    const t = slug && document.querySelector(`[data-src-media="${slug}"]`);
    const r = m && m.getBoundingClientRect(), tr = t && t.getBoundingClientRect();
    // The box's own place in the project, without the motion's transform (set and put back before any paint).
    let n = null; if (m) { const tf = m.style.transform; m.style.transform = ''; const q = m.getBoundingClientRect(); m.style.transform = tf; n = [q.left, q.top, q.width]; }
    window.__f.push({ at, w: Date.now(), y: scrollY, g: g ? +getComputedStyle(g).opacity : null,
      m: r ? [r.left, r.top, r.width] : null, mo: m ? +getComputedStyle(m).opacity : null,
      ao: d ? +getComputedStyle(d.querySelector('article')).opacity : null,
      t: tr ? [tr.left, tr.top, tr.width] : null, slug: d ? d.querySelector('#detail-title').textContent : null,
      to: t ? getComputedStyle(t).opacity : null, ls: d ? d.scrollTop : null, n, pe: d ? getComputedStyle(d).pointerEvents : null, tt: slug ? document.querySelector(`[data-src-title="${slug}"]`)?.textContent : null,
      fo: d ? Math.max(0, ...[...d.querySelectorAll('[data-fade]')].map(e => +getComputedStyle(e).opacity)) : null });
    requestAnimationFrame(tick); };
  tick.__sampler = true; requestAnimationFrame(tick); }"""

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
            # Where the box sits in the project page, so a click that scrolls the page first is not counted.
            spots = {(round(s["m"][0]), round(s["m"][1] + (s["ls"] or 0)), round(s["m"][2])) for s in mine}
            if len(spots) > 1 or any(s["mo"] not in (None, 1.0) or s["ao"] not in (None, 1.0) for s in mine):
                out.append(f"animated under reduced motion: {slug}, {len(spots)} box positions")
        return out
    rev = step.get("rev")
    # A jump: the box moving further in one frame than the easing curve allows. The curve's steepest point covers
    # 2.29 times the average speed, about 8.5% of the whole trip per 60 Hz frame; 12% plus 3px leaves room for a
    # late frame. The trip is from the card to the box's own place in the project, so a transition turned around
    # halfway is judged on the whole trip. Judged on one project's box at a time, and not while the visitor or a
    # click scrolls the project.
    if kind in ("open", "close", "swap"):
        trip = max((max(abs(a - b) for a, b in zip(s["n"], s["t"])) for s in boxed if s["t"] and s["n"]), default=0)
        for i in range(1, len(boxed)):
            x, y = boxed[i - 1], boxed[i]
            if x["slug"] != y["slug"] or x["mo"] < 0.05 or y["mo"] < 0.05 or x["ls"] != y["ls"]:
                continue
            frames = max(1.0, (y["at"] - x["at"]) / 16.7)
            step_px = max(abs(a - b) for a, b in zip(x["m"], y["m"]))
            if step_px > (0.12 * trip + 3) * frames:
                out.append(f"box jumped {step_px:.0f}px in one frame (whole trip {trip:.0f}px)")
                break
    if kind == "close" and not rev:
        # Every frame closes in on the card, and the box belongs to the project whose card it is heading for.
        # A fade close moves nothing, and a close stopped by a later step is judged on its own frames.
        if final_target and boxed[-1]["mo"] is not None and boxed[-1]["mo"] > 0.5:
            d = [max(abs(a - b) for a, b in zip(s["m"], final_target)) for s in boxed]
            for i in range(1, len(d)):
                if d[i] > d[i - 1] + 1.5:
                    out.append(f"close turned back: {d[i - 1]:.0f}px from the card, then {d[i]:.0f}px")
                    break
            for s in boxed:
                if s["mo"] > 0.99 and (s["g"] or 0) < 0.99 and s["to"] not in (None, "0") and not near(s["m"], s["t"], 1):
                    out.append(f"ghost: card showing under the moving box at {[round(v) for v in s['m']]}")
                    break
    if kind == "close":
        # Once the layer is see-through on its way out (its ground fading), clicks and the wheel must reach the home
        # page under it.
        for i in range(1, len(f)):
            x, y = f[i], f[i - 1]
            if x["g"] is not None and y["g"] is not None and x["g"] < 0.5 and x["g"] < y["g"] and x["pe"] not in (None, "none"):
                out.append(f"closing layer still takes clicks (ground {x['g']:.2f})")
                break
        after = [i for i in range(1, len(f)) if f[i]["m"] is None and f[i - 1]["m"] is not None]
        if after and f[after[0]]["to"] not in (None, "1"):
            out.append(f"card hidden ({f[after[0]]['to']}) on the first frame after the layer went")
        last = boxed[-1]
        if not (last["mo"] is not None and last["mo"] < 0.05) and not near(last["m"], final_target):
            out.append(f"close landed at {[round(v) for v in last['m']]}, card is at {[round(v) for v in final_target] if final_target else None}")
    # A pop: the moving box, the project text or the dark ground changing opacity by more than 0.45 in one frame.
    # The fastest designed change is the project text in a Next Project swap-in, about 0.34 a frame.
    for key, name in (("mo", "box"), ("fo", "project text"), ("g", "dark ground")):
        for i in range(1, len(f)):
            x, y = f[i - 1], f[i]
            if x[key] is None or y[key] is None or x["slug"] != y["slug"]:
                continue
            if abs(y[key] - x[key]) > 0.45 * max(1.0, (y["at"] - x["at"]) / 16.7):
                out.append(f"{name} opacity popped from {x[key]:.2f} to {y[key]:.2f} in one frame")
                break
    # The project page jumping back to its top while it shows (Forward during a close of a scrolled-down project).
    for i in range(1, len(f)):
        x, y = f[i - 1], f[i]
        if x["ls"] is not None and y["ls"] is not None and x["slug"] == y["slug"] and x["ls"] - y["ls"] > 40 and (y["g"] or 0) > 0.05:
            out.append(f"project page jumped from scroll {x['ls']:.0f} to {y['ls']:.0f} while showing")
            break
    # A project page fading out for Next Project, then interrupted, eases back rather than snapping to full.
    for i in range(1, len(f)):
        a, b = f[i - 1]["ao"], f[i]["ao"]
        if a is not None and b is not None and f[i - 1]["slug"] == f[i]["slug"] and b - a > 0.25:
            out.append(f"project page popped from {a:.2f} to {b:.2f} opacity in one frame")
            break
    # No page at all: the ground covers everything with no project text and no box, for longer than two 60 Hz
    # frames (headless Firefox samples every 4 ms, so this is judged on time, not on samples).
    since = None
    for x in f:
        if x["g"] is not None and x["g"] > 0.99 and (x["fo"] or 0) < 0.02 and (x["mo"] or 0) < 0.02:
            since = x["at"] if since is None else since
            if x["at"] - since > 34:
                out.append(f"blank screen: neither page showing for {x['at'] - since:.0f} ms")
                break
        else:
            since = None
    if kind == "open" and not rev:
        first = boxed[0]
        if not (first["mo"] is not None and first["mo"] < 0.05) and not near(first["m"], first["t"]):
            out.append(f"open started at {[round(v) for v in first['m']]}, card at {[round(v) for v in first['t']] if first['t'] else None}")
    return out


def blank_flashes(shots, regions, vw):
    """Screencast frames where a video box is flat (no picture) for one to three frames between pictures. A frame
    where the whole page under the nav is flat is the fade close dipping through the dark ground between the two
    pages, which is the design (Overlay.tsx), and is not counted. Each region is judged only on the frames its
    `when` allows: a card's spot is empty by design while the box is still on its way to it."""
    from io import BytesIO
    from PIL import Image, ImageStat
    out = []
    dark = []
    for _, data in shots:
        im = Image.open(BytesIO(data)).convert("L")
        dark.append(ImageStat.Stat(im.crop((0, int(im.height * 0.08), im.width, im.height))).stddev[0] < 4)
    for name, r, when in regions:
        if not r:
            continue
        stds = []
        for ts, data in shots:
            if not when(ts):
                stds.append(None)
                continue
            im = Image.open(BytesIO(data)).convert("L")
            k = im.width / vw
            box = (max(0, r[0] * k + 6), max(0, r[1] * k + 6), min(im.width, (r[0] + r[2]) * k - 6), min(im.height, (r[1] + r[3]) * k - 6))
            if box[2] - box[0] < 40 or box[3] - box[1] < 40:
                stds.append(None)
                continue
            stds.append(ImageStat.Stat(im.crop(box)).stddev[0])
        i = 0
        while i < len(stds):
            if stds[i] is not None and stds[i] < 2.5 and not dark[i]:
                j = i
                while j + 1 < len(stds) and stds[j + 1] is not None and stds[j + 1] < 2.5 and not dark[j + 1]:
                    j += 1
                before = [x for x in stds[max(0, i - 3):i] if x is not None]
                after = [x for x in stds[j + 1:j + 4] if x is not None]
                if j - i < 3 and before and after and max(before) > 8 and max(after) > 8:
                    out.append(f"{name} went blank for {j - i + 1} frame(s) (screencast frames {i}-{j})")
                    break
                i = j + 1
            else:
                i += 1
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
    # Every way back after Next Project (Josh 12/20), and the wrap from the last project to the first.
    fwd = ("browser Forward", lambda p: p.go_forward(), "open")
    logo = ("click the logo", lambda p: p.locator("header a[href='/']").first.click(), "close")
    gob = ("click Gob Spin card (middle of the grid)", lambda p: link_of(p, "gob-spin", "card").click(), "open", lambda p: home_at(p, "gob-spin", "card"))
    reel = ("click 3D Animation Reel card", lambda p: link_of(p, "3d-animation-reel", "card").click(), "open", lambda p: home_at(p, "3d-animation-reel", "card"))
    add("Next Project twice, Esc", "/", [click_unomi, nxt, nxt, esc], "/", 0)
    add("Next Project twice, Back three times", "/", [click_unomi, nxt, nxt, ("browser Back", lambda p: p.go_back(), "swap"), ("browser Back", lambda p: p.go_back(), "swap"), back], "/", 0)
    add("Next Project, logo", "/", [click_unomi, nxt, logo], "/", 3)
    add("Next Project, nav Projects", "/", [click_unomi, nxt, ("click nav Projects", lambda p: nav(p, "Projects"), "close-scroll")], "/#work", 3)
    add("last grid card, Next wraps to UNOMi, All Projects", "/", [reel, nxt, all_link], "/", 0)
    add("last grid card, Next wraps, Back, Back", "/", [reel, nxt, ("browser Back", lambda p: p.go_back(), "swap"), back], "/", 0)
    add("middle grid card, Next, Esc", "/", [gob, nxt, esc], "/", 0)
    add("deep link, Next Project, Esc", "/projects/firefighter/", [nxt, esc], "/", 0)
    add("deep link, Next Project, Back, All Projects", "/projects/unomi/", [nxt, ("browser Back", lambda p: p.go_back(), "swap"), all_link], "/", 0)
    add("Next Project, refresh, All Projects", "/", [click_unomi, nxt, ("reload the page", lambda p: p.reload(wait_until="load"), "reload"), all_link], "/", 2)
    add("Next Project, All Projects, Forward, Forward, Esc", "/", [click_unomi, nxt, all_link, fwd, ("browser Forward", lambda p: p.go_forward(), "swap"), esc], "/", 0)
    # Clicks and history moves while a transition is still running.
    add("open, Esc mid-open", "/", [("click Learn More, Esc 120 ms in", lambda p: (link_of(p, "unomi").click(), p.wait_for_timeout(120), p.keyboard.press("Escape")), "close-rev", lambda p: home_at(p, "unomi"))], "/", 0)
    add("open, Back mid-open", "/", [("click Learn More, Back 120 ms in", lambda p: (link_of(p, "unomi").click(), p.wait_for_timeout(120), p.go_back()), "close-rev", lambda p: home_at(p, "unomi"))], "/", 0)
    add("Back, Forward mid-close", "/", [click_unomi, ("Back, Forward 150 ms in", lambda p: (p.go_back(), p.wait_for_timeout(150), p.go_forward()), "open-rev")], "/projects/unomi/", 1)
    add("Next Project twice fast, All Projects", "/", [click_unomi, ("Next, Next 60 ms later", lambda p: (dialog_link(p, "Next Project").click(), p.wait_for_timeout(60), dialog_link(p, "Next Project").click()), "swap"), all_link], "/", 0)
    add("card click during a close, Esc", "/", [("click FIREFIGHTER card", lambda p: link_of(p, "firefighter", "card").click(), "open", lambda p: home_at(p, "firefighter", "card")),
                                                ("Esc, click a card on screen 150 ms in", lambda p: (p.keyboard.press("Escape"), p.wait_for_timeout(150), click_visible_card(p)), "open-rev", None, opened_clicked), esc], "/", 0)
    # Turning around between two kinds of motion (review of c3331f0): a Next Project swap-in, a fade close (logo), a
    # fade open (Forward to a card off screen), and a close that lands and waits for its video.
    for ms in (260, 300):
        add(f"Next, Esc {ms} ms later (during the swap-in)", "/", [click_unomi, (f"Next, Esc {ms} ms later", (lambda ms: lambda p: (dialog_link(p, "Next Project").click(), p.wait_for_timeout(ms), p.keyboard.press("Escape")))(ms), "close-rev")], "/", 0)
    # Esc on the first frame the next project shows, so the swap-in has barely begun but its ground is at full. The key
    # is sent from inside the page on that frame; a key sent from here would land a few frames later.
    add("Next, Esc as the next project comes in", "/", [click_unomi, ("Next, Esc on its first frame", lambda p: (dialog_link(p, "Next Project").click(),
        p.wait_for_function("""() => { const t = document.querySelector('[role=dialog] #detail-title');
            if (!t || t.textContent === 'UNOMi') return false;
            dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }""", polling="raf")), "close-rev")], "/", 0)
    add("logo, Back mid-close", "/", [click_unomi, ("click the logo, Back 150 ms in", lambda p: (p.locator("header a[href='/']").first.click(), p.wait_for_timeout(150), p.go_back()), "open-rev")], "/projects/unomi/", 1)
    add("card off screen: Forward fades in, Back mid-open", "/", [click_unomi, all_link, ("scroll home to Contact", lambda p: (p.evaluate("scrollTo(0, document.documentElement.scrollHeight)"), p.wait_for_timeout(300)), "scroll"),
                                                                ("Forward, Back 150 ms in", lambda p: (p.go_forward(), p.wait_for_timeout(150), p.go_back()), "close-rev")], "/", 0)
    add("Forward, Forward during the open, Esc", "/", [click_unomi, nxt, all_link, ("Forward, Forward 330 ms later", lambda p: (p.go_forward(), p.wait_for_timeout(330), p.go_forward()), "swap"), esc], "/", 0)
    add("Next, Esc, Forward, Next in quick steps", "/", [click_unomi, ("Next, Esc, Forward, Next", lambda p: (dialog_link(p, "Next Project").click(), p.wait_for_timeout(80), p.keyboard.press("Escape"), p.wait_for_timeout(150),
                                                                                                         p.go_forward(), p.wait_for_timeout(120), dialog_link(p, "Next Project").click()), "swap"), esc], "/", 0)
    add("scrolled project, Back, Forward mid-close", "/", [click_unomi, ("scroll the project down", lambda p: (p.mouse.move(200, 400), [p.mouse.wheel(0, 500) or p.wait_for_timeout(120) for _ in range(8)]), "none"),
                                                           ("Back, Forward 150 ms in", lambda p: (p.go_back(), p.wait_for_timeout(150), p.go_forward()), "open-rev")], "/projects/unomi/", 1)
    add("resize while open, All Projects", "/", [click_unomi, ("resize the window", lambda p: (p.set_viewport_size({"width": max(375, p.viewport_size["width"] // 2), "height": p.viewport_size["height"]}), p.wait_for_timeout(300)), "none"), all_link], "/", 0)
    add("skill tooltip link from far down, Esc", "/", [("open a project from a Skills tooltip", lambda p: p.locator("#skills a[href^='/projects/']").first.click(), "open", skill_link), esc], "/", 0)
    return R


CLICKED = {}


def click_visible_card(page):
    """Clicks, with the mouse, the middle of a grid card that is on screen while a close is running: the one next
    to FIREFIGHTER when it shows, else FIREFIGHTER itself, the card being closed into."""
    for slug in ("gob-spin", "firefighter"):
        r = page.evaluate(f"""(() => {{ const r = document.querySelector('#more a[href="/projects/{slug}/"] [data-size=card]').getBoundingClientRect();
            return r.top > 60 && r.bottom < innerHeight ? [r.left + r.width / 2, r.top + r.height / 2] : null; }})()""")
        if r:
            page.mouse.click(*r)
            CLICKED["slug"] = slug
            return
    raise RuntimeError("no grid card on screen to click during the close")


def opened_clicked(page):
    """After a card click during a close: that card's project must be open."""
    want = page.evaluate(f"document.querySelector('[data-src-title=\"{CLICKED['slug']}\"]').textContent")
    got = page.evaluate("document.querySelector('[aria-labelledby=detail-title] #detail-title')?.textContent || null")
    return None if got == want and "/projects/" + CLICKED["slug"] + "/" == page.evaluate("location.pathname") else f"clicked {want} during the close, open project is {got}"


def skill_link(page):
    a = page.locator("#skills a[href^='/projects/']").first
    li = a.locator("xpath=ancestor::li[1]")
    li.scroll_into_view_if_needed()
    page.wait_for_timeout(600)
    li.hover()
    page.wait_for_timeout(300)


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
    # The time each page frame callback started (the motion's frame step among them), so a sample is timed by the
    # step it shows and a stall between that step and the sample is not read as a jump. Set before the app loads,
    # since the motion library keeps its own reference to requestAnimationFrame.
    ctx.add_init_script("""(() => { const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = cb => raf(t => { if (!cb.__sampler) window.__step = performance.now(); return cb(t); }); })()""")
    page = ctx.new_page()
    page.goto(BASE + route["start"], wait_until="load")
    page.wait_for_timeout(1200)
    page.evaluate("window.__marker = 1")
    h0 = page.evaluate(STATE)["hist"]
    problems = []
    shots = []
    cdp = ctx.new_cdp_session(page) if BROWSER == "chromium" else None
    if cdp:
        import base64
        def frame(e):
            shots.append((e["metadata"]["timestamp"], base64.b64decode(e["data"])))
            try:
                cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
            except Exception:
                pass
        cdp.on("Page.screencastFrame", frame)
        cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 70, "everyNthFrame": 1})
    for step in route["steps"]:
        label, act, kind = step[:3]
        if len(step) > 3 and step[3]:
            step[3](page)
        page.evaluate(SAMPLER)
        shots.clear()
        act(page)
        page.wait_for_timeout(1800 if "scroll" in kind else WAIT)
        page.evaluate("window.__on = false")
        f = page.evaluate("window.__f") or []  # a reload starts a new page with no samples
        slug = page.evaluate("window.__last")
        target = page.evaluate(f"""(() => {{ const t = document.querySelector('[data-src-media="{slug}"]'); if (!t) return null;
            const r = t.getBoundingClientRect(); return [r.left, r.top, r.width]; }})()""") if slug else None
        # A close that then glides to a section is judged on its frames up to the layer going away.
        if kind == "close-scroll":
            f = f[:next((i for i, s in enumerate(f) if s["m"] is None and i > 0), len(f))]
        # A step may also say what must be true after it, beyond smooth frames.
        if len(step) > 4:
            want = step[4](page)
            if want:
                problems.append(f"{label}: {want}")
        for p in check_frames(f, {"kind": kind.split("-")[0], "scrolls": kind == "scroll", "rev": kind.endswith("-rev")}, target):
            problems.append(f"{label}: {p}")
        if "--dump" in sys.argv:
            print(f"--- {label} (target {target})")
            for x in f:
                print(round(x["at"] - f[0]["at"]), {k: x[k] for k in ("y", "g", "m", "mo", "ao", "fo", "to", "ls", "slug")})
        if kind == "reload":
            # A reload is a new page load: the browser puts the home page back at its old scroll under the open
            # project, and the hero's font load shifts it there, unseen. Layout shift is counted from here on.
            page.evaluate("window.__marker = 1; window.__cls = 0")
        # The handoff's still frame is gone well before the step ends, unless it froze over a clip that moved on.
        still = page.evaluate("document.querySelectorAll('[data-src-media] canvas, [data-size=detail] canvas').length")
        if still:
            problems.append(f"{label}: {still} handoff still frame(s) left over a clip")
        if cdp and shots and "scroll" not in kind:
            detail = page.evaluate("(() => { const m = document.querySelector('[data-size=detail]'); if (!m) return null; const r = m.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
            card = page.evaluate(f"""(() => {{ const t = document.querySelector('[data-src-media="{slug}"]'); if (!t) return null;
                const r = t.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }})()""") if slug else None
            # Each screencast frame is matched to the last DOM sample drawn before it (both on the wall clock).
            def at(ts, f=f):
                prior = [x for x in f if x["w"] <= ts * 1000]
                return prior[-1] if prior else None
            def card_when(ts):
                x = at(ts)
                return x is not None and (x["m"] is None or (x["t"] is not None and near(x["m"], x["t"], 2)))
            def detail_when(ts):
                x = at(ts)
                return x is not None and x["m"] is not None and detail is not None and near(x["m"], detail[:3], 2) and (x["mo"] or 0) > 0.99
            flat = blank_flashes(list(shots), [("card video", card, card_when), ("project video", detail, detail_when)], size[0])
            for p in flat:
                problems.append(f"{label}: {p}")
            # --shots DIR keeps the screencast of each step that went blank, for a frame-by-frame look.
            if flat and "--shots" in sys.argv:
                d = Path(sys.argv[sys.argv.index("--shots") + 1]) / re.sub(r"[^a-z0-9]+", "-", f"{route['name']} {size[0]} {label}".lower())
                d.mkdir(parents=True, exist_ok=True)
                for i, (_, data) in enumerate(shots):
                    (d / f"{i:03d}.jpg").write_bytes(data)
    if cdp:
        try:
            cdp.send("Page.stopScreencast")
        except Exception:
            pass
    s = page.evaluate(STATE)
    playing = page.evaluate(PLAYING)
    if not REDUCED and playing and not all(playing):
        # A clip that just came on screen may still be fetching its first frames; it gets one more look.
        page.wait_for_timeout(1000)
        playing = page.evaluate(PLAYING)
    if not REDUCED and playing and not all(playing):
        who = page.evaluate(PLAYING.replace(".map(v => !v.paused && v.currentTime > 0)", ".filter(v => v.paused || !v.currentTime)"
                                            ".map(v => [v.dataset.clip, v.readyState, v.paused, +v.currentTime.toFixed(2), v.preload])"))
        problems.append(f"videos on screen not playing {who}")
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
    # A menu link to a section ends like any in-page link: the phone menu closes under it, and the browser keeps
    # focus at the page start point. Every other way through the layer hands focus to a link.
    if s["focus"] == "body" and any(st[2].split("-")[0] in ("close", "swap", "open") for st in route["steps"]) and route["steps"][-1][2] != "close-scroll":
        problems.append("focus lost (on body)")
    if route["hist"] is not None and s["hist"] is not None and s["hist"] - h0 != route["hist"]:
        problems.append(f"history position moved by {s['hist'] - h0}, wanted {route['hist']}")
    if not want_layer:
        y = s["y"]
        vp = page.viewport_size  # a route may have resized the window
        page.mouse.move(vp["width"] // 2, vp["height"] // 2)
        page.mouse.wheel(0, 300)
        page.wait_for_timeout(400)
        if page.evaluate("scrollY") == y and y < page.evaluate("document.documentElement.scrollHeight - innerHeight") - 5:
            problems.append("home page does not scroll after closing")
    browser.close()
    return problems, s


# Failures judged on the time between two frames. The project page's own scroll jump and page-opacity pop (review
# findings 3 and 5) are not here: they are judged on values alone and are never rerun.
TIMING = ("box jumped", "opacity popped from", "blank screen:")


def main():
    failed = onceoff = 0
    results = {}
    with sync_playwright() as pw:
        for size in SIZES:
            for r in routes():
                if ONLY and ONLY.lower() not in r["name"].lower():
                    continue
                problems, s = run_route(pw, r, size)
                key = f"{BROWSER} {size[0]}x{size[1]}{' reduced' if REDUCED else ''} | {r['name']}"
                # A per-frame timing failure (jump, pop, blank) on its own is run twice more: a glitch in the site's
                # code shows on every run, while a stall from other work on this shared machine shows once. Every
                # glitch the review of c3331f0 found failed every run. It fails only if a rerun fails too.
                once = None
                if problems and all(any(w in p for w in TIMING) for p in problems):
                    reruns = [run_route(pw, r, size)[0] for _ in range(2)]
                    if not any(reruns):
                        once, problems = problems, []
                    else:
                        problems = problems + [f"rerun: {'; '.join(x)}" for x in reruns if x]
                results[key] = {"problems": problems, "once": once, "end": s}
                failed += bool(problems)
                onceoff += bool(once)
                note = f" (one run of three: {'; '.join(once)})" if once else ""
                print(f"{'ok  ' if not problems else 'FAIL'} {key}: {'; '.join(problems) or 'clean'}{note}", flush=True)
    print(("all clean" if not failed else f"{failed} failed") + (f"; {onceoff} timing failure(s) seen once and not on two reruns" if onceoff else ""))
    out = Path(__file__).parent / "__pycache__" / "routes-log.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(results, indent=1))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
