# Design research

Screenshots of apple.com and apple.com/store at 1440 and 390 are in
`Downloads\site-redo-2026-12-18\research\apple\` and `research\apple-store\`. Patterns were borrowed, never assets, copy or fonts.

## What was taken from Apple

1. A slim translucent nav, about 44 to 48px, with small 12px links.
2. One idea per screen: a centered semibold headline, one grey line, two text links, then one large piece of media.
3. Headlines tighten as they grow; body text at 17px with negative tracking.
4. Big-number stat rows under the media.
5. A grid of rounded tiles with the media on top and a short text block.
6. A small grey footer with link columns.
7. A logo wall for tools, monochrome at one size.
8. Lots of near-black space; one accent color for links.
9. Scroll motion tied to scroll position, never fired on a threshold.
10. Every media box has a fixed shape, so nothing moves while loading.

## Method and tooling sources

- Apple's image-sequence scroll method: https://css-tricks.com/?p=308477
- Scroll image sequences with GSAP: https://gsapvault.com/blog/scroll-image-sequence-tutorial
- A React, Tailwind and GSAP build of an Apple-style page: https://github.com/syedahmedullah14/Apple-website
- GSAP compared with Motion, and sticky over pinning: https://motion.dev/docs/gsap-vs-motion
- Apple's typography guidance: https://developer.apple.com/design/human-interface-guidelines/typography
- Apple's built CSS for type values: https://www.apple.com/v/icloud/aa/built/styles/main.built.css
