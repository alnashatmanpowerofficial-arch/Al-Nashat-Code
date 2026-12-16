// A short, silent display over the waterfront. No animation loop while idle.
(() => {
    const banner = document.querySelector('.national-day');
    const canvas = banner.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const button = banner.querySelector('.day-replay');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const dialog = document.getElementById('language-dialog');
    let frame;

    function clear() {
        cancelAnimationFrame(frame);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function celebrate() {
        clear();
        if (reduced.matches || document.hidden || banner.getBoundingClientRect().bottom <= 0) return;
        const w = banner.clientWidth;
        const h = banner.clientHeight;
        const scale = Math.min(devicePixelRatio, 2);
        canvas.width = w * scale;
        canvas.height = h * scale;
        ctx.scale(scale, scale);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';

        // Map the bursts to the skyline on the wide and stacked versions.
        const compact = matchMedia('(max-width: 600px)').matches;
        const size = compact ? w * 1.55 / 3 : h;
        const sparks = [];
        for (const [x, y, start] of [[.57,.24,0],[.9,.23,.57],[.685,.19,1.1],[.53,.32,1.85],[.945,.33,2.4],[.735,.28,2.85]]) {
            for (let i = 0; i < 60; i++) {
                const angle = i * Math.PI / 30 + Math.random() * .055;
                const speed = size * (.085 + Math.random() * .12);
                sparks.push({
                    x: (compact ? 1 - (1 - x) * 1.55 : x) * w,
                    y: h - (1 - y) * size,
                    dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
                    start, life: .72 + Math.random() * .65,
                    color: ['#ffae47', '#ffe994', '#fff9ed'][i % 3]
                });
            }
        }
        const startTime = performance.now();
        function draw(now) {
            const elapsed = (now - startTime) / 1000;
            ctx.clearRect(0, 0, w, h);
            for (const s of sparks) {
                const t = elapsed - s.start;
                if (t < 0 || t >= s.life) continue;
                const tail = Math.max(0, t - .095);
                const r = 1 - Math.exp(-3.1 * t);
                const r0 = 1 - Math.exp(-3.1 * tail);
                ctx.strokeStyle = s.color;
                ctx.globalAlpha = (1 - t / s.life) * (.8 + .2 * Math.cos(28 * t + s.dx));
                ctx.lineWidth = Math.max(1, size * .005) * (1 - .5 * t / s.life);
                ctx.beginPath();
                ctx.moveTo(s.x + s.dx * r0, s.y + s.dy * r0 + size * .09 * tail * tail);
                ctx.lineTo(s.x + s.dx * r, s.y + s.dy * r + size * .09 * t * t);
                ctx.stroke();
            }
            if (elapsed < 4.3) frame = requestAnimationFrame(draw);
            else clear();
        }
        frame = requestAnimationFrame(draw);
    }

    button.hidden = false;
    button.addEventListener('click', celebrate);
    reduced.addEventListener('change', clear);
    window.addEventListener('resize', clear);
    document.addEventListener('visibilitychange', clear);
    if (dialog.open) dialog.addEventListener('close', celebrate, { once: true });
    else if (!location.hash) celebrate();
})();
