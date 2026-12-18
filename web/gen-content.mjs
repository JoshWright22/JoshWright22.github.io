// Turns script.js and data/*.json into one JSON file the React app imports. Run before every build.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const content = require('../script.js');
// Every project needs the fields the card template shows (Josh 12/18: "standardize it so it can scale better").
for (const p of content.projects)
    for (const k of ['slug', 'title', 'category', 'summary', 'img'])
        if (!p[k] || !String(p[k]).trim()) throw new Error(`data/projects.json: ${p.slug || p.title} has no ${k}`);
// Title, summary and stats each say something different (Josh 12/18: "so you arent duplicating information"):
// a project has no `result` line, and no number from its stats may appear in its title or summary.
const nums = s => (String(s).match(/\d[\d,.]*\d|\d/g) || []);
for (const p of content.projects) {
    if ('result' in p) throw new Error(`data/projects.json: ${p.slug} still has a result line; put its number in stats`);
    const text = nums(p.title + ' ' + p.summary);
    for (const s of p.stats || []) for (const n of nums(s.value))
        if (text.includes(n)) throw new Error(`data/projects.json: ${p.slug} repeats ${n} from its stats in its title or summary`);
}
writeFileSync(new URL('./src/content.json', import.meta.url), JSON.stringify(content));
console.log('content: ' + content.projects.length + ' projects');
