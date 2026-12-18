// Build every public portfolio view from the same project list. The text and links work without browser JavaScript.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import content from '../script.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://joshwright22.github.io';
const EMAIL = 'joshwright0322@gmail.com';
const resume = '/assets/Josh_Wright_Resume.pdf';
const today = new Date().toISOString().slice(0, 10);
const write = (file, text) => {
    const path = join(ROOT, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text.trim() + '\n');
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const projects = content.projects.map(p => ({ ...p, path: `/projects/${slug(p.title)}/` }));
const featured = projects.filter(p => p.summary);
const archive = projects.filter(p => !p.summary);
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
const arrow = `<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M4 4h16v16"/></svg>`;
const brand = `<a class="brand" href="/"><img src="/assets/mark.svg" width="47" height="39" alt="">Josh Wright</a>`;
const nav = `<header class="wrap" id="nav">
    ${brand}
    <nav aria-label="Main"><a href="/#work">Projects</a><a href="/#about">About</a><a href="/#stack">Skills</a><a href="/#contact">Contact</a></nav>
    <a class="button" href="${resume}">Resume ${arrow}</a>
</header>`;
const socials = content.links.map(l => `<a href="${l.url}">${l.text} ${arrow}</a>`).join('\n        ');
const footer = `<footer id="contact">
    <div class="wrap">
        <div class="pilot"><img src="/assets/scout.svg" loading="lazy" alt=""></div>
        <h2>Contact</h2>
        <a class="email" href="mailto:${EMAIL}">${EMAIL} ${arrow}</a>
        <div class="socials">${socials}</div>
        <div class="baseline">${brand}<a href="/profile/">Profile</a><a href="/commissions/">Commissions</a><a href="#top">Back to top &uarr;</a></div>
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
    <link rel="canonical" href="${url}">
    <link rel="alternate" type="text/markdown" href="${SITE}/index.md">
    <meta property="og:type" content="${data === profile ? 'profile' : 'website'}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${SITE}/assets/me-hero.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@joshwright_dev">
    <link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Space+Grotesk:wght@500;600;700&amp;family=DM+Sans:wght@400;500;600;700&amp;display=swap">
    <link rel="stylesheet" href="/style.css?v=21">
    <link rel="stylesheet" href="/curves.css?v=21">
    <script src="/curves.js?v=21" defer></script>
    <script type="application/ld+json">${json}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${nav}
<main class="wrap" id="main">
${body}
</main>
${footer}
</body>
</html>`);
}

const graph = '<svg class="graph" aria-hidden="true"></svg>';
const section = name => `<h2 class="divider">${name}${graph}</h2>`;
const motif = p => `<img class="motif" src="${p.motif || '/assets/mark.svg'}" alt="">`;
const coverProject = featured[0] || projects[0];
const rows = list => list.map(p => `<a class="row" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.result)}</span>${arrow}</a>`).join('\n');
const art = {
        net: '<canvas class="art-net" aria-hidden="true"></canvas>',
        game: `<svg viewBox="0 0 320 240" aria-hidden="true">
            <clipPath id="art-safe"><rect x="26" y="19" width="268" height="202"/></clipPath>
            <g clip-path="url(#art-safe)">
                <line class="art-floor" x1="26" y1="186" x2="294" y2="186"/>
                <rect class="art-coin" x="-7" y="62" width="14" height="14"/><text class="art-plus" x="124" y="60">+1</text><rect class="art-bit art-bit--0" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--1" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--2" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--3" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--4" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--5" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--6" x="96" y="65" width="6" height="6"/><rect class="art-bit art-bit--7" x="96" y="65" width="6" height="6"/>
                <rect class="art-spike" x="0" y="160" width="26" height="26"/>
                <rect class="art-spike art-spike--late" x="0" y="160" width="26" height="26"/>
                <rect class="art-hero" x="84" y="154" width="32" height="32"/>
            </g></svg>`,
        code: `<svg viewBox="0 0 320 240" aria-hidden="true">
            <path class="art-link" d="M160 72 C160 104 70 100 70 138"/><path class="art-link" d="M160 72 C160 104 160 100 160 138"/><path class="art-link" d="M160 72 C160 104 250 100 250 138"/>
            <g class="art-dispatch"><rect x="122" y="32" width="76" height="40" rx="6"/></g>
            <g class="art-store" style="--slot:2;transform-origin:70px 200px"><ellipse cx="70" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:2;offset-path:path('M160 66 C160 104 70 100 70 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M36 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g><g class="art-store" style="--slot:1;transform-origin:160px 200px"><ellipse cx="160" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:1;offset-path:path('M160 66 C160 104 160 100 160 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M126 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g><g class="art-store" style="--slot:0;transform-origin:250px 200px"><ellipse cx="250" cy="150" rx="34" ry="10"/><rect class="art-job" style="--slot:0;offset-path:path('M160 66 C160 104 250 100 250 172')" x="-8" y="-8" width="16" height="16" rx="2"/><path d="M216 150 a34 10 0 0 0 68 0 v40 a34 10 0 0 1 -68 0 z"/></g></svg>`
    };
