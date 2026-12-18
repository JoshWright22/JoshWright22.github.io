# Adding a project

The site is one React app (Vite, TypeScript, Tailwind v4, GSAP ScrollTrigger with Lenis, Motion for page morphs) in
`web/`. It is prerendered to plain HTML for every route, so GitHub Pages serves it with no settings change and every
page reads fine without JavaScript. A project opens in a layer over the home page, so the home page never reloads.

## 1. Add the entry

Add one object to `data/projects.json`:

```json
{
  "slug": "my-project",
  "order": 12,
  "featured": false,
  "title": "My Project",
  "summary": "One plain sentence saying what it is, with no numbers.",
  "category": "Game development",
  "date": "January 2027",
  "desc": "The project text, in Josh's own words or as neutral facts.",
  "expertise": ["Unity", "C#"],
  "src": "/assets/my-project-original.webm",
  "img": "/assets/clips/my-project.webm",
  "link": "https://example.com",
  "stats": [{ "value": "#9", "label": "of 2,253 entries" }]
}
```

- Each project says three different things once (Josh 12/18: "so you arent duplicating information"):
  - `title` is the name.
  - `summary` is one sentence on what it is, shown on every module and card. It has no numbers.
  - `stats` hold the results: zero to two real numbers, each already in the project text.
- The build fails if `slug`, `title`, `category`, `summary` or `img` is missing, if a `result` field is present, or if
  any stat number also appears in the title or summary.
- `order` sets the position. Josh set the order on 12/18 and it is final (RANKING.md). `featured: true` gives a full
  module on the home page, and everything else goes in the grid.
- `expertise` entries feed the Skills tooltips. A skill shows "Used in" a project when it appears here as a whole word.
- Display text is Title Case and is written that way in the data, never by CSS. Body text is sentence case. See VISUAL-SPEC.md.

## 2. Add the clip

Put the original recording at the path in `src`, then run:

```
py -3.12 web/tools/encode_clips.py my-project
```

The script writes `assets/clips/my-project.webm`, `.mp4` and `-poster.jpg` in one standard. That is 1280x720 at 30 fps
with no audio, at most 12 seconds, a seamless loop, with burned-in bars cropped and a center crop to 16:9. There are no
per-project overrides.

## 3. Build

```
cd web
npm ci
npm run build
```

The build writes `index.html` and `projects/<slug>/index.html` at the repo root, the bundle in `app/`, and the
discovery files. Those are `index.md`, `llms.txt`, `llms-full.txt`, `robots.txt` and `sitemap.xml`, plus the
`/profile/` redirect to `/#about`. `/commissions/` is a fixed redirect to the home page. Every page title is exactly "Josh Wright", and the build fails otherwise.
The tab icons are `assets/pfp-32.png`, `pfp-16.png` and `pfp-180.png`, made by `py -3.12 web/tools/make_photos.py`
from `assets/me.jpg`.

## 4. Check

```
py -3.12 web/tools/fit_test.py          # each module fits one screen at 7 window sizes
py -3.12 web/tools/review.py            # 4 widths, nothing past the viewport edge, equal card heights
py -3.12 web/tools/video_test.py        # every video plays within 500 ms in Chromium and Firefox, at its size class
py -3.12 web/tools/scroll_test.py       # steady scroll at 1440 and 390, dropped frames and layout shift
py -3.12 web/tools/transitions_test.py  # open and back, frame by frame, Chromium and Firefox
```

The tests read the site at http://127.0.0.1:8802 by default. Pass another base URL as the first argument.
