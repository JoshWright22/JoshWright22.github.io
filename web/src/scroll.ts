// All scroll motion runs through GSAP ScrollTrigger, with Lenis smoothing the wheel.
// Lenis moves the real page scroll and tells ScrollTrigger on every scroll, and gsap.ticker drives Lenis,
// so every scrubbed value follows the scroll position frame by frame and nothing jumps on a threshold.
import { type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import Snap from 'lenis/snap';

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
export let snap: Snap | null = null;

// Josh 12/18: "we want each project to fill up the page and nothing to get cut off while scrolling". On landscape
// screens each project module is one screen tall under the nav (styles.css), and when the wheel stops between two
// of them the page settles on the nearer one, so a project is never left half on screen. More Projects is a stop too,
// so leaving the last module settles forward instead of pulling back. Snapping only answers the wheel and touch, never
// a scroll the app makes itself, so links and the project layer land where they aim.
const LANDSCAPE = '(min-aspect-ratio: 1/1) and (min-width: 735px)';
const stops = () => [...document.querySelectorAll<HTMLElement>('#work > section, #more')];
function startSnap(l: Lenis) {
    snap = new Snap(l, { type: 'proximity', distanceThreshold: '50%', debounce: 150, duration: 0.8, easing: appleEase });
    let remove: (() => void)[] = [];
    const place = () => {
        remove.forEach(r => r()); remove = [];
        if (!matchMedia(LANDSCAPE).matches) return;
        for (const el of stops()) remove.push(snap!.add(Math.round(el.getBoundingClientRect().top + scrollY - nav())));
    };
    new ResizeObserver(place).observe(document.body);
    place();
}

export function startLenis() {
    if (!matchMedia(MOTION_OK).matches) return;
    // No Lenis anchor handling: the app's own click handler sends every in-page link through scrollToHash.
    lenis = new Lenis({ lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis?.raf(time * 1000));
    startSnap(lenis);
    if (document.documentElement.dataset.layer) { lenis.stop(); snap?.stop(); }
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
