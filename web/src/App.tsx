// The whole site as React components, rendered from data/projects.json and script.js.
// Josh 12/18: "need simple design inspired by apple", a brand for AI, robots, games and art, every project on video,
// real numbers for every project, one corner radius, and no first-person lines he did not write (COPY-AUDIT.md).
// Home: nav, hero, About, one module per featured project, a grid for the rest, a logo wall for Skills, contact, footer.
// Everything sits on one 1200px container. Scroll motion is GSAP ScrollTrigger with Lenis (scroll.ts).
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { siAutodeskmaya, siBlender, siCplusplus, siDocker, siGithub, siGo, siGodotengine, siGooglecloud, siInstagram, siModelcontextprotocol, siPython, siPytorch, siUnity, siUnrealengine, siX, siYoutube, type SimpleIcon } from 'simple-icons';
import { PersonStanding, Cpu, ListChecks, Repeat2, ChartSpline, Cloud, Hash, Mail, type LucideIcon } from 'lucide-react';
import content from './content.json';
import { lenis, scrollToHash, useScrollMotion } from './scroll';
import { DURATION, EASE, Fade, GROUND, useOverlayMotion, type How, type Phase } from './Overlay';
import { animate } from 'motion';
import { useAutoplayVideo } from './useAutoplayVideo';

/* ---------- Data ---------- */
type Stat = { value: string; label: string };
export type Project = {
    slug: string; title: string; category: string; date: string; desc: string; expertise: string[];
    summary: string; img: string; posterFrame?: number; link?: string; linkText?: string; featured?: boolean; note?: string; stats?: Stat[];
};
const c = content as any;
export const EMAIL = 'joshwright0322@gmail.com';
export const RESUME = '/assets/Josh_Wright_Resume.pdf';
export const projects: Project[] = c.projects;
const featured = projects.filter(p => p.featured);
const rest = projects.filter(p => !p.featured);
export const path = (p: Project) => `/projects/${p.slug}/`;
const poster = (src: string) => src.replace(/\.webm$/, '-poster.jpg');
const preload = (href: string) => {
    if (document.head.querySelector(`link[rel=preload][href="${href}"]`)) return;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href }));
};
const link = (name: string) => (c.links as { text: string; url: string }[]).find(l => l.text === name)?.url;

/* ---------- Capitalization (VISUAL-SPEC.md) ---------- */
// Display text (headlines, taglines, titles, categories, nav, link labels, footer headings, stat labels) is Title Case,
// Chicago style; body text (descriptions, About facts, captions, tooltips) stays sentence case. Names keep their own
// spelling: any word with a capital after its first letter or a dot inside (UNOMi, nanoTSFM, itch.io, 2.8x) is left alone.
const SMALL = new Set('a an and as at but by for if in nor of on or per the to vs via'.split(' '));
export const title = (s: string) => s.split(' ').map((w, i, all) => {
    if (/[A-Z]/.test(w.slice(1)) || /\.\S/.test(w)) return w;
    if (i > 0 && i < all.length - 1 && SMALL.has(w.toLowerCase())) return w.toLowerCase();
    return w.split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
}).join(' ');

/* ---------- Shared styles ---------- */
export const CONTAINER = 'mx-auto w-full max-w-[75rem] px-[1.375rem]';
// Every top-level section (About, Projects, More Projects, Skills, Contact) has the same padding above and below and
// a hairline between it and the one before (Josh 12/18: "about still bleeds into unomi").
const SECTION = 'py-[clamp(6rem,14vh,10rem)]';
const Divider = () => <div className={CONTAINER} aria-hidden="true"><hr className="border-0 border-t border-line" /></div>;
const HEADLINE = 'text-headline-sm md:text-headline-md lg:text-headline';
const SUBHEAD = 'text-sub-sm lg:text-sub text-soft';
const LINK = 'decoration-transparent underline-offset-4 hover:underline hover:decoration-current';

