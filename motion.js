/**
 * motion.js — animasi sinematik KDM (Lenis + GSAP ScrollTrigger).
 *
 * Teknik diadaptasi dari smkit-iqis-landing-page (ditulis ulang dalam vanilla JS):
 *  - Lenis smooth scroll disinkronkan ke ticker GSAP
 *  - Hero: judul per-kata dengan topeng
 *  - Paragraf "Tentang" menyala kata demi kata mengikuti scroll
 *  - Count-up angka, stagger kartu, portofolio di-pin & digeser horizontal (desktop)
 *  - Magnetic button, parallax mouse (data-depth), kursor kustom
 *
 * Prinsip: state awal HANYA dipasang GSAP (gsap.from). Kalau JS gagal atau
 * pengguna memilih reduced motion, seluruh konten tetap terlihat.
 */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- Nilai angka dari data.js (ditulis dulu sebagai teks akhir) ----
  const counts = { projects: projects.length, team: team.length };
  $$('[data-count]').forEach((el) => {
    const v = counts[el.dataset.count] ?? Number(el.dataset.count);
    el.dataset.count = v;
    el.textContent = v;
  });

  if (reduced || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  const nav = $('.nav');
  const navH = () => nav.offsetHeight;

  // ---------------------------------------------------------------- SPLIT
  // Bungkus tiap kata: <span.split-word aria-hidden><span>kata</span></span>
  function splitWords(el, { pad = false } = {}) {
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(document.createTextNode(' '));
            const outer = document.createElement('span');
            outer.className = 'split-word' + (pad ? ' split-word--pad' : '');
            outer.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span');
            inner.textContent = part;
            outer.append(inner);
            frag.append(outer);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }

  const h1 = $('.hero h1');
  const aboutP = $('#about .section-head p');
  splitWords(h1, { pad: true });
  splitWords(aboutP);

  // ---------------------------------------------------------------- LENIS
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09 });
    window.kdmLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    // Anchor in-page -> Lenis (CSS smooth-scroll bentrok dengan Lenis)
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -navH(), duration: 1.6 });
    });
  }

  // ---------------------------------------------------------------- HERO
  const hero = $('.hero');
  const words = $$('.split-word > *', h1);
  const intro = $$('[data-intro]', hero);

  gsap
    .timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 })
    .from(
      words,
      {
        yPercent: 110,
        duration: 1.4,
        stagger: 0.06,
        clearProps: 'transform',
        onComplete: shield(words),
      },
      0.2
    )
    .from(
      intro,
      {
        y: 24,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        clearProps: 'transform,opacity',
        onComplete: shield(intro),
      },
      0.7
    )
    .from(nav, { y: -40, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, 0.9);

  // Keluar hero saat scroll: teks naik & memudar
  gsap.to('.hero-grid', {
    yPercent: -14,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });

  // CSS transition pada elemen yang di-tween GSAP "menghaluskan" tiap frame -> lag.
  // Nonaktifkan selama tween (class .is-tweening), kembalikan di onComplete.
  function shield(targets) {
    const els = gsap.utils.toArray(targets);
    els.forEach((el) => el.classList.add('is-tweening'));
    return () => els.forEach((el) => el.classList.remove('is-tweening'));
  }

  // ---------------------------------------------------------------- REVEAL
  function enter(targets, vars, trigger, start) {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    gsap.from(els, {
      ...vars,
      clearProps: 'transform,opacity',
      onComplete: shield(els),
      scrollTrigger: { trigger, start, once: true },
    });
    els.forEach((el) => el.classList.add('is-tweening'));
  }
  const REVEAL = { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out' };
  const STAGGER = (s = 0.08) => ({
    y: 50,
    opacity: 0,
    duration: 1.1,
    ease: 'expo.out',
    stagger: s,
  });

  $$('.section-head').forEach((el) => {
    // paragraf "Tentang" punya efek sendiri; judulnya saja yang naik
    enter(el === aboutP.parentElement ? $('h2', el) : el, REVEAL, el, 'top 88%');
  });
  [
    ['.pillars', 0.15],
    ['.services-grid', 0.15],
    ['.team-grid', 0.08],
    ['.stats-grid', 0.15],
    ['.contact-list', 0.1],
  ].forEach(([sel, s]) => {
    const g = $(sel);
    if (g) enter([...g.children], STAGGER(s), g, 'top 85%');
  });
  enter('.contact-form', { ...REVEAL, y: 60 }, '.contact-form', 'top 88%');

  // Paragraf Tentang: kata menyala mengikuti scroll
  gsap.fromTo(
    $$('.split-word', aboutP),
    { opacity: 0.14 },
    {
      opacity: 1,
      stagger: 0.05,
      ease: 'none',
      scrollTrigger: { trigger: aboutP, start: 'top 80%', end: 'bottom 55%', scrub: true },
    }
  );

  // Count-up (teks akhir sudah ada di HTML -> aman tanpa animasi)
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    const state = { v: 0 };
    el.textContent = 0;
    gsap.to(state, {
      v: target,
      duration: 2.2,
      ease: 'power3.out',
      onUpdate: () => (el.textContent = Math.round(state.v)),
      onComplete: () => (el.textContent = target),
      scrollTrigger: { trigger: el, start: 'top 96%', once: true },
    });
  });

  // Judul penutup membesar mendekati posisi akhir
  gsap.from('#contact h2', {
    scale: 0.86,
    opacity: 0.2,
    transformOrigin: 'left center',
    ease: 'none',
    scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'top 40%', scrub: true },
  });

  // ---------------------------------------------------------------- HSCROLL
  // Portofolio: di-pin lalu kartu bergeser ke kiri sepanjang scroll (>= 1024px)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    const section = $('#portfolio');
    const track = $('.portfolio-grid', section);
    const bar = $('[data-hscroll-bar]', section);
    section.classList.add('is-hscroll');

    // jarak geser = lebar track - lebar layar + padding kiri (diwakili juga di kanan)
    const distance = () => {
      const p = track.parentElement;
      const left = p.getBoundingClientRect().left + parseFloat(getComputedStyle(p).paddingLeft);
      return Math.max(0, left * 2 + track.scrollWidth - innerWidth);
    };

    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: () => `top ${navH()}px`,
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => bar && gsap.set(bar, { scaleX: self.progress }),
      },
    });

    return () => section.classList.remove('is-hscroll');
  });

  // ---------------------------------------------------------------- NAV / PROGRESS
  gsap.to('.progress', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
  });
  ScrollTrigger.create({
    start: 10,
    end: 'max',
    onToggle: (self) => nav.classList.toggle('scrolled', self.isActive),
  });

  // Link aktif: dihitung dari posisi ScrollTrigger (tahan terhadap pin-spacer)
  const secs = $$('header[id], section[id]');
  const links = $$('.nav-links a');
  const setActive = (id) =>
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
  secs.forEach((sec, i) =>
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 40%',
      end: 'max',
      onEnter: () => setActive(sec.id),
      onLeaveBack: () => i > 0 && setActive(secs[i - 1].id),
    })
  );

  // ---------------------------------------------------------------- POINTER
  if (finePointer) {
    // Magnetic
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - r.left - r.width / 2) * 0.3,
          y: (e.clientY - r.top - r.height / 2) * 0.4,
          duration: 0.6,
          ease: 'power3.out',
        });
      });
      el.addEventListener('pointerleave', () =>
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
      );
    });

    // Parallax mouse (data-depth; negatif = arah sebaliknya)
    const layers = $$('[data-depth]').map((el) => ({
      depth: Number(el.dataset.depth),
      x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
    }));

    // Kursor kustom + spotlight kartu
    const cursor = $('.cursor');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });

    addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => {
        l.x(nx * 30 * l.depth);
        l.y(ny * 20 * l.depth);
      });
      cursor.classList.add('is-ready');
      cx(e.clientX);
      cy(e.clientY);
      cursor.classList.toggle(
        'is-hover',
        !e.target.closest('.nav-logo') &&
          !!e.target.closest('a, button, .portfolio-item, .team-member, .service-card')
      );

      const card = e.target.closest('.service-card, .portfolio-item, .team-member');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', e.clientX - r.left + 'px');
        card.style.setProperty('--my', e.clientY - r.top + 'px');
      }
    });
  }

  // ---------------------------------------------------------------- REFRESH
  // Ukur ulang posisi trigger setelah font & gambar selesai dimuat
  ScrollTrigger.sort();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
  setTimeout(() => ScrollTrigger.refresh(), 700);
})();
