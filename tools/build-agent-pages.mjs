// Builds every page from script.js and data/projects.json. All text and links work without browser JavaScript.
// The home page is a cutaway of a chip: the lighthouse sits on the surface, and each section below it is a
// block of the die. A new project is one entry in data/projects.json; this script gives it a block, a page,
// a mirror for the light path and a trace to the bus. Run: node tools/build-agent-pages.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import content from '../script.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://joshwright22.github.io';
const EMAIL = 'joshwright0322@gmail.com';
const resume = '/assets/Josh_Wright_Resume.pdf';
const today = new Date().toISOString().slice(0, 10);
const V = 32; // cache version for css and js
const write = (file, text) => {
    const path = join(ROOT, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text.trim() + '\n');
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = n => String(n).padStart(2, '0');
const ids = new Set();
for (const p of content.projects) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || ids.has(p.slug)) {
        throw new Error('Missing, duplicate or invalid project slug ' + p.slug);
    }
    ids.add(p.slug);
}
const projects = content.projects.map(p => ({ ...p, path: `/projects/${p.slug}/` }));
const featured = projects.filter(p => p.featured);
const archive = projects.filter(p => !p.featured);
const lead = 'Josh Wright studies computer science at Arizona State University and graduates in May 2027. He works on AI evaluation, motion capture and robotics. He is interested in AI safety and red teaming.';
const person = {
    '@type': 'Person', '@id': SITE + '/#josh', name: 'Josh Wright', alternateName: 'Joshua Wright',
    url: SITE + '/', image: SITE + '/assets/me-hero.jpg', email: 'mailto:' + EMAIL,
    description: lead, jobTitle: 'AI Engineer',
    affiliation: { '@type': 'CollegeOrUniversity', name: 'Arizona State University' },
    knowsAbout: content.stack.flatMap(s => s.tools), sameAs: content.links.map(l => l.url)
};
const profile = {
    '@type': 'ProfilePage', dateModified: today, mainEntity: person,
    hasPart: projects.map(p => ({ '@type': 'CreativeWork', name: p.title, url: SITE + p.path }))
};

/* ---------- Shared pieces ---------- */

const nav = `<header class="top" id="nav">
    <a class="mark" href="/" aria-label="Josh Wright, home"><img class="avatar" src="/assets/me.jpg" width="64" height="64" alt=""><span>Josh Wright</span></a>
    <nav aria-label="Main"><a class="ink-link" href="/#about">About</a><a class="ink-link" href="/#stack">Skills</a><a class="ink-link" href="/#contact">Contact</a></nav>
</header>`;

// The hardware drawn between blocks. Each name is a drawer in assets/hardware.js; a project can pick its own
// with "hardware" in data/projects.json, otherwise it takes the next one in this cycle.
const HW_CYCLE = [['gpu'], ['fpga'], ['tube'], ['photonics'], ['quantum'], ['core'], ['pcb'], ['actuator']];
const HW_NAMES = { euv: 'EUV optics and a wafer', cpu: 'a CPU die', cmos: 'a camera sensor', gpu: 'GPU cores', tpu: 'a systolic array', hbm: 'an HBM stack', dram: 'DRAM cells',
    fpga: 'FPGA fabric', photonics: 'photonic ring resonators', quantum: 'superconducting qubits', pcb: 'a power stage and a fan', tube: 'vacuum tubes',
    core: 'core memory', actuator: 'a robot actuator and encoder', scheduler: 'jobs moving between a GPU and a CPU', io: 'an optical transceiver' };
const hwLabel = hw => 'Drawing of ' + hw.map(h => HW_NAMES[h] || h).join(' and ');
const strip = (hw, label) => `<div class="strip" data-hw="${hw.join(' ')}" role="img" aria-label="${esc(label)}"></div>`;
// Motif drawings exist for some projects only; the rest use the shared fallback, so nothing 404s.
const motifName = slug => existsSync(join(ROOT, 'assets/motifs', slug + '.svg')) ? slug : 'fallback';