/* ---------- Lightbox for the photo ---------- */
const LightboxCtx = createContext<(src: string, label: string) => void>(() => {});
function Lightbox({ children }: { children: ReactNode }) {
    const [shot, setShot] = useState<{ src: string; label: string } | null>(null);
    useEffect(() => {
        if (!shot) return;
        const key = (e: KeyboardEvent) => e.key === 'Escape' && setShot(null);
        document.addEventListener('keydown', key);
        return () => document.removeEventListener('keydown', key);
    }, [shot]);
    return <LightboxCtx.Provider value={(src, label) => setShot({ src, label })}>
        {children}
        {shot && <div className="fixed inset-0 z-90 grid cursor-zoom-out place-items-center content-center gap-3.5 bg-black/95 p-6"
            role="dialog" aria-modal="true" aria-label={shot.label} onClick={() => setShot(null)}>
            <img className="max-h-[82vh] max-w-[min(92vw,56.25rem)] rounded-media" src={shot.src} alt={shot.label} />
            <p className="text-label text-grey">Esc or tap to close</p>
        </div>}
    </LightboxCtx.Provider>;
}

/* ---------- Video: two sizes only, no controls bar, plays on scroll (useAutoplayVideo.ts) ---------- */
// Every clip is the same 1280x720 file shape (web/tools/encode_clips.py), so it fills both boxes with no bars:
// the module box, 16:9 at the container width or shorter on short screens, and the grid card box, 16:9 at the card width.
const WEBM = 'video/webm; codecs="vp09.00.31.08"';
// Each poster is a chosen frame from the middle of its clip (data/projects.json posterFrame, at 30 fps). The clip starts
// on that frame, so the first frame it paints is the poster and nothing cuts when it begins to play. Loops go back to 0.
const at = (p: Project) => p.posterFrame ? `#t=${(p.posterFrame / 30).toFixed(3)}` : '';
function Clip({ p }: { p: Project }) {
    const ref = useRef<HTMLVideoElement>(null);
    useAutoplayVideo(ref);
    return <video ref={ref} muted loop playsInline preload="metadata" poster={poster(p.img)} aria-label={`${p.title}, a short clip`}
        className="absolute inset-0 h-full w-full object-cover" data-clip={p.slug}>
        {/* The exact codecs let a browser that can't decode this webm skip to the mp4 instead of failing on it. The webms
            are VP9 Profile 0, 4:2:0, and the mp4s H.264 High 3.1 with a keyframe every half second (encode_clips.py). */}
        <source src={p.img + at(p)} type={WEBM} />
        <source src={p.img.replace(/\.webm$/, '.mp4') + at(p)} type='video/mp4; codecs="avc1.64001f"' />
    </video>;
}

/* ---------- Small pieces ---------- */
const linkLabel = (p: Project) => title(p.linkText || (p.category === 'Game development' ? 'Play on itch.io' : p.slug === 'nanotsfm-forecasting' ? 'View leaderboard' : 'Visit site'));
function Links({ children, align = 'center' }: { children: ReactNode; align?: 'center' | 'start' }) {
    return <p className={'flex flex-wrap gap-x-8 gap-y-2.5 text-[1.0625rem] lg:text-[1.3125rem] ' + (align === 'center' ? 'justify-center' : 'justify-start')}>{children}</p>;
}
const Go = ({ href, children }: { href: string; children: ReactNode }) =>
    <a className={LINK} href={href}>{children}<span aria-hidden="true"> ›</span></a>;

// A Simple Icons logo, or a line icon where no logo exists, drawn at one size in the current text color.
type Icon = SimpleIcon | LucideIcon | 'linkedin';
function Logo({ icon, size = 40 }: { icon: Icon; size?: number }) {
    const box = { width: `${size / 16}rem`, height: `${size / 16}rem` };
    if (icon !== 'linkedin' && !('path' in icon)) { const I = icon; return <I width={size} height={size} style={box} strokeWidth={1.5} aria-hidden="true" />; }
    if (icon === 'linkedin') return <svg width={size} height={size} style={box} viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" /><text x="12" y="16.6" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" fontFamily="Inter, sans-serif">in</text></svg>;
    return <svg width={size} height={size} style={box} viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill="currentColor" /></svg>;
}

