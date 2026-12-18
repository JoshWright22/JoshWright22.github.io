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
Stats are 32 to 56px.

## Layout

One container, 1200px wide with 22px side padding, for the nav and every section. Breakpoints 480, 735 and 1069px.
One corner radius, `--radius-media: 18px`, for every photo, video and card. Only the nav avatar is a circle.

## Media

Every project is a muted, looping video with no controls bar: webm VP9 plus an mp4 fallback and a poster, 6 to 15
seconds, under about 3 MB, 16:9 in modules and 16:10 in grid cards, always object-fit cover, never letterboxed.
New clips that are drawn rather than filmed follow `web/tools/make_clips.py`: the panel color as ground, white and sky
lines, Segoe UI or Inter, real data only.

## Motion

Scrubbed to scroll with GSAP ScrollTrigger and Lenis. Blocks fade and rise 40px as they enter. Transform and opacity only.
No pinned scenes right now. Reduced motion turns all of it off.

## Rejected today

- The cartoon FIREFIGHTER figure, and any faces, mascots or cartoon props
- The dense silicon board, hardware strips, the EUV zigzag band, cores and encoder bands, "FIG." labels
- The pins-on-a-box chip zoom ("the chip looks very tacky")
- The video-to-pose panel with the capsule mannequin
- A sideways shelf that runs off the screen
- Any first-person line Josh did not write
