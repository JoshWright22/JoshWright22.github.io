/* The hardware library: every part of the board, drawn in ink on the page's canvas.
   Each drawer gets (ctx, r, s): r is its rectangle in page coordinates, s is the shared state
   { t: seconds, tick: clock count, sy: scroll, C: colors, rnd: seeded random, label }.
   A new kind of hardware is one more function here and its name in data/projects.json "hardware". */
(() => {
    const TAU = Math.PI * 2;
    const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

    function P(ctx, C) {
        // Small pen helpers so each drawer reads like a drawing.
        const p = {
            ink(w = 1, c = C.cream, a = 1) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.globalAlpha = a; return p; },
            line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); return p; },
            poly(pts, close) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (close) ctx.closePath(); ctx.stroke(); return p; },
            rect(x, y, w, h, fill) { if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); } ctx.strokeRect(x, y, w, h); return p; },
            fill(x, y, w, h, c, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); return p; },
            circ(x, y, r, fill, stroke = true) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke(); return p; },
            text(str, x, y, c = C.stone, align = 'left') { ctx.globalAlpha = 1; ctx.fillStyle = c; ctx.font = '600 9px "JetBrains Mono", monospace'; ctx.textAlign = align; ctx.fillText(str, x, y); return p; },
            // A Shirow-style annotation: leader line from a point to a label
            note(x, y, lx, ly, str) {
                p.ink(1, C.stone, .9).poly([[x, y], [lx, y + (ly - y) * .0], [lx, ly]]);
                ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fillStyle = C.cream; ctx.fill();
                return p.text(str, lx + 4, ly + (ly < y ? -3 : 10));
            }
        };
        return p;
    }

    const HW = {};

    /* EUV optics and the wafer: tin droplets, the plasma flash, the collector, Mo/Si mirrors, a wafer with thin-film color */
    HW.euv = (ctx, r, s) => {
        const { C, t, tick } = s, p = P(ctx, C);
        const cy = r.y + r.h * .55, x0 = r.x + 30;
        // droplet stream and the plasma at the focus, flashing on the clock
        for (let i = 0; i < 9; i++) p.ink(1, C.stone).circ(x0 + 10, r.y + 18 + ((t * 60 + i * 16) % (r.h * .5)), 2, C.stone, false);
        const flash = (tick % 2) ? 1 : .35;
        ctx.globalCompositeOperation = 'lighter';
        p.ink(1, C.skyHi, flash * .5).circ(x0 + 10, cy, 14 * flash, C.sky);
        ctx.globalCompositeOperation = 'source-over';
        p.ink(1.5, C.cream).circ(x0 + 10, cy, 4, C.cream);
        // collector: a cupped mirror
        ctx.beginPath(); ctx.ellipse(x0 + 10, cy, 34, 52, 0, -1.1, 1.1); p.ink(2, C.khaki).ctx = ctx; ctx.stroke();
        // multilayer mirrors along a zigzag; the beam follows them
        const n = Math.max(4, Math.floor((r.w - 260) / 130));
        const pts = [[x0 + 10, cy]];
        for (let i = 0; i < n; i++) {
            const mx = x0 + 110 + i * ((r.w - 300) / n), my = i % 2 ? r.y + r.h - 26 : r.y + 26;
            pts.push([mx, my]);
            ctx.save(); ctx.translate(mx, my); ctx.rotate(i % 2 ? -.35 : .35);
            for (let k = 0; k < 6; k++) p.fill(-22, (i % 2 ? 2 : -10) + k * 1.6, 44, .9, k % 2 ? C.sky : C.stone, .9);
            p.ink(1, C.cream).rect(-22, i % 2 ? 2 : -10, 44, 10);
            ctx.restore();
        }
        const wx = r.x + r.w - 90, wy = cy;
        pts.push([wx, wy]);
        p.ink(3, C.sky, .25).poly(pts); p.ink(1, C.skyHi, .9).poly(pts);
        // light packets riding the path
        const seg = pts.length - 1, u = (t * .35) % 1, k = Math.floor(u * seg), f = u * seg - k;
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
        p.ink(1, C.cream).circ(ax + (bx - ax) * f, ay + (by - ay) * f, 2.5, C.cream, false);
        // the wafer: thin-film color that shifts as you scroll, dies drawn on it
        const film = [C.khaki, C.red, C.sky, C.skyHi, C.khaki];
        const ph = (s.sy / 900) % (film.length - 1);
        const g = ctx.createLinearGradient(wx - 60, wy - 60, wx + 60, wy + 60);
        for (let i = 0; i < 4; i++) g.addColorStop(i / 3, film[Math.floor(ph + i) % film.length]);
        ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(wx, wy, 56, 0, TAU); ctx.fillStyle = g; ctx.fill();
        p.ink(1.2, C.cream).circ(wx, wy, 56);
        ctx.save(); ctx.beginPath(); ctx.arc(wx, wy, 55, 0, TAU); ctx.clip();
        p.ink(.6, C.ground, .7);
        for (let gx = -60; gx <= 60; gx += 14) p.line(wx + gx, wy - 60, wx + gx, wy + 60);
        for (let gy = -60; gy <= 60; gy += 14) p.line(wx - 60, wy + gy, wx + 60, wy + gy);
        ctx.restore();
        p.note(x0 + 10, cy, x0 + 60, r.y + r.h - 6, 'SN PLASMA 13.5 NM');
        p.note(wx - 40, wy - 38, wx - 120, r.y + 10, 'WAFER');
    };

    /* CPU die: cores with ALU grids and cache, a ring bus with packets and a crystal for the clock */
    HW.cpu = (ctx, r, s) => {
        const { C, t, tick } = s, p = P(ctx, C);
        const cores = Math.max(2, Math.min(8, Math.floor(r.w / 150)));
        const cw = (r.w - 120) / cores, top = r.y + 20, h = r.h - 50;
        p.ink(1, C.cream).rect(r.x + 10, r.y + 10, r.w - 20, r.h - 20);
        for (let i = 0; i < cores; i++) {
            const x = r.x + 20 + i * cw;
            p.ink(1, C.khaki).rect(x, top, cw - 10, h * .62, C.ground2);
            // ALU: a grid of small cells, one row lit per clock
            const lit = (tick + i) % 6;
            for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) {
                p.fill(x + 6 + b * ((cw - 22) / 8), top + 6 + a * 7, (cw - 22) / 8 - 2, 5, a === lit ? C.sky : C.brown, a === lit ? .95 : .7);
            }
            p.text(`CORE ${i}`, x + 4, top + h * .62 - 4, C.stone);
            // cache stripes
            for (let k = 0; k < 7; k++) p.fill(x, top + h * .66 + k * 3.4, cw - 10, 1.4, C.earth, .9);
        }
        // ring bus with packets
        const ry = r.y + r.h - 18;
        p.ink(1, C.khaki).line(r.x + 20, ry, r.x + r.w - 90, ry);
        for (let k = 0; k < 6; k++) { const px = r.x + 20 + ((t * 90 + k * 140) % (r.w - 110)); p.fill(px, ry - 2, 8, 4, k % 2 ? C.red : C.skyHi); }
        // crystal oscillator and its waveform
        const xx = r.x + r.w - 76;
        p.ink(1, C.cream).rect(xx, r.y + 24, 50, 18, C.stone);
        const wave = []; for (let k = 0; k <= 50; k++) wave.push([xx + k, r.y + 58 + (((k + tick * 10) % 20) < 10 ? -6 : 6)]);
        p.ink(1, C.skyHi).poly(wave);
        p.note(xx + 25, r.y + 33, xx + 10, r.y + r.h - 30, 'XTAL');
    };

    /* CMOS image sensor: a Bayer pixel array with microlenses and a rolling-shutter readout */
    HW.cmos = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const px = 9, cols = Math.floor((r.w - 40) / px), rows = Math.floor((r.h - 40) / px);
        const ox = r.x + 20, oy = r.y + 14;
        const bayer = [[C.red, C.khaki], [C.khaki, C.sky]];
        const scan = Math.floor((t * 9) % rows);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const c = bayer[j % 2][i % 2], on = j === scan;
            p.fill(ox + i * px, oy + j * px, px - 1, px - 1, c, on ? 1 : .32);
        }
        // microlenses over a corner, in line
        p.ink(.6, C.cream, .5);
        for (let j = 0; j < Math.min(rows, 6); j++) for (let i = 0; i < Math.min(cols, 14); i++) p.circ(ox + i * px + 4, oy + j * px + 4, 3.4);
        // column ADCs along the bottom
        for (let i = 0; i < cols; i += 2) p.fill(ox + i * px, oy + rows * px + 4, px * 2 - 2, 6, C.earth, .9);
        p.fill(ox, oy + scan * px + px / 2 - .5, cols * px, 1, C.cream, .9);
        p.note(ox + cols * px - 30, oy + scan * px + 4, ox + cols * px - 110, r.y + r.h - 4, 'ROLLING READOUT');
    };

    /* GPU: streaming multiprocessors, warps lighting in waves */
    HW.gpu = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const sm = 46, cols = Math.max(2, Math.floor((r.w - 30) / sm)), rows = Math.max(1, Math.floor((r.h - 30) / sm));
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const x = r.x + 16 + i * sm, y = r.y + 12 + j * sm;
            p.ink(1, C.earth).rect(x, y, sm - 6, sm - 6);
            const wave = (Math.sin(t * 2.2 - i * .5 - j * .8) + 1) / 2;
            for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) p.fill(x + 4 + b * 9, y + 4 + a * 9, 7, 7, wave > .7 ? C.sky : C.brown, .45 + wave * .5);
        }
        p.note(r.x + 16 + sm / 2, r.y + 12 + sm / 2, r.x + 16 + sm * 1.6, r.y + r.h - 2, 'SM / TENSOR CORES');
    };

    /* TPU systolic array: weights from the top, activations from the left, a diagonal wavefront */
    HW.tpu = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const cell = 16, n = Math.floor((r.h - 30) / cell), m = Math.floor((r.w - 60) / cell);
        const ox = r.x + 40, oy = r.y + 18, front = (t * 14) % (n + m);
        for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
            const d = Math.abs(i + j - front);
            p.ink(.6, C.earth).rect(ox + i * cell, oy + j * cell, cell - 3, cell - 3);
            if (d < 1.5) p.fill(ox + i * cell + 2, oy + j * cell + 2, cell - 7, cell - 7, C.skyHi, 1 - d / 1.5);
        }
        for (let j = 0; j < n; j++) p.ink(1, C.khaki).line(ox - 26, oy + j * cell + 6, ox - 6, oy + j * cell + 6);
        p.text('ACT', ox - 34, oy - 4, C.khaki).text('WEIGHTS', ox + 4, oy - 4, C.khaki);
        p.note(ox + 3 * cell, oy + 3 * cell, ox + 8 * cell, r.y + r.h - 2, 'SYSTOLIC MAC ARRAY');
    };

    /* HBM: a stack of DRAM dies on a base die, joined by through-silicon vias carrying data */
    HW.hbm = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const stacks = Math.max(1, Math.floor(r.w / 220));
        for (let k = 0; k < stacks; k++) {
            const x = r.x + 30 + k * (r.w / stacks), w = Math.min(150, r.w / stacks - 50), base = r.y + r.h - 24;
            for (let l = 0; l < 8; l++) { const y = base - 14 - l * 13; p.ink(1, C.cream).rect(x + l * 2, y, w, 9, l === 0 ? C.earth : C.ground2); }
            p.ink(1, C.khaki).rect(x - 20, base, w + 50, 8, C.brown);
            for (let v = 0; v < 6; v++) {
                const vx = x + 14 + v * (w - 24) / 5;
                p.ink(1, C.khaki, .8).line(vx, base, vx, base - 110);
                const py = base - ((t * 70 + v * 23) % 110);
                p.fill(vx - 1.5, py, 3, 7, v % 2 ? C.skyHi : C.red);
            }
            if (k === 0) p.note(x + 14, base - 60, x + w + 30, r.y + 10, 'TSV');
        }
    };

    /* DRAM and SRAM: a cell array with wordlines and bitlines; a refresh sweeps the rows as the charge leaks */
    HW.dram = (ctx, r, s) => {
        const { C, t, tick } = s, p = P(ctx, C);
        const cell = 12, cols = Math.floor((r.w - 60) / cell), rows = Math.floor((r.h - 30) / cell);
        const ox = r.x + 40, oy = r.y + 14, refresh = Math.floor((t * 6) % rows), rnd = seeded(7);
        for (let j = 0; j < rows; j++) {
            p.ink(.6, C.earth, .9).line(ox - 20, oy + j * cell + 6, ox + cols * cell, oy + j * cell + 6);
            const age = ((refresh - j + rows) % rows) / rows; // charge leaks until the refresh comes back round
            for (let i = 0; i < cols; i++) {
                const bit = rnd() > .45;
                if (bit) p.fill(ox + i * cell + 3, oy + j * cell + 3, 6, 6, C.sky, 1 - age * .8);
                else p.ink(.6, C.earth).rect(ox + i * cell + 3, oy + j * cell + 3, 6, 6);
            }
        }
        for (let i = 0; i < cols; i += 4) p.ink(.6, C.earth, .6).line(ox + i * cell, oy - 6, ox + i * cell, oy + rows * cell);
        p.fill(ox - 20, oy + refresh * cell + 5, cols * cell + 20, 2, C.red);
        p.note(ox - 20, oy + refresh * cell + 6, ox - 30, r.y + r.h - 2, 'REFRESH');
        // a strip of 6T SRAM cells on the right: crossed inverters
        const sx = ox + cols * cell + 6;
        for (let j = 0; j < rows; j += 2) { p.ink(.8, (tick + j) % 4 ? C.khaki : C.skyHi).line(sx, oy + j * cell, sx + 10, oy + j * cell + 10).line(sx + 10, oy + j * cell, sx, oy + j * cell + 10); }
    };

    /* FPGA fabric: logic blocks and switch boxes; routes light up across the fabric and fade */
    HW.fpga = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const g = 34, cols = Math.floor((r.w - 30) / g), rows = Math.floor((r.h - 20) / g);
        const ox = r.x + 16, oy = r.y + 10;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            p.ink(1, C.earth).rect(ox + i * g + 6, oy + j * g + 6, g - 16, g - 16, C.ground2);
            p.ink(.6, C.brown).rect(ox + i * g, oy + j * g, 4, 4);
        }
        // a route found each second, from a seeded random start, drawn on the grid lines
        const k = Math.floor(t / 1.6), f = (t / 1.6) % 1, rnd = seeded(k * 31 + 5);
        let x = Math.floor(rnd() * cols), y = Math.floor(rnd() * rows);
        const pts = [[ox + x * g + 2, oy + y * g + 2]];
        for (let step = 0; step < 7; step++) {
            if (rnd() > .5) x = Math.max(0, Math.min(cols - 1, x + (rnd() > .5 ? 1 : -1) * (1 + Math.floor(rnd() * 3))));
            else y = Math.max(0, Math.min(rows - 1, y + (rnd() > .5 ? 1 : -1)));
            pts.push([ox + x * g + 2, oy + y * g + 2]);
        }
        p.ink(2.5, C.red, 1 - f).poly(pts);
        p.note(ox + g * 1.5, oy + g * .5, ox + g * 3, r.y + r.h - 2, 'CLB / SWITCH BOX');
    };

    /* Silicon photonics: waveguides, ring resonators with light circulating, an MZI and a grating coupler */
    HW.photonics = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const lanes = [C.red, C.khaki, C.skyHi, C.sky], cy = r.y + r.h / 2;
        lanes.forEach((c, i) => {
            const y = cy - 30 + i * 20;
            p.ink(1.4, c, .85).line(r.x + 20, y, r.x + r.w - 20, y);
            for (let k = 0; k < 4; k++) {
                const x = r.x + 80 + k * (r.w - 160) / 3 + i * 18, R = 8;
                p.ink(1, c, .9).circ(x, y - R - 3, R);
                const a = t * (2 + i * .4) + k;
                p.ink(1, C.cream).circ(x + Math.cos(a) * R, y - R - 3 + Math.sin(a) * R, 1.8, C.cream, false);
            }
            const px = r.x + 20 + ((t * 120 + i * 80) % (r.w - 40));
            p.fill(px, y - 1.5, 14, 3, C.cream);
        });
        // grating coupler fan at the right end
        for (let k = 0; k < 7; k++) p.ink(1, C.stone).line(r.x + r.w - 30 + k * 3, cy - 40, r.x + r.w - 30 + k * 3, cy + 40);
        p.note(r.x + 80, cy - 41, r.x + 40, r.y + 8, 'RING RESONATOR');
    };

    /* Superconducting qubits: crosses coupled by meandering resonators, microwave pulses running along them */
    HW.quantum = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const n = Math.max(3, Math.floor(r.w / 140)), cy = r.y + r.h * .45;
        for (let i = 0; i < n; i++) {
            const x = r.x + 60 + i * (r.w - 120) / (n - 1);
            const glow = (Math.sin(t * 1.6 + i * 1.3) + 1) / 2;
            p.ink(6, C.sky, .25 + glow * .5).line(x - 16, cy, x + 16, cy).line(x, cy - 16, x, cy + 16);
            p.ink(1.2, C.cream).line(x - 16, cy, x + 16, cy).line(x, cy - 16, x, cy + 16);
            // readout resonator: a meander down to the feedline
            const pts = [[x, cy + 16]];
            for (let k = 0; k < 6; k++) pts.push([x + (k % 2 ? 10 : -10), cy + 22 + k * 6]);
            pts.push([x, r.y + r.h - 16]);
            p.ink(1, C.khaki).poly(pts);
            if (i < n - 1) { const nx = r.x + 60 + (i + 1) * (r.w - 120) / (n - 1); p.ink(1, C.khaki, .8).poly([[x + 16, cy], [x + 30, cy - 12], [nx - 30, cy - 12], [nx - 16, cy]]); }
        }
        p.ink(1.2, C.cream).line(r.x + 20, r.y + r.h - 16, r.x + r.w - 20, r.y + r.h - 16);
        const mx = r.x + 20 + ((t * 160) % (r.w - 40)); p.fill(mx, r.y + r.h - 18, 10, 4, C.red);
        p.note(r.x + 60, cy - 16, r.x + 90, r.y + 8, 'TRANSMON');
    };

    /* PCB power stage: VRM inductors and MOSFETs, capacitors, heatsink fins and spinning fans */
    HW.pcb = (ctx, r, s) => {
        const { C, t, tick } = s, p = P(ctx, C);
        const cy = r.y + r.h / 2, rnd = seeded(11);
        let x = r.x + 20;
        while (x < r.x + r.w - 120) {
            const kind = Math.floor(rnd() * 4);
            if (kind === 0) { // inductor
                p.ink(1, C.cream).rect(x, cy - 16, 30, 30, C.ground2); ctx.beginPath(); ctx.arc(x + 15, cy - 1, 8, 0, TAU); ctx.stroke(); x += 42;
            } else if (kind === 1) { // electrolytic capacitor, top view
                p.ink(1, C.cream).circ(x + 14, cy, 14, C.ground2); p.ink(1, C.stone).line(x + 4, cy - 4, x + 24, cy - 4).line(x + 14, cy - 14, x + 14, cy + 14); x += 36;
            } else if (kind === 2) { // MOSFET switch, on with the clock
                const on = (tick + Math.floor(x)) % 2;
                p.ink(1, C.cream).rect(x, cy - 10, 22, 20, C.ground2);
                p.ink(1.5, on ? C.skyHi : C.earth).line(x + 4, cy + 4, x + 18, on ? cy + 4 : cy - 4); x += 32;
            } else { // SMD resistors and capacitors in a row
                for (let k = 0; k < 4; k++) { p.ink(.8, C.cream).rect(x + k * 9, cy - 4 + (k % 2) * 10, 7, 4, k % 2 ? C.khaki : C.stone); } x += 44;
            }
        }
        // heatsink fins and a fan
        const fx = r.x + r.w - 100;
        for (let k = 0; k < 9; k++) p.ink(1, C.stone).line(fx - 70 + k * 6, cy - 30, fx - 70 + k * 6, cy + 30);
        p.ink(1, C.cream).circ(fx + 40, cy, 34);
        ctx.save(); ctx.translate(fx + 40, cy); ctx.rotate(t * 2.4);
        for (let b = 0; b < 7; b++) { ctx.rotate(TAU / 7); ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(18, -10, 30, -2); ctx.stroke(); }
        ctx.restore();
        p.ink(1, C.cream).circ(fx + 40, cy, 5, C.ground2);
        p.note(fx + 40, cy - 34, fx - 10, r.y + 6, 'FAN / FINS');
    };

    /* Vacuum tubes: glass envelopes with glowing filaments, the history of switching */
    HW.tube = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const n = Math.max(3, Math.floor(r.w / 90));
        for (let i = 0; i < n; i++) {
            const x = r.x + 40 + i * (r.w - 80) / n, base = r.y + r.h - 14, top = r.y + 20;
            const flick = .55 + .45 * Math.abs(Math.sin(t * 3.1 + i * 2.7) * Math.sin(t * 7.3 + i));
            ctx.globalCompositeOperation = 'lighter';
            p.ink(10, C.amber, .25 * flick).line(x, base - 40, x, base - 70);
            ctx.globalCompositeOperation = 'source-over';
            ctx.beginPath(); ctx.moveTo(x - 18, base - 8); ctx.lineTo(x - 18, top + 18); ctx.quadraticCurveTo(x - 18, top, x, top); ctx.quadraticCurveTo(x + 18, top, x + 18, top + 18); ctx.lineTo(x + 18, base - 8);
            p.ink(1, C.cream, 1); ctx.stroke();
            p.ink(1, C.stone).rect(x - 10, base - 76, 20, 40).line(x, base - 36, x, base - 74);
            p.ink(1.5, C.amber, flick).line(x - 3, base - 46, x + 3, base - 66);
            p.ink(1, C.cream).rect(x - 20, base - 8, 40, 10, C.brown);
        }
        p.note(r.x + 40, r.y + 40, r.x + 80, r.y + 10, 'TRIODE');
    };

    /* Magnetic core memory: rings threaded on X and Y wires; an access flips one core */
    HW.core = (ctx, r, s) => {
        const { C, tick } = s, p = P(ctx, C);
        const g = 16, cols = Math.floor((r.w - 40) / g), rows = Math.floor((r.h - 24) / g), rnd = seeded(23 + tick);
        const ox = r.x + 20, oy = r.y + 12, hitX = Math.floor(rnd() * cols), hitY = Math.floor(rnd() * rows);
        for (let i = 0; i <= cols; i++) p.ink(.5, C.earth, .9).line(ox + i * g, oy - 4, ox + i * g, oy + rows * g);
        for (let j = 0; j <= rows; j++) p.ink(.5, C.earth, .9).line(ox - 4, oy + j * g, ox + cols * g, oy + j * g);
        const bits = seeded(99);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            let on = bits() > .5; if (i === hitX && j === hitY) on = !on;
            ctx.save(); ctx.translate(ox + i * g + g / 2, oy + j * g + g / 2); ctx.rotate((i + j) % 2 ? .78 : -.78);
            ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, TAU); ctx.lineWidth = 1.6; ctx.globalAlpha = 1; ctx.strokeStyle = on ? C.khaki : C.brown; ctx.stroke();
            ctx.restore();
        }
        p.ink(2, C.red, .9).line(ox + hitX * g + g / 2, oy - 4, ox + hitX * g + g / 2, oy + rows * g).line(ox - 4, oy + hitY * g + g / 2, ox + cols * g, oy + hitY * g + g / 2);
        p.note(ox + hitX * g + g / 2, oy + hitY * g + g / 2, ox + hitX * g + 40, r.y + r.h - 2, 'CORE FLIP');
    };

    /* Robot actuator: a motor with stator teeth, a gear train and an optical encoder reading pulses */
    HW.actuator = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const cy = r.y + r.h / 2, n = Math.max(1, Math.floor(r.w / 380));
        for (let u = 0; u < n; u++) {
            const mx = r.x + 70 + u * (r.w / n), a = t * 1.4 + u;
            p.ink(1, C.cream).circ(mx, cy, 40, C.ground2);
            for (let k = 0; k < 12; k++) { const q = k / 12 * TAU; p.ink(1, C.stone).line(mx + Math.cos(q) * 30, cy + Math.sin(q) * 30, mx + Math.cos(q) * 39, cy + Math.sin(q) * 39); }
            ctx.save(); ctx.translate(mx, cy); ctx.rotate(a); p.ink(1.2, C.khaki).rect(-16, -6, 32, 12); ctx.restore();
            // gear pair
            const gear = (x, y, R, teeth, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (let k = 0; k < teeth * 2; k++) { const q = k / (teeth * 2) * TAU, rr = k % 2 ? R : R + 4; ctx.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); } ctx.closePath(); p.ink(1, C.cream); ctx.stroke(); ctx.restore(); };
            gear(mx + 76, cy, 22, 14, -a * 1.0); gear(mx + 118, cy - 8, 14, 9, a * 1.6);
            // encoder disk with slots and its square-wave readout
            const ex = mx + 190;
            p.ink(1, C.cream).circ(ex, cy, 26);
            ctx.save(); ctx.translate(ex, cy); ctx.rotate(a * 2);
            for (let k = 0; k < 16; k++) { ctx.rotate(TAU / 16); p.fill(18, -1.5, 6, 3, C.khaki); }
            ctx.restore();
            const wave = []; for (let k = 0; k <= 80; k++) wave.push([ex + 40 + k, cy + ((Math.floor((k + t * 60) / 8) % 2) ? -10 : 10)]);
            p.ink(1, C.skyHi).poly(wave);
            if (u === 0) p.note(ex, cy - 26, ex + 30, r.y + 8, 'ENCODER');
        }
    };

    /* Scheduler (FIREFIGHTER): jobs queue, then run on GPU and CPU dies; when the person is using the PC they pause */
    HW.scheduler = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const cy = r.y + r.h / 2, human = Math.floor(t / 4) % 3 === 2;
        const dies = [['GPU', r.x + r.w * .55], ['CPU', r.x + r.w * .72], ['RAM', r.x + r.w * .88]];
        p.ink(1, C.khaki).line(r.x + 20, cy, r.x + r.w * .45, cy);
        for (let k = 0; k < 7; k++) { const x = r.x + 30 + ((t * 40 + k * 46) % (r.w * .42)); p.ink(1, C.cream).rect(x, cy - 7, 14, 14, k % 3 ? C.sky : C.red); }
        p.text('QUEUE', r.x + 30, cy - 14, C.khaki);
        dies.forEach(([name, x], i) => {
            p.ink(1, C.cream).rect(x - 34, cy - 30, 68, 60, C.ground2);
            for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) p.fill(x - 26 + b * 14, cy - 22 + a * 12, 10, 8, human ? C.brown : ((a + b + Math.floor(t * 3)) % 3 ? C.sky : C.skyHi), human ? .6 : .9);
            p.text(name, x - 34, cy + 44, C.stone);
            p.ink(1, C.khaki, .7).line(r.x + r.w * .45, cy, x - 34, cy - 20 + i * 20);
        });
        const lx = r.x + r.w * .47;
        p.ink(1, C.cream).circ(lx, cy - 40, 6, human ? C.amber : C.ground2);
        p.text(human ? 'PERSON ACTIVE, JOBS PAUSED' : 'JOBS RUNNING', lx + 12, cy - 36, human ? C.amber : C.stone);
    };

    /* I/O: an edge connector with gold fingers, an optical transceiver and fibers carrying light off the board */
    HW.io = (ctx, r, s) => {
        const { C, t } = s, p = P(ctx, C);
        const cy = r.y + r.h / 2;
        const fingers = Math.floor((r.w * .4) / 10);
        for (let k = 0; k < fingers; k++) p.ink(.8, C.cream).rect(r.x + 20 + k * 10, r.y + r.h - 28, 7, 20, C.khaki);
        p.text('EDGE CONNECTOR', r.x + 20, r.y + r.h - 32, C.stone);
        const tx = r.x + r.w * .55;
        p.ink(1, C.cream).rect(tx, cy - 22, 70, 44, C.ground2);
        p.ink(1, C.stone).rect(tx + 8, cy - 12, 22, 24).rect(tx + 38, cy - 12, 22, 24);
        for (let f = 0; f < 4; f++) {
            const y0 = cy - 12 + f * 8, pts = [];
            for (let k = 0; k <= 30; k++) { const x = tx + 70 + k * ((r.x + r.w - 10 - tx - 70) / 30); pts.push([x, y0 + Math.sin(k / 30 * Math.PI) * (f - 1.5) * 14]); }
            p.ink(1.2, [C.sky, C.skyHi, C.red, C.khaki][f], .8).poly(pts);
            const u = ((t * .5 + f * .23) % 1), i = Math.floor(u * 30);
            p.ink(1, C.cream).circ(pts[i][0], pts[i][1], 2.4, C.cream, false);
        }
        p.note(tx + 35, cy - 22, tx - 30, r.y + 8, 'OPTICAL TRANSCEIVER');
    };

    window.Hardware = { HW, seeded };
})();