// A die-shot annotation: a block name, its code and a row of switches the clock flips.
const dieLabel = (name, code) => `<div class="die-label" aria-hidden="true"><span class="die-code">${esc(code)}</span><span class="die-name">${esc(name)}</span><span class="fets">${'<i class="fet"></i>'.repeat(8)}</span></div>`;
const mirrors = `<i class="mirror mirror--r" aria-hidden="true"></i><i class="mirror mirror--l" aria-hidden="true"></i>`;

// The contact block is the die's ring of I/O pads, each one bonded to a link.
const pads = [{ text: EMAIL, url: 'mailto:' + EMAIL, big: true }, { text: 'Resume', url: resume }, ...content.links, { text: 'Profile', url: '/profile/' }, { text: 'Commissions', url: '/commissions/' }];
const footer = `${strip(['io', 'photonics'], hwLabel(['io', 'photonics']))}
<footer id="contact" class="block block--io" data-block>
    ${mirrors}
    <div class="wrap">
        ${dieLabel('I/O pads', 'IO.00')}
        <h2 class="block-title">Contact</h2>
        <ul class="pads">${pads.map(p => `<li class="pad${p.big ? ' pad--big' : ''}"><i class="bond" aria-hidden="true"></i><a class="ink-link" href="${p.url}">${esc(p.text)}</a></li>`).join('')}</ul>
        <p class="baseline"><span>Josh Wright, AI Engineer</span><a class="ink-link" href="#top">Back to the surface</a></p>
    </div>
</footer>`;

function page(path, title, description, body, data = profile) {
    const url = SITE + path;
    const json = JSON.stringify({ '@context': 'https://schema.org', ...data, url }).replace(/</g, '\\u003c');
    write(path.slice(1) + 'index.html', `<!doctype html>
<html lang="en" id="top">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="theme-color" content="#0c111c">
    <link rel="canonical" href="${url}">
    <link rel="alternate" type="text/markdown" href="${SITE}/index.md">
    <meta property="og:type" content="${data === profile ? 'profile' : 'website'}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${SITE}/assets/hero/lighthouse.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@joshwright_dev">
    <link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;800;900&amp;family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;600&amp;display=swap">
    <link rel="stylesheet" href="/curves.css?v=${V}">
    <link rel="stylesheet" href="/assets/motifs/motifs.css?v=${V}">
    <link rel="stylesheet" href="/style.css?v=${V}">
    <script>document.documentElement.classList.add('js');setTimeout(()=>{if(!window.__die)document.documentElement.classList.remove('js')},3000)</script>
    <script src="/curves.js?v=${V}" defer></script>
    <script src="/assets/motifs/motifs.js?v=${V}" defer></script>
    <script src="/assets/lightbox.js?v=${V}" defer></script>
    <script src="/assets/hardware.js?v=${V}" defer></script>
    <script src="/assets/die.js?v=${V}" defer></script>
    <script type="module" src="/assets/motifs/motif3d.js?v=${V}"></script>
    <script type="application/ld+json">${json}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<canvas class="board" aria-hidden="true"></canvas>
${nav}
${body}
${footer}
</body>
</html>`);
}

/* ---------- Project media ---------- */

function forecast(f) {
    const W = 610, H = 260, L = 20, R = 590, T = 30, B = 220;
    const all = [...f.history.slice(-48), ...f.actual, ...f.q10, ...f.q90];
    const lo = Math.min(...all), hi = Math.max(...all);
    const x = i => (L + (R - L) * i / 95).toFixed(1);
    const y = v => (B - (B - T) * (v - lo) / (hi - lo)).toFixed(1);
    const pts = (vals, start) => vals.map((v, i) => `${x(start + i)},${y(v)}`).join(' ');
    const band = (low, high) => `${pts(high, 48)} ${low.map((v, i) => `${x(48 + low.length - 1 - i)},${y(low[low.length - 1 - i])}`).join(' ')}`;
    return `<div class="frame plot"><svg preserveAspectRatio="xMidYMid meet" role="img" aria-label="Hourly electricity data and the next 48 hours of forecasts" viewBox="0 0 ${W} ${H}">
        <path class="plot-grid" d="M${L} 60H${R}M${L} 120H${R}M${L} 180H${R}"/>
        <polygon class="plot-wide" points="${band(f.q10, f.q90)}"/>
        <polygon class="plot-mid" points="${band(f.q30, f.q70)}"/>
        <polyline class="plot-median" points="${pts(f.q50, 48)}"/>
        <polyline class="plot-actual" points="${pts([...f.history.slice(-48), ...f.actual], 0)}"/>
        <path class="plot-now" d="M${x(47.5)} 14V${B + 6}"/>
        <text class="plot-text" x="${L}" y="${H - 14}">PREVIOUS 48 HOURS</text><text class="plot-text" x="${+x(48) + 10}" y="${H - 14}">FORECAST</text>
    </svg></div>`;
}