/* ---------- Nav ---------- */
const NAV = [['About', '#about'], ['Projects', '#work'], ['Skills', '#skills'], ['Contact', '#contact']];
// Nav links lead to sections of the home page; the app scrolls to them smoothly, closing a project first if one is open.
function Nav() {
    const to = (h: string) => '/' + h;
    const [open, setOpen] = useState(false);
    return <header className="vt-nav fixed inset-x-0 top-0 z-50 h-nav bg-ink/80 backdrop-blur-[18px] backdrop-saturate-[1.8]">
        <div className={CONTAINER + ' flex h-full items-center justify-between'}>
            <a className="flex items-center gap-2.5 text-[0.875rem] font-medium tracking-[-0.01em] text-fg hover:no-underline" href="/">
                <img className="size-[1.625rem] rounded-icon object-cover" src="/assets/pfp-square.jpg" width={512} height={512} alt="" />
                <span>Josh Wright</span>
            </a>
            <nav aria-label="Main" className="hidden gap-9 md:flex">
                {NAV.map(([t, h]) => <a key={t} className="text-label text-[#d2d2d7] hover:text-fg hover:no-underline" href={to(h)}>{t}</a>)}
            </nav>
            <button type="button" className="-mr-3 grid size-11 place-content-center gap-[0.375rem] md:hidden" aria-expanded={open} aria-controls="menu"
                aria-label={open ? 'Close menu' : 'Menu'} onClick={() => setOpen(o => !o)}>
                <span className={'block h-px w-[1.0625rem] bg-fg transition-transform duration-300 ' + (open ? 'translate-y-[0.2188rem] rotate-45' : '')} />
                <span className={'block h-px w-[1.0625rem] bg-fg transition-transform duration-300 ' + (open ? '-translate-y-[0.2188rem] -rotate-45' : '')} />
            </button>
        </div>
        <nav id="menu" aria-label="Main, small screens" inert={!open}
            className={'fixed inset-x-0 top-nav grid bg-ink/97 px-11 pt-3 pb-8 transition duration-200 md:hidden ' + (open ? 'visible opacity-100' : 'invisible -translate-y-2 opacity-0')}>
            {NAV.map(([t, h]) => <a key={t} className="py-2 text-[1.5rem] font-semibold text-fg" href={to(h)} onClick={() => setOpen(false)}>{t}</a>)}
        </nav>
    </header>;
}

/* ---------- Hero: name and tagline beside the lighthouse photo, centered against it ---------- */
function Hero() {
    const open = useContext(LightboxCtx);
    const alt = "Josh Wright's lighthouse photo";
    return <section className={CONTAINER + ' mt-nav grid items-center py-10 md:min-h-[calc(100svh-var(--spacing-nav))] md:py-12'} aria-labelledby="hero-title">
        <div className="grid items-center gap-10 md:grid-cols-2 md:gap-12">
            <div>
                <h1 id="hero-title" className="text-hero-sm md:text-hero-md lg:text-hero">Josh Wright</h1>
                <p className="mt-3 text-sub-sm text-soft lg:text-sub">{c.tagline}</p>
                <div className="mt-8"><Links align="start"><Go href="/#work">See the Projects</Go><Go href="/#about">About</Go></Links></div>
            </div>
            <button type="button" className="block aspect-photo w-full cursor-zoom-in overflow-hidden rounded-media bg-panel"
                onClick={() => open('/assets/hero-924.jpg', alt)} aria-label={`Open the photo, ${alt}`}>
                <img className="size-full object-cover" src="/assets/hero-560.jpg" srcSet="/assets/hero-560.jpg 560w, /assets/hero-924.jpg 924w"
                    sizes="(min-width: 1200px) 560px, (min-width: 735px) 50vw, 100vw" width={924} height={924} alt={alt} fetchPriority="high" />
            </button>
        </div>
    </section>;
}

/* ---------- About: a few plain facts, on the home page ---------- */
// Josh 12/18: "maybe have the about page as part of the same page as everything else" and "have this be an actual easy
// to read about". One short paragraph from script.js `about`, first person; sources in COPY-AUDIT.md.
function About() {
    return <section id="about" className={CONTAINER + ' ' + SECTION + ' grid content-center text-center md:min-h-[80svh]'} aria-labelledby="about-title">
        <div className="mx-auto grid max-w-[42.5rem] gap-6" data-reveal>
            <h2 id="about-title" className={HEADLINE}>About</h2>
            <p className="text-[1.1875rem]/[1.5] text-soft md:text-[1.3125rem]/[1.5]">{c.about}</p>
        </div>
    </section>;
}

