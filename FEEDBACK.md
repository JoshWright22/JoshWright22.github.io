# Josh's feedback on the redesign, 2026-12-18

Every quote from today, newest first, with what it asks for. Newer quotes override older ones. Both agents check each
milestone against this list. Copy rules for every change are in COPY-AUDIT.md.

## Latest, newest first

- [x] "I like normal scrolling"
  - Rule: no scroll snap, normal scrolling. The wheel and touch scroll natively, with no smoothing, no snapping and nothing easing the page onto a project. The softer pull from the next entry is gone too.
  - Each project is still one screen tall, "Projects" still lands on UNOMi, and opening and closing a project is unchanged.
  - web/tools/snap_test.py now fails if anything snaps. Every wheel step from each project must rest exactly where the wheel left it, and the whole More Projects grid must come on screen.
- [x] "Say Hello. I thought we decided not to copy the dot"
  - Rule: no trailing period on headings or display titles. "Say Hello", "Projects", "More Projects", "About", "Skills", the Skills subhead and the hero tagline "AI, Robots, Games and Art" end without one. Sentences in summaries, descriptions and About keep their periods.
- [x] "the more projects gets cut off I dont like the magent effect is to ostrong"
  - Superseded by "I like normal scrolling" above. At first the pull was made much gentler. The page only eases onto a project when the wheel rests within 15% of a screen from that project's start, after a 0.4 second pause. Anywhere else it stays exactly where the wheel left it.
  - More Projects is no longer a stop, so it and everything below it scroll freely and the whole grid comes on screen. Each project is still one screen tall.
  - web/tools/snap_test.py checks that a small nudge eases back, a bigger scroll stays put, a steady scroll never moves backwards and the last More Projects card comes fully on screen, at 1366x768, 1440x900, 1600x900 and 1920x1080 in Chromium and Firefox.
- [x] "we want each project to fill up the page and nothing to get cut off while scrolling especially when I click projects it should go to unomi not the projects text"
  - On computer screens each project is exactly one screen tall under the nav, with its title, video and numbers centered in it.
  - When the wheel stops between two projects, the page settles on the nearer one, so a project is never left half on screen. Past the last project it settles on More Projects. Phones scroll freely as before.
  - "Projects" in the nav, "See the Projects" and the footer link all land on UNOMi with nothing cut off, not on the "Projects." headline.
  - web/tools/snap_test.py checks all of this at 1366x768, 1440x900, 1600x900 and 1920x1080 in Chromium and Firefox.
- [x] "no need to link github on my github or website on my website"
  - The GitHub profile no longer links to GitHub. It keeps YouTube first, then X, Instagram, LinkedIn, Email and the site.
  - The site had no visible link to itself. Its socials stay YouTube first, then GitHub, X, Instagram, LinkedIn and Email.
- [x] GitHub profile README: "its just too long", "do the full list of projects just as the more projects with side by side cards", "I shouldnt have to scroll to see my github projects its way too long" and "need to have the cards and the dsecription no need for number s on the readme"
  - The README is one row with the name, tagline and link icons, YouTube first, then all 11 projects as short cards three across. Each card has its poster, title and one-sentence summary, with no numbers. The photo is gone because GitHub's sidebar already shows it.
  - The first short version was 916px tall and this one is 458px. On a 1920x1080 screen the pinned repos now start at 731px, inside the window.
  - Image links carry a content hash, so GitHub shows a changed image at once instead of a cached one.
- [x] "please just work on one site ... the one that is uploaded make it look like apple its fine as is I like it with the dark background"
  - The lighthouse-palette redesign the dispatcher relayed was undone before it shipped. The live dark Apple-style site stays as it is.

