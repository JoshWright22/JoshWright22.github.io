# Adding a project

The site is a React app (Vite, TypeScript, Tailwind v4, GSAP ScrollTrigger with Lenis) in `web/`. It is prerendered to
plain HTML for every route, so GitHub Pages serves it with no settings change and every page reads fine without JavaScript.

## 1. Add the entry

Add one object to `data/projects.json`:

```json
{
  "slug": "my-project",
  "order": 12,
  "featured": false,
  "title": "My Project",
  "result": "One short line under the title",
  "category": "Game development",
  "date": "January 2027",
  "desc": "The project text, in Josh's own words or as neutral facts.",
  "expertise": ["Unity", "C#"],
  "img": "/assets/my-project.webm",
  "link": "https://example.com",
  "stats": [{ "value": "#9", "label": "of 2,253 entries" }]
}
```

- `order` sets the position. `featured: true` gives it a full module on the home page; the top four by rank are featured
  (RANKING.md). Everything else goes in the grid.
- `stats` holds one to three real numbers. Every number must already appear in the project text. Leave it empty if there is none.
- `expertise` entries feed the Skills tooltips: a skill shows "Used in" a project when it appears as a whole word here.
- Optional: `note` (a caption under the video), `focus` (CSS object-position for the crop), `linkText`.

## 2. Add the clip

Every project is a looping, muted video with no controls bar. Put these in `assets/`:

- `my-project.webm` (VP9), 6 to 15 seconds, a seamless loop, under about 3 MB
- `my-project.mp4` and `my-project-poster.jpg`: run `py -3.12 web/tools/encode_clips.py`, which also crops burned-in black bars

## 3. Build

```
cd web
npm ci
npm run build
```

The build writes `index.html`, `profile/index.html` and `projects/<slug>/index.html` at the repo root, the bundle in
`app/`, and the discovery files. The tab icon on every page is the lighthouse photo,
`<link rel="icon" type="image/jpeg" href="/assets/me.jpg">`. On push to main, the GitHub Action runs the same build.

## 4. Check

```
py -3.12 web/tools/fit_test.py      # each module fits one screen at 7 window sizes
py -3.12 web/tools/review.py        # screenshots at 4 widths, nothing past the viewport edge
py -3.12 web/tools/video_test.py    # every video plays in Chromium and Firefox
py -3.12 web/tools/scroll_test.py   # steady scroll at 1440 and 390, dropped frames and layout shift
```
