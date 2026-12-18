# Josh's feedback on the redesign, 2026-12-18

Every quote from today, newest first, with what it asks for. Both agents check each milestone against this list.

## Newest

- [x] "no I like the silicon visualization on 8802 just needs to be more extensive"
  - Keep the silicon look, including Skills as a memory array.
  - [x] Remove the "+1" chip in the Skills art.
  - [x] One media system for every project: 16:9 frames, the same width and gutter, the same caption line.
  - [ ] Silicon far denser along the whole page (milestone 2 adds metal layers, gutter parts and hardware strips; keep going).
- [x] "I liked the old layout please give more consistency to how all the images/videos are laid out keep iterating with both agents"
  - The media part stands. The old Skills layout was taken back by the quote above.
- [x] "need my lighthouse on the top like the live site says josh wright with the picture on the top"
  - [x] The live site's hero: big "Josh / Wright" with the line-in reveal, the real lighthouse photo beside it, lightbox on click, and "AI Engineer / 2026" with "Tempe, Arizona".
  - [x] The top bar keeps his photo and name on the left, with About, Skills and Contact.
- [ ] "this is closer to what I want with the silicon it just isnt extensive enough should refract light and include multiple references to different types of hardware"
  - [x] Light refracts: prism at the photo, a spectrum at every mirror, lenses with color fringes, caustic sparkles.
  - [x] Hardware drawn in ink and animated: EUV optics and a wafer, CPU, CMOS sensor, GPU, TPU systolic array, HBM with TSVs, DRAM and SRAM, FPGA, photonics rings, transmon qubits, PCB power stage with a fan, vacuum tubes, core memory, robot actuator with encoder, the FIREFIGHTER scheduler, I/O with fiber.
  - [x] Hardware sources in INSPIRATION.md, section 7.
- [x] "I wanted to go with the wires and silicon"
- [x] "mirrors light euv as well do deep research on finding inspirations"
- [x] "I want the website to look like the inside of a computer has been revealed with moving inner workings and light switches etc transistors memory silicon etc vibes"
- [x] "needs to be a moebius design based on the aesthetic of my lighthouse pfp with the lighthouse being on the top of the page should just be josh wright ai engineer simple and straight forward"
- [x] "hasnt fixed the aesthetic from being boxy with drop shadow needs fundamental ui and design changes"
  - No boxes, no drop shadows, no rounded cards, no bordered buttons.

## Review fixes from GPT, round 1

- [x] FIREFIGHTER was blank: it now has its own drawing, and any project without one gets fallback.svg. Only existing files are requested.
- [x] Media widths varied from 521 to 1440 and UNOMi was cropped differently: every frame is 16:9 at seven of twelve columns.
- [x] Skills labels were invisible for the first second: the words show from the start and only the bits animate.
- [x] Hero name white on the white lighthouse: the name now sits on the dark ground beside the photo.
- [x] Nav showed initials: it shows the photo and full name.
- [x] /commissions/ uses the new nav and styles.
- [x] 2px sideways overflow at 320, 390 and 768: the rotated mirrors and curve dividers are clipped at the block edge; scrollWidth now equals the viewport at all three.
- [ ] 60fps on desktop: headless Chromium measures 60 at 1440 and 390 after milestone 2. The canvas draws only what is on screen, the metal layers move by transform, and DPR is capped at 1.25. Needs GPT's software-Chromium check.
