/* Centar Ruma — interactions (GSAP + ScrollTrigger + SplitText + Lenis) */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Opening hours / live status (Europe/Belgrade) ---------- */
  const HOURS = { 1: [450, 960], 2: [450, 960], 3: [450, 960], 4: [450, 960], 5: [450, 960], 6: [480, 780], 0: null };
  const DAYS = ['nedelju', 'ponedeljak', 'utorak', 'sredu', 'četvrtak', 'petak', 'subotu'];
  const fmt = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  function belgradeNow() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: +get('hour') * 60 + +get('minute') };
  }

  function updateStatus() {
    const { day, min } = belgradeNow();
    const today = HOURS[day];
    let open = false, text;
    if (today && min >= today[0] && min < today[1]) {
      open = true;
      text = `Otvoreno · do ${fmt(today[1])}`;
    } else {
      let d = day, add = 0;
      if (today && min < today[0]) { text = `Zatvoreno · otvaramo u ${fmt(today[0])}`; }
      else {
        do { d = (d + 1) % 7; add++; } while (!HOURS[d]);
        text = `Zatvoreno · otvaramo ${add === 1 ? 'sutra' : 'u ' + DAYS[d]} u ${fmt(HOURS[d][0])}`;
      }
    }
    $$('[data-status]').forEach(el => {
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-closed', !open);
      el.querySelector('span').textContent = text;
    });
    $$('.hours tr').forEach(tr => tr.classList.toggle('is-today', +tr.dataset.day === day));
  }
  updateStatus();
  setInterval(updateStatus, 60_000);

  const y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- Copy address ---------- */
  const toast = $('.toast');
  const showToast = msg => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove('is-on'), 2200); };
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); showToast('Adresa je kopirana'); }
    catch { showToast(b.dataset.copy); }
  }));

  /* ---------- Bento spotlight ---------- */
  $$('.spot').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- Header: solid on scroll, hide on scroll down ---------- */
  const nav = $('.nav');
  let lastY = 0;
  const onScroll = y => {
    nav.classList.toggle('is-scrolled', y > 20 || nav.classList.contains('is-solid'));
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !nav.contains(document.activeElement));
    lastY = y;
  };

  if (!window.gsap || reduce) {
    window.addEventListener('scroll', () => onScroll(scrollY), { passive: true });
    return; // static, fully readable final state
  }

  /* ---------- Lenis smooth scroll, synced to GSAP ticker ---------- */
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // anchor links through Lenis
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && $(id);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -80 });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }));

  document.fonts.ready.then(() => {
    /* Hero intro */
    const heroTitle = $('.hero__title');
    if (heroTitle) {
    const split = new SplitText(heroTitle, { type: 'lines,words', mask: 'lines' });
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero .eyebrow', { y: 16, autoAlpha: 0, duration: .7 })
      .from(split.words, { yPercent: 110, duration: 1.1, stagger: .045 }, '<.1')
      .from('.hero__lead, .hero__cta, .hero__meta', { y: 24, autoAlpha: 0, duration: .9, stagger: .08 }, '-=.75')
      .from('.ph--main', { clipPath: 'inset(100% 0 0 0 round 28px)', duration: 1.3, ease: 'power4.inOut' }, .15)
      .from('.ph--main img', { scale: 1.25, duration: 1.6 }, .15)
      .from('.ph--small', { y: 60, autoAlpha: 0, rotate: 4, duration: 1.1 }, .7)
      .from('.badge-round', { scale: 0, rotate: -90, duration: 1, ease: 'back.out(1.6)' }, .95);
    }

    /* Hero parallax */
    $$('.hero [data-parallax]').forEach(el => {
      gsap.to(el, { yPercent: +el.dataset.parallax, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 } });
    });

    /* Section headings: masked line reveal */
    $$('[data-split]').forEach(el => {
      if (el === heroTitle) return;
      const s = new SplitText(el, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    /* Fades */
    $$('main [data-fade]').forEach(el => {
      if (el.closest('.hero')) return;
      gsap.from(el, { y: 28, autoAlpha: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    /* Bento + cards stagger (21st Bento Grid pattern) */
    ScrollTrigger.batch('[data-stagger]', {
      start: 'top 88%',
      onEnter: els => gsap.from(els, { y: 40, scale: .96, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .08, overwrite: true }),
      once: true
    });

    /* Service list rows */
    if ($('.list__items')) gsap.from('.list__items li', { y: 20, autoAlpha: 0, duration: .6, ease: 'power2.out', stagger: .05, scrollTrigger: { trigger: '.list__items', start: 'top 85%' } });

    /* Marquee: endless, speeds up and reverses with scroll direction */
    const track = $('.marquee__track');
    if (track) {
    const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
    let dir = 1;
    lenis.on('scroll', ({ velocity, direction }) => {
      if (direction) dir = direction;
      const boost = 1 + Math.min(Math.abs(velocity) / 6, 4);
      gsap.to(loop, { timeScale: dir * boost, duration: .3, overwrite: true });
      gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .3 });
    });
    }

    /* Counters */
    $$('[data-count]').forEach(el => {
      const end = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), obj = { v: 0 };
      gsap.to(obj, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' },
        onUpdate: () => { el.textContent = obj.v.toFixed(dec).replace('.', ','); } });
    });

    /* About images: clip reveal + inner parallax */
    $$('[data-reveal-img]').forEach((fig, i) => {
      gsap.from(fig, { clipPath: 'inset(0 0 100% 0 round 28px)', duration: 1.3, ease: 'power4.inOut', delay: i * .15, scrollTrigger: { trigger: fig, start: 'top 85%' } });
      gsap.fromTo(fig.querySelector('img'), { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: fig, scrub: true } });
    });

    /* CTA background parallax */
    if ($('.cta')) gsap.fromTo('.cta__bg', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.cta', scrub: true } });

    /* Magnetic buttons (pointer devices only) */
    if (matchMedia('(hover: hover)').matches) {
      $$('.magnetic').forEach(btn => {
        const xTo = gsap.quickTo(btn, 'x', { duration: .5, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: .5, ease: 'power3.out' });
        btn.addEventListener('pointermove', e => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * .25);
          yTo((e.clientY - r.top - r.height / 2) * .35);
        });
        btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }

    ScrollTrigger.refresh();
  });
})();
