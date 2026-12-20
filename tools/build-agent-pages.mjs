// Route metadata and the discovery files (index.md, llms.txt, llms-full.txt, robots.txt, sitemap.xml), from script.js
// and data/projects.json. The pages themselves are React (web/), prerendered by web/prerender.mjs, which imports this file.
// Run the whole build with: cd web && npm run build
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import content from '../script.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://joshwright22.github.io';
const EMAIL = 'joshwright0322@gmail.com';
const today = new Date().toISOString().slice(0, 10);
const write = (file, text) => {
    const path = join(ROOT, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text.trim() + '\n');
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ids = new Set();
for (const p of content.projects) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || ids.has(p.slug)) throw new Error('Missing, duplicate or invalid project slug ' + p.slug);
    ids.add(p.slug);
}
const projects = content.projects.map(p => ({ ...p, path: `/projects/${p.slug}/` }));
const featured = projects.filter(p => p.featured);
const archive = projects.filter(p => !p.featured);
const lead = 'Josh Wright. AI, Robots, Games and Art. Computer science at Arizona State University, graduating May 2027.';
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

/* ---------- Route metadata for web/prerender.mjs ---------- */

// The tab icon is the square crop of the lighthouse photo with rounded corners baked in (Josh 12/18: "use the squared off
// pfp across the top bar and browser bar", "rounded edges"). Never mark.svg or any other icon.
export const ICON = `<link rel="icon" type="image/png" sizes="32x32" href="/assets/pfp-32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/assets/pfp-16.png">
    <link rel="apple-touch-icon" href="/assets/pfp-180.png">`;
// The browser title is always exactly "Josh Wright" (Josh 12/18: "never change the browser name just keep it as josh wright").
export const TITLE = 'Josh Wright';
export const routes = [
    { path: '/', title: TITLE, description: lead, data: profile },
    ...projects.map(p => ({
        path: p.path, title: TITLE, description: p.desc, poster: p.img.replace(/\.webm$/, '-poster.jpg'),
        data: { '@type': p.category === 'Game development' ? 'VideoGame' : 'CreativeWork',
            name: p.title, description: p.desc, sameAs: p.link, keywords: p.expertise.join(', '), creator: person }
    }))
];
// Everything in <head> for one route. The page body comes from the React app.
export function head(r) {
    const url = SITE + r.path;
    const json = JSON.stringify({ '@context': 'https://schema.org', ...r.data, url }).replace(/</g, '\\u003c');
    return `<meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(r.title)}</title>
    <meta name="description" content="${esc(r.description)}">
    <meta name="theme-color" content="#0a0b0e">
    <link rel="canonical" href="${url}">
    <link rel="alternate" type="text/markdown" href="${SITE}/index.md">
    <meta property="og:type" content="${r.data === profile ? 'profile' : 'website'}">
    <meta property="og:title" content="${esc(r.title)}">
    <meta property="og:description" content="${esc(r.description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${SITE}/assets/me.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@joshwright_dev">
    <meta name="twitter:title" content="${esc(r.title)}">
    ${ICON}${r.poster ? `
    <link rel="preload" as="image" href="${r.poster}">` : ''}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;display=swap">
    <script type="application/ld+json">${json}</script>`;
}

/* ---------- Markdown and discovery files ---------- */

const summary = `# Josh Wright

> ${lead}

${content.tagline}

[Email Josh](mailto:${EMAIL}) / [About](${SITE}/#about)`;
const elsewhere = content.links.map(l => `- [${l.text}](${l.url})`).join('\n');
const markdown = `${summary}

## About

${content.about}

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

${projects.map(p => `- [${p.title}](${SITE}${p.path}) / ${p.summary}`).join('\n')}

## Elsewhere

- [Full profile](${SITE}/index.md)
${elsewhere}`);

const bots = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
write('robots.txt', `# Start with / or /index.md.
User-agent: ClaudeBot
Disallow: /

User-agent: Claude-Web
Disallow: /

User-agent: Claude-User
Disallow: /

User-agent: Claude-SearchBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: *
Allow: /

${bots.map(b => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

const urls = ['/', ...projects.map(p => p.path)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `    <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);

// /profile/ moved onto the home page as #about (Josh 12/18); the old URL redirects there.
write('profile/index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Josh Wright</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}/">
<meta http-equiv="refresh" content="0; url=/#about">
${ICON}
</head>
<body><p><a href="/#about">About Josh Wright</a></p></body>
</html>`);

console.log(`discovery files written for ${urls.length} pages`);
