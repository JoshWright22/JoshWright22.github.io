/* Project motifs. Reads /data/projects.json and draws:
     [data-mo-projects]  every project as a full section, grouped, with a motif divider before each one
     [data-mo-hero]      the featured project's motif, large
     [data-motif="slug"] any single motif, anywhere (add data-mode="band|hero|bg|icon|full")
   A new project needs one JSON entry. Its drawing is assets/motifs/<motif or slug>.svg, or fallback.svg.
   Every drawing gets the same draw-in and idle loop, so a new SVG animates with no extra code. */
(() => {
    const script = document.currentScript;
    const BASE = (script && script.dataset.base) || '/';
    const DATA = (script && script.dataset.src) || BASE + 'data/projects.json';
    const DIR = BASE + 'assets/motifs/';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const svgCache = new Map();
    let uid = 0;

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const pad = n => String(n).padStart(2, '0');

    /* ---------- Loading drawings ---------- */
    function fetchSvg(name) {
        if (!svgCache.has(name)) {
            svgCache.set(name, fetch(DIR + encodeURIComponent(name) + '.svg')
                .then(r => (r.ok ? r.text() : Promise.reject(new Error(name))))
                .catch(() => (name === 'fallback' ? '' : fetchSvg('fallback'))));
        }
        return svgCache.get(name);
    }

    // Each copy of a drawing gets its own ids, so patterns and clips never point at another copy.
    function uniqueIds(text) {
        const p = `mo${++uid}-`;
        return text
            .replace(/\bid="([^"]+)"/g, `id="${p}$1"`)
            .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`)
            .replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
    }

    const DRAWN = '.k,.kd,.kh,.a,.b,.c,.d,.e,.f,.p,.kf,.cf,.gk,.t,.ta,.tb,.tc,.tp';

    function prime(svg) {
        if (reduce.matches) return;
        const lines = [...svg.querySelectorAll(DRAWN)].filter(el => !el.closest('defs, pattern, clipPath, mask'));
        // Staggered like an animator's breakdowns: quick at first, easing out toward the last lines.
        const n = lines.length;
        lines.forEach((el, i) => {
            el.setAttribute('pathLength', '1');
            el.style.setProperty('--d', `${Math.round(1400 * Math.pow(i / Math.max(n, 1), .8))}ms`);
        });
        svg.classList.add('mo-prime');
        svg._moLines = lines;
    }

    function draw(svg) {
        if (!svg.classList.contains('mo-prime') || svg.classList.contains('mo-draw')) return;
        svg.classList.add('mo-draw');
        // Once drawn, hand the lines back to their own dash styles.
        setTimeout(() => {
            svg.classList.remove('mo-prime', 'mo-draw');
            (svg._moLines || []).forEach(el => { el.removeAttribute('pathLength'); el.style.removeProperty('--d'); });
        }, 3400);
    }

    /* ---------- Seeing what is on screen ---------- */
    const watcher = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
        for (const e of entries) {
            const host = e.target;
            host.classList.toggle('mo-live', e.isIntersecting);
            if (e.isIntersecting) host.querySelectorAll('svg.motif, svg.mo-chart').forEach(draw);
            host.querySelectorAll('video[data-src]').forEach(v => play(v, e.isIntersecting));
        }
    }, { rootMargin: '80px 0px', threshold: 0.12 }) : null;

    function watch(host) {
        host.classList.add('mo-host');
        // On pages with the board clock, die.js decides when a drawing draws in and when it may move.
        if (document.documentElement.dataset.clock === 'die') return;
        if (watcher) watcher.observe(host);
        else { host.classList.add('mo-live'); host.querySelectorAll('svg').forEach(draw); }
    }

    function play(video, on) {
        if (on && !video.src) video.src = video.dataset.src;
        if (reduce.matches) { video.controls = true; return; }
        if (on) video.play().catch(() => {});
        else video.pause();
    }

    /* ---------- Mounting one drawing ---------- */
    async function mount(el, name, mode, preset) {
        el.classList.add('mo-mount', `mo-mode-${mode || 'band'}`);
        const text = await fetchSvg(name || 'fallback');
        if (!text) return;
        el.innerHTML = uniqueIds(text);
        const svg = el.querySelector('svg');
        if (!svg) return;
        svg.classList.add('motif');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('preserveAspectRatio', mode === 'full' ? 'xMidYMid meet' : 'xMidYMid slice');
        if (preset) svg.dataset.preset = preset;
        
        prime(svg);
        const host = el.closest('[data-mo-host]') || el;
        if (!host.classList.contains('mo-host')) watch(host);
        else if (host.classList.contains('mo-live')) draw(svg);
        return svg;
    }

    /* ---------- Charts drawn in the same ink ---------- */
    const charts = {
        // A forecast: the past, then quantile bands against what really happened.
        forecast(d) {
            const W = 480, H = 260, L = 14, R = 466, T = 26, B = 228;
            const all = [...d.history, ...d.actual, ...d.q10, ...d.q90];
            const lo = Math.min(...all), hi = Math.max(...all);
            const n = d.history.length + d.actual.length;
            const x = i => L + (R - L) * i / (n - 1);
            const y = v => B - (B - T) * (v - lo) / (hi - lo);
            const off = d.history.length;
            const line = (arr, start) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(start + i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
            const bandPath = (a, b) => {
                const top = b.map((v, i) => `${i ? 'L' : 'M'}${x(off + i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
                const bottom = a.slice().reverse().map((v, i) => `L${x(off + a.length - 1 - i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
                return `${top}${bottom}Z`;
            };
            const nowX = x(off - 0.5).toFixed(1);
            return `<svg class="mo-chart motif" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.label)}">
                <path class="nb" opacity=".45" d="${bandPath(d.q10, d.q90)}"/>
                <path class="na" opacity=".75" d="${bandPath(d.q30, d.q70)}"/>
                <path class="k" d="M${L} ${B}H${R}"/>
                <path class="k dash" d="M${nowX} ${T - 10}V${B}"/>
                <path class="k" d="${line(d.history, 0)}"/>
                <path class="k bold" d="${line(d.actual, off)}"/>
                <path class="k dash" d="${line(d.q50, off)}"/>
                <text class="txt" x="${L}" y="${T - 12}">PAST 5 DAYS</text>
                <text class="txt" x="${+nowX + 8}" y="${T - 12}">NEXT 48 HOURS</text>
                <text class="txt" x="${L}" y="${H - 12}">${esc(d.label).toUpperCase()}</text>
            </svg>`;
        },
        // A timeline of jobs pausing while the person uses the computer.
        schedule(d) {
            const W = 480, rowH = 34, top = 34, left = 96, right = 466;
            const H = top + d.jobs.length * rowH + 40;
            const sx = s => left + (right - left) * s / d.stages;
            const cls = { running: 'b', paused: 'kh', saved: 'c', queued: 'k dash' };
            const rows = d.jobs.map((j, r) => {
                const y = top + r * rowH + 6;
                const cells = j.states.map(([state, a, b]) => `<rect class="${cls[state] || 'k'}"${state === 'paused' ? ' fill="url(#hatch)"' : ''} x="${sx(a).toFixed(1)}" y="${y}" width="${(sx(b) - sx(a) - 3).toFixed(1)}" height="${rowH - 12}"/>`).join('');
                return `<text class="txt" x="10" y="${y + rowH / 2 - 3}">${esc(j.label.toUpperCase())}</text>${cells}`;
            }).join('');
            const [h0, h1] = d.human;
            const legend = [['running', 'b', ''], ['paused', 'kh', ' fill="url(#hatch)"'], ['saved', 'c', ''], ['queued', 'k dash', '']]
                .map(([t, c, f], i) => `<rect class="${c}"${f} x="${left + i * 92}" y="${H - 22}" width="14" height="10"/><text class="txt" x="${left + i * 92 + 20}" y="${H - 13}">${t.toUpperCase()}</text>`).join('');
            return `<svg class="mo-chart motif" viewBox="0 0 ${W} ${H}" role="img" aria-label="Jobs pausing while the person uses the computer">
                <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="ph" d="M0 0V5"/></pattern></defs>
                <rect class="nd" opacity=".55" x="${sx(h0)}" y="${top - 8}" width="${sx(h1) - sx(h0)}" height="${d.jobs.length * rowH + 6}"/>
                <text class="txt" x="${sx(h0) + 4}" y="${top - 14}">YOU ARE USING THE PC</text>
                ${rows}${legend}
            </svg>`;
        }
    };

    /* ---------- Project sections ---------- */
    function mediaHtml(m, p) {
        const cap = m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : '';
        const fit = m.fit === 'contain' ? ' mo-contain' : '';
        if (m.type === 'video') {
            return `<figure class="mo-frame${fit}"><video muted loop playsinline preload="none"${m.poster ? ` poster="${esc(m.poster)}"` : ''} data-src="${esc(m.src)}" aria-label="${esc(m.alt || p.title)}"></video>${cap}</figure>`;
        }
        if (m.type === 'image') {
            return `<figure class="mo-frame${fit}"><img src="${esc(m.src)}" alt="${esc(m.alt || '')}" loading="lazy" decoding="async">${cap}</figure>`;
        }
        if (m.type === 'chart' && charts[m.kind]) {
            return `<figure class="mo-frame">${charts[m.kind](m.data)}${cap}</figure>`;
        }
        // No clip yet: the project's own drawing fills the frame.
        return `<figure class="mo-frame"><div data-motif="${esc(m.name || p.motif || p.slug)}" data-mode="full"></div>${cap}</figure>`;
    }

    function projectHtml(p, i) {
        const page = p.page || `/projects/${p.slug}/`;
        const media = (p.media && p.media.length ? p.media : [{ type: 'motif' }]).map(m => mediaHtml(m, p)).join('');
        const links = [`<a href="${esc(page)}">Project page</a>`, ...(p.links || []).map(l => `<a href="${esc(l.url)}">${esc(l.text)}</a>`)].join('');
        const motif = esc(p.motif || p.slug);
        const anim = p.anim ? ` data-anim="${esc(p.anim)}"` : '';
        return `
            <div class="mo-divider" data-mo-host aria-hidden="true"><div data-motif="${motif}" data-mode="band"${anim}></div><span class="mo-tag">${pad(i + 1)} / ${esc(p.title)}</span></div>
            <section class="mo-project" id="${esc(p.slug)}" data-mo-host data-tags="${esc((p.tags || []).join(' '))}">
                <div class="mo-bg" aria-hidden="true"><div data-motif="${motif}" data-mode="bg"${anim}></div></div>
                <header class="mo-head">
                    <span class="mo-num">${pad(i + 1)}</span>
                    <p class="mo-meta">${esc(p.category)} / ${esc(p.date)}</p>
                    <h3 class="mo-title"><a href="${esc(page)}">${esc(p.title)}</a></h3>
                    <p class="mo-line">${esc(p.line)}</p>
                </header>
                <div class="mo-media">${media}</div>
                <div class="mo-text">
                    <p>${esc(p.blurb)}</p>
                    ${p.skills && p.skills.length ? `<ul class="mo-skills">${p.skills.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
                    <p class="mo-links">${links}</p>
                </div>
            </section>`;
    }

    function sortProjects(data) {
        const groups = (data.groups || []).slice();
        const projects = (data.projects || []).filter(p => !p.hidden).slice().sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        const known = new Set(groups.map(g => g.id));
        if (projects.some(p => !known.has(p.group))) groups.push({ id: '_other', title: 'More projects' });
        return groups.map(g => ({ ...g, projects: projects.filter(p => (known.has(p.group) ? p.group : '_other') === g.id) }))
            .filter(g => g.projects.length);
    }

    function renderList(root, data) {
        let i = 0;
        root.innerHTML = sortProjects(data).map(g => `
            <div class="mo-group" id="group-${esc(g.id)}" data-group="${esc(g.id)}">
                ${g.motif ? `<div class="mo-divider mo-divider--group" data-mo-host aria-hidden="true"><div data-motif="${esc(g.motif)}" data-mode="band"></div></div>` : ''}
                <header class="mo-group-head"><h2>${esc(g.title)}</h2>${g.blurb ? `<p>${esc(g.blurb)}</p>` : ''}</header>
                ${g.projects.map(p => projectHtml(p, i++)).join('')}
            </div>`).join('');
        root.classList.add('mo-list');
    }

    function mountAll(scope) {
        scope.querySelectorAll('svg.mo-chart:not(.mo-seen)').forEach(svg => { svg.classList.add('mo-seen'); prime(svg); });
        scope.querySelectorAll('[data-motif]:not(.mo-mount)').forEach(el => mount(el, el.dataset.motif, el.dataset.mode, el.dataset.anim));
        scope.querySelectorAll('[data-mo-host]').forEach(h => { if (!h.classList.contains('mo-host')) watch(h); });
    }

    async function start() {
        const list = document.querySelector('[data-mo-projects]');
        const hero = document.querySelector('[data-mo-hero]');
        let data = null;
        if (list || hero) {
            try { data = await (await fetch(DATA)).json(); } catch (e) { data = null; }
        }
        if (data && list) renderList(list, data);
        if (data && hero) {
            const all = (data.projects || []).filter(p => !p.hidden);
            const pick = all.find(p => p.featured) || all.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))[0];
            if (pick) {
                hero.dataset.motif = pick.motif || pick.slug;
                hero.dataset.mode = hero.dataset.mode || 'hero';
                if (pick.anim) hero.dataset.anim = pick.anim;
            }
        }
        mountAll(document);
    }

    window.Motifs = { draw, mount, mountAll, charts, render: renderList };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
