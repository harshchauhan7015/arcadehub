/* ═══════════════════════════════════════════════════════
   AEROSTRIDE – JavaScript
   Three.js 3D Shoe | GSAP Scroll | Particles | Interactions
═══════════════════════════════════════════════════════ */

'use strict';

/* ── 1. REGISTER GSAP PLUGINS ──────────────────────── */
gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

/* ── 2. CUSTOM CURSOR ──────────────────────────────── */
(function initCursor() {
    const cursor = document.getElementById('cursor');
    const trail = document.getElementById('cursor-trail');
    let mx = 0, my = 0, tx = 0, ty = 0;
    document.addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY;
        gsap.to(cursor, { x: mx, y: my, duration: 0.06, ease: 'power4.out' });
    });
    function animTrail() {
        tx += (mx - tx) * 0.18;
        ty += (my - ty) * 0.18;
        gsap.set(trail, { x: tx, y: ty });
        requestAnimationFrame(animTrail);
    }
    animTrail();
    document.querySelectorAll('a,button,.swatch,.gallery-card,.tech-card').forEach(el => {
        el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
        el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });
})();

/* ── 3. LOADER ─────────────────────────────────────── */
(function initLoader() {
    const bar = document.querySelector('.loader-bar');
    const loader = document.getElementById('loader');
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 18;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            gsap.to(loader, {
                opacity: 0, duration: 0.8, delay: 0.3, onComplete: () => {
                    loader.style.display = 'none';
                    revealHero();
                }
            });
        }
        bar.style.width = Math.min(progress, 100) + '%';
    }, 80);
})();

/* ── 4. NAVBAR ─────────────────────────────────────── */
window.addEventListener('scroll', () => {
    document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60);
});

