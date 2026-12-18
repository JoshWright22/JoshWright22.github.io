/* The board under the page: copper buses in the gutters, a trace to every block, signal pulses
   and the light path. The light leaves the lighthouse lamp and bounces between the mirrors at each
   block's corners; a block prints in when the light reaches it, the way a lithography scanner
   exposes a field. Everything is computed from the blocks on the page, so a new project gets its
   mirrors, trace and exposure with no code change. One canvas, drawn only while on screen. */
(() => {
    const root = document.documentElement;
    root.classList.add('js');
    window.__die = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.querySelector('.board');
    const blocks = [...document.querySelectorAll('[data-block]')];
    const casing = document.querySelector('.casing');
    const lampEl = document.querySelector('.lamp');

    blocks.forEach(b => {
        const scan = document.createElement('i');
        scan.className = 'scan';
        scan.setAttribute('aria-hidden', 'true');
        b.append(scan);
    });

    const css = getComputedStyle(root);
    const col = name => css.getPropertyValue(name).trim() || '#888';
    const C = {
        copper: col('--earth'), gold: col('--khaki'), sky: col('--sky'), skyHi: col('--sky-hi'),
        cream: col('--cream'), red: col('--maroon-lit'), stone: col('--stone'), ground: col('--ground')
    };

    let W = 0, H = 0, dpr = 1, docH = 0;
    let beam = [], cum = [], beamLen = 0, lit = 0;
    let buses = [], branches = [], vias = [];
    let marks = []; // [{block, length}] where the light reaches each block
    let hovered = -1;
    const pulses = [];

    function exposeAll() { blocks.forEach(b => b.classList.add('exposed')); casing && casing.classList.add('lit'); }
    if (!canvas || !canvas.getContext) { exposeAll(); return; }
    const ctx = canvas.getContext('2d');

    function gutter() {
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--gutter)';
        document.body.append(probe);
        const g = probe.getBoundingClientRect().width;
        probe.remove();
        return g || 24;
    }

    /* ---------- Geometry, measured from the page ---------- */
    function layout() {
        dpr = Math.min(devicePixelRatio || 1, 1.5);
        W = innerWidth; H = innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        docH = document.documentElement.scrollHeight;
        const g = gutter();
        const xL = Math.max(8, g * .5), xR = W - Math.max(8, g * .5);
        const bL = Math.max(3, g * .2), bR = W - Math.max(3, g * .2);
        const y = el => el.getBoundingClientRect().top + scrollY;

        const lr = lampEl ? lampEl.getBoundingClientRect() : { left: W * .8, top: 0 };
        const lamp = { x: Math.min(lr.left, xR), y: lr.top + scrollY + 2 };
        const casingY = casing ? y(casing) + casing.offsetHeight * .3 : H;

        // The light path: down from the lamp, then across each block's top and down the other gutter.
        beam = [lamp];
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
        for (let i = 1; i < beam.length; i += 2) marks.push({ block: beam[i].block, at: cum[i], mirrors: [beam[i].mirror, beam[i + 1] && beam[i + 1].mirror] });

        // Copper: two buses down the gutters and a branch into every block's label.
        const top = casingY, bottom = docH - 20;
        buses = [{ pts: [{ x: bL, y: top }, { x: bL, y: bottom }] }, { pts: [{ x: bR, y: top }, { x: bR, y: bottom }] }];
        branches = []; vias = [];
        blocks.forEach((b, i) => {
            const label = b.querySelector('.die-label');
            if (!label) return;
            const r = label.getBoundingClientRect();
            const ly = r.top + r.height / 2 + scrollY;
            const lx = r.left - 8;
            // Route like a real metal layer: out from the bus, a 45-degree jog, then level into the label.
            const jog = Math.min(18, (lx - bL) / 3);
            branches.push({ i, pts: [{ x: bL, y: ly - jog }, { x: bL + jog, y: ly }, { x: lx, y: ly }] });
            vias.push({ x: bL, y: ly - jog }, { x: lx, y: ly });
            // A short stub off the right bus gives the other gutter some wiring too.
            branches.push({ i, pts: [{ x: bR, y: ly + 30 }, { x: bR - Math.min(22, (W - bR) + 14), y: ly + 52 }] });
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
    // How much of the light path is lit when the reader is at this depth.
    function lengthAtDepth(y) {
        for (let i = 1; i < beam.length; i++) {
            const a = beam[i - 1], b = beam[i];
            if (y < Math.min(a.y, b.y)) return cum[i - 1];
            if (y <= Math.max(a.y, b.y) && a.y !== b.y) return cum[i - 1] + (cum[i] - cum[i - 1]) * (y - a.y) / (b.y - a.y);
        }
        return beamLen;
    }

    /* ---------- Drawing ---------- */
    let last = 0, lastScroll = scrollY, speed = 0;
    function draw(now) {
        const dt = Math.min(64, now - (last || now)) / 1000;
        last = now;
        const sy = scrollY;
        speed = speed * .9 + Math.abs(sy - lastScroll) * .1;
        lastScroll = sy;

        // Light only ever moves forward, so a block stays printed once it is exposed.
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

        // Copper
        ctx.strokeStyle = C.copper; ctx.lineWidth = 1; ctx.globalAlpha = .9;
        buses.forEach(b => stroke(b.pts));
        branches.forEach(b => {
            ctx.strokeStyle = b.i === hovered ? C.gold : C.copper;
            ctx.lineWidth = b.i === hovered ? 2 : 1;
            stroke(b.pts);
        });
        ctx.lineWidth = 1; ctx.strokeStyle = C.gold; ctx.fillStyle = C.ground;
        vias.forEach(v => { if (v.y > sy - 10 && v.y < sy + H + 10) { ctx.beginPath(); ctx.arc(v.x, v.y, 3, 0, 7); ctx.fill(); ctx.stroke(); } });

        // The light path: faint where it will go, bright where it has been.
        if (beam.length > 1) {
            ctx.globalAlpha = .22; ctx.strokeStyle = C.stone; ctx.setLineDash([2, 7]); stroke(beam); ctx.setLineDash([]);
            ctx.globalAlpha = .16; ctx.strokeStyle = C.sky; ctx.lineWidth = 7; stroke(beam, lit);
            ctx.globalAlpha = .95; ctx.strokeStyle = C.skyHi; ctx.lineWidth = 1.25; stroke(beam, lit);
            // Photons running down the lit path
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

        // Signals on the copper: a pulse leaves on every clock tick and speeds up while you scroll.
        if (!reduce.matches) {
            for (let i = pulses.length - 1; i >= 0; i--) {
                const p = pulses[i];
                p.d += (p.v + speed * 6) * dt;
                const len = pathLen(p.pts);
                if (p.d > len) { pulses.splice(i, 1); continue; }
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
    // Every tick advances a counter; each block's eight switches show it in binary, so the switches
    // flip like real transistors in a counter, and a pulse goes out on the bus.
    let tick = 0;
    function clock() {
        tick++;
        document.querySelectorAll('.exposed .fets').forEach((row, r) => {
            const n = tick + r * 37;
            [...row.children].forEach((f, i) => f.classList.toggle('on', ((n >> (7 - i)) & 1) === 1));
        });
        if (reduce.matches || !buses.length) return;
        const sy = scrollY;
        // Pulses start just above the screen so they are always seen travelling.
        const startY = Math.max(buses[0].pts[0].y, sy - 40);
        const bus = buses[tick % 2];
        pulses.push({ pts: [{ x: bus.pts[0].x, y: startY }, { x: bus.pts[0].x, y: Math.min(bus.pts[1].y, sy + H + 60) }], d: 0, v: 160, c: tick % 3 ? C.sky : C.red });
        if (pulses.length > 40) pulses.shift();
    }

    /* ---------- Hover: light the traces into the block under the pointer ---------- */
    blocks.forEach((b, i) => {
        b.addEventListener('mouseenter', () => {
            hovered = i;
            branches.filter(br => br.i === i).forEach(br => pulses.push({ pts: br.pts, d: 0, v: 260, c: C.red }));
        });
        b.addEventListener('mouseleave', () => { if (hovered === i) hovered = -1; });
    });

    /* ---------- Run only while there is something to see ---------- */
    let raf = 0;
    function frame(now) { draw(now); raf = requestAnimationFrame(frame); }
    function start() { if (!raf && !document.hidden && !reduce.matches) raf = requestAnimationFrame(frame); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    addEventListener('scroll', () => { if (reduce.matches) draw(performance.now()); }, { passive: true });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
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
