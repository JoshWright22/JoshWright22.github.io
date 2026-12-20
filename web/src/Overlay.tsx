// Project pages as one app (Josh 12/18: "iterate to get the transitions seamless ... just keep one page if needed").
// The home page never unmounts or scrolls. A project opens in a fixed layer above it, like an App Store card:
// its video box and title start exactly on top of the card or module that was clicked and grow into place while
// the dark ground covers the home page, then the project text fades in. Closing runs the same motion backwards into the same card,
// which is still where it was, so going back lands on the exact scroll position. The video keeps playing through:
// the project's player starts on the clicked video's current frame, shown from a canvas until it has seeked there.
// One duration and one curve for everything, 450 ms on cubic-bezier(0.25, 0.1, 0.25, 1). Reduced motion swaps instantly.
// The FLIP is driven by Motion's animate() on one progress value, transform and opacity only, with the corner radius
// counter-scaled so the 18px corners never stretch.
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { animate } from 'motion';
import { lenis } from './scroll';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const DURATION = 0.45;
export const EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
// The corner radius and nav height are read from the page, since both scale with the root size.
const NAV = () => parseFloat(getComputedStyle(document.documentElement).fontSize) * 3;

export type Phase = 'open' | 'closing';
export type How = 'morph' | 'fade' | 'swap' | 'none';

type Box = { left: number; top: number; width: number; height: number };
const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Draws the source video's current frame over the target, seeks the target to the same moment and plays it,
// then removes the still frame once the target has a frame of its own at that time.
export function handoff(from: HTMLVideoElement | null | undefined, to: HTMLVideoElement | null | undefined) {
    if (!from || !to || from.readyState < 2 || !from.videoWidth) return;
    const holder = to.parentElement!;
    const still = document.createElement('canvas');
    still.width = from.videoWidth; still.height = from.videoHeight;
    try { still.getContext('2d')!.drawImage(from, 0, 0); } catch { return; }
    still.className = 'pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover';
    holder.append(still);
    let gone = false;
    const remove = () => { if (!gone) { gone = true; still.remove(); } };
    to.muted = true;
    const t = from.currentTime;
    const landed = () => {
        if (Math.abs(to.currentTime - t) < 0.25) requestAnimationFrame(() => requestAnimationFrame(remove));
        else to.addEventListener('seeked', landed, { once: true });
    };
    to.addEventListener('seeked', landed, { once: true });
    setTimeout(remove, 1500);
    to.currentTime = t;
    to.play().catch(() => {});
}

const sourceOf = (slug: string, part: 'media' | 'title') => document.querySelector<HTMLElement>(`[data-src-${part}="${slug}"]`);

// After a direct visit, or after Next Project, the card a project closes into can be off screen. Only then is the page
// moved, at once and while the layer still covers it: a module lands whole under the nav, as a link to it would leave
// it, and a grid card is centered.
function bringIntoView(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    if (r.bottom > NAV() && r.top < innerHeight) return;
    let y = scrollY + r.top - Math.max(NAV(), (innerHeight - r.height) / 2);
    const mod = el.closest('.module');
    if (mod) { const top = scrollY + mod.getBoundingClientRect().top - NAV(); if (scrollY + r.bottom - top <= innerHeight) y = top; }
    y = Math.max(0, y);
    document.documentElement.scrollTop = y;
    lenis?.scrollTo(y, { immediate: true, force: true });
    ScrollTrigger.update();
}

type Refs = { layer: RefObject<HTMLDivElement | null>; ground: RefObject<HTMLDivElement | null>; media: RefObject<HTMLElement | null>; title: RefObject<HTMLElement | null> };

