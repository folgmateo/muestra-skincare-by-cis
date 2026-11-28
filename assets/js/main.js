(function () {
  'use strict';

  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menú móvil accesible
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  function done() { html.classList.add('ready'); }
  if (reduce || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') { done(); return; }

  gsap.registerPlugin(ScrollTrigger);
  var mm = gsap.matchMedia();
  var DESK = '(min-width: 821px) and (pointer: fine)';
  var MOB = '(max-width: 820px), (pointer: coarse)';
  var hero = document.querySelector('.hero');

  // Lenis solo en escritorio; GSAP es quien mueve el reloj
  if (window.Lenis && window.matchMedia(DESK).matches) {
    var lenis = new Lenis({ autoRaf: false, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Palabras envueltas en máscaras para revelar titulares
  function split(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var mask = document.createElement('span'); mask.className = 'wm';
      var inner = document.createElement('span'); inner.className = 'wi'; inner.textContent = w;
      mask.appendChild(inner); el.appendChild(mask);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return el.querySelectorAll('.wi');
  }

  // Hero: entrada única
  var heroWords = split(document.querySelector('.hero h1'));
  // fromTo: from() lee el opacity calculado (0 por la clase .js) y animaría 0 a 0
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from(heroWords, { yPercent: 110, duration: 1.2, stagger: 0.07 }, 0.1)
    .fromTo('.hero .lead, .hero .actions', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 }, '-=0.8')
    .fromTo('.arch-wrap', { opacity: 0, y: 60, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 1.6, ease: 'expo.out' }, 0.1)
    .fromTo('.hero-seal', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1 }, 0.7);

  // Titulares de secciones
  document.querySelectorAll('[data-split]:not(h1)').forEach(function (el) {
    gsap.from(split(el), {
      yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // Reveals simples (las tarjetas de servicio se gestionan por viewport abajo)
  gsap.utils.toArray('[data-r]:not(.svc)').forEach(function (el) {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  // Galería: parallax diferencial (transform) en todos los tamaños
  gsap.utils.toArray('.g').forEach(function (fig) {
    gsap.fromTo(fig.querySelector('img'), { yPercent: -4 }, {
      yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Escritorio: profundidad completa
  mm.add(DESK, function () {
    // Inclinación con el puntero sobre el marco en arco
    var arch = document.querySelector('.arch');
    var rx = gsap.quickTo(arch, 'rotationX', { duration: 1, ease: 'power3.out' });
    var ry = gsap.quickTo(arch, 'rotationY', { duration: 1, ease: 'power3.out' });
    var box = null;
    hero.addEventListener('pointerenter', function () { box = hero.getBoundingClientRect(); });
    hero.addEventListener('pointermove', function (e) {
      if (!box) return;
      ry(((e.clientX - box.left) / box.width - 0.5) * 10);
      rx(-((e.clientY - box.top) / box.height - 0.5) * 8);
    });
    hero.addEventListener('pointerleave', function () { box = null; rx(0); ry(0); });

    // Scroll: capas a distintas velocidades y el marco se inclina poco
    var heroScroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.arch-wrap', { rotationX: 6, ease: 'none', scrollTrigger: heroScroll });
    gsap.utils.toArray('.blob').forEach(function (b, i) {
      gsap.to(b, { y: -(90 + i * 110), ease: 'none', scrollTrigger: heroScroll });
    });
    gsap.to('.hero-seal', { y: -90, ease: 'none', scrollTrigger: heroScroll });

    // Túnel de profundidad: las tarjetas entran desde el fondo al hacer scroll
    gsap.timeline({ scrollTrigger: { trigger: '.services-pin', start: 'top top', end: '+=110%', pin: true, scrub: 0.6 } })
      .fromTo('.svc', { z: -900, scale: 0.6, opacity: 0, rotationX: 14 },
        { z: 0, scale: 1, opacity: 1, rotationX: 0, duration: 1, stagger: 0.3, ease: 'power2.out' });

    // Galería: giro 3D leve al entrar
    gsap.utils.toArray('.g').forEach(function (fig) {
      gsap.fromTo(fig, { rotationX: 8, rotationY: -6, transformPerspective: 1200 }, {
        rotationX: 0, rotationY: 0, ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top 95%', end: 'top 40%', scrub: true }
      });
    });
  });

  // Móvil y tableta: versión ligera, sin pin ni tilt
  mm.add(MOB, function () {
    gsap.to('.b1', {
      y: -40, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.utils.toArray('.g').forEach(function (fig) {
      gsap.fromTo(fig, { rotationX: 3, transformPerspective: 1200 }, {
        rotationX: 0, ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top 95%', end: 'top 50%', scrub: true }
      });
    });
    gsap.utils.toArray('.svc').forEach(function (el) {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  });

  // Recalcular posiciones cuando cargan imágenes y fuentes
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  done();
})();
