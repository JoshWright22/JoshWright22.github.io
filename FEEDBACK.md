# Josh's feedback on the redesign, 2026-12-18

Every quote from today, newest first, with what it asks for. Newer quotes override older ones. Both agents check each
milestone against this list. Copy rules for every change are in COPY-AUDIT.md.

## Current direction

- [x] "I think youtube might be the best first one to show but all of my github email and twitter all my socials are important"
  - Contact leads with a large YouTube link, then one row of equal logo links: GitHub, X, Instagram, LinkedIn, Email, plus Copy address. Footer list keeps YouTube first.
- [x] Skills, "gotta be a better way to do this"
  - A logo wall in three rows (Machine learning, Systems, Games and animation). Simple Icons logos, line icons where no logo exists, one size, 55% white, full on hover. The tooltip "Used in ..." comes from each project's expertise list.
- [x] "some arent playing and one isnt cropped properly"
  - Every video is muted by hand before play() and plays while a quarter of it is on screen. Grid cards play too. Burned-in black bars are cropped out of the clip files. web/tools/video_test.py checks every video in Chromium and Firefox.
- [x] "needs to be videos like I said" and "same with firefighter and games everything needs to be a video"
  - Every project is a looping webm with an mp4 fallback and a poster. nanoTSFM is a render of its real forecast with the record scores. FIREFIGHTER is its diagram, animated; a recording of the live tool would show private job names. Games use their existing gameplay clips.
- [x] "have agents rank my top projects"
  - RANKING.md. The top four are full modules; the rest fill the grid in rank order.
- [x] "include numerical achievements for each project"
  - A `stats` list per project in data/projects.json, numbers only from the project's own text. FIREFIGHTER and the 3D Animation Reel have none anywhere, so they show none.
- [x] "standardize the roundness of the images"
  - One token, `--radius-media: 18px`, for the photo, every video, every card and the YouTube link. Only the nav avatar is a circle.
- [x] "what I never said that I said it needs to be reworded"
  - No first-person line stays unless the live site says it. Hero is "Josh Wright" plus "AI, games and robots." Project text is back to the live site's wording. COPY-AUDIT.md lists every line and its source.
- [x] "I work on AI evaluation, motion capture and robotics. needs to be rebranded as well" and "Resume should only be at the bottom"
  - The hero carries the neutral tagline; "AI Engineer" is gone from the hero. The résumé is one small footer link.
- [x] "the resume should just be a small part of the site, I want this to be a brand not a way to give people my resume, remove ai engineer from the browser header as well"
  - Tab titles are "Josh Wright", "About · Josh Wright" and "<Project> · Josh Wright". No hiring language in the copy, meta or llms files.
- [x] "dont include dataannotation anymore, should be a brand based on creating ai and games and robotics"
  - DataAnnotation is gone from every page and file except the résumé PDF, which is unchanged. About is a short list of facts.
- [x] "please remove this we dont do this anymore" (commissions)
  - /commissions/ is now a redirect to the home page; its files, links and sitemap entry are gone.
- [x] "make sure the stats and video and title stay on the page on all widths"
  - On landscape screens each module is one screen tall; the video takes the room that is left and keeps 16:9. web/tools/fit_test.py checks 1440x900, 1440x760, 1280x720, 1024x768, 768x1024, 390x844 and 390x667.
  - The "1.00" badge on videos is not in the files or the page. A clean Chromium shows none; it is the video speed browser extension.
- [x] "more projects go offscreen when they shouldnt"
  - The sideways shelf is a wrapping grid in the page container: 4, 3, 2 and 1 across. web/tools/review.py checks that nothing passes the viewport edge at 1440, 1024, 768 and 390.
- [x] "this looks like shit ... second image is balanced but the picture is broken"
  - The pose panel is gone. The hero is two columns: name, tagline and links centered against the whole lighthouse photo at its own aspect, so Josh and the lighthouse are both in frame.
- [x] "you're on the right track with the aesthetics but needs to be robotics/silicon/ai mostly ai focused ... the chip looks very tacky and the top of the page doesnt feel balanced"
  - The chip and the margin hairline are gone. Every section shares one 1200px container. AI projects lead.
- [x] "need simple design inspired by apple"
  - Only nav, hero, project modules, the grid, Skills and contact. Inter only, near-black ground, one sky-blue accent, Apple type values.
- [x] "make sure when scrolling there isnt any skipping of the elements use react throughout"
  - React, prerendered per route. Motion is GSAP ScrollTrigger scrubbed to scroll with Lenis; transform and opacity only; fixed aspect ratios. web/tools/scroll_test.py measures dropped frames and layout shift.
- [x] "https://www.apple.com/store" and "https://www.apple.com/ use as design"
  - Patterns only: the slim translucent nav, centered modules with text links, stat rows, the grid of rounded cards, the small grey footer. No Apple assets or copy.
- [x] "I told you to do the lighthouse image on the bar exactly like my live site"
  - Every page has `<link rel="icon" type="image/jpeg" href="/assets/me.jpg">`, written by the build. Never mark.svg or favicon.png.
- [x] "6.3 does the visuals make sure we have a premium brand like apple"
  - No faces, mascots or cartoon drawings anywhere.

## Superseded today

These came earlier and were replaced by the quotes above: the silicon board and hardware strips, "more extensive" silicon,
the EUV band, the memory-array Skills, the coordinated chip animations, the chip zoom and the pose scene.