// Runs one open or close. p goes 0 to 1 when opening and 1 to 0 when closing.
function run(slug: string, how0: How, phase: Phase, refs: Refs, done: () => void) {
    let how = how0;
    const layer = refs.layer.current!, ground = refs.ground.current!, media = refs.media.current!, title = refs.title.current!;
    const fades = [...layer.querySelectorAll<HTMLElement>('[data-fade]')];
    const opening = phase === 'open';
    if (how === 'none' || reduced()) { done(); return () => {}; }

    const srcMedia = sourceOf(slug, 'media'), srcTitle = sourceOf(slug, 'title');
    const mb = box(media);
    if (!opening && how === 'morph' && (mb.top + mb.height < NAV() || mb.top > innerHeight)) how = 'fade';
    // Forward to a project whose card is off screen fades in rather than flying in from outside the window.
    const sb = srcMedia && box(srcMedia);
    if (opening && how === 'morph' && sb && (sb.top + sb.height < NAV() || sb.top > innerHeight)) how = 'fade';
    const morph = how === 'morph' && srcMedia && srcTitle;
    // A fade back shows the card in its place under the fading project.
    if (!opening && !morph) for (const el of [srcMedia, srcTitle]) if (el) el.style.opacity = '';
    if (morph && !opening) bringIntoView(srcMedia!);
    const a = morph ? box(srcMedia!) : null, b = morph ? box(media) : null;
    const ta = morph ? box(srcTitle!) : null, tb = morph ? box(title) : null;
    // Text scales by its font size on both axes, so a title never stretches.
    const ts = morph ? parseFloat(getComputedStyle(srcTitle!).fontSize) / parseFloat(getComputedStyle(title).fontSize) : 1;
    const o0 = morph ? parseFloat(getComputedStyle(srcMedia!.closest('[data-reveal]') ?? srcMedia!).opacity) : 1;
    // The card or module the box came from is hidden while its moving copy is out, so there is never a second,
    // ghost copy under the fading ground. It shows again in the same commit that removes the layer. Opacity, not
    // visibility: a video under visibility:hidden stops painting and shows an empty box for a frame when it returns.
    if (morph) { srcMedia!.style.opacity = '0'; srcTitle!.style.opacity = '0'; }

    const RADIUS = parseFloat(getComputedStyle(media).borderTopLeftRadius) || 18;
    const flip = (el: HTMLElement, from: Box, to: Box, p: number, radius: boolean) => {
        const sx = from.width / to.width + (1 - from.width / to.width) * p;
        const sy = from.height / to.height + (1 - from.height / to.height) * p;
        el.style.transformOrigin = '0 0';
        el.style.transform = `translate(${(from.left - to.left) * (1 - p)}px, ${(from.top - to.top) * (1 - p)}px) scale(${sx}, ${sy})`;
        if (radius) el.style.borderRadius = `${RADIUS / sx}px / ${RADIUS / sy}px`;
    };
    const text = (el: HTMLElement, from: Box, to: Box, p: number) => {
        el.style.transformOrigin = '0 0';
        el.style.transform = `translate(${(from.left - to.left) * (1 - p)}px, ${(from.top - to.top) * (1 - p)}px) scale(${ts + (1 - ts) * p})`;
    };
    // The two pages never show at once: the home page goes under the dark ground in the first half, and the project's
    // text comes in during the second half. Closing plays the same in reverse. Only the moving box spans the whole time.
    const half = (x: number) => Math.min(1, Math.max(0, x));
    const apply = (p: number) => {
        ground.style.opacity = how === 'swap' ? '1' : String(half(2 * p));
        const q = half(2 * p - 1);
        for (const f of fades) { f.style.opacity = String(q); f.style.transform = `translateY(${12 * (1 - q)}px)`; }
        if (morph) {
            flip(media, a!, b!, p, true); text(title, ta!, tb!, p);
            const o = String(o0 + (1 - o0) * half(2 * p));
            media.style.opacity = o; title.style.opacity = o;
        }
        else { media.style.opacity = String(p); title.style.opacity = String(p); }
    };
    if (morph) handoff(
        opening ? srcMedia!.querySelector('video') : media.querySelector('video'),
        opening ? media.querySelector('video') : srcMedia!.querySelector('video'));
    apply(opening ? 0 : 1);
    // A finished close leaves every style in place: the layer unmounts with the box still sitting on the card,
    // so it can never show in its own place for a frame on the way out.
    const anim = animate(opening ? 0 : 1, opening ? 1 : 0, { duration: how === 'swap' ? DURATION / 2 : DURATION, ease: EASE, onUpdate: apply, onComplete: () => {
        if (opening) {
            for (const el of [media, title, ...fades]) { el.style.transform = ''; el.style.opacity = ''; el.style.transformOrigin = ''; }
            media.style.borderRadius = '';
        }
        done();
    } });
    return () => anim.stop();
}

export function useOverlayMotion(slug: string, how: How, phase: Phase, refs: Refs, onClosed: () => void) {
    // When the layer goes away, by closing or by moving on to another project, its card shows again.
    useLayoutEffect(() => () => {
        for (const part of ['media', 'title'] as const) { const el = sourceOf(slug, part); if (el) el.style.opacity = ''; }
    }, [slug]);
    // Opening: before the first paint, so the layer never shows in its final place first.
    useLayoutEffect(() => {
        if (phase !== 'open') return;
        refs.layer.current!.scrollTop = 0;
        // Focus moves into the project, so Tab and screen readers start there and the link that opened it, now under
        // the inert page, does not keep it.
        refs.layer.current!.focus({ preventScroll: true });
        return run(slug, how, 'open', refs, () => {});
        // phase is a dependency too: Forward during a close reopens the same project, and the stopped close would
        // otherwise leave the layer half faded.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug, phase]);
    useLayoutEffect(() => {
        if (phase !== 'closing') return;
        return run(slug, how, 'closing', refs, onClosed);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);
}

export const Fade = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
    <div data-fade className={className}>{children}</div>;