/* ---------- Project modules ---------- */
function Stats({ list }: { list: Stat[] }) {
    const cols = ['', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3'][list.length];
    return <div className={'mx-auto grid w-full max-w-[60rem] gap-4 text-center md:gap-10 ' + cols}>
        {list.map(s => <p key={s.value + s.label} className="grid content-start gap-1"><strong className="text-stat">{s.value}</strong><span className="text-[0.8125rem]/[1.35] text-grey md:text-[1.0625rem]">{title(s.label)}</span></p>)}
    </div>;
}

// One module per featured project: title, one line, links, the video, then its numbers or a note.
// On landscape screens each module is exactly one screen under the nav, with its content centered, so scrolling from
// one project to the next shows one whole project at a time; every module video is the same size (styles.css).
export function Module({ p }: { p: Project }) {
    return <section className={CONTAINER + ' module'} id={p.slug} aria-labelledby={p.slug + '-title'}>
        <div className="module-in" data-reveal>
            <header className="mx-auto grid max-w-[61.25rem] gap-2.5 text-center">
                <h2 id={p.slug + '-title'} className={HEADLINE}><span data-src-title={p.slug}>{p.title}</span></h2>
                <p className={SUBHEAD + ' mx-auto max-w-[47.5rem]'}>{p.summary}</p>
                <div className="mt-1"><Links>
                    <Go href={path(p)}>Learn More</Go>
                    {p.link && <Go href={p.link}>{linkLabel(p)}</Go>}
                </Links></div>
            </header>
            <figure data-size="module" data-src-media={p.slug} className="module-frame relative overflow-hidden rounded-media bg-panel"><Clip p={p} /></figure>
            {p.stats && p.stats.length > 0 && <Stats list={p.stats} />}
        </div>
    </section>;
}

// The other projects. One card template for every project, so the grid scales to any number of them
// (Josh 12/18: "have something to say standardize it so it can scale better with more projects"):
// the 16:9 video, the category, the title in two lines, the summary in two lines, then a stat slot of one fixed height
// that stays empty when a project has no number. Every card is the same height at a given width.
// The grid fills the page container with as many 280px-or-wider columns as fit.
function Card({ p }: { p: Project }) {
    const s = p.stats?.[0];
    return <a className="flex h-full flex-col overflow-hidden rounded-media bg-panel text-fg hover:no-underline" href={path(p)}
        onPointerEnter={() => preload(poster(p.img))} onFocus={() => preload(poster(p.img))}>
        <span data-size="card" data-src-media={p.slug} className="relative block aspect-media overflow-hidden rounded-media bg-panel"><Clip p={p} /></span>
        <span className="grid gap-1.5 px-6 pt-5 pb-6">
            <span className="text-label/[1.4] font-semibold text-grey">{title(p.category)}</span>
            <span className="line-clamp-2 min-h-[2lh] text-tile"><span data-src-title={p.slug}>{p.title}</span></span>
            <span className="line-clamp-2 min-h-[2lh] text-[0.9375rem]/[1.4] text-soft">{p.summary}</span>
            <span className="mt-2 flex h-[2.125rem] items-baseline gap-2 overflow-hidden">{s && <>
                <strong className="text-[1.75rem]/[2.125rem] font-semibold tracking-[-0.01em]">{s.value}</strong>
                <span className="truncate text-[0.875rem] text-grey">{title(s.label)}</span></>}</span>
        </span>
    </a>;
}
function More() {
    return <section className={CONTAINER + ' ' + SECTION} id="more" aria-labelledby="more-title">
        <h2 id="more-title" className="text-shelf" data-reveal>More Projects</h2>
        <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(17.5rem,1fr))] gap-5">
            {rest.map(p => <li key={p.slug} data-reveal><Card p={p} /></li>)}
        </ul>
    </section>;
}

