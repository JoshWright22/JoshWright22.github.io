# Visual spec

For anyone drawing or editing visuals on this site. Josh 12/18: "need simple design inspired by apple" overrides every
earlier ask for more circuitry. Tokens live in `web/src/styles.css` under `@theme`.

## Palette

| Token | Value | Use |
|---|---|---|
| ink | #0a0b0e | page ground |
| panel | #15171c | video boxes, cards, tooltips |
| line | #26292f | hairline dividers |
| fg | #f5f5f7 | text |
| soft | #a1a1a6 | subheads |
| grey | #86868b | labels, captions |
| sky | #4cb2ff | links and the one accent in charts |

## Type

Inter only, weights 400, 500 and 600. Body 17px, line height 1.47, tracking -0.022em. Labels 12px, -0.01em.
Headlines are 600 and tighten as they grow: 40px, 48px, then 64px at -0.009em. The hero name is 56px, 80px, then 96px at -0.015em.
Stats are 32 to 56px. The About paragraph is 21 to 24px, at most about 640px wide, centered.

## Capitalization

Josh 12/18: "capitalization needs to be standardized".

- **Title Case**, Chicago style, is used for display text: the tagline, headlines, project titles, eyebrows, nav, link
  labels, footer headings and stat labels.
- **Sentence case** is used for body text: summaries, descriptions, About, captions and tooltips.
- Headings and display text never end in a period (Josh 12/18: "Say Hello. I thought we decided not to copy the dot"). Sentences in body text keep theirs.
- Names keep their own spelling, such as UNOMi, nanoTSFM, AtOMoC SHeLiS and FIREFIGHTER.
- The case is written in the data and components, using the `title()` helper in App.tsx. Never use CSS text-transform.

## Layout

- **Container:** one container, 1200px wide with 22px side padding, for the nav and every section. Breakpoints are 480, 735 and 1069px.
- **Sizes scale with the screen:** every size is in rem, and the px values here are at the 16px root. On desktop, 1069px wide and up, the root is `clamp(12.5px, min(100vw / 120, 100vh / 59.4), 16px)`. It is 16px from 1920x1080 up, and below that the whole layout shrinks with the screen. At 1600x900 it is 13.33px, so the page looks exactly like the 1920x1080 page scaled down. Josh said "it looks too zoomed in on smaller screens", about his 1600x900 monitor. Phones and tablets keep 16px. Breakpoints, hairlines and the focus ring stay in px. `web/tools/screens.py` shoots 1366x768, 1440x900, 1600x900, 1920x1080 and 2560x1440.
- **Section order:** Hero, About, Projects (the modules), More Projects (the grid), Skills, Contact, then the footer.
- **Section spacing:** every top-level section has the same vertical padding, clamp(96px, 14vh, 160px), and a hairline between sections.
- **Radius:** one corner radius, `--radius-media: 18px`, for every photo, video and card. Icons use `--radius-icon: 22%`. That covers the nav avatar and the tab icons, whose rounded corners are baked into the PNGs.

## Media

- **Two shapes only:**
  - `--aspect-media: 16/9` for every video.
  - `--aspect-photo: 1/1` for the lighthouse photo, which has no border or shadow.
- **Two video sizes:**
  - Module: container width, with the height capped so the title, summary, links, video and stats fit one screen.
  - Card: 16:9 at grid-cell width.
- **Clips:** made by `web/tools/encode_clips.py`, so they always fill their box with no letterbox. Each clip is a VP9 webm with an H.264 mp4 fallback, and each source names its exact codecs so a browser that can't decode the webm takes the mp4. Clips are 4:2:0, VP9 Profile 0 and H.264 High, and the mp4 has a keyframe every half second so the layer handoff seeks quickly.
- **Posters:** a chosen frame from the middle of each clip, picked by hand and stored as `posterFrame` in data/projects.json. The clip starts on that frame, so nothing cuts when it begins to play, and encode_clips.py rebuilds the same poster.
- **Autoplay:** one hook, `useAutoplayVideo`, plays a video while a quarter of it is on screen. It preloads within 1.5
  screens and shows the poster until the first frame.

## Grid cards

A fixed template is used so the grid scales to any number of projects:
- eyebrow
- title, 2 lines
- summary, 2-line clamp
- a fixed-height stat slot

The grid is `repeat(auto-fill, minmax(280px, 1fr))` and all cards are the same height.

## Motion

- **On scroll:** plain native scrolling, with no smoothing and no snapping (Josh 12/18: "I like normal scrolling"). Effects are scrubbed to the scroll with GSAP ScrollTrigger. Blocks fade and rise as they enter, using transform and opacity only.
- **Project modules:** on landscape screens 735px and wider, each module is exactly one screen tall under the nav with its content centered. Nothing snaps or pulls the page onto a module. Every link to #work lands on the first module.
- **Between pages:** a project opens over the home page with no reload, like an App Store card (web/src/Overlay.tsx).
  - Its video box and title grow from the card or module that was clicked. The card underneath is hidden while its moving copy is out.
  - In the first half, the dark ground covers the home page. In the second half, the project's text fades in and rises 12px.
  - Back, Esc and "All Projects" play the same motion in reverse into the same card at the same scroll position.
    After Next Project they close into the card of the project on screen, with the page moved to it under the dark ground.
    A project reached by Forward whose card is off screen fades in. Focus moves into the project and back to its link.
  - The video keeps playing through the handoff.
  - One duration and curve throughout: 450ms on cubic-bezier(0.25, 0.1, 0.25, 1).
- **Reduced motion:** turns all of it off and swaps instantly.

## Rejected today

- The cartoon FIREFIGHTER figure, and any faces, mascots or cartoon props
- The dense silicon board, hardware strips, the EUV zigzag band, cores and encoder bands, "FIG." labels
- The pins-on-a-box chip zoom ("the chip looks very tacky")
- The video-to-pose panel with the capsule mannequin
- A sideways shelf that runs off the screen
- Any first-person line Josh did not write
- Eye, lens and magnifier icons, "I dont like the eyeglass". Computer Vision uses a standing figure and CUDA a chip, not NVIDIA's eye logo.
- Cross-document view transitions, which Firefox doesn't support; replaced by the one-app layer
