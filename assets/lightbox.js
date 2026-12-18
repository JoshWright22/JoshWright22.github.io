/* The hero reveal and the photo lightbox, carried over from the live site.
   The name lines slide up out of their masks once the page is ready, and any [data-lightbox]
   image opens full size. Closes on the button, the backdrop, Escape, the back gesture or a swipe down. */
(() => {
    const root = document.documentElement;
    const ready = () => requestAnimationFrame(() => root.classList.add('ready'));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

    let box, stage, caption, closeBtn, inner, lastFocus = null, open = false, popping = false;

    function build() {
        box = document.createElement('div');
        box.className = 'lightbox';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = `<div class="lightbox-inner">
                <button class="lightbox-close" type="button" aria-label="Close">Close</button>
                <div class="lightbox-stage"></div>
                <div class="lightbox-caption"><span class="name"></span><span class="hint">Esc or tap outside to close</span></div>
            </div>`;
        document.body.appendChild(box);
        inner = box.querySelector('.lightbox-inner');
        stage = box.querySelector('.lightbox-stage');
        caption = box.querySelector('.lightbox-caption .name');
        closeBtn = box.querySelector('.lightbox-close');
        closeBtn.addEventListener('click', () => close());
        box.addEventListener('click', e => { if (e.target === box || e.target === inner) close(); });
        document.addEventListener('keydown', e => { if (open && e.key === 'Escape') close(); });
        let startY = null, dy = 0;
        inner.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; startY = e.touches[0].clientY; dy = 0; box.classList.add('dragging'); }, { passive: true });
        inner.addEventListener('touchmove', e => {
            if (startY === null) return;
            dy = Math.max(0, e.touches[0].clientY - startY);
            inner.style.transform = `translateY(${dy}px)`;
            box.style.opacity = String(Math.max(.25, 1 - dy / 420));
        }, { passive: true });
        inner.addEventListener('touchend', () => {
            box.classList.remove('dragging'); inner.style.transform = ''; box.style.opacity = '';
            if (dy > 110) close();
            startY = null;
        });
    }

    function show(src, label) {
        if (!box) build();
        stage.innerHTML = '';
        const img = new Image();
        img.src = src; img.alt = label;
        stage.append(img);
        caption.textContent = label;
        lastFocus = document.activeElement;
        open = true;
        document.body.classList.add('lightbox-open');
        box.setAttribute('aria-hidden', 'false');
        void box.offsetWidth;
        box.classList.add('open');
        closeBtn.focus({ preventScroll: true });
        history.pushState({ lightbox: true }, '');
        document.dispatchEvent(new CustomEvent('lightbox:open'));
    }

    function close(fromPop) {
        if (!open) return;
        open = false;
        box.classList.remove('open');
        box.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('lightbox-open');
        setTimeout(() => { if (!open) stage.innerHTML = ''; }, 420);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        if (!fromPop && history.state && history.state.lightbox) { popping = true; history.back(); }
        document.dispatchEvent(new CustomEvent('lightbox:close'));
    }

    addEventListener('popstate', () => { if (popping) { popping = false; return; } if (open) close(true); });

    function init() {
        document.querySelectorAll('img[data-lightbox]').forEach(t => { t.tabIndex = 0; t.setAttribute('role', 'button'); });
        const trigger = e => e.target.closest && e.target.closest('[data-lightbox]');
        document.addEventListener('click', e => {
            const t = trigger(e);
            if (!t) return;
            e.preventDefault();
            show(t.dataset.lightbox, t.dataset.lightboxLabel || t.alt || '');
        });
        document.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const t = trigger(e);
            if (!t) return;
            e.preventDefault();
            show(t.dataset.lightbox, t.dataset.lightboxLabel || t.alt || '');
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