/* ---------- Skills: a logo wall ---------- */
const ICONS: Record<string, Icon> = {
    'PyTorch': siPytorch, 'Computer vision': PersonStanding, 'LLM evaluation': ListChecks, 'Reinforcement learning': Repeat2, 'Forecasting': ChartSpline,
    'Python': siPython, 'CUDA': Cpu, 'C++': siCplusplus, 'Go': siGo, 'MCP': siModelcontextprotocol, 'Docker': siDocker,
    'Azure': Cloud, 'Google Cloud': siGooglecloud,
    'Unity': siUnity, 'Godot': siGodotengine, 'C#': Hash, 'Maya': siAutodeskmaya, 'Blender': siBlender, 'Unreal Engine': siUnrealengine
};
// A skill matches a project when it appears as a whole word in one of the project's expertise entries.
const usedIn = (skill: string) => {
    const k = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9+#])${k}($|[^a-z0-9+#])`);
    return projects.filter(p => p.expertise.some(e => re.test(e.toLowerCase())));
};
const short = (p: Project) => p.title.replace(/ Forecasting$/, '').replace(/^Cambridge /, '');
function Skill({ name }: { name: string }) {
    const used = usedIn(name);
    const id = 'used-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return <li className="group md:relative">
        <button type="button" className="grid w-full justify-items-center gap-2.5 rounded-media py-3 text-fg/55 transition-colors duration-200 hover:text-fg focus-visible:text-fg"
            aria-describedby={used.length ? id : undefined}>
            <Logo icon={ICONS[name]} />
            <span className="text-[0.8125rem] text-grey">{title(name)}</span>
        </button>
        {used.length > 0 && <span id={id} role="tooltip"
            className="invisible absolute inset-x-0 top-full z-10 mx-auto w-fit max-w-full rounded-media bg-panel px-3 py-1.5 text-[0.75rem] text-soft md:inset-x-auto md:left-1/2 md:max-w-none md:-translate-x-1/2 md:whitespace-nowrap opacity-0 transition duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
            Used in {used.map((p, i) => <span key={p.slug}>{i > 0 && ', '}<a className="text-fg hover:text-sky" href={p.featured ? `/#${p.slug}` : path(p)}>{short(p)}</a></span>)}
        </span>}
    </li>;
}
export function Skills() {
    const stack = c.stack as { title: string; tools: string[] }[];
    return <section id="skills" className={CONTAINER + ' ' + SECTION + ' text-center'} aria-labelledby="skills-title">
        <div data-reveal>
            <h2 id="skills-title" className={HEADLINE}>Skills</h2>
            <p className={SUBHEAD + ' mt-3'}>Tools and Methods Across the Projects</p>
        </div>
        <div className="mx-auto mt-14 grid max-w-[62.5rem] gap-12">{stack.map(s =>
            <div key={s.title} data-reveal>
                <h3 className="text-label font-semibold text-grey">{title(s.title)}</h3>
                <ul className="relative mt-4 grid grid-cols-3 gap-x-2 gap-y-4 min-[480px]:grid-cols-4 md:flex md:flex-wrap md:justify-center md:gap-x-6 md:[&>li]:w-[6.5rem]">
                    {s.tools.map(t => <Skill key={t} name={t} />)}
                </ul>
            </div>)}
        </div>
    </section>;
}

/* ---------- Contact: YouTube first and largest, then every other social at one size ---------- */
function Contact() {
    const [copied, setCopied] = useState(false);
    const copy = () => navigator.clipboard?.writeText(EMAIL).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
    const socials: [string, Icon | 'mail', string | undefined][] = [
        ['GitHub', siGithub, link('GitHub')], ['X', siX, link('X')], ['Instagram', siInstagram, link('Instagram')],
        ['LinkedIn', 'linkedin', link('LinkedIn')], ['Email', 'mail', `mailto:${EMAIL}`]
    ];
    return <section id="contact" className={CONTAINER + ' ' + SECTION + ' text-center'} aria-labelledby="contact-title">
        <div data-reveal>
            <h2 id="contact-title" className={HEADLINE}>Say Hello</h2>
            <a className="group mx-auto mt-12 flex w-fit items-center gap-4 rounded-media bg-panel px-7 py-5 text-fg hover:no-underline" href={link('YouTube')}>
                <span className="text-[#ff3b30]"><Logo icon={siYoutube} size={44} /></span>
                <span className="text-left"><span className="block text-label text-grey">YouTube</span><span className="text-[1.3125rem] font-semibold group-hover:text-sky">Watch on YouTube<span aria-hidden="true"> ›</span></span></span>
            </a>
        </div>
        <ul className="mx-auto mt-10 grid max-w-[40rem] grid-cols-3 gap-y-6 min-[480px]:grid-cols-5" data-reveal>
            {socials.map(([name, icon, url]) => url && <li key={name}>
                <a className="grid justify-items-center gap-2 text-fg/60 transition-colors duration-200 hover:text-fg hover:no-underline" href={url}>
                    {icon === 'mail' ? <Mail width={32} height={32} style={{ width: '2rem', height: '2rem' }} strokeWidth={1.5} aria-hidden="true" /> : <Logo icon={icon} size={32} />}
                    <span className="text-[0.8125rem] text-grey">{title(name)}</span>
                </a>
            </li>)}
        </ul>
        <p className="mt-10 text-[1.0625rem]" data-reveal>
            <a className={LINK} href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <button type="button" onClick={copy} className="ml-4 text-[0.9375rem] text-grey hover:text-fg" aria-live="polite">{copied ? 'Copied' : 'Copy Address'}</button>
        </p>
    </section>;
}

