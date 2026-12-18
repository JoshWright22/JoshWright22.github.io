// Adapt the original keyframed graph to the width of each divider.
(() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const HANDLE_LENGTH = 54;
    function el(name, attrs, parent) {
        const node = document.createElementNS(SVG_NS, name);
        Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
        parent.appendChild(node);
        return node;
    }

    // Works out each key's real control points, then draws the curve through them.
    // A key marked vertical is entered straight down, so the thread picks up cleanly.
    function withHandles(keys) {
        keys.slice(1).forEach((b, i) => {
            const a = keys[i];
            const third = (b.x - a.x) / 3;
            a.out = { x: a.x + third, y: a.y + a.slope * third };
            b.in = b.vertical
                ? { x: b.x, y: b.y - 170 }
                : { x: b.x - third, y: b.y - b.slope * third };
        });
        return keys;
    }

    function toPath(keys) {
        return keys.slice(1).reduce((d, b, i) => (
            `${d} C ${keys[i].out.x} ${keys[i].out.y} ${b.in.x} ${b.in.y} ${b.x} ${b.y}`
        ), `M ${keys[0].x} ${keys[0].y}`);
    }

    function drawHandles(key, parent, radius = 3) {
        [key.in, key.out].filter(Boolean).forEach(point => {
            const length = Math.hypot(point.x - key.x, point.y - key.y);
            const scale = Math.min(1, HANDLE_LENGTH / Math.max(1, length));
            const x = key.x + (point.x - key.x) * scale;
            const y = key.y + (point.y - key.y) * scale;
            el('line', { class: 'curve-handle', x1: key.x, y1: key.y, x2: x, y2: y }, parent);
            el('circle', { class: 'curve-handle-end', cx: x, cy: y, r: radius }, parent);
        });
    }

    function drawKey(key, parent) {
        drawHandles(key, parent);
        el('rect', { class: 'curve-key', x: key.x - 4, y: key.y - 4, width: 8, height: 8 }, parent);
    }


    const draw = svg => {
        const { width, height } = svg.getBoundingClientRect();
        if (!width || !height) return;
        svg.replaceChildren();
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        const keys = withHandles([[-.08,.82,0],[.24,.2,0],[.5,.7,-.4],[.8,.28,0],[1.08,.68,0]]
          .map(([x,y,slope]) => ({x:x*width,y:y*height,slope:slope*height/width})));
        el('path',{class:'curve-line',d:toPath(keys),pathLength:1},svg);
        keys.slice(1,-1).forEach(k=>drawKey(k,svg));
    };
    const observer = new ResizeObserver(entries => entries.forEach(e => draw(e.target)));
    document.querySelectorAll('.graph').forEach(svg => observer.observe(svg));

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const isTouch = matchMedia('(hover:none), (pointer:coarse)').matches;
function initVideos() {
    const videos = [...document.querySelectorAll('.project-video')];
    if (!videos.length) return;

    const card = v => v.closest('.project-media') || v;

    const blocked = () => document.hidden || motion.matches;

    // Which clip is meant to be running. start()/stop() only state intent;
    // the accent mark below follows what the element actually does.
    let current = null;

    function start(v) {
        if (blocked()) return;
        current = v;
        const p = v.play();
        if (p && p.catch) p.catch(() => {
            // Warming a clip with load() aborts its first play(). Once it has
            // data, try again — but only if it is still the chosen one.
            v.addEventListener('canplay', () => {
                if (current === v && !blocked()) v.play().catch(() => { });
            }, { once: true });
        });
    }

    function stop(v) {
        if (current === v) current = null;
        v.pause();
    }

    // Driving the class off real play/pause events means it can never claim a
    // clip is running when the browser quietly refused to start it.
    videos.forEach(v => {
        v.addEventListener('play', () => card(v).classList.add('is-playing'));
        v.addEventListener('pause', () => card(v).classList.remove('is-playing'));
    });

    // Nothing downloads on load. A clip starts buffering once its card is near
    // the viewport, so it is ready by the time it scrolls in.
    if ('IntersectionObserver' in window) {
        const warm = new IntersectionObserver((entries, obs) => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;

                e.target.preload = 'auto';
                e.target.load();
                obs.unobserve(e.target);
            });
        }, { rootMargin: '600px 0px' });
        videos.forEach(v => warm.observe(v));
    } else {
        videos.forEach(v => { v.preload = 'auto'; v.load(); });
    }

    if (!('IntersectionObserver' in window)) {
        videos.forEach(v => { v.muted = true; v.playsInline = true; });
        start(videos[0]);
        return;
    }

    // Autoplay on scroll, but only ever one clip at a time: the one nearest
    // the middle of the viewport wins and every other clip is paused. Muted +
    // playsinline is what makes this allowed on mobile.
    const visible = new Set();

    function nearestToCentre() {
        const mid = window.innerHeight / 2;
        let best = null;
        let bestGap = Infinity;
        visible.forEach(v => {
            const r = v.getBoundingClientRect();
            const gap = Math.abs((r.top + r.bottom) / 2 - mid);
            if (gap < bestGap) { bestGap = gap; best = v; }
        });
        return best;
    }

    let hovered = null;

    // The single source of truth for what is playing. Everything else just
    // changes the inputs and calls this.
    function sync() {
        const winner = blocked() ? null : (hovered && visible.has(hovered) ? hovered : nearestToCentre());
        if (winner === current && !winner?.paused) return;
        videos.forEach(v => { if (v !== winner) stop(v); });
        if (winner) start(winner);
    }

    const play = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) visible.add(e.target);
            else visible.delete(e.target);
        });
        sync();
    }, { threshold: 0.28, rootMargin: '-6% 0px -6% 0px' });

    videos.forEach(v => {
        v.muted = true;
        v.playsInline = true;
        play.observe(v);
    });

    // The observer only fires when a clip crosses the threshold, so scrolling
    // between two clips that are both on screen needs its own re-check.
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; sync(); });
    }, { passive: true });

    // Hover overrides the pick on desktop, so pointing at a clip plays that
    // one and pauses whatever the scroll position had chosen.
    if (!isTouch) {
        videos.forEach(v => {
            const c = card(v);
            c.addEventListener('mouseenter', () => { hovered = v; sync(); });
            c.addEventListener('mouseleave', () => { hovered = null; sync(); });
        });
    }

    // A backgrounded tab keeps decoding otherwise.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) videos.forEach(stop);
        else sync();
    });

    motion.addEventListener('change', sync);
}

    initVideos();
    const reveal = new IntersectionObserver(entries => {
        for (const {target,isIntersecting} of entries) {
            if (isIntersecting) {
                target.classList.add('seen');
                reveal.unobserve(target);
            }
        }
    }, {rootMargin:'0px 0px 4% 0px'});
    document.querySelectorAll('.edition, .divider, .bio, .cover, .skills, footer').forEach(el => reveal.observe(el));
    document.documentElement.classList.add('animated');
    const cover = document.querySelector('.cover');
    let pending = false;
    function parallax() {
        pending = false;
        if (!cover || motion.matches) return;
        const {top,height} = cover.getBoundingClientRect();
        if (top < -height) return;
        cover.style.setProperty('--shift', Math.max(0,-top)*.065+'px');
    }
    if (cover) addEventListener('scroll', () => {
        if (!pending && !motion.matches) {
            pending = true;
            requestAnimationFrame(parallax);
        }
    }, {passive:true});
    motion.addEventListener('change', () => {

        cover?.style.removeProperty('--shift');
    });
    function addNeuralNet() {
        const canvas = document.querySelector('.art-net');
        if (!canvas) return;
        const context = canvas.getContext('2d');

        const INK = '#111312';
        const CARDS = ['#469BBA', '#D49C6B', '#DC927A', '#C3D2D4'];
        const SPACING = 0.72;
        const CARD = 0.62;
        const HOP = 620;
        const CONTACT = 70;
        const LIFT = 42;
        const SAFE = 0.82;
        const shapes = [[2, 2], [3, 3], [3, 3], [2, 2]];

        const layers = shapes.map(([rows, cols], l) => {
            const nodes = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    nodes.push({
                        layer: l,
                        x: (l - (shapes.length - 1) / 2) * SPACING,
                        y: (r - (rows - 1) / 2) * 0.42,
                        z: (c - (cols - 1) / 2) * 0.42
                    });
                }
            }
            return nodes;
        });
        const links = [];
        layers.slice(1).forEach((layer, l) => {
            layer.forEach((b, i) => {
                const from = layers[l];
                links.push([from[i % from.length], b], [from[(i + 2) % from.length], b]);
            });
        });

        // The ball's route: forward through every layer, then back again.
        const route = [
            layers[0][0], layers[1][4], layers[2][2], layers[3][3],
            layers[2][7], layers[1][1], layers[0][3], layers[1][7], layers[2][4], layers[3][0], layers[2][1], layers[1][3]
        ];

        const place = (p, angle) => {
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const x = p.x * cos + p.z * sin;
            const z = -p.x * sin + p.z * cos;
            const depth = 3 / (3 - z * 0.6);
            return { x: x * depth, y: (p.y + z * 0.22) * depth, depth };
        };

        const cardCorners = l => {
            const x = (l - (shapes.length - 1) / 2) * SPACING;
            return [[-CARD, -CARD], [CARD, -CARD], [CARD, CARD], [-CARD, CARD]].map(([y, z]) => ({ x, y, z }));
        };

        const angleAt = now => {
            // Eases out to each side and hangs there before swinging back.
            const swing = Math.sin(now / 5200);
            return 0.75 + swing * (1.5 - 0.5 * swing * swing) * 0.3;
        };

        let width = 0;
        let height = 0;
        let unit = 1;
        let midX = 0;
        let midY = 0;

        // Measures the net over its whole swing, so it fills the guides at any frame size
        // and can never poke out of them.
        const fit = () => {
            const ratio = window.devicePixelRatio || 1;
            const box = canvas.getBoundingClientRect();
            width = box.width;
            height = box.height;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);

            const seen = [];
            for (let i = 0; i <= 24; i++) {
                const angle = 0.75 + (i / 24 - 0.5) * 2 * 0.3;
                shapes.forEach((_, l) => cardCorners(l).forEach(p => seen.push(place(p, angle))));
            }
            const xs = seen.map(p => p.x);
            const ys = seen.map(p => p.y);
            const left = Math.min(...xs);
            const right = Math.max(...xs);
            const top = Math.min(...ys);
            const bottom = Math.max(...ys);
            unit = Math.min(width * SAFE / (right - left), (height * SAFE - LIFT) / (bottom - top));
            midX = width / 2 - (left + right) / 2 * unit;
            midY = height / 2 - (top + bottom) / 2 * unit + LIFT / 2;
        };

        const project = (p, angle) => {
            const s = place(p, angle);
            return { x: midX + s.x * unit, y: midY + s.y * unit, depth: s.depth };
        };

        const draw = now => {
            const angle = angleAt(now);
            const size = Math.max(4, unit * 0.045);
            const step = Math.floor(now / HOP);
            const into = (now % HOP);
            const from = route[step % route.length];
            const to = route[(step + 1) % route.length];

            context.clearRect(0, 0, width, height);
            context.lineJoin = 'round';

            // Cards back to front, flat colour with an ink outline, like painted cels.
            const order = shapes.map((_, l) => l).sort((a, b) => place(cardCorners(a)[0], angle).depth - place(cardCorners(b)[0], angle).depth);
            order.forEach(l => {
                context.beginPath();
                cardCorners(l).forEach((p, i) => {
                    const q = project(p, angle);
                    context[i ? 'lineTo' : 'moveTo'](q.x, q.y);
                });
                context.closePath();
                context.globalAlpha = 0.2;
                context.fillStyle = CARDS[l];
                context.fill();
                context.globalAlpha = 1;
                context.lineWidth = 2;
                context.strokeStyle = CARDS[l];
                context.stroke();
            });

            context.lineWidth = 1.5;
            context.strokeStyle = 'rgba(253, 253, 253, 0.2)';
            context.setLineDash([3, 5]);
            context.beginPath();
            links.forEach(([a, b]) => {
                const p = project(a, angle);
                const q = project(b, angle);
                context.moveTo(p.x, p.y);
                context.lineTo(q.x, q.y);
            });
            context.stroke();
            context.setLineDash([]);

            // Nodes squash when the ball lands, then ring back to round.
            const sinceHit = into;
            const ringOut = Math.exp(-sinceHit / 120) * Math.cos(sinceHit / 38);
            // Far to near, so closer nodes sit on top, with the white landed node over them all.
            const nearest = [...layers.flat()].sort((a, b) => {
                if (a === from) return 1;
                if (b === from) return -1;
                return place(a, angle).depth - place(b, angle).depth;
            });
            nearest.forEach(node => {
                const p = project(node, angle);
                const hit = node === from ? ringOut : 0;
                const rx = size * p.depth * (1 + hit * 0.55);
                const ry = size * p.depth * (1 - hit * 0.4);
                context.beginPath();
                context.ellipse(p.x, p.y + hit * 2, rx, ry, 0, 0, Math.PI * 2);
                context.fillStyle = node === from ? '#EAE3D7' : CARDS[node.layer];
                context.fill();
                context.lineWidth = 2;
                context.strokeStyle = INK;
                context.stroke();
            });

            // The ball: a squashed beat on the node, then a fast, stretched hop on an arc.
            const start = project(from, angle);
            const end = project(to, angle);
            const radius = size * 1.15;
            const rest = radius + size * 0.6;
            let x = start.x;
            let y = start.y - rest;
            let sx = 1.4;
            let sy = 0.62;
            let tilt = 0;
            if (into > CONTACT) {
                const k = (into - CONTACT) / (HOP - CONTACT);
                const arc = 1 - Math.abs(2 * k - 1) ** 2.4;
                const speed = Math.abs(2 * k - 1) ** 3;
                x = start.x + (end.x - start.x) * k;
                const line = start.y + (end.y - start.y) * k - rest;
                y = line - arc * Math.max(LIFT, Math.abs(end.x - start.x) * 0.5);
                sx = 1 - speed * 0.3;
                sy = 1 + speed * 0.5;
                tilt = (k < 0.5 ? -1 : 1) * Math.atan2(end.x - start.x, Math.max(LIFT, Math.abs(end.x - start.x) * 0.5) * 2) * speed;
            }
            context.save();
            context.translate(x, y + radius * (1 - sy));
            context.rotate(tilt);
            context.beginPath();
            context.ellipse(0, 0, radius * sx, radius * sy, 0, 0, Math.PI * 2);
            context.fillStyle = '#EAE3D7';
            context.fill();
            context.lineWidth = 2.5;
            context.strokeStyle = INK;
            context.stroke();
            context.restore();
        };

        fit();
        draw(HOP * 0.5);
        new ResizeObserver(() => {
            fit();
            draw(performance.now());
        }).observe(canvas);
        

        let visible = false;
        let raf = 0;
        const tick = now => {
            raf = 0;
            if (!visible || motion.matches) return;
            draw(now);
            raf = requestAnimationFrame(tick);
        };
        motion.addEventListener("change", () => { if (visible && !raf) raf=requestAnimationFrame(tick); });
        new IntersectionObserver(entries => {
            visible = entries[entries.length - 1].isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(tick);
        }).observe(canvas);
    }

    addNeuralNet();
})();