- [x] "I dont like the eyeglass and it looks too zoomed in on smaller screens sepcificlly my left most monitor"
  - The eye icons are gone. Computer Vision in Skills was a scanning eye and is now a standing figure. CUDA used NVIDIA's logo, which is an eye, and is now a chip. No eye, lens or magnifier is left anywhere on the site.
  - Every size is now in rem and scales with the screen on desktop. From 1920x1080 up nothing changed. Below that the whole page shrinks with the screen instead of cropping. At 1600x900 the page matches the 1920x1080 page scaled down, checked pixel by pixel. 1366x768 and 1440x900 shrink too and stop at a floor that keeps the text readable. Every module still fits one screen at all five sizes. Before and after shots are in Downloads\site-redo-2026-12-18\small-screens\.
  - The transitions are unchanged and passed again.
  - Found while checking the live site: every webm clip was 4:4:4 color, VP9 Profile 1, which Safari can't play. All clips are re-encoded as 4:2:0, and each video source names its exact codecs, so a browser that can't decode the webm takes the mp4.
  - Still open: in headless Firefox on a slow network, the UNOMi clip at the top of the page often stays on its first frame. It never happens on a fast connection, or in Chromium, and the scroll fade-in makes it worse. It has not been seen in a normal Firefox window.

- [x] "https://www.youtube.com/@JoshWrightDev is the youtube link"
  - Every YouTube link, in the site, the discovery files and the GitHub profile, points to @JoshWrightDev. The old @JoshWright_Dev is gone. No clip came from YouTube; all are local recordings in assets/.
- [x] "maybe ask fable or sonnet gpt or gemini?"
  - An independent Opus reviewer read the transition code and drove the site without seeing these notes. GPT was still at its usage limit. All six of its findings are fixed:
    - "All Projects" and Esc now leave every project opened since home, not just one, so they no longer reopen the previous project after "Next Project".
    - A project scrolled away from its video closes with a fade instead of a box falling in from off screen.
    - A card caught halfway through its scroll fade-in keeps its brightness through the morph.
    - "Next Project" fades the old project out before the new one fades in, and the next poster is preloaded.
    - Home videos stay paused until the layer is gone, so they don't restart decoding mid-morph.
    - The still frame stays until the clip really sits at the handed-over time. The test now serves videos with range requests, as GitHub Pages does, so the handoff is judged the way visitors get it.
  - One more found by the test after that: going back into UNOMi showed an empty video box for one frame, because a video under visibility:hidden stops painting. The card is now hidden with opacity instead.
- [x] "still non seamless transitions keep working but you can push it after and get the readme working"
  - The card under the moving box is now hidden while it flies, so there is no ghost copy. The two pages no longer blend: the home page goes under the ground in the first half and the project text comes in during the second half. Titles scale evenly instead of stretching.
- [x] "going back to all projects isnt smooth but to a project is"
  - Back lands exactly on its card at the same scroll position, by browser Back, Esc or "All Projects". The box stays on the card in the frame the layer closes, so it can't flash in its old place. The grid cards no longer grow on hover, so the target doesn't move.
  - web/tools/transitions_test.py checks every painted frame of the move. It fails on a jump, a backwards step, a ghost copy, a miss of more than 1px, a page reload or a stopped video. Two clean passes in a row in Chromium and Firefox, for UNOMi, AtOMoC SHeLiS and a grid card, using both ways back.
  - Headless Firefox's recorder sometimes grabs a white, unpainted tile, even during a plain scroll with no transition. Those frames are counted apart. A run in a real Firefox window had none.
- [x] "iterate to get the transitions seamless ... just keep one page if needed whatever you need for it" and "transition isnt seamless"
  - The site is one app. A project opens in a layer over the home page, which never reloads. URLs, prerendered pages and the "Josh Wright" title stay. The morph runs 450 ms on one curve, Lenis is paused under the layer and reduced motion swaps instantly.
- [x] "create apple style transitions for pages"
  - Superseded by the one-app layer above.
- [x] "never change the browser name just keep it as josh wright"
  - Every page's title, og:title and twitter:title is "Josh Wright". The build fails otherwise.