/* ── 6. PARTICLES ──────────────────────────────────── */
(function initParticles() {
    const c = document.getElementById('particle-canvas');
    const ctx = c.getContext('2d');
    let W, H, particles = [];

    function resize() {
        W = c.width = c.offsetWidth;
        H = c.height = c.offsetHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    class Particle {
        constructor() { this.reset(); }
        reset() {
            this.x = Math.random() * W;
            this.y = Math.random() * H;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.r = Math.random() * 1.5 + 0.3;
            this.a = Math.random();
            this.col = Math.random() > 0.5 ? '0,212,255' : '139,92,246';
        }
        update() {
            this.x += this.vx; this.y += this.vy;
            this.a += (Math.random() - 0.5) * 0.015;
            this.a = Math.max(0.05, Math.min(0.7, this.a));
            if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) this.reset();
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${this.col},${this.a})`;
            ctx.fill();
        }
    }

    for (let i = 0; i < 120; i++) particles.push(new Particle());

    function loop() {
        ctx.clearRect(0, 0, W, H);
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(loop);
    }
    loop();
})();

/* ── 7. CTA CANVAS (Nebula background) ────────────── */
(function initCtaCanvas() {
    const c = document.getElementById('cta-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    let W, H, t = 0;

    function resize() { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; }
    resize();
    window.addEventListener('resize', resize);

    function drawNebula() {
        ctx.clearRect(0, 0, W, H);
        const cx = W / 2, cy = H / 2;
        for (let i = 0; i < 4; i++) {
            const angle = t * 0.3 + i * Math.PI / 2;
            const rx = cx + Math.cos(angle) * (W * 0.2);
            const ry = cy + Math.sin(angle) * (H * 0.15);
            const grd = ctx.createRadialGradient(rx, ry, 0, rx, ry, W * 0.35);
            const cols = ['rgba(0,212,255,0.05)', 'rgba(139,92,246,0.04)', 'rgba(0,212,255,0.03)', 'rgba(139,92,246,0.05)'];
            grd.addColorStop(0, cols[i]);
            grd.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, W, H);
        }
        t += 0.008;
        requestAnimationFrame(drawNebula);
    }
    drawNebula();
})();

/* ── 8. COLORWAY CANVAS ────────────────────────────── */
(function initColorwayCanvas() {
    const c = document.getElementById('colorway-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    let W, H, t = 0;
    let currentHex = '#00D4FF', currentHex2 = '#0066ff';

    function resize() { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; }
    resize();
    window.addEventListener('resize', resize);

    window.setColorwayCanvas = (hex1, hex2) => {
        currentHex = hex1; currentHex2 = hex2;
    };

    function draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W / 2, cy = H / 2;

        // Dark background gradient
        const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
        bg.addColorStop(0, 'rgba(20,20,35,1)');
        bg.addColorStop(1, 'rgba(8,8,15,1)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Animated glow orb
        const ox = cx + Math.cos(t * 0.5) * W * 0.15;
        const oy = cy + Math.sin(t * 0.4) * H * 0.12;
        const orb = ctx.createRadialGradient(ox, oy, 0, ox, oy, W * 0.4);
        orb.addColorStop(0, currentHex + '30');
        orb.addColorStop(0.5, currentHex2 + '18');
        orb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orb;
        ctx.fillRect(0, 0, W, H);

        // Grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

        // Floating rings
        for (let r = 0; r < 3; r++) {
            const radius = 80 + r * 60 + Math.sin(t * 0.6 + r) * 15;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = currentHex + '15';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        t += 0.015;
        requestAnimationFrame(draw);
    }
    draw();
})();

/* ── 9. MATERIALS CANVAS ───────────────────────────── */
(function initMaterialsCanvas() {
    const c = document.getElementById('materials-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    let W, H, t = 0;

    function resize() { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; }
    resize();
    window.addEventListener('resize', resize);

    function draw() {
        ctx.clearRect(0, 0, W, H);

        // Animated mesh/weave pattern
        ctx.strokeStyle = 'rgba(0,212,255,0.08)';
        ctx.lineWidth = 1;
        const spacing = 20;
        const offset = (t * 10) % spacing;
        for (let x = -spacing + offset; x < W + spacing; x += spacing) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * 0.3, H); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(139,92,246,0.06)';
        for (let x = W + spacing - offset; x > -spacing; x -= spacing) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - H * 0.3, H); ctx.stroke();
        }

        // Pulsing glow center
        const grd = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.min(W, H) * 0.5);
        const pulse = 0.06 + Math.sin(t * 2) * 0.03;
        grd.addColorStop(0, `rgba(0,212,255,${pulse})`);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, W, H);

        t += 0.01;
        requestAnimationFrame(draw);
    }
    draw();
})();


/* ── 11. REVEAL ANIMATIONS ─────────────────────────── */
function revealHero() {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.hero-eyebrow', { opacity: 1, y: 0, duration: 0.8 }, 0.1)
        .to('.hero-headline .line', { opacity: 1, y: 0, duration: 0.9, stagger: 0.14 }, 0.35)
        .to('.hero-sub', { opacity: 1, y: 0, duration: 0.7 }, 0.8)
        .to('.hero-cta-group', { opacity: 1, y: 0, duration: 0.7 }, 1.0);
}

/* ── 5. SCROLL-DRIVEN ANIMATIONS (GSAP ScrollTrigger) */
function initScrollAnimations() {
    // Generic reveal for [data-reveal] elements
    gsap.utils.toArray('[data-reveal]').forEach(el => {
        ScrollTrigger.create({
            trigger: el,
            start: 'top 85%',
            onEnter: () => el.classList.add('revealed'),
        });
    });

    // ── TECH: animate cards and bars ──
    ScrollTrigger.create({
        trigger: '#technology',
        start: 'top 60%',
        end: 'bottom 60%',
        onEnter: () => {
            animateFeatureBars();
            animateTechCards();
        },
    });

    // ── PERFORMANCE: stat counters ──
    ScrollTrigger.create({
        trigger: '#performance',
        start: 'top 60%',
        onEnter: () => {
            animateStats();
        },
    });

    // ── GALLERY: stat items stagger ──
    document.querySelectorAll('.gallery-item').forEach((el, i) => {
        ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            onEnter: () => {
                gsap.to(el, { opacity: 1, y: 0, duration: 0.7, delay: i * 0.12, ease: 'power3.out' });
                el.classList.add('revealed');
            },
        });
    });

    // ── CTA reveal ──
    gsap.utils.toArray('#cta [data-reveal]').forEach((el, i) => {
        ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, delay: i * 0.12, ease: 'power3.out' }),
        });
    });
}


/* ── 13. TECH CARDS STAGGER ────────────────────────── */
function animateTechCards() {
    gsap.utils.toArray('.tech-card').forEach((card, i) => {
        gsap.to(card, {
            opacity: 1, y: 0,
            duration: 0.7,
            delay: i * 0.15,
            ease: 'power3.out',
            onComplete: () => card.classList.add('revealed'),
        });
    });
}

/* ── 14. FEATURE BARS ──────────────────────────────── */
function animateFeatureBars() {
    document.querySelectorAll('.feature-bar-fill').forEach(bar => {
        const val = bar.getAttribute('data-val');
        setTimeout(() => { bar.style.width = val + '%'; }, 300);
    });
}

/* ── 15. PERFORMANCE STAT CIRCLES + COUNTERS ───────── */
function animateStats() {
    const circumference = 326.56;
    const statData = [
        { fillId: 'stat-fill-1', pct: 40, numEl: null },
        { fillId: 'stat-fill-2', pct: 92, numEl: null },
        { fillId: 'stat-fill-3', pct: 55, numEl: null },
        { fillId: 'stat-fill-4', pct: 78, numEl: null },
    ];

    document.querySelectorAll('.perf-stat').forEach((stat, i) => {
        gsap.to(stat, { opacity: 1, y: 0, duration: 0.7, delay: i * 0.15 });
        const fill = document.getElementById(statData[i].fillId);
        if (fill) {
            const offset = circumference - (statData[i].pct / 100) * circumference;
            setTimeout(() => {
                fill.style.strokeDashoffset = offset;
            }, 400 + i * 150);
        }
        const numEl = stat.querySelector('.stat-num');
        if (numEl) {
            const target = +numEl.getAttribute('data-count');
            gsap.to({ val: 0 }, {
                val: target, duration: 2.2, delay: 0.5 + i * 0.15, ease: 'power2.out',
                onUpdate: function () { numEl.textContent = Math.round(this.targets()[0].val); },
            });
        }
    });

    // Speed bar
    gsap.to('.perf-speed-bar', { opacity: 1, y: 0, duration: 0.8, delay: 0.6 });
    setTimeout(() => { document.getElementById('speed-fill').style.width = '98%'; }, 800);
}

/* ── 16. COLORWAY SELECTOR ─────────────────────────── */
(function initColorways() {
    const swatches = document.querySelectorAll('.swatch');
    const nameDisplay = document.getElementById('color-name-display');
    const skuDisplay = document.getElementById('color-sku');

    const colorNames = {
        'electric-blue': 'Electric Blue',
        'neon-purple': 'Neon Purple',
        'phantom-black': 'Phantom Black',
        'chrome-silver': 'Chrome Silver',
        'nova-red': 'Nova Red',
        'toxic-green': 'Toxic Green',
    };
    const skuMap = {
        'electric-blue': 'AS-2026-EB',
        'neon-purple': 'AS-2026-NP',
        'phantom-black': 'AS-2026-PB',
        'chrome-silver': 'AS-2026-CS',
        'nova-red': 'AS-2026-NR',
        'toxic-green': 'AS-2026-TG',
    };

    swatches.forEach(sw => {
        sw.addEventListener('click', () => {
            swatches.forEach(s => s.classList.remove('active'));
            sw.classList.add('active');
            const hex1 = sw.dataset.hex;
            const hex2 = sw.dataset.hex2;
            const colorKey = sw.dataset.color;
            // Update colorway canvas
            if (window.setColorwayCanvas) window.setColorwayCanvas(hex1, hex2);
            // Update labels
            nameDisplay.textContent = colorNames[colorKey] || colorKey;
            skuDisplay.textContent = skuMap[colorKey] || 'AS-2026-XX';
            gsap.fromTo(sw, { scale: 1.3 }, { scale: 1.3, duration: 0.1 });
        });
    });
})();

/* ── 17. NAV SMOOTH SCROLL ─────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
        e.preventDefault();
        const target = document.querySelector(a.getAttribute('href'));
        if (target) gsap.to(window, { duration: 1.2, scrollTo: { y: target, offsetY: 80 }, ease: 'power3.inOut' });
    });
});

/* ── 18. BUY BUTTON interactions ───────────────────── */
['hero-buy-btn', 'color-buy-btn', 'main-buy-btn', 'nav-buy-btn'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', () => {
        gsap.to(window, { duration: 1.2, scrollTo: { y: '#cta', offsetY: 0 }, ease: 'power3.inOut' });
    });
});

document.getElementById('hero-explore-btn')?.addEventListener('click', () => {
    gsap.to(window, { duration: 1.2, scrollTo: { y: '#technology', offsetY: 0 }, ease: 'power3.inOut' });
});

/* ── 19. MOBILE HAMBURGER DRAWER ───────────────────── */
(function initMobileMenu() {
    const hamburger   = document.getElementById('hamburger');
    const menu        = document.getElementById('mobile-menu');
    const backdrop    = document.getElementById('mobile-backdrop');
    const closeBtn    = document.getElementById('mobile-menu-close');
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');
    const mobileBuy   = document.getElementById('mobile-buy-btn');

    if (!hamburger || !menu) return;

    let staggerTimers = [];

    function openMenu() {
        hamburger.classList.add('is-open');
        hamburger.setAttribute('aria-expanded', 'true');
        menu.classList.add('is-open');
        backdrop.classList.add('is-visible');
        document.body.classList.add('no-scroll');

        // Stagger-reveal each link
        staggerTimers.forEach(clearTimeout);
        staggerTimers = [];
        mobileLinks.forEach((link, i) => {
            link.classList.remove('link-revealed');
            const t = setTimeout(() => link.classList.add('link-revealed'), 120 + i * 70);
            staggerTimers.push(t);
        });

        // Focus trap: move focus into menu for accessibility
        closeBtn && closeBtn.focus();
    }

    function closeMenu() {
        hamburger.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
        backdrop.classList.remove('is-visible');
        document.body.classList.remove('no-scroll');

        // Reset link visibility for next open
        staggerTimers.forEach(clearTimeout);
        mobileLinks.forEach(link => link.classList.remove('link-revealed'));

        hamburger.focus();
    }

    hamburger.addEventListener('click', openMenu);
    closeBtn && closeBtn.addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);

    // Close on Escape key
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu();
    });

    // Close menu + smooth scroll when a mobile link is tapped
    mobileLinks.forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const target = document.querySelector(targetId);
            closeMenu();
            if (target) {
                // Small delay so drawer slides out before scroll
                setTimeout(() => {
                    gsap.to(window, {
                        duration: 1.1,
                        scrollTo: { y: target, offsetY: 70 },
                        ease: 'power3.inOut'
                    });
                }, 320);
            }
        });
    });

    // Mobile Shop Now → scroll to CTA
    mobileBuy && mobileBuy.addEventListener('click', () => {
        closeMenu();
        setTimeout(() => {
            gsap.to(window, { duration: 1.1, scrollTo: { y: '#cta', offsetY: 0 }, ease: 'power3.inOut' });
        }, 320);
    });

    // On resize to desktop: auto-close if open
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768 && menu.classList.contains('is-open')) closeMenu();
    });
})();

/* ── 20. INIT ALL ──────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
    initScrollAnimations();
});
