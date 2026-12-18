/* The parts of the chip, drawn as precise hairline figures on canvas.
   One signal chain runs through them in order. Each part sits in its own box on that chain:
   the signal comes in at the box edge on the lane line and leaves at the other edge, so every part
   has an input and an output, nothing floats and no two parts overlap.
   A part draws only inside its box b = { x, y, w, h, lane, dir } (dir 1 = signal flows left to right)
   and joins the lane at both box edges itself. s = { C, t, tick, sy, a }: a is brightness (low until the
   signal reaches the part) and t only runs while the part is in focus.
   A new part is one entry in P. */
(() => {
    const TAU = Math.PI * 2;
    const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

    function pen(ctx, s) {
        const C = s.C, A = s.a == null ? 1 : s.a;
        const p = {
            ink(w = 1, c = C.cream, a = 1) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.globalAlpha = a * A; return p; },
            line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); return p; },
            poly(pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); return p; },
            rect(x, y, w, h, fill) { if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); } ctx.strokeRect(x, y, w, h); return p; },
            fill(x, y, w, h, c, a = 1) { ctx.globalAlpha = a * A; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); return p; },
            circ(x, y, r, fill, stroke = true) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke(); return p; },
            dot(x, y, c = C.khaki) { ctx.globalAlpha = A; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fillStyle = C.ground; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c; ctx.stroke(); return p; },
            glow(fn) { ctx.globalCompositeOperation = 'lighter'; fn(); ctx.globalCompositeOperation = 'source-over'; return p; }
        };
        return p;
    }
    function pins(p, b, x1, x2, c) {
        p.ink(1, c).line(b.x, b.lane, x1, b.lane).line(x2, b.lane, b.x + b.w, b.lane);
        p.dot(x1, b.lane, c).dot(x2, b.lane, c);
    }
    const inSide = b => (b.dir > 0 ? b.x : b.x + b.w);
    const outSide = b => (b.dir > 0 ? b.x + b.w : b.x);
    const P = {};

    /* ----- Light ----- */
    P.source = { label: 'Light source', light: true, w: 1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t, tick } = s, cx = b.x + b.w / 2;
        p.ink(1, C.stone).rect(cx - 6, b.y, 12, 9);
        for (let i = 0; i < 4; i++) { const y = b.y + 13 + ((t * 40 + i * 11) % Math.max(8, b.lane - b.y - 20)); p.ink(1, C.stone).circ(cx, y, 1.6, C.stone, false); }
        const R = Math.min(b.h / 2 - 4, b.w / 2 - 6), d = b.dir > 0 ? -1 : 1;
        ctx.beginPath(); ctx.arc(cx, b.lane, R, d > 0 ? -1.25 : Math.PI + .25, d > 0 ? -.25 : Math.PI + 1.25); p.ink(1.2, C.khaki); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, b.lane, R, d > 0 ? .25 : Math.PI - 1.25, d > 0 ? 1.25 : Math.PI - .25); ctx.stroke();
        p.ink(1, C.red).line(inSide(b), b.lane, cx, b.lane);
        p.ink(1.2, C.skyHi).line(cx, b.lane, outSide(b), b.lane);
        const flash = tick % 2 ? 1 : .5;
        p.glow(() => p.ink(1, C.sky, .45 * flash).circ(cx, b.lane, 9 * flash, C.sky, false));
        p.ink(1, C.cream).circ(cx, b.lane, 3, C.cream, false);
    } };
    P.mirrors = { label: 'Multilayer mirrors', light: true, w: 2.4, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, n = Math.max(2, Math.floor(b.w / 80)), top = b.y + 10, bot = b.y + b.h - 10;
        const pts = [[inSide(b), b.lane]];
        for (let i = 0; i < n; i++) { const u = (i + .5) / n; pts.push([b.dir > 0 ? b.x + u * b.w : b.x + b.w - u * b.w, i % 2 ? bot : top]); }
        pts.push([outSide(b), b.lane]);
        p.ink(4, C.sky, .16).poly(pts); p.ink(1, C.skyHi).poly(pts);
        for (let i = 1; i <= n; i++) {
            const [x, y] = pts[i], up = y < b.lane;
            ctx.save(); ctx.translate(x, y);
            for (let k = 0; k < 4; k++) p.fill(-15, (up ? -7 : 1) + k * 1.6, 30, .8, k % 2 ? C.sky : C.stone);
            p.ink(.8, C.cream).rect(-15, up ? -7 : 1, 30, 6.5);
            ctx.restore();
        }
        const seg = pts.length - 1, u = (t * .4) % 1, k = Math.floor(u * seg), f = u * seg - k;
        p.ink(1, C.cream).circ(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, 2.2, C.cream, false);
    } };
    P.wafer = { label: 'Wafer', w: 1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C } = s, cx = b.x + b.w / 2, R = Math.min(b.h / 2 - 2, b.w / 2 - 14);
        pins(p, b, cx - R, cx + R, C.khaki);
        const film = [C.khaki, C.red, C.sky, C.skyHi], ph = Math.floor(s.sy / 500);
        const g = ctx.createLinearGradient(cx - R, b.lane - R, cx + R, b.lane + R);
        for (let i = 0; i < 4; i++) g.addColorStop(i / 3, film[(ph + i) % film.length]);
        ctx.globalAlpha = .42 * s.a; ctx.beginPath(); ctx.arc(cx, b.lane, R, 0, TAU); ctx.fillStyle = g; ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(cx, b.lane, R - 1, 0, TAU); ctx.clip();
        p.ink(.6, C.ground, .8);
        for (let x = -R; x <= R; x += 11) p.line(cx + x, b.lane - R, cx + x, b.lane + R);
        for (let y = -R; y <= R; y += 11) p.line(cx - R, b.lane + y, cx + R, b.lane + y);
        ctx.restore();
        p.fill(cx + (b.dir > 0 ? 0 : -11), b.lane - 5.5, 11, 11, C.cream, .9);
        p.ink(1, C.cream).circ(cx, b.lane, R);
    } };
    P.lens = { label: 'Lens', light: true, w: .9, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, cx = b.x + b.w * (b.dir > 0 ? .35 : .65), H = Math.min(b.h / 2 - 4, 40);
        p.ink(1.2, C.cream).line(inSide(b), b.lane, cx, b.lane);
        ctx.globalAlpha = s.a; ctx.beginPath(); ctx.ellipse(cx, b.lane, 6, H, 0, 0, TAU); ctx.fillStyle = 'rgba(134,168,232,.12)'; ctx.fill(); p.ink(1, C.cream); ctx.stroke();
        const cols = [C.red, C.amber, C.khaki, C.skyHi, C.sky], ox = outSide(b);
        p.glow(() => cols.forEach((c, k) => {
            const spread = (k - 2) * (5 + Math.sin(t * 1.5) * .8);
            p.ink(1, c, .8).poly([[cx, b.lane + spread * 2.2], [cx + (ox - cx) * .55, b.lane + spread], [ox, b.lane]]);
        }));
        p.dot(ox, b.lane, C.skyHi);
    } };
    P.rings = { label: 'Ring resonators', light: true, w: 1.6, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, cols = [C.red, C.amber, C.skyHi, C.sky];
        p.ink(1.2, C.skyHi).line(b.x, b.lane, b.x + b.w, b.lane);
        const n = Math.max(2, Math.floor(b.w / 70)), R = Math.min(15, b.h / 4);
        for (let i = 0; i < n; i++) {
            const x = b.x + (i + .5) * b.w / n, c = cols[i % cols.length];
            [-1, 1].forEach(side => {
                const y = b.lane + side * (R + 3);
                p.ink(1, c).circ(x, y, R);
                const a = t * (1.6 + i * .3) * side;
                p.ink(1, C.cream).circ(x + Math.cos(a) * R, y + Math.sin(a) * R, 1.8, C.cream, false);
            });
        }
    } };
    P.fiber = { label: 'Optical I/O', light: true, w: 1.4, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, tw = 40, tx = b.dir > 0 ? b.x + 10 : b.x + b.w - 10 - tw;
        p.ink(1, C.khaki).line(inSide(b), b.lane, b.dir > 0 ? tx : tx + tw, b.lane);
        p.ink(1, C.cream).rect(tx, b.lane - 16, tw, 32, C.ground2);
        const x0 = b.dir > 0 ? tx + tw : tx, x1 = outSide(b), cols = [C.sky, C.skyHi, C.red, C.khaki];
        cols.forEach((c, f) => {
            const off = (f - 1.5) * 6, pts = [];
            for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push([x0 + (x1 - x0) * u, b.lane + off * Math.sin(Math.PI * u) * 2.2]); }
            p.ink(1, c, .85).poly(pts);
            const i = Math.floor(((t * .5 + f * .23) % 1) * 20);
            p.ink(1, C.cream).circ(pts[i][0], pts[i][1], 1.8, C.cream, false);
        });
    } };

    /* ----- Logic and memory ----- */
    P.package = { label: 'Package', w: 1.1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C } = s, cx = b.x + b.w / 2, P2 = Math.min(b.h - 8, b.w - 40) / 2, D = P2 * .45;
        pins(p, b, cx - P2, cx + P2, C.khaki);
        p.ink(1, C.cream).rect(cx - P2, b.lane - P2, P2 * 2, P2 * 2, C.ground2);
        p.ink(1, C.khaki).rect(cx - D, b.lane - D, D * 2, D * 2, C.brown);
        for (let side = 0; side < 4; side++) for (let i = 0; i < 5; i++) {
            const u = (i + .5) / 5 * 2 - 1;
            const [dx, dy, px, py] = side === 0 ? [u * D, -D, u * (P2 - 6), -(P2 - 6)] : side === 1 ? [D, u * D, P2 - 6, u * (P2 - 6)] : side === 2 ? [u * D, D, u * (P2 - 6), P2 - 6] : [-D, u * D, -(P2 - 6), u * (P2 - 6)];
            p.ink(.8, C.khaki).line(cx + dx, b.lane + dy, cx + px, b.lane + py);
            p.fill(cx + px - 2, b.lane + py - 2, 4, 4, C.khaki);
        }
    } };
    P.xtal = { label: 'Clock', w: .7, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, tick } = s, cw = 24, cx = b.dir > 0 ? b.x + 12 : b.x + b.w - 12 - cw;
        p.ink(1, C.khaki).line(inSide(b), b.lane, b.dir > 0 ? cx : cx + cw, b.lane);
        p.ink(1, C.cream).rect(cx, b.lane - 9, cw, 18);
        const x0 = b.dir > 0 ? cx + cw : cx, x1 = outSide(b), pts = [], per = 14, ph = (tick % 2) * per / 2;
        for (let k = 0; k <= Math.abs(x1 - x0); k++) pts.push([x0 + Math.sign(x1 - x0) * k, b.lane + (((k + ph) % per) < per / 2 ? -5 : 5)]);
        pts.push([x1, b.lane]);
        p.ink(1, C.skyHi).poly(pts);
    } };
    P.cores = { label: 'Cores and cache', w: 2.6, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t, tick } = s, n = Math.max(2, Math.min(8, Math.floor(b.w / 70))), cw = b.w / n, ch = b.lane - b.y - 12;
        p.ink(1.2, C.khaki).line(b.x, b.lane, b.x + b.w, b.lane);
        for (let i = 0; i < n; i++) {
            const x = b.x + i * cw + 5, w = cw - 10, lit = (tick + i) % 4;
            p.ink(1, C.cream).rect(x, b.y, w, ch);
            for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) p.fill(x + 4 + c * (w - 8) / 6, b.y + 5 + r * ((ch - 10) / 4), (w - 8) / 6 - 2, (ch - 10) / 4 - 2, r === lit ? C.sky : C.brown, .9);
            p.ink(1, C.khaki).line(x + w / 2, b.y + ch, x + w / 2, b.lane).dot(x + w / 2, b.lane);
            const cy = b.lane + 12;
            p.ink(1, C.khaki).line(x + w / 2, b.lane, x + w / 2, cy);
            for (let k = 0; k < (b.y + b.h - cy) / 4; k++) p.fill(x, cy + k * 4, w, 1.2, C.earth, .9);
        }
        for (let k = 0; k < 4; k++) { const u = ((t * .25 + k / 4) % 1); p.fill((b.dir > 0 ? b.x + u * b.w : b.x + b.w - u * b.w) - 4, b.lane - 1.5, 8, 3, k % 2 ? C.red : C.skyHi); }
    } };
    P.sram = { label: 'SRAM', w: 1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, tick } = s, g = 16, cols = Math.floor((b.w - 8) / g), rows = Math.floor((b.h - 8) / g);
        p.ink(1, C.khaki).line(b.x, b.lane, b.x + b.w, b.lane);
        const ox = b.x + (b.w - cols * g) / 2, oy = b.y + (b.h - rows * g) / 2;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const x = ox + i * g + 3, y = oy + j * g + 3, on = (i * 7 + j * 3 + tick) % 5 === 0;
            if (Math.abs(y + 5 - b.lane) < 7) continue;
            p.ink(.8, on ? C.skyHi : C.earth).line(x, y, x + 10, y + 10).line(x + 10, y, x, y + 10);
        }
    } };
    P.hbm = { label: 'Stacked memory', w: 1.1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, w = Math.min(b.w - 30, 150), x = b.x + (b.w - w) / 2;
        p.ink(1.4, C.khaki).line(b.x, b.lane, b.x + b.w, b.lane);
        const layers = Math.max(3, Math.floor((b.lane - b.y - 8) / 10)), top = b.lane - 12 - (layers - 1) * 10;
        for (let l = 0; l < layers; l++) p.ink(1, C.cream).rect(x, b.lane - 12 - l * 10, w, 7, l === 0 ? C.earth : C.ground2);
        for (let v = 0; v < 5; v++) {
            const vx = x + 12 + v * (w - 24) / 4;
            p.ink(1, C.khaki, .8).line(vx, top, vx, b.lane).dot(vx, b.lane);
            p.fill(vx - 1.2, b.lane - ((t * 50 + v * 17) % (b.lane - top)), 2.4, 6, v % 2 ? C.skyHi : C.red);
        }
    } };
    P.gpu = { label: 'GPU', w: 2, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, sm = 34, cols = Math.max(2, Math.floor(b.w / sm)), ox = b.x + (b.w - cols * sm) / 2;
        p.ink(1.2, C.khaki).line(b.x, b.lane, b.x + b.w, b.lane);
        [[b.y, b.lane - 8], [b.lane + 8, b.y + b.h]].forEach(([y0, y1], half) => {
            const rows = Math.max(1, Math.floor((y1 - y0) / sm));
            for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
                const x = ox + i * sm, y = half ? y0 + j * sm : y1 - (j + 1) * sm, wave = (Math.sin(t * 2 - i * .5 - j) + 1) / 2;
                p.ink(1, C.earth).rect(x + 2, y + 2, sm - 6, sm - 6);
                for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) p.fill(x + 5 + c * 8, y + 5 + a * 8, 6, 6, wave > .65 ? C.sky : C.brown, .5 + wave * .5);
            }
        });
        for (let i = 0; i < cols; i++) p.dot(ox + i * sm + sm / 2 - 2, b.lane);
    } };
    P.tpu = { label: 'Systolic array', w: 1.8, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, cell = 14;
        const fx = b.dir > 0 ? b.x + 8 : b.x + b.w - 8, ox2 = b.dir > 0 ? b.x + b.w - 8 : b.x + 8;
        const ax = Math.min(fx, ox2) + 10, m = Math.floor((b.w - 36) / cell), n = Math.floor((b.h - 4) / cell), ay = b.y + (b.h - n * cell) / 2;
        p.ink(1, C.khaki).line(inSide(b), b.lane, fx, b.lane).line(fx, ay + 6, fx, ay + (n - 1) * cell + 6)
            .line(ox2, ay + 6, ox2, ay + (n - 1) * cell + 6).line(ox2, b.lane, outSide(b), b.lane);
        p.dot(fx, b.lane).dot(ox2, b.lane);
        const front = (t * 12) % (n + m);
        for (let j = 0; j < n; j++) {
            p.ink(.5, C.khaki, .6).line(fx, ay + j * cell + 6, ox2, ay + j * cell + 6);
            for (let i = 0; i < m; i++) {
                const x = ax + i * cell, y = ay + j * cell, d = Math.abs((b.dir > 0 ? i : m - 1 - i) + j - front);
                p.fill(x, y, cell - 3, cell - 3, C.ground2); p.ink(.5, C.earth).rect(x, y, cell - 3, cell - 3);
                if (d < 1.5) p.fill(x + 2, y + 2, cell - 7, cell - 7, C.skyHi, 1 - d / 1.5);
            }
        }
    } };
    P.scheduler = { label: 'Job scheduler', w: 2.2, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, human = Math.floor(t / 4) % 3 === 2;
        const X = u => (b.dir > 0 ? b.x + u * b.w : b.x + b.w - u * b.w);
        const split = X(.5), dx = X(.7), join = X(.9);
        p.ink(1, C.khaki).line(X(0), b.lane, split, b.lane);
        for (let k = 0; k < 5; k++) { const u = ((t * .12 + k / 5) % 1) * .4; p.ink(1, C.cream).rect(X(.03 + u) - 5, b.lane - 5, 10, 10, k % 3 ? C.sky : C.red); }
        const lanes = [b.lane - b.h * .32, b.lane, b.lane + b.h * .32], names = ['GPU', 'CPU', 'RAM'];
        p.ink(1, C.khaki).line(split, lanes[0], split, lanes[2]).dot(split, b.lane);
        lanes.forEach((y, i) => {
            p.ink(1, C.khaki).line(split, y, dx - 22 * b.dir, y).line(dx + 22 * b.dir, y, join, y);
            p.ink(1, C.cream).rect(dx - 22, y - 12, 44, 24);
            for (let a = 0; a < 2; a++) for (let c = 0; c < 4; c++) p.fill(dx - 18 + c * 9, y - 8 + a * 8, 7, 6, human ? C.brown : ((a + c + Math.floor(t * 3)) % 3 ? C.sky : C.skyHi), human ? .5 : .9);
            ctx.globalAlpha = s.a; ctx.fillStyle = C.stone; ctx.font = '500 9px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(names[i], dx, y - 16 < b.y ? y + 22 : y - 16);
        });
        p.ink(1, C.khaki).line(join, lanes[0], join, lanes[2]).dot(join, b.lane).line(join, b.lane, outSide(b), b.lane);
    } };
    P.io = { label: 'I/O', w: 1, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, tick } = s, n = Math.floor((b.w - 10) / 9), ox = b.x + (b.w - n * 9) / 2;
        p.ink(1, C.khaki).line(b.x, b.lane, b.x + b.w, b.lane);
        for (let k = 0; k < n; k++) {
            const x = ox + k * 9, live = (k + tick) % 6 === 0;
            p.ink(.8, C.khaki).line(x + 3, b.lane, x + 3, b.lane + 8);
            p.ink(.8, C.cream).rect(x, b.lane + 8, 6, Math.min(24, b.y + b.h - b.lane - 10), live ? C.skyHi : null);
        }
    } };
    P.actuator = { label: 'Motor and encoder', w: 2.4, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, L = b.lane, R = Math.min(b.h / 2 - 4, 34), a = t * 1.4;
        const X = u => (b.dir > 0 ? b.x + u * b.w : b.x + b.w - u * b.w);
        const dx = X(.06), mx = X(.24), g1 = X(.44), g2 = X(.56), ex = X(.72);
        p.ink(1, C.khaki).line(inSide(b), L, dx - 9 * b.dir, L);
        p.ink(1, C.cream).rect(dx - 9, L - 9, 18, 18);
        p.ink(1, C.khaki).line(dx + 9 * b.dir, L, mx - R * b.dir, L).dot(mx - R * b.dir, L);
        p.ink(1, C.cream).circ(mx, L, R);
        for (let k = 0; k < 12; k++) { const q = k / 12 * TAU; p.ink(.8, C.stone).line(mx + Math.cos(q) * R * .72, L + Math.sin(q) * R * .72, mx + Math.cos(q) * R * .95, L + Math.sin(q) * R * .95); }
        ctx.save(); ctx.translate(mx, L); ctx.rotate(a); p.ink(1, C.khaki).rect(-R * .45, -4, R * .9, 8); ctx.restore();
        p.ink(1.6, C.stone).line(mx + R * b.dir, L, ex - 20 * b.dir, L);
        const gear = (x, r, teeth, rot) => { ctx.save(); ctx.translate(x, L); ctx.rotate(rot); ctx.beginPath(); for (let k = 0; k < teeth * 2; k++) { const q = k / (teeth * 2) * TAU, rr = k % 2 ? r : r + 3; ctx.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); } ctx.closePath(); ctx.fillStyle = C.ground; ctx.globalAlpha = s.a; ctx.fill(); p.ink(1, C.cream); ctx.stroke(); ctx.restore(); };
        gear(g1, Math.min(18, R * .6), 12, -a); gear(g2, Math.min(12, R * .4), 8, a * 1.5);
        const er = Math.min(20, R * .65);
        p.ink(1, C.cream).circ(ex, L, er, C.ground);
        ctx.save(); ctx.translate(ex, L); ctx.rotate(a * 2); for (let k = 0; k < 14; k++) { ctx.rotate(TAU / 14); p.fill(er - 6, -1, 4, 2, C.khaki); } ctx.restore();
        const x0 = ex + er * b.dir, x1 = outSide(b), pts = [];
        for (let k = 0; k <= Math.abs(x1 - x0) - 4; k++) pts.push([x0 + b.dir * k, L + ((Math.floor((k + t * 40) / 7) % 2) ? -5 : 5)]);
        pts.push([x1, L]);
        p.ink(1, C.skyHi).poly(pts);
    } };
    P.cmos = { label: 'Image sensor', w: 1.8, draw(ctx, b, s) {
        const p = pen(ctx, s), { C, t } = s, px = 8, adcW = 14;
        const ax = b.dir > 0 ? b.x + 10 : b.x + adcW + 6, cols = Math.floor((b.w - adcW - 16) / px), rows = Math.floor((b.h - 4) / px);
        const ay = b.y + (b.h - rows * px) / 2, bayer = [[C.red, C.khaki], [C.khaki, C.sky]], scan = Math.floor((t * 8) % rows);
        p.ink(1, C.skyHi).line(inSide(b), b.lane, b.dir > 0 ? ax : ax + cols * px, b.lane);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) p.fill(ax + i * px, ay + j * px, px - 1, px - 1, bayer[j % 2][i % 2], j === scan ? 1 : .3);
        const adx = b.dir > 0 ? ax + cols * px + 4 : b.x + 2;
        p.ink(1, C.cream).rect(adx, ay, adcW - 4, rows * px);
        p.fill(adx + 1, ay + scan * px, adcW - 6, px, C.skyHi);
        const ox = adx + (b.dir > 0 ? adcW - 4 : 0);
        p.ink(1, C.khaki).line(ox, b.lane, outSide(b), b.lane).dot(ox, b.lane);
    } };

    window.Hardware = { P, seeded, pen };
})();