// One media system for every project: a 16:9 frame at the same width, a caption line under it.
function media(p, code) {
    const cap = text => `<figcaption class="media-cap"><span class="die-code">FIG. ${esc(code)}</span>${text ? ` ${esc(text)}` : ''}</figcaption>`;
    if (p.forecast) return `<figure class="visual">${forecast(p.forecast)}${cap('Hourly electricity use from GIFT-Eval. The dashed line is what happened. The solid line is the median forecast from my earlier five-model version, and the shaded bands are its range.')}</figure>`;
    if (!p.img) return `<figure class="visual"><div class="frame"><div class="illustration" data-motif="${motifName(p.slug)}" data-mode="full"${p.model ? ` data-model="${p.model}"` : ''}></div></div>${cap(p.title)}</figure>`;
    const src = p.img;
    const poster = src.replace('.webm', '-poster.jpg');
    const mp4 = src.replace('.webm', '.mp4');
    return `<figure class="visual"><div class="frame project-media"><video muted loop playsinline preload="none" class="project-video${p.fit === 'contain' ? ' is-contained' : ''}" poster="${poster}" aria-label="${esc(p.title)} clip">
        <source src="${src}" type="video/webm">${existsSync(join(ROOT, mp4.slice(1))) ? `<source src="${mp4}" type="video/mp4">` : ''}
    </video></div>${cap(p.title)}</figure>`;
}

function projectLinks(p) {
    const label = p.linkText || (p.category === 'Game development' ? 'Play on itch.io' : p.forecast ? 'View leaderboard' : 'Visit site');
    return `<p class="links"><a class="ink-link" href="${p.path}">Project page</a>${p.link ? `<a class="ink-link" href="${p.link}">${label}</a>` : ''}</p>`;
}

// Layouts cycle so no two blocks in a row look alike; a project can pick its own with "layout".
const LAYOUTS = ['split', 'annotated', 'strip', 'bleed'];

function block(p, index, unit, tag = 'h3', withStrip = true) {
    const layout = p.layout || LAYOUTS[(index + 1) % LAYOUTS.length];
    const hw = p.hardware || HW_CYCLE[index % HW_CYCLE.length];
    const code = `${unit}.${pad(index + 1)}`;
    const metric = p.metric ? `<p class="callout callout--metric"><span class="callout-value">${esc(p.metric.value)}</span><span class="callout-label">${esc(p.metric.label)}</span></p>` : '';
    const notes = layout === 'annotated' ? `<ul class="notes">${p.expertise.slice(0, 4).map((s, i) => `<li class="note note--${i}">${esc(s)}</li>`).join('')}</ul>` : '';
    return `${withStrip ? strip(hw, hwLabel(hw)) : ''}
<article class="block edition${index === 0 && unit === 'ALU' ? ' block--lead' : ''}" data-block data-layout="${layout}" id="${p.slug}">
    ${mirrors}
    ${dieLabel(p.title, code)}
    <header class="head">
        <span class="meta">${esc(p.category)} / ${esc(p.date)}</span>
        <${tag} class="block-title"><a href="${p.path}">${esc(p.title)}</a></${tag}>
        <p class="result">${esc(p.result)}</p>
    </header>
    ${metric}
    ${media(p, code)}
    <div class="copy">
        <p>${esc(p.desc)}</p>
        ${notes}
        <p class="tools">${p.expertise.map(esc).join(' / ')}</p>
        ${projectLinks(p)}
    </div>
</article>`;
}

