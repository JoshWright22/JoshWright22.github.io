// All scroll motion runs through GSAP ScrollTrigger on the browser's own scroll. The wheel and touch are native, with no
// smoothing and no snapping (Josh 12/18: "I like normal scrolling"). Lenis tells ScrollTrigger on every scroll and
// gsap.ticker drives it, so every scrubbed value follows the scroll position frame by frame.
import { type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, useGSAP);
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

// cubic-bezier(0.25, 0.1, 0.25, 1), the same curve as the page transitions, solved for y at time t.
function appleEase(t: number) {
    const x1 = 0.25, y1 = 0.1, x2 = 0.25, y2 = 1;
    const bx = (u: number) => 3 * x1 * u * (1 - u) ** 2 + 3 * x2 * u * u * (1 - u) + u ** 3;
    const by = (u: number) => 3 * y1 * u * (1 - u) ** 2 + 3 * y2 * u * u * (1 - u) + u ** 3;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 24; i++) { u = (lo + hi) / 2; if (bx(u) < t) lo = u; else hi = u; }
    return by(u);
}

// The one Lenis instance, so the project layer can pause it and put a card back on screen (Overlay.tsx).
// The nav is 3rem tall, and rem follows the window on desktops (styles.css).
const nav = () => parseFloat(getComputedStyle(document.documentElement).fontSize) * 3;
export let lenis: Lenis | null = null;
export function startLenis() {
    if (!matchMedia(MOTION_OK).matches) return;
    // Josh 12/18: "I like normal scrolling". The wheel and touch scroll natively, with no smoothing and no snapping.
    // Lenis stays only so the project layer can pause the page and links can glide to their section; the app's own
    // click handler sends every in-page link through scrollToHash, so Lenis handles no anchors itself.
    lenis = new Lenis({ smoothWheel: false, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis?.raf(time * 1000));
    if (document.documentElement.dataset.layer) lenis.stop();
    gsap.ticker.lagSmoothing(0);
}

// In-page links scroll with the same curve as everything else, stopping under the nav.
// "Projects" lands on the first project, not its headline (Josh 12/18: "when I click projects it should go to unomi
// not the projects text").
export function scrollToHash(hash: string) {
    const el = document.querySelector<HTMLElement>(hash === '#work' ? '#work > section' : hash);
    if (!el) return;
    // Lenis already keeps the html scroll-padding-top (the nav height) above an element, so no extra offset.
    if (lenis) lenis.scrollTo(el, { duration: 1.1, easing: appleEase });
    else scrollTo(0, el.getBoundingClientRect().top + scrollY - nav());
}

// Every [data-reveal] block fades and rises while it enters the bottom third of the screen, scrubbed to scroll.
export function useScrollMotion(root: RefObject<HTMLElement | null>) {
    useGSAP(() => {
        const mm = gsap.matchMedia();
        mm.add(MOTION_OK, () => {
            gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(el => {
                gsap.fromTo(el, { autoAlpha: 0, y: 40 }, {
                    autoAlpha: 1, y: 0, ease: 'none',
                    scrollTrigger: { trigger: el, start: 'top 105%', end: 'top 70%', scrub: true }
                });
            });
        });
        return () => mm.revert();
    }, { scope: root });
}
