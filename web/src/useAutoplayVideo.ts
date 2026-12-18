// One autoplay rule for every video on the site. Josh 12/18: "make sure they play when I scroll onto them".
// - muted, defaultMuted and playsInline are set as properties before any play(), since React does not reliably write
//   the muted attribute after hydration and Firefox and Safari refuse unmuted autoplay.
// - Plays while a quarter of the video is on screen and pauses when it leaves.
// - A play() the browser rejects (no data yet) is tried again on canplay, if the video is still on screen.
// - Pages ship preload="metadata"; a video within about 1.5 screens switches to preload="auto", so it has frames ready
//   before it arrives and starts with no blank frame. The poster shows until the first frame paints.
import { useEffect, type RefObject } from 'react';

export function useAutoplayVideo(ref: RefObject<HTMLVideoElement | null>) {
    useEffect(() => {
        const v = ref.current;
        if (!v) return;
        v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        // Home page videos rest while a project layer covers them, and pick up again as it closes (App.tsx sets data-cover).
        const covered = () => 'cover' in document.documentElement.dataset && !v.closest('[role=dialog]');
        let inView = false;
        const tryPlay = () => {
            if (!inView || covered()) return;
            v.muted = true;
            v.play().catch(() => v.addEventListener('canplay', tryPlay, { once: true }));
        };
        const near = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && v.preload !== 'auto') v.preload = 'auto';
        }, { rootMargin: '150% 0px' });
        const seen = new IntersectionObserver(([e]) => {
            inView = e.isIntersecting;
            if (inView) tryPlay(); else v.pause();
        }, { threshold: 0.25 });
        near.observe(v); seen.observe(v);
        // Coming back to the page from history can restore it with its videos paused.
        const restore = (e: PageTransitionEvent) => { if (e.persisted) tryPlay(); };
        addEventListener('pageshow', restore);
        const cover = () => { if (covered()) v.pause(); else tryPlay(); };
        addEventListener('layerchange', cover);
        return () => {
            near.disconnect(); seen.disconnect(); v.removeEventListener('canplay', tryPlay);
            removeEventListener('pageshow', restore); removeEventListener('layerchange', cover);
        };
    }, [ref]);
}
