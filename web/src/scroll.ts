// All scroll motion runs through GSAP ScrollTrigger, with Lenis smoothing the wheel.
// Lenis moves the real page scroll and tells ScrollTrigger on every scroll, and gsap.ticker drives Lenis,
// so every scrubbed value follows the scroll position frame by frame and nothing jumps on a threshold.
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
    lenis = new Lenis({ lerp: 0.12, anchors: { offset: -nav(), duration: 1.1, easing: appleEase } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis?.raf(time * 1000));
    if (document.documentElement.dataset.layer) lenis.stop();
    gsap.ticker.lagSmoothing(0);
}

// In-page links scroll with the same curve as everything else, stopping under the nav.
export function scrollToHash(hash: string) {
    const el = document.querySelector<HTMLElement>(hash);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -nav(), duration: 1.1, easing: appleEase });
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