/* ---------- Footer: small and grey. The résumé link lives only here. ---------- */
function Footer() {
    const col = 'text-label/[2]';
    const a = 'text-grey hover:text-fg';
    return <footer className="pb-10">
        <div className={CONTAINER}><div className="grid grid-cols-2 gap-6 border-t border-line pt-6 md:grid-cols-3">
            <div><h3 className="mb-2 text-label font-semibold text-[#d2d2d7]">Site</h3><ul className={col}><li><a className={a} href="/#about">About</a></li><li><a className={a} href="/#work">Projects</a></li><li><a className={a} href={RESUME}>Résumé</a></li></ul></div>
            <div><h3 className="mb-2 text-label font-semibold text-[#d2d2d7]">Elsewhere</h3><ul className={col}>{c.links.map((l: any) => <li key={l.url}><a className={a} href={l.url}>{l.text}</a></li>)}</ul></div>
            <div><h3 className="mb-2 text-label font-semibold text-[#d2d2d7]">For Agents</h3><ul className={col}><li><a className={a} href="/llms.txt">llms.txt</a></li><li><a className={a} href="/index.md">index.md</a></li></ul></div>
        </div></div>
        <p className={CONTAINER + ' pt-7 text-label text-grey'}>© 2026 Josh Wright</p>
    </footer>;
}

/* ---------- Project layer: one app, no page loads between home and projects ---------- */
// /projects/<slug>/ is still a real prerendered page for direct visits and crawlers: it renders the home page with the
// project layer already open. Inside the app, clicks and the back button move between them with no reload (Overlay.tsx).
type Layer = { slug: string; how: How; phase: Phase; hash?: string } | null;

function Detail({ layer, close, onClosed }: { layer: NonNullable<Layer>; close: () => void; onClosed: () => void }) {
    const i = projects.findIndex(x => x.slug === layer.slug), p = projects[i], next = projects[(i + 1) % projects.length];
    const refs = { layer: useRef<HTMLDivElement>(null), ground: useRef<HTMLDivElement>(null), media: useRef<HTMLElement>(null), title: useRef<HTMLElement>(null) };
    useOverlayMotion(p.slug, layer.how, layer.phase, refs, onClosed);
    useEffect(() => preload(poster(next.img)), [next.img]);
    // A closing layer is on its way out: clicks and the wheel go through it to the home page, and it leaves the
    // focus order and the accessibility tree, also while it waits, invisible, for the card's video to paint.
    const closing = layer.phase === 'closing';
    return <div ref={refs.layer} tabIndex={-1} className={'fixed inset-0 z-40 overflow-y-auto overscroll-contain outline-none' + (closing ? ' pointer-events-none' : '')}
        inert={closing} data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div ref={refs.ground} className="fixed inset-0 bg-ink" style={{ opacity: GROUND }} aria-hidden="true" />
        <article className="relative pt-nav">
            <Fade className={CONTAINER + ' pt-7 text-sm'}><a className={LINK} href="/" onClick={e => { e.preventDefault(); close(); }}>‹ All Projects</a></Fade>
            <section className={CONTAINER}>
                <div className="module-in">
                    <header className="mx-auto grid max-w-[61.25rem] gap-2.5 text-center">
                        <h1 id="detail-title" className={HEADLINE}><span ref={refs.title} className="inline-block">{p.title}</span></h1>
                        <Fade><p className={SUBHEAD + ' mx-auto max-w-[47.5rem]'}>{p.summary}</p></Fade>
                        {p.link && <Fade className="mt-1"><Links><Go href={p.link}>{linkLabel(p)}</Go></Links></Fade>}
                    </header>
                    <figure ref={refs.media} data-size="detail" className="module-frame relative overflow-hidden rounded-media bg-panel"><Clip p={p} /></figure>
                    {p.stats && p.stats.length > 0 && <Fade><Stats list={p.stats} /></Fade>}
                    {p.note && <Fade><p className="mx-auto max-w-[42.5rem] text-center text-[0.8125rem]/[1.4] text-grey md:text-sm/[1.43]">{p.note}</p></Fade>}
                </div>
            </section>
            <Fade className={CONTAINER + ' mt-16 grid max-w-[45.5rem]! gap-5 text-[1.1875rem]/[1.42]'}>
                <p>{p.desc}</p>
                <p className="text-[0.9375rem] text-grey">{p.expertise.join(' · ')}</p>
            </Fade>
            <Fade className={CONTAINER + ' pt-24 pb-24'}><Links><Go href={path(next)}>Next Project, {next.title}</Go></Links></Fade>
            <Fade><Footer /></Fade>
        </article>
    </div>;
}