/* ---------- Skills: a memory array. Each skill is a word written into a row of cells. ---------- */

const art = {
    net: '<canvas class="art-net" aria-hidden="true"></canvas>',
    game: `<svg viewBox="0 0 320 240" aria-hidden="true">
            <clipPath id="art-safe"><rect x="26" y="19" width="268" height="202"/></clipPath>
            <g clip-path="url(#art-safe)">
                <line class="art-floor" x1="26" y1="186" x2="294" y2="186"/>
                <rect class="art-coin" x="-7" y="62" width="14" height="14"/><rect class="art-bit art-bit--0" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--1" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--2" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--3" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--4" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--5" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--6" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--7" x="96" y="65" width="6" height="6"/>
                <rect class="art-spike" x="0" y="160" width="26" height="26"/>
                <rect class="art-spike art-spike--late" x="0" y="160" width="26" height="26"/>
                <rect class="art-hero" x="84" y="154" width="32" height="32"/>
            </g></svg>`,
    code: `<svg viewBox="0 0 320 240" aria-hidden="true">
            <path class="art-link" d="M160 72 C160 104 70 100 70 138"/><path class="art-link" d="M160 72 C160 104 160 100 160 138"/><path class="art-link" d="M160 72 C160 104 250 100 250 138"/>
            <g class="art-dispatch"><rect x="122" y="32" width="76" height="40" rx="6"/></g>
            <g class="art-store" style="--slot:2;transform-origin:70px 200px"><ellipse cx="70" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:2;offset-path:path('M160 66 C160 104 70 100 70 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M36 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g><g class="art-store" style="--slot:1;transform-origin:160px 200px"><ellipse cx="160" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:1;offset-path:path('M160 66 C160 104 160 100 160 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M126 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g><g class="art-store" style="--slot:0;transform-origin:250px 200px"><ellipse cx="250" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:0;offset-path:path('M160 66 C160 104 250 100 250 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M216 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g></svg>`
};
// The bits are the skill's first letter in ASCII, so the array holds real data, not decoration.
const bits = s => s.charCodeAt(0).toString(2).padStart(8, '0').split('').map((b, i) => `<i class="cell${b === '1' ? ' cell--1' : ''}" style="--c:${i}"></i>`).join('');
const skills = `${strip(['dram', 'hbm'], hwLabel(['dram', 'hbm']))}
<section id="stack" class="block block--memory" data-block>
    ${mirrors}
    <div class="wrap">
        ${dieLabel('Memory array', 'MEM.00')}
        <h2 class="block-title">Skills</h2>
        <div class="skills stack banks" id="stack-tags">${content.stack.map((s, i) => `
            <article class="shot bank" style="--d:${i * 110}ms">
                <div class="shot-picture"><div class="shot-frame">${art[['net', 'code', 'game'][i]]}</div></div>
                <div class="shot-text"><h3 class="shot-title"><span class="bank-code" aria-hidden="true">BANK ${i}</span>${esc(s.title)}</h3>
                <ul class="words">${s.tools.map((t, r) => `<li class="word" style="--r:${r}"><span class="cells" aria-hidden="true">${bits(t)}</span><span class="word-text">${esc(t)}</span></li>`).join('')}</ul></div>
            </article>`).join('')}
        </div>
    </div>
</section>`;

/* ---------- Home ---------- */