const skills = `<section id="stack">
    ${section('Skills')}
    <div class="skills stack" id="stack-tags">${content.stack.map((s,i) => `
        <article class="shot" style="--d:${i*110}ms">
            <div class="shot-picture"><div class="shot-frame">${art[['net','code','game'][i]]}</div></div>
            <div class="shot-text"><h3 class="shot-title">${s.title}</h3>
            <p class="shot-tools">${s.tools.join(' / ')}</p></div>
        </article>`).join('')}</div>
</section>`;
const about = `<div class="bio">
    <div class="photos">
        <a href="/assets/IMG_3104.jpg"><img id="profile-img" src="/assets/me-about.jpg" alt="Josh in the redwoods"></a>
        <a href="/assets/IMG_3110%20(1).jpg"><img src="/assets/me-hero.jpg" alt="Josh by the ocean"></a>
    </div>
    <div><p>${content.lead}</p><p>${content.evaluation}</p><p>${content.safety} ${content.robotics}</p></div>
</div>`;
const github = content.links.find(l => l.text === 'GitHub').url;
page('/', 'Josh Wright | AI Engineering, AI Safety and Robotics', lead, `
<section class="cover">
    <div class="intro">
        <div class="label role">AI Engineer</div>
        <h1 id="hero-title">Josh<br> Wright</h1>
        <p>I evaluate AI systems and test robot controllers. I'm interested in AI safety and red teaming.</p>
        <div class="actions"><a class="button salmon" href="#work">View projects ${arrow}</a><a class="plain" href="${github}">GitHub ${arrow}</a></div>
    </div>
    <figure class="lighthouse">
        <img src="/assets/me.jpg" width="935" height="924" fetchpriority="high" alt="Josh sitting on the bluff next to a lighthouse">
        <a class="stamp" href="#${slug(coverProject.title)}" aria-label="${esc(coverProject.title)}">${motif(coverProject)}</a>
    </figure>
</section>
<section id="about">
    ${section('About')}
    ${about}
    <div class="actions"><a href="/profile/" class="button">Full profile ${arrow}</a><a href="${resume}" class="plain">Resume ${arrow}</a></div>
</section>
<section id="work">
    ${section('Selected projects')}
    <div id="projects-container">${featured.map(edition).join('\n')}</div>
</section>
<section id="archive">
    ${section('Games and animation')}
    ${archive.map(edition).join('\n')}
</section>
${skills}`);

page('/profile/', 'Josh Wright | AI Engineer | Profile', lead, `
<section class="detail">
    <span class="label">Profile / AI Engineer</span>
    <h1>Josh Wright</h1>
    ${about}
    <p>${content.looking}</p>
    <div class="actions"><a href="${resume}" class="button salmon">Resume PDF ${arrow}</a><a class="plain" href="#contact">Contact</a></div>
</section>
<section>${section('Projects')}${rows(projects)}</section>
${skills}`);

