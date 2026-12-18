/* The board under the page. Three depths:
   1. two metal layers (standard cells, then routing) drawn once into tiles and moved at different speeds,
   2. one canvas with the copper buses, the parts in the gutters, the hardware strips between blocks
      (drawers in assets/hardware.js) and the light path,
   3. the page itself on top.
   The light leaves the prism at the lighthouse photo and bounces between the mirrors at each block's corners.
   Each mirror splits it into a spectrum and each lens bends it; a block prints in when the light reaches it.
   Everything is measured from the page, so a new project gets its mirrors, strip and trace with no code change. */
(() => {
    const root = document.documentElement;
    root.classList.add('js');
    window.__die = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.querySelector('.board');
    const blocks = [...document.querySelectorAll('[data-block]')];
    const casing = document.querySelector('.casing');
    const lampEl = document.querySelector('.lamp');
    const HW = (window.Hardware && window.Hardware.HW) || {};
    const seeded = (window.Hardware && window.Hardware.seeded) || (s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296));

    blocks.forEach(b => {
        const scan = document.createElement('i');
        scan.className = 'scan';
        scan.setAttribute('aria-hidden', 'true');
        b.append(scan);
    });

    const css = getComputedStyle(root);
    const col = name => css.getPropertyValue(name).trim() || '#888';
    const C = {
        earth: col('--earth'), copper: col('--earth'), khaki: col('--khaki'), gold: col('--khaki'), sky: col('--sky'), skyHi: col('--sky-hi'),
        cream: col('--cream'), red: col('--maroon-lit'), stone: col('--stone'), ground: col('--ground'), ground2: col('--ground-2'),
        brown: col('--brown'), amber: col('--amber')
    };
    const SPECTRUM = [C.red, C.amber, C.khaki, C.skyHi, C.sky];

    function exposeAll() { blocks.forEach(b => b.classList.add('exposed')); casing && casing.classList.add('lit'); }
    if (!canvas || !canvas.getContext) { exposeAll(); return; }
    const ctx = canvas.getContext('2d');

    /* ---------- 1. Metal layers: tiles drawn once ---------- */
    const TILE = 512;
    const layers = [];
    function tile(draw) {
        const c = document.createElement('canvas');
        c.width = c.height = TILE;
        const g = c.getContext('2d');
        draw(g, seeded(draw.length * 97 + 13));
        return c;
    }
    // Standard-cell rows: power rails, cells of different widths, poly gates crossing them
    const cells = tile((g, rnd) => {
        for (let y = 0; y < TILE; y += 32) {
            g.fillStyle = C.brown; g.globalAlpha = .55; g.fillRect(0, y, TILE, 2); g.fillRect(0, y + 28, TILE, 2);
            for (let x = 0; x < TILE;) {
                const w = 8 + Math.floor(rnd() * 5) * 6;
                g.globalAlpha = .28 + rnd() * .2; g.fillStyle = rnd() > .82 ? C.maroon || C.red : C.earth;
                g.fillRect(x + 1, y + 6, w - 2, 18);
                g.globalAlpha = .5; g.fillStyle = C.stone;
                for (let k = x + 4; k < x + w - 2; k += 6) g.fillRect(k, y + 3, 1, 24);
                x += w + (rnd() > .9 ? 10 : 0);
            }
        }
    });
    // Routing: horizontal metal on one layer, vertical on the next, vias where they meet
    const metal = tile((g, rnd) => {
        g.lineCap = 'square';
        for (let y = 4; y < TILE; y += 8) {
            let x = Math.floor(rnd() * 40);
            while (x < TILE) {
                const len = 20 + rnd() * 160;
                if (rnd() > .45) {
                    g.globalAlpha = .38; g.strokeStyle = rnd() > .9 ? C.skyHi : C.khaki; g.lineWidth = 2;
                    g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(TILE, x + len), y); g.stroke();
                    g.globalAlpha = .7; g.fillStyle = C.khaki; g.fillRect(x - 2, y - 2, 4, 4);
                }
                x += len + 10;
            }
        }
        for (let x = 6; x < TILE; x += 12) {
            let y = Math.floor(rnd() * 40);
            while (y < TILE) {
                const len = 16 + rnd() * 120;
                if (rnd() > .6) {
                    g.globalAlpha = .3; g.strokeStyle = C.earth; g.lineWidth = 3;
                    g.beginPath(); g.moveTo(x, y); g.lineTo(x, Math.min(TILE, y + len)); g.stroke();
                    g.globalAlpha = .8; g.fillStyle = C.ground; g.fillRect(x - 1.5, y + len - 1.5, 3, 3);
                }
                y += len + 12;
            }
        }
    });
    [[cells, .22, 'cells'], [metal, .5, 'metal']].forEach(([c, k, name]) => {
        const el = document.createElement('div');
        el.className = 'layer layer--' + name;
        el.setAttribute('aria-hidden', 'true');
        el.style.setProperty('--tile', TILE + 'px');
        el.style.backgroundImage = `url(${c.toDataURL()})`;
        el.style.backgroundSize = TILE + 'px';
        canvas.before(el);
        layers.push({ el, k, last: -1 });
    });
    function moveLayers(sy) {
        for (const l of layers) {
            const y = Math.round((sy * l.k) % TILE);
            if (y !== l.last) { l.el.style.transform = `translate3d(0,${-y}px,0)`; l.last = y; }
        }
    }

    /* ---------- 2. Geometry, measured from the page ---------- */
    let W = 0, H = 0, dpr = 1, docH = 0, mobile = false;
    let beam = [], cum = [], beamLen = 0, lit = 0;
    let buses = [], branches = [], vias = [], parts = [], strips = [], lenses = [];
    let marks = [];
    let hovered = -1;
    const pulses = [];

    function gutter() {
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--gutter)';
        document.body.append(probe);
        const g = probe.getBoundingClientRect().width;
        probe.remove();
        return g || 24;
    }

    function layout() {
        dpr = Math.min(devicePixelRatio || 1, 1.25);
        W = document.documentElement.clientWidth; H = innerHeight;
        mobile = W < 820;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        docH = document.documentElement.scrollHeight;
        const g = gutter();
        const xL = Math.max(8, g * .5), xR = W - Math.max(8, g * .5);
        const y = el => el.getBoundingClientRect().top + scrollY;

        const lr = lampEl ? lampEl.getBoundingClientRect() : { left: W * .8, top: 80 };
        const lamp = { x: Math.min(lr.left + scrollX, xR), y: lr.top + scrollY };
        const casingY = casing ? y(casing) + casing.offsetHeight * .3 : H;

        // The light path: out of the prism, to the right gutter, then across each block's top.
        beam = [lamp, { x: xR, y: lamp.y + Math.max(20, (xR - lamp.x)) }];
        marks = [];
        let side = 'r';
        blocks.forEach(b => {
            const m = b.querySelector('.mirror--r');
            const my = m ? m.getBoundingClientRect().top + m.offsetHeight / 2 + scrollY : y(b);
            const [from, to] = side === 'r' ? [xR, xL] : [xL, xR];
            beam.push({ x: from, y: my, block: b, mirror: b.querySelector(side === 'r' ? '.mirror--r' : '.mirror--l') });
            beam.push({ x: to, y: my, block: b, mirror: b.querySelector(side === 'r' ? '.mirror--l' : '.mirror--r') });
            side = side === 'r' ? 'l' : 'r';
        });
        cum = [0];
        for (let i = 1; i < beam.length; i++) cum.push(cum[i - 1] + Math.hypot(beam[i].x - beam[i - 1].x, beam[i].y - beam[i - 1].y));
        beamLen = cum[cum.length - 1] || 0;
        for (let i = 2; i < beam.length; i += 2) marks.push({ block: beam[i].block, at: cum[i], mirrors: [beam[i].mirror, beam[i + 1] && beam[i + 1].mirror] });
        // A lens in the middle of every crossing
        lenses = [];
        for (let i = 3; i < beam.length; i += 2) {
            const a = beam[i - 1], b = beam[i];
            if (a.y === b.y) lenses.push({ i, x: (a.x + b.x) / 2, y: a.y, a, b });
        }

        // Copper: a bundle of traces down each gutter
        const n = mobile ? 2 : 4, step = mobile ? 4 : 6;
        const top = casingY, bottom = docH - 20;
        buses = [];
        for (let k = 0; k < n; k++) {
            buses.push({ side: 'l', pts: [{ x: Math.max(2, g * .16) + k * step, y: top }, { x: Math.max(2, g * .16) + k * step, y: bottom }] });
            buses.push({ side: 'r', pts: [{ x: W - Math.max(2, g * .16) - k * step, y: top }, { x: W - Math.max(2, g * .16) - k * step, y: bottom }] });
        }
        const bL = buses[0].pts[0].x;
        branches = []; vias = []; parts = [];
        blocks.forEach((b, i) => {
            const label = b.querySelector('.die-label');
            if (!label) return;
            const r = label.getBoundingClientRect();
            const ly = r.top + r.height / 2 + scrollY;
            const lx = r.left - 8;
            const jog = Math.min(18, Math.max(4, (lx - bL) / 3));
            branches.push({ i, pts: [{ x: bL, y: ly - jog }, { x: bL + jog, y: ly }, { x: lx, y: ly }] });
            vias.push({ x: bL, y: ly - jog }, { x: lx, y: ly });
        });
        // Small parts along the gutters, out of the way of the mirrors
        if (!mobile) {
            const rnd = seeded(41);
            const px = [g * .16 + n * step + 10, W - g * .16 - n * step - 10];
            for (let yy = top + 60; yy < bottom - 40; yy += 70 + rnd() * 90) {
                const near = beam.some(p => Math.abs(p.y - yy) < 40);
                if (near) continue;
                const s = rnd() > .5 ? 0 : 1;
                parts.push({ x: px[s] + (s ? -8 : 0), y: yy, kind: Math.floor(rnd() * 5), seed: Math.floor(rnd() * 100), side: s });
            }
        }
        // Strips: a rectangle per hardware name
        strips = [];
        document.querySelectorAll('.strip[data-hw]').forEach(el => {
            const r = el.getBoundingClientRect();
            const names = el.dataset.hw.split(/\s+/).filter(nm => HW[nm]);
            const use = mobile ? names.slice(0, 1) : names;
            const x0 = g, w = W - g * 2, top0 = r.top + scrollY;
            const weights = use.length === 2 ? [.6, .4] : use.map(() => 1 / use.length);
            let x = x0;
            use.forEach((nm, k) => {
                const ww = w * weights[k];
                strips.push({ name: nm, x: x + (k ? 12 : 0), y: top0, w: ww - (k ? 12 : 0), h: r.height });
                x += ww;
            });
            // the strip's power and ground rails reach back to the buses
            vias.push({ x: bL, y: top0 }, { x: W - bL, y: top0 + r.height });
            branches.push({ i: -1, pts: [{ x: bL, y: top0 }, { x: x0, y: top0 }] }, { i: -1, pts: [{ x: W - bL, y: top0 + r.height }, { x: x0 + w, y: top0 + r.height }] });
        });
        blocks.forEach(b => b.style.setProperty('--h', b.offsetHeight + 'px'));
        draw(performance.now());
    }

    /* ---------- Paths ---------- */
    function pathLen(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return l; }
    function pointAt(pts, d) {
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
            if (d <= l) { const t = l ? d / l : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
            d -= l;
        }
        return pts[pts.length - 1];
    }
    function stroke(pts, upTo) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        let left = upTo == null ? Infinity : upTo;
        for (let i = 1; i < pts.length && left > 0; i++) {
            const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
            if (l <= left) ctx.lineTo(b.x, b.y);
            else { const t = left / l; ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }
            left -= l;
        }
        ctx.stroke();
    }
    function lengthAtDepth(y) {
        for (let i = 1; i < beam.length; i++) {
            const a = beam[i - 1], b = beam[i];
            if (y < Math.min(a.y, b.y)) return cum[i - 1];
            if (y <= Math.max(a.y, b.y) && a.y !== b.y) return cum[i - 1] + (cum[i] - cum[i - 1]) * (y - a.y) / (b.y - a.y);
        }
        return beamLen;
    }
    const inView = (y0, y1, sy) => y1 > sy - 40 && y0 < sy + H + 40;

    /* ---------- Parts in the gutters ---------- */
    function part(p, t, tick) {
        ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = C.cream;
        const { x, y } = p;
        switch (p.kind) {
            case 0: // resistor
                ctx.fillStyle = C.khaki; ctx.fillRect(x - 3, y - 8, 6, 16); ctx.strokeRect(x - 3, y - 8, 6, 16);
                ctx.fillStyle = C.brown; ctx.fillRect(x - 3, y - 3, 6, 2); break;
            case 1: // capacitor
                ctx.fillStyle = C.stone; ctx.fillRect(x - 3, y - 5, 6, 10); ctx.strokeRect(x - 3, y - 5, 6, 10); break;
            case 2: { // LED, blinking on the clock
                const on = (tick + p.seed) % 3 === 0;
                if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35; ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
                ctx.fillStyle = on ? C.red : C.brown; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.strokeRect(x - 3, y - 3, 6, 6); break;
            }
            case 3: // crystal
                ctx.fillStyle = C.ground2; ctx.fillRect(x - 4, y - 9, 8, 18); ctx.strokeRect(x - 4, y - 9, 8, 18);
                ctx.beginPath(); ctx.moveTo(x - 2, y - 4); ctx.lineTo(x + 2, y - 4); ctx.moveTo(x - 2, y + 4); ctx.lineTo(x + 2, y + 4); ctx.stroke(); break;
            default: { // a transistor that switches on the clock
                const on = (tick + p.seed) % 2;
                ctx.strokeStyle = C.earth; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 4); ctx.moveTo(x, y + 4); ctx.lineTo(x, y + 10); ctx.stroke();
                ctx.strokeStyle = on ? C.skyHi : C.khaki; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(on ? x : x + 6, y - 4); ctx.stroke();
            }
        }
    }

    /* ---------- Light: dispersion at mirrors, bending through lenses, caustics ---------- */
    function fan(v, i, t, strength) {
        // Split the light into a spectrum, fanning down into the block below the mirror.
        const dir = v.x < W / 2 ? 1 : -1;
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < SPECTRUM.length; k++) {
            const a = (.18 + k * .09 + Math.sin(t * .8 + i + k) * .015);
            const len = (mobile ? 50 : 110) + k * (mobile ? 8 : 18);
            ctx.strokeStyle = SPECTRUM[k]; ctx.globalAlpha = .55 * strength; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(v.x + dir * Math.cos(a) * len, v.y + Math.sin(a) * len); ctx.stroke();
        }
        // caustic sparkles where the rays land
        const rnd = seeded(i * 13 + Math.floor(t * 6));
        ctx.fillStyle = C.cream;
        for (let k = 0; k < 5; k++) {
            const a = .18 + rnd() * .4, d = 40 + rnd() * 90;
            ctx.globalAlpha = .4 + rnd() * .5 * strength;
            ctx.fillRect(v.x + dir * Math.cos(a) * d, v.y + Math.sin(a) * d, 2, 2);
        }
        ctx.globalCompositeOperation = 'source-over';
    }
    function lens(L, t, litHere) {
        const { x, y } = L;
        ctx.globalAlpha = .9; ctx.lineWidth = 1; ctx.strokeStyle = C.cream; ctx.fillStyle = 'rgba(134,168,232,.12)';
        ctx.beginPath(); ctx.ellipse(x, y, 6, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!litHere) return;
        // After the lens the colors separate and meet again at the next mirror: chromatic aberration, drawn.
        const end = L.b, span = end.x - x, steps = 18;
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < SPECTRUM.length; k++) {
            const off = (k - 2) * (mobile ? 2.5 : 5) * (1 + .15 * Math.sin(t * 1.3 + k));
            ctx.strokeStyle = SPECTRUM[k]; ctx.globalAlpha = .5; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x, y);
            for (let s = 1; s <= steps; s++) { const u = s / steps; ctx.lineTo(x + span * u, y + off * Math.sin(Math.PI * u)); }
            ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------- Drawing ---------- */
    let last = 0, lastScroll = scrollY, speed = 0, tick = 0;
    function draw(now) {
        const dt = Math.min(64, now - (last || now)) / 1000;
        last = now;
        const sy = scrollY, t = reduce.matches ? 0 : now / 1000;
        speed = speed * .9 + Math.abs(sy - lastScroll) * .1;
        lastScroll = sy;
        moveLayers(sy);

        const atBottom = sy + H >= docH - 4;
        const target = reduce.matches || atBottom ? beamLen : lengthAtDepth(sy + H * .72);
        lit = Math.max(lit, target);
        for (const m of marks) {
            if (lit >= m.at - 2 && !m.block.classList.contains('exposed')) {
                m.block.classList.add('exposed');
                m.mirrors.forEach(el => el && el.classList.add('hit'));
            }
        }
        if (casing && sy + H * .8 > casing.offsetTop) casing.classList.add('lit');

        ctx.setTransform(dpr, 0, 0, dpr, 0, -sy * dpr);
        ctx.clearRect(0, sy, W, H);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';

        // Hardware strips
        const s = { C, t, tick, sy };
        for (const r of strips) {
            if (!inView(r.y, r.y + r.h, sy)) continue;
            ctx.save();
            ctx.beginPath(); ctx.rect(r.x - 2, r.y - 14, r.w + 4, r.h + 28); ctx.clip();
            try { HW[r.name](ctx, r, s); } catch (e) { /* a drawer that fails leaves its strip empty */ }
            ctx.restore();
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        }

        // Copper
        ctx.lineWidth = 1;
        for (const b of buses) { ctx.strokeStyle = C.copper; ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(b.pts[0].x, Math.max(b.pts[0].y, sy - 10)); ctx.lineTo(b.pts[1].x, Math.min(b.pts[1].y, sy + H + 10)); ctx.stroke(); }
        branches.forEach(b => {
            if (!inView(Math.min(b.pts[0].y, b.pts[b.pts.length - 1].y) - 20, Math.max(b.pts[0].y, b.pts[b.pts.length - 1].y) + 20, sy)) return;
            ctx.strokeStyle = b.i === hovered ? C.gold : C.copper;
            ctx.lineWidth = b.i === hovered ? 2 : 1;
            stroke(b.pts);
        });
        ctx.lineWidth = 1; ctx.strokeStyle = C.gold; ctx.fillStyle = C.ground; ctx.globalAlpha = 1;
        vias.forEach(v => { if (v.y > sy - 10 && v.y < sy + H + 10) { ctx.beginPath(); ctx.arc(v.x, v.y, 3, 0, 7); ctx.fill(); ctx.stroke(); } });
        parts.forEach(p => { if (p.y > sy - 20 && p.y < sy + H + 20) part(p, t, tick); });

        // The light path
        if (beam.length > 1) {
            ctx.globalAlpha = .22; ctx.strokeStyle = C.stone; ctx.lineWidth = 1; ctx.setLineDash([2, 7]); stroke(beam); ctx.setLineDash([]);
            ctx.globalAlpha = .16; ctx.strokeStyle = C.sky; ctx.lineWidth = 7; stroke(beam, lit);
            ctx.globalAlpha = .95; ctx.strokeStyle = C.skyHi; ctx.lineWidth = 1.25; stroke(beam, lit);
            for (let i = 1; i < beam.length; i++) {
                const v = beam[i];
                if (cum[i] > lit || !inView(v.y - 10, v.y + 160, sy)) continue;
                fan(v, i, t, 1);
            }
            lenses.forEach(L => { if (inView(L.y - 30, L.y + 30, sy)) lens(L, t, cum[L.i - 1] + Math.abs(L.x - L.a.x) <= lit); });
            if (!reduce.matches && lit > 0) {
                ctx.strokeStyle = C.cream; ctx.lineWidth = 2;
                const gap = 420, run = (now * .45) % gap;
                for (let d = lit - run; d > 0; d -= gap) {
                    const a = pointAt(beam, Math.max(0, d - 26)), b = pointAt(beam, d);
                    if (b.y < sy - 30 || a.y > sy + H + 30) continue;
                    ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
            }
        }

        // Signals on the copper
        if (!reduce.matches) {
            for (let i = pulses.length - 1; i >= 0; i--) {
                const p = pulses[i];
                p.d += (p.v + speed * 6) * dt;
                if (p.d > p.len) { pulses.splice(i, 1); continue; }
                const a = pointAt(p.pts, Math.max(0, p.d - 14)), b = pointAt(p.pts, p.d);
                if (b.y < sy - 20 || a.y > sy + H + 20) continue;
                ctx.globalAlpha = .25; ctx.strokeStyle = p.c; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                ctx.globalAlpha = 1; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;
    }

    /* ---------- The clock ---------- */
    function clock() {
        tick++;
        document.querySelectorAll('.exposed .fets').forEach((row, r) => {
            const n = tick + r * 37;
            [...row.children].forEach((f, i) => f.classList.toggle('on', ((n >> (7 - i)) & 1) === 1));
        });
        if (reduce.matches || !buses.length) return;
        const sy = scrollY;
        for (let k = 0; k < 2; k++) {
            const bus = buses[(tick * 2 + k) % buses.length];
            const pts = [{ x: bus.pts[0].x, y: Math.max(bus.pts[0].y, sy - 40) }, { x: bus.pts[0].x, y: Math.min(bus.pts[1].y, sy + H + 60) }];
            pulses.push({ pts, len: pathLen(pts), d: 0, v: 140 + k * 60, c: (tick + k) % 3 ? C.sky : C.red });
        }
        // and one along a strip rail that is on screen
        const rail = branches.find(b => b.i === -1 && b.pts[0].y > sy && b.pts[0].y < sy + H && Math.random() > .5);
        if (rail) pulses.push({ pts: rail.pts, len: pathLen(rail.pts), d: 0, v: 400, c: C.khaki });
        if (pulses.length > 40) pulses.splice(0, pulses.length - 40);
    }

    blocks.forEach((b, i) => {
        b.addEventListener('mouseenter', () => {
            hovered = i;
            branches.filter(br => br.i === i).forEach(br => pulses.push({ pts: br.pts, len: pathLen(br.pts), d: 0, v: 260, c: C.red }));
        });
        b.addEventListener('mouseleave', () => { if (hovered === i) hovered = -1; });
    });

    /* ---------- Run only while the tab is visible ---------- */
    let raf = 0;
    function frame(now) { draw(now); raf = requestAnimationFrame(frame); }
    function start() { if (!raf && !document.hidden && !reduce.matches) raf = requestAnimationFrame(frame); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    addEventListener('scroll', () => { if (reduce.matches) draw(performance.now()); }, { passive: true });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener('lightbox:open', stop);
    document.addEventListener('lightbox:close', start);
    reduce.addEventListener('change', () => { stop(); if (reduce.matches) exposeAll(); start(); layout(); });
    let resizeT = 0;
    const relayout = () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 120); };
    addEventListener('resize', relayout);
    if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(document.body);
    addEventListener('load', layout);
    if (document.fonts) document.fonts.ready.then(layout);

    if (reduce.matches) exposeAll();
    layout();
    setInterval(clock, 900);
    start();
})();