const hero = `<section class="cover hero" aria-labelledby="hero-title">
    <div class="hero-top"><span>AI Engineer / 2026</span><span>Tempe, Arizona</span></div>
    <div class="hero-main">
        <h1 class="hero-title" id="hero-title"><span class="line"><span class="line-in">Josh</span></span><span class="line"><span class="line-in">Wright</span></span></h1>
        <figure class="hero-portrait">
            <svg class="hero-frame" viewBox="0 0 140 140" aria-hidden="true">
                <path class="hf-ring" d="M6 6H134V134H6Z"/>
                <g class="hf-pads">${Array.from({ length: 11 }, (_, k) => { const t = 18 + k * 10.4; return `<rect x="${t - 2.5}" y="1" width="5" height="5"/><rect x="${t - 2.5}" y="134" width="5" height="5"/><rect x="1" y="${t - 2.5}" width="5" height="5"/><rect x="134" y="${t - 2.5}" width="5" height="5"/>`; }).join('')}</g>
                <g class="hf-wires">${Array.from({ length: 11 }, (_, k) => { const t = 18 + k * 10.4; return `<path pathLength="1" d="M${t} 6Q${t + 2} 10 ${t} 14"/><path pathLength="1" d="M${t} 134Q${t - 2} 130 ${t} 126"/><path pathLength="1" d="M6 ${t}Q10 ${t - 2} 14 ${t}"/><path pathLength="1" d="M134 ${t}Q130 ${t + 2} 126 ${t}"/>`; }).join('')}</g>
                <g class="hf-prism"><path class="hf-ray" d="M118 22L132 8"/><path class="hf-glass" d="M128 2L140 14L124 16Z"/>
                    <path class="hf-sp hf-sp--0" d="M136 10L178 -6"/><path class="hf-sp hf-sp--1" d="M136 11L180 2"/><path class="hf-sp hf-sp--2" d="M136 12L180 10"/><path class="hf-sp hf-sp--3" d="M136 13L178 18"/><path class="hf-sp hf-sp--4" d="M136 14L175 26"/></g>
            </svg>
            <div class="hero-portrait-mask"><img src="/assets/me.jpg" width="935" height="924" fetchpriority="high" alt="Josh Wright by the lighthouse" data-lightbox="/assets/me.jpg" data-lightbox-label="Josh Wright"></div>
            <i class="lamp" aria-hidden="true"></i>
        </figure>
    </div>
</section>
${strip(['euv'], hwLabel(['euv']))}
<div class="casing" aria-hidden="true">
    <svg class="casing-art" viewBox="0 0 1440 220" preserveAspectRatio="none">
        <path class="casing-lid" d="M0 40H1440"/>
        <path class="casing-lid casing-lid--2" d="M0 58H1440"/>
        <path class="casing-wire" pathLength="1" d="M90 58C140 150 230 170 300 196M260 58C300 140 380 170 430 196M1350 58C1300 150 1210 170 1140 196M1180 58C1140 140 1060 170 1010 196M640 58C660 120 690 160 700 196M800 58C780 120 750 160 740 196"/>
        <path class="casing-die" d="M0 196H1440"/>
        <path class="casing-hatch" d="M0 58L60 0M40 58L98 0M80 58L138 0M1300 58L1358 0M1340 58L1398 0M1380 58L1438 0"/>
    </svg>
    <p class="casing-note"><span>Package lid</span><span>Bond wires</span><span>Die</span></p>
</div>
${strip(['cpu', 'actuator'], hwLabel(['cpu', 'actuator']))}
`;

const about = `<section id="about" class="block block--control bio" data-block>
    ${mirrors}
    <div class="wrap">
        ${dieLabel('Control unit', 'CU.00')}
        <h2 class="block-title">About</h2>
        <div class="about-grid">
            <p class="about-lead">${esc(content.lead)}</p>
            <div class="about-more"><p>${esc(content.evaluation)}</p><p>${esc(content.safety)} ${esc(content.robotics)}</p><p>${esc(content.looking)}</p></div>
            <figure class="about-photo"><img src="/assets/me-hero.jpg" loading="lazy" width="1200" height="1200" alt="Josh sitting on a rock by the ocean"></figure>
        </div>
    </div>
</section>`;

const groupHead = (title, name, code, id) => `<header class="group-head wrap" id="${id}">
    <span class="die-code" aria-hidden="true">${code} / ${esc(name)}</span>
    <h2 class="divider">${esc(title)}<svg class="graph" aria-hidden="true"></svg></h2>
</header>`;