function forecast(f) {
    const series = (values, start = 0) => values.map((v,i) => [20 + 6 * (i + start), (243 - v / 9).toFixed(1)]);
    const points = pairs => pairs.map(p => p.join(',')).join(' ');
    const band = (low,high) => points([...series(low,48), ...series(high,48).reverse()]);
    return `<figure><svg role="img" aria-label="Hourly electricity data and the next 48 hours of forecasts" viewBox="0 0 610 260">
        <path d="M20 40H590M20 100H590M20 160H590M20 220H590" stroke="#C3D2D4"/>
        <polygon points="${band(f.q10,f.q90)}" fill="#E8C2A7"/>
        <polygon points="${band(f.q30,f.q70)}" fill="#DC927A"/>
        <polyline points="${points(series(f.q50,48))}" fill="none" stroke="#5B3F37" stroke-width="3"/>
        <polyline points="${points(series([...f.history.slice(-48), ...f.actual]))}" fill="none" stroke="#111312" stroke-width="2.5" stroke-dasharray="5 3"/>
        <path d="M305 13V235" stroke="#111312"/>
        <g font-size="16" fill="#111312"><text x="18" y="245">Previous 48 hours</text><text x="320" y="245">Forecast</text></g>
    </svg><figcaption>Hourly electricity use from GIFT-Eval. The dashed line shows what happened. The solid line is the median forecast from my earlier five-model version. The shaded area shows the range of predictions.</figcaption></figure>`;
}

function media(p) {
    if (p.forecast) return forecast(p.forecast);
    if (!p.img) return `<div class="illustration">${motif(p)}</div>`;
    const src = p.img.slice(1);
    return `<div class="project-media"><video muted loop playsinline preload="none" class="project-video${p.fit === 'contain' ? ' is-contained' : ''}" poster="${src.replace('.webm','-poster.jpg')}" aria-label="${esc(p.title)} demo">
        <source src="${src}" type="video/webm">${src === '/assets/animation.webm' ? '<source src="/assets/animation.mp4" type="video/mp4">' : ''}
        <a href="${src}">Download clip</a>
    </video></div>`;
}

function projectLink(p) {
    const label = p.linkText || (p.category === 'Game development' ? 'Play on itch.io' : p.forecast ? 'View leaderboard' : 'Visit site');
    return p.link ? `<a class="plain" href="${p.link}">${label} ${arrow}</a>` : '';
}

function edition(p, index) {
    return `<article class="edition" data-layout="${p.layout || ['bleed','reverse','wide','offset'][index % 4]}" id="${slug(p.title)}">
    <div class="mast">
        ${motif(p)}
        <div><span class="label">${esc(p.category)} / ${esc(p.date)}</span>
        <h3><a href="${p.path}">${esc(p.title)} ${arrow}</a></h3></div>
    </div>
    <div class="spread">
        <div class="visual">${media(p)}</div>
        <div class="copy"><h4>${esc(p.result)}</h4>
            <p>${esc(p.desc)}</p>
            <p class="tools">${p.expertise.map(esc).join(' / ')}</p>
            ${projectLink(p)}
        </div>
    </div>
</article>`;
}

for (const [i,p] of projects.entries()) {
    const next = projects[(i+1) % projects.length];
    page(p.path, p.title + ' | Josh Wright', p.desc, `
<article class="detail">
    <a class="plain" href="/#work">&larr; Projects</a>
    <h1>${esc(p.title)}</h1>
    <div class="mast">${motif(p)}<span class="label">${esc(p.category)} / ${esc(p.date)}</span></div>
    <div class="story">
        <div><h2>${esc(p.result)}</h2><p>${esc(p.desc)}</p>
            ${projectLink(p)}</div>
        ${media(p)}
    </div>
    <p class="tools">${p.expertise.map(esc).join(' / ')}</p>
</article>
<div class="next"><span class="label">Next project</span>${rows([next])}</div>`,
    { '@type': p.category === 'Game development' ? 'VideoGame' : 'CreativeWork',
      name: p.title, description: p.desc, sameAs: p.link, keywords: p.expertise.join(', '), creator: person });
}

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

[Project page](${SITE}${p.path}) / [External link](${p.link})`).join('\n\n')}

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