/* ---------- Pages ---------- */
/* ---------- Pages ---------- */
export type Route = { kind: 'home' } | { kind: 'project'; slug: string };
export function routeOf(pathname: string): Route {
    const m = pathname.match(/^\/projects\/([a-z0-9-]+)\/?$/);
    if (m) return { kind: 'project', slug: m[1] };
    return { kind: 'home' };
}

// One id per page load. History entries the app pushed carry it with a count of projects opened since home, so
// "All Projects" can step back over all of them, and an entry left by an earlier load of the page is never trusted.
const LOAD = Math.random();
const slugOf = (pathname: string) => pathname.match(/^\/projects\/([a-z0-9-]+)\/?$/)?.[1] ?? null;

export default function App({ route }: { route: Route }) {
    const root = useRef<HTMLDivElement>(null);
    useScrollMotion(root);
    const [layer, setLayer] = useState<Layer>(route.kind === 'project' ? { slug: route.slug, how: 'none', phase: 'open' } : null);
    const current = useRef(layer);
    current.current = layer;

    // Next Project fades the old project out before the new one mounts. Only one such fade runs at a time, and a close
    // that starts during it cancels it, so a late fade can never reopen a project that is already closing.
    // A fade that is cut off stays where it was, and whatever comes next carries on from that opacity instead of
    // snapping the page back to full first (Josh 12/20: every route smooth): another Next fades on from there,
    // Back to the same project eases it back in, and a close brings it back up as the box shrinks (Overlay.tsx).
    const swap = useRef<{ stop: () => void; article: HTMLElement } | null>(null);
    // While a fade runs, the page carries data-swap, so the layer's own motion leaves its opacity alone (Overlay.tsx).
    const stopSwap = () => {
        const s = swap.current;
        if (!s) return null;
        s.stop(); swap.current = null; delete s.article.dataset.swap;
        return { article: s.article, o: parseFloat(s.article.style.opacity || '1') };
    };
    const fade = (article: HTMLElement, from: number, to: number, then: () => void) => {
        article.dataset.swap = '';
        const anim = animate(from, to, { duration: DURATION / 2 * Math.abs(to - from), ease: EASE, onUpdate: v => { article.style.opacity = String(v); },
            onComplete: () => { swap.current = null; delete article.dataset.swap; then(); } });
        swap.current = { stop: () => anim.stop(), article };
    };
    // A card clicked while another project is still closing opens once that close has landed, from its own card.
    const pending = useRef<string | null>(null);
    const open = useCallback((slug: string) => {
        const cut = stopSwap();
        const was = current.current;
        if (was && was.phase === 'closing' && was.slug !== slug) { pending.current = slug; return; }
        pending.current = null;
        if (was && was.slug === slug && was.phase === 'open') {
            if (cut && cut.article.isConnected) fade(cut.article, cut.o, 1, () => { cut.article.style.opacity = ''; });
            return;
        }
        const how: How = was && was.phase === 'open' ? 'swap' : 'morph';
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const article = how === 'swap' && !reduced ? document.querySelector<HTMLElement>('[role=dialog] article') : null;
        if (!article) { setLayer({ slug, how, phase: 'open' }); return; }
        // From the page's opacity as it shows now: a cut-off fade, or a reopen still bringing the page back up.
        fade(article, parseFloat(article.style.opacity || '1'), 0, () => setLayer({ slug, how, phase: 'open' }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const close = useCallback((how: How = 'morph', hash?: string) => {
        stopSwap();
        pending.current = null;
        const was = current.current;
        if (!was || was.phase === 'closing') return;
        setLayer({ ...was, how: was.how === 'none' && how === 'morph' ? 'morph' : how, phase: 'closing', hash });
    }, []);
    // "‹ All Projects" and Escape step back through the app's own history when there is some, so the browser's back
    // and forward buttons stay in step; after a direct visit they go home instead. When the steps back end on the
    // project page the visit started on, that entry becomes the home page, so leaving always reaches home.
    const leaving = useRef(false);
    const leave = useCallback(() => {
        const s = history.state;
        if (s?.app && s.doc === LOAD) { leaving.current = true; history.go(-s.app); }
        else { history.replaceState(null, '', '/'); close('morph'); }
    }, [close]);
    const onClosed = useCallback(() => {
        const was = current.current;
        const next = pending.current;
        pending.current = null;
        if (next) { setLayer({ slug: next, how: 'morph', phase: 'open' }); return; }
        setLayer(null);
        const hash = was?.hash;
        if (hash && hash.length > 1) requestAnimationFrame(() => scrollToHash(hash));
        // Focus goes back to the link that opened the project, unless a link outside the layer already holds it.
        else if (was) requestAnimationFrame(() => {
            const a = document.activeElement;
            if (a && a !== document.body && a.isConnected) return;
            document.querySelector<HTMLElement>(`#main a[href="/projects/${was.slug}/"]`)?.focus({ preventScroll: true });
        });
    }, []);

    // The home page never scrolls behind the layer, and a project closes into its card wherever the page is. The
    // browser's own scroll restoration on Back and Forward would move the page after the app has placed it, so the
    // app keeps it off while the page is open and hands it back when the page is left, for reloads and other sites.
    useEffect(() => {
        const manual = () => { history.scrollRestoration = 'manual'; };
        const auto = () => { history.scrollRestoration = 'auto'; };
        manual();
        addEventListener('pageshow', manual);
        addEventListener('pagehide', auto);
        return () => { removeEventListener('pageshow', manual); removeEventListener('pagehide', auto); };
    }, []);

    // Page scrolling pauses while a project is open, and the page under it is inert.
    useEffect(() => {
        if (layer?.phase === 'closing') return;
        const html = document.documentElement.dataset, on = !!layer && layer.phase === 'open';
        if (on) { html.layer = ''; html.cover = ''; lenis?.stop(); }
        else { delete html.cover; if (!layer) { delete html.layer; lenis?.start(); } }
        dispatchEvent(new Event('layerchange'));
    }, [layer]);

    // In-app links: any /projects/<slug>/ link opens the layer; a home link while it is open closes it.
    useEffect(() => {
        const click = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = (e.target as Element).closest?.('a');
            if (!a || a.origin !== location.origin || a.target) return;
            const slug = slugOf(a.pathname);
            if (slug) {
                e.preventDefault();
                const s = history.state;
                history.pushState({ app: (s?.doc === LOAD ? s.app ?? 0 : 0) + 1, doc: LOAD }, '', a.pathname);
                open(slug);
            } else if (a.pathname === '/' && current.current) {
                e.preventDefault();
                history.pushState(null, '', '/' + a.hash);
                close('fade', a.hash);
            } else if (a.pathname === '/' && a.hash.length > 1 && location.pathname === '/') {
                e.preventDefault();
                history.replaceState(null, '', a.hash);
                scrollToHash(a.hash);
            }
        };
        const pop = () => {
            if (leaving.current) {
                leaving.current = false;
                if (slugOf(location.pathname)) history.replaceState(null, '', '/');
                close('morph');
                return;
            }
            const slug = slugOf(location.pathname);
            if (slug) open(slug); else close('morph');
        };
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && current.current?.phase === 'open') leave(); };
        document.addEventListener('click', click);
        addEventListener('popstate', pop);
        addEventListener('keydown', key);
        return () => { document.removeEventListener('click', click); removeEventListener('popstate', pop); removeEventListener('keydown', key); };
    }, [open, close, leave]);

    const body = <main id="main" inert={!!layer && layer.phase === 'open'}>
        <Hero />
        <Divider />
        <About />
        <Divider />
        <section id="work" className={SECTION} aria-labelledby="work-title">
            <h2 id="work-title" className={CONTAINER + ' text-shelf'} data-reveal>Projects</h2>
            {featured.map(p => <Module key={p.slug} p={p} />)}
        </section>
        <Divider />
        <More />
        <Divider />
        <Skills />
        <Divider />
        <Contact />
    </main>;
    return <Lightbox>
        <div ref={root}>
            <a className="sr-only z-100 rounded-media bg-fg px-3.5 py-2 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-3" href="#main">Skip to Content</a>
            <Nav />
            {body}
            {/* The footer goes inert with the page, so Shift+Tab can't leave the open project for it. */}
            <div inert={!!layer && layer.phase === 'open'}><Footer /></div>
            {layer && <Detail key={layer.slug} layer={layer} close={leave} onClosed={onClosed} />}
        </div>
    </Lightbox>;
}