page('/', 'Josh Wright | AI Engineer', lead, `
${hero}
<main id="main">
${about}
<section id="work" class="array">
    ${groupHead('Projects', 'Compute array', 'ALU', 'work-head')}
    ${featured.map((p, i) => block(p, i, 'ALU')).join('\n')}
</section>
<section id="archive" class="array">
    ${strip(['gpu', 'tpu'], hwLabel(['gpu', 'tpu']))}
    ${groupHead('Games and animation', 'Graphics cores', 'GPU', 'archive-head')}
    ${archive.map((p, i) => block(p, i, 'GPU')).join('\n')}
</section>
${skills}
</main>`);

/* ---------- Profile and project pages ---------- */

const rows = list => `<ul class="rows">${list.map(p => `<li><a class="row" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.result)}</span></a></li>`).join('')}</ul>`;

page('/profile/', 'Josh Wright | AI Engineer | Profile', lead, `
<main id="main" class="sub">
<section class="block block--control" data-block>
    ${mirrors}
    <div class="wrap">
        ${dieLabel('Profile', 'CU.01')}
        <h1 class="block-title">Josh Wright</h1>
        <p class="about-lead">${esc(content.lead)}</p>
        <div class="about-more"><p>${esc(content.evaluation)}</p><p>${esc(content.safety)} ${esc(content.robotics)}</p><p>${esc(content.looking)}</p></div>
        <p class="links"><a class="ink-link" href="${resume}">Resume PDF</a><a class="ink-link" href="#contact">Contact</a></p>
    </div>
</section>
<section class="block" data-block>
    ${mirrors}
    <div class="wrap">${dieLabel('Projects', 'ALU.00')}<h2 class="block-title">Projects</h2>${rows(projects)}</div>
</section>
${skills}
</main>`);

for (const [i, p] of projects.entries()) {
    const next = projects[(i + 1) % projects.length];
    page(p.path, p.title + ' | Josh Wright', p.desc, `
<main id="main" class="sub">
<p class="crumb"><a class="ink-link" href="/#${p.slug}">Back to the die</a></p>
${strip(p.hardware || HW_CYCLE[i % HW_CYCLE.length], hwLabel(p.hardware || HW_CYCLE[i % HW_CYCLE.length]))}
${block({ ...p, layout: 'split' }, i, p.featured ? 'ALU' : 'GPU', 'h1', false)}
<section class="next"><span class="die-code">Next block</span>${rows([next])}</section>
</main>`,
    { '@type': p.category === 'Game development' ? 'VideoGame' : 'CreativeWork',
      name: p.title, description: p.desc, sameAs: p.link, keywords: p.expertise.join(', '), creator: person });
}

/* ---------- Markdown and discovery files ---------- */

const summary = `# Josh Wright

> ${lead}

${content.looking}

[Email Josh](mailto:${EMAIL}) / [Resume](${SITE}${resume}) / [Profile](${SITE}/profile/)`;
const elsewhere = content.links.map(l => `- [${l.text}](${l.url})`).join('\n');
const markdown = `${summary}

## About

${content.evaluation} ${content.safety}

${content.robotics}

## Projects

${projects.map(p => `### ${p.title}

${p.category} / ${p.date}

${p.desc}

${p.expertise.join(', ')}

[Project page](${SITE}${p.path})${p.link ? ` / [External link](${p.link})` : ''}`).join('\n\n')}

## Skills

${content.stack.map(s => `- **${s.title}** / ${s.tools.join(', ')}`).join('\n')}

## Elsewhere

${elsewhere}`;
write('index.md', markdown);
write('llms-full.txt', markdown);
write('llms.txt', `${summary}

## Projects

${projects.map(p => `- [${p.title}](${SITE}${p.path}) / ${p.result}`).join('\n')}

## Elsewhere

- [Full profile](${SITE}/index.md)
${elsewhere}`);

const bots = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
write('robots.txt', `# Agents are welcome here. Start with /profile/ or /index.md.
User-agent: *
Allow: /

${bots.map(b => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

const urls = ['/', '/profile/', '/commissions/', ...projects.map(p => p.path)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `    <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);

console.log(`built ${urls.length} pages`);
