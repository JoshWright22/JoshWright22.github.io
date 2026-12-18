// Writes one static HTML file per route into the repo root, so GitHub Pages serves the site with no settings change.
// Each page is full HTML from the server render; the client bundle in /app then hydrates it.
// Importing tools/build-agent-pages.mjs also writes index.md, llms.txt, llms-full.txt, robots.txt and sitemap.xml.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { routes, head, TITLE } from '../tools/build-agent-pages.mjs';

const WEB = dirname(fileURLToPath(import.meta.url));
const ROOT = join(WEB, '..');
const { render } = await import(pathToFileURL(join(WEB, 'dist-ssr', 'entry-server.js')).href);
const template = readFileSync(join(WEB, 'dist', 'index.html'), 'utf8');
if (!template.includes('<!--head-->') || !template.includes('<!--app-->')) throw new Error('web/index.html lost its <!--head--> or <!--app--> marker');

for (const r of routes) {
    const html = template.replace('<!--head-->', head(r)).replace('<!--app-->', render(r.path));
    const file = join(ROOT, r.path.slice(1), 'index.html');
    mkdirSync(dirname(file), { recursive: true });
    // Every page's browser title, og:title and twitter:title is exactly "Josh Wright".
    const titles = [...html.matchAll(/<title>([^<]*)<\/title>|property="og:title" content="([^"]*)"|name="twitter:title" content="([^"]*)"/g)].map(m => m[1] ?? m[2] ?? m[3]);
    if (titles.length !== 3 || titles.some(t => t !== TITLE)) throw new Error(`${r.path}: titles must all be "${TITLE}", got ${JSON.stringify(titles)}`);
    writeFileSync(file, html);
}

// The hashed client bundle and its CSS.
rmSync(join(ROOT, 'app'), { recursive: true, force: true });
cpSync(join(WEB, 'dist', 'app'), join(ROOT, 'app'), { recursive: true });
console.log(`prerendered ${routes.length} pages`);