- [x] "about still bleeds into unomi", "about isnt balanced right" and "have this be an actual easy to read about"
  - About is one centered paragraph of three sentences, 64 words, with room around it and a "Projects." headline before UNOMi. Every top-level section has the same spacing and hairline. The text and its sources are in COPY-AUDIT.md.
- [x] "Games, Tools, Animation and the Web. needs a better title maybe jsut keep it as more projects"
  - The grid heading is "More Projects." with no subtitle.
- [x] "dont duplicate my name"
  - The footer's first column is "Site" and the bottom line is "© 2026 Josh Wright".
- [x] "standardize descriptions titles and numericals for projects so you arent duplicating information" and "small one sentence description should be on all projects even the big ones"
  - Each project has a title, a one-sentence summary with no numbers, and stats. The `result` field is gone, and the build fails on a missing summary or a stat number repeated in the title or summary.
- [x] "use the squared off pfp across the top bar and browser bar", "rounded edges" and "dont use the screenshot its not highest quality"
  - The nav avatar and tab icons are square crops of the full-size original, assets/me.jpg at 935x924, the largest copy anywhere in the repo or its history. They use Lanczos scaling, never upscaling. The 32, 16 and 180px icons have 22% rounded corners baked in.
- [x] "capitalization needs to be standardized"
  - Display text is Title Case and body text is sentence case, written in the data and never by CSS. The rule is in VISUAL-SPEC.md.
- [x] "AI robots game and art"
  - The tagline is "AI, Robots, Games and Art." in the hero, meta tags and llms files.
- [x] "have something to say standardize it so it can scale better with more projects"
  - Grid cards share one template: eyebrow, title, summary and a fixed stat slot. The grid fills by auto-fill with equal card heights.
- [x] The final order, "set by Josh 12/18, final"
  - Modules: UNOMi, Trust No One, nanoTSFM, Cambridge Battlecode 2026, AtOMoC SHeLiS. Grid: 127.0.0.1, FIREFIGHTER, Gob Spin, Slush Rush, Game Dev Club Club, 3D Animation Reel. See RANKING.md.
- [x] "1,044 to 216 gems in the match in the clip isnt a relevant statistic" and "trust no one should be one of my main projects"
  - The clip stat is cut. Every stat was reviewed harshly, and the verdicts are in RANKING.md.
- [x] "standardize the size of the videos and make sure they play when I scroll onto them"
  - There are two sizes, module and card, both 16:9 and filled with no letterbox. One autoplay hook is used everywhere. web/tools/video_test.py checks that each video plays within 500 ms in Chromium and Firefox at 1440 and 390.
- [x] "maybe have the about page as part of the same page as everything else"
  - About is #about on the home page. /profile/ redirects there.

## Earlier today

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
  - No first-person line stays unless the live site says it. Hero is "Josh Wright" plus the tagline. Project text is back to the live site's wording. COPY-AUDIT.md lists every line and its source.
- [x] "I work on AI evaluation, motion capture and robotics. needs to be rebranded as well" and "Resume should only be at the bottom"
  - The hero carries the neutral tagline; "AI Engineer" is gone from the hero. The résumé is one small footer link.
- [x] "the resume should just be a small part of the site, I want this to be a brand not a way to give people my resume, remove ai engineer from the browser header as well"
  - Every tab title is "Josh Wright". No hiring language in the copy, meta or llms files.
- [x] "dont include [former employer] anymore, should be a brand based on creating ai and games and robotics"
  - The former employer is gone from every page and file except the résumé PDF, which is unchanged. About is a short list of facts.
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
  - Now the rounded square crop of the same photo, assets/pfp-32.png, pfp-16.png and pfp-180.png, written by the build.
- [x] "6.3 does the visuals make sure we have a premium brand like apple"
  - No faces, mascots or cartoon drawings anywhere.

## Superseded today

These came earlier and were replaced by the quotes above: the silicon board and hardware strips, "more extensive" silicon,
the EUV band, the memory-array Skills, the coordinated chip animations, the chip zoom and the pose scene.
