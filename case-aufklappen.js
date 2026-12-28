/* Aufklappbare Blöcke der Case Studies (case-aufklappen.css).
   Ab 60 em hält der Bereich an, bis alle Punkte durchgescrollt sind (position: sticky, GSAP ScrollTrigger rechnet nur den Fortschritt).
   Klein, bei reduzierter Bewegung oder ohne GSAP: Listen per Klick, Antippen oder Hover, die Entscheidungen zum Wischen bzw. untereinander. */
(function () {
  var wide = matchMedia('(min-width: 60em)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PIN = '(min-width: 60em) and (min-height: 36em) and (prefers-reduced-motion: no-preference)';
  var motion = window.gsap && window.ScrollTrigger && window.SplitText;
  if (motion) gsap.registerPlugin(ScrollTrigger, SplitText);
  function scrollToY(y) { if (window.lenis) window.lenis.scrollTo(y, { duration: .9 }); else window.scrollTo({ top: y, behavior: 'smooth' }); }

  /* Kapitelkopf, der neben der festgehaltenen Liste stehen bleibt: seine Höhe bestimmt, wo die Liste beginnt (case-satz.css) */
  if ('ResizeObserver' in window) all('.chapter--mit .chapter__head').forEach(function (head) {
    new ResizeObserver(function () { head.closest('.chapter').style.setProperty('--kopf-h', head.offsetHeight + 'px'); }).observe(head);
  });

  /* Liste links, Bild rechts */
  all('.ak--b').forEach(function (ak) {
    var items = all('.ak__item', ak), lock = ak.closest('.ak-lock'), n = items.length, open = -1, trigger = null, timer;
    function show(i) {
      if (i === open) return;
      var dir = i > open ? 1 : -1, first = open < 0;
      open = i;
      items.forEach(function (it, k) {
        it.classList.toggle('is-open', k === i);
        it.querySelector('.ak__btn').setAttribute('aria-expanded', k === i);
      });
      var film = items[i].querySelector('video'); if (film && !first) film.currentTime = 0;   // Video beginnt beim Aufklappen von vorn
      if (first || !trigger) return;
      var media = items[i].querySelector('.ak__media');   // das neue Bild steigt in Scrollrichtung herein, zwei Bilder nacheinander
      if (media) gsap.fromTo(media.children, { y: 90 * dir, rotation: 2 * dir }, { y: 0, rotation: 0, duration: .9, stagger: .09, ease: 'expo.out', overwrite: true });
    }
    items.forEach(function (it, i) {
      it.querySelector('.ak__btn').addEventListener('click', function () {
        clearTimeout(timer);
        if (trigger) scrollToY(trigger.start + (i + .5) / n * (trigger.end - trigger.start)); else show(i);
      });
      it.addEventListener('pointerenter', function (e) {
        if (trigger || e.pointerType !== 'mouse' || !fine.matches || !wide.matches) return;
        clearTimeout(timer); timer = setTimeout(function () { show(i); }, 120);
      });
      it.addEventListener('pointerleave', function () { clearTimeout(timer); });
    });
    show(0); ak.classList.add('is-live');
    // alle Bilder der Liste laden, bevor man sie erreicht, sonst ist die Fläche beim ersten Wechsel kurz leer
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e, io) {
      if (!e[e.length - 1].isIntersecting) return;
      io.disconnect(); all('.ak__media img', ak).forEach(function (img) { img.loading = 'eager'; if (img.decode) img.decode().catch(function () {}); });
    }, { rootMargin: '150% 0px' }).observe(ak);
    if (!motion || !lock) return;
    lock.style.setProperty('--n', n);
    gsap.matchMedia().add(PIN, function () {
      function update(self) {
        var p = self.progress * n, i = Math.min(n - 1, Math.floor(p));
        show(i); items[i].style.setProperty('--p', p - i);
      }
      lock.classList.add('is-pinned');
      trigger = ScrollTrigger.create({ trigger: lock, start: 'top top', end: 'bottom bottom', onUpdate: update, onRefresh: update });
      return function () { trigger = null; lock.classList.remove('is-pinned'); };
    });
  });

  /* Mobil wischt man durch die Entscheidungen: die Striche darüber zeigen, welcher Block gerade dran ist */
  all('.ak--c').forEach(function (ak) {
    var track = ak.querySelector('.ak__track'), bar = ak.querySelector('.ak__bar'), items = all('.ak__item', ak), marks = all('i', bar);
    function mark() {
      var max = track.scrollWidth - track.clientWidth, i = max > 0 ? Math.round(track.scrollLeft / max * (items.length - 1)) : 0;
      marks.forEach(function (m, k) { m.classList.toggle('is-on', k === i); });
    }
    function mode() { bar.classList.toggle('is-swipe', !wide.matches); mark(); }
    track.addEventListener('scroll', mark, { passive: true });
    wide.addEventListener('change', mode); mode();
  });

  /* Entscheidungen: Titel, Text und Screen ziehen von rechts nach links durch die stehende Bühne.
     Das Scrollen löst den Wechsel nur aus (22.12.2026, Wunsch): Er läuft dann in eigener Zeit immer ganz zu Ende
     und bleibt nie halb stehen. Nur die Balken unten folgen direkt dem Scrollen. */
  if (motion) all('.ak--c').forEach(function (ak) {
    var items = all('.ak__item', ak), bars = all('.ak__bar i', ak), n = items.length;
    var MOVE = 1.2, IN = .25;   // Sekunden pro Wechsel; der neue Block startet IN nach dem Abgang des alten
    ak.style.setProperty('--n', n);
    gsap.matchMedia().add(PIN, function () {
      ak.classList.add('is-pinned');
      var half = function () { return ak.clientWidth / 2; };
      var right = function (f) { return function () { return half() * f; }; };
      var splits = [], tl = gsap.timeline({ paused: true, defaults: { immediateRender: false } }), open = -1, run;
      items.forEach(function (it, i) {
        var split = SplitText.create(it.querySelector('.ak__title'), { type: 'words,chars', aria: 'auto' }); splits.push(split);
        var small = [it.querySelector('.ak__num'), it.querySelector('.ak__text p')], screen = it.querySelector('.screen');
        if (i) {
          var a = (i - 1) * MOVE + IN;   // Auftritt: Buchstaben laufen nacheinander ein, der Screen dreht sich in die Bühne
          tl.fromTo(split.chars, { x: right(.55), opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'power3.out', stagger: { amount: .25 }, immediateRender: true }, a + .1)
            .fromTo(small, { x: right(.3), opacity: 0 }, { x: 0, opacity: 1, duration: .55, ease: 'power3.out', stagger: .08, immediateRender: true }, a + .3)
            .fromTo(screen, { x: right(1), rotationY: -55, scale: .8 }, { x: 0, rotationY: 0, scale: 1, duration: .95, ease: 'power2.out', immediateRender: true }, a);
        }
        if (i < n - 1) {
          var b = i * MOVE;              // Abgang nach links
          tl.fromTo(split.chars, { x: 0, opacity: 1 }, { x: right(-.3), opacity: 0, duration: .4, ease: 'power2.in', stagger: { amount: .15 } }, b)
            .fromTo(small, { x: 0, opacity: 1 }, { x: right(-.15), opacity: 0, duration: .4, ease: 'power2.in' }, b)
            .fromTo(screen, { x: 0, rotationY: 0, scale: 1 }, { x: right(-1), rotationY: 55, scale: .8, duration: .8, ease: 'power2.in' }, b);
        }
      });
      function go(i) {
        if (i === open) return;
        var first = open < 0; open = i;
        if (run) run.kill();
        var way = Math.abs(i * MOVE - tl.time());
        if (first) tl.time(i * MOVE);
        else run = tl.tweenTo(i * MOVE, { duration: Math.min(way, 1.6), ease: 'none' });   // mehrere Schritte auf einmal: höchstens 1,6 s
      }
      function update(self) {
        var p = self.progress * n;
        bars.forEach(function (b, k) { b.style.setProperty('--p', Math.min(1, Math.max(0, p - k))); });
        go(Math.min(n - 1, Math.floor(p)));
      }
      ScrollTrigger.create({
        trigger: ak, start: 'top top', end: 'bottom bottom', onUpdate: update,
        onRefresh: function (self) {     // neue Fensterbreite: Wege neu ausmessen, Stand behalten
          if (open >= 0) { if (run) run.kill(); tl.progress(0).invalidate().time(open * MOVE); }
          update(self);
        }
      });
      return function () { ak.classList.remove('is-pinned'); splits.forEach(function (s) { s.revert(); }); gsap.set(all('.ak__num, .ak__text p, .screen', ak), { clearProps: 'all' }); };
    });
  });
})();

/* Videos aus dem Prototyp: laufen nur, wenn sie zu sehen sind, und lassen sich anhalten.
   Bei reduzierter Bewegung bleibt das Startbild stehen, bis man selbst auf Abspielen drückt. Ohne Skript ist das Startbild zu sehen. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var list = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="i-pause" d="M5 3h5v18H5zM14 3h5v18h-5z"/><path class="i-play" d="M6 3l15 9-15 9z"/></svg>';
  function button(parent) { var b = document.createElement('button'); b.type = 'button'; b.className = 'clip__btn'; b.innerHTML = ICON; parent.appendChild(b); return b; }
  function label(b, stopped, what) { b.classList.toggle('is-paused', stopped); b.setAttribute('aria-label', what + (stopped ? ' abspielen' : ' anhalten')); }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  list('.clip').forEach(function (clip) {
    var video = clip.querySelector('video'), stopped = still, visible = false, btn = button(clip);
    function sync() {
      label(btn, stopped, 'Video');
      if (visible && !stopped) play(video); else video.pause();
    }
    btn.addEventListener('click', function () { stopped = !stopped; sync(); });
    new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; sync(); }, { threshold: .25 }).observe(clip);
    sync();
  });

  /* Einstieg: drei Videos laufen nacheinander, jedes bleibt bei data-rest stehen, dann ist das nächste dran.
     Schmal wird gewischt: Dort läuft das Video, das gerade ganz zu sehen ist. */
  list('.trio').forEach(function (trio) {
    var items = list('.trio__item', trio), films = items.map(function (it) { return it.querySelector('video'); });
    var narrow = matchMedia('(max-width: 47.99em)'), stopped = still, visible = false, now = 0, wait = 0, last = 0;
    var wrap = document.createElement('div'); wrap.className = 'trio-wrap'; trio.parentNode.insertBefore(wrap, trio); wrap.appendChild(trio);
    var btn = button(wrap);
    function rest(i) { return parseFloat(films[i].dataset.rest); }
    function mark() { items.forEach(function (it, i) { it.classList.toggle('is-on', !still && i === now); if (i !== now) it.style.removeProperty('--p'); }); }
    function start(i) { films[now].pause(); now = i; wait = 0; films[i].currentTime = 0; mark(); if (visible && !stopped) play(films[i]); }
    function sync() { label(btn, stopped, 'Videos'); mark(); if (visible && !stopped && !wait) play(films[now]); else films[now].pause(); }
    function tick(t) {
      var dt = Math.min(.1, (t - last) / 1000); last = t;
      if (visible && !stopped) {
        var v = films[now];
        items[now].style.setProperty('--p', Math.min(1, v.currentTime / rest(now)));
        if (wait) { wait -= dt; if (wait <= 0) start(narrow.matches ? now : (now + 1) % films.length); }
        else if (v.currentTime >= rest(now) || v.ended) { v.pause(); wait = now === films.length - 1 ? 1.6 : .7; }
      }
      if (visible) requestAnimationFrame(tick);
    }
    btn.addEventListener('click', function () { stopped = !stopped; if (still) { still = false; films[now].currentTime = 0; } sync(); });
    new IntersectionObserver(function (e) {
      var was = visible; visible = e[e.length - 1].isIntersecting; sync();
      if (visible && !was) requestAnimationFrame(function (t) { last = t; tick(t); });
    }, { threshold: .25 }).observe(trio);
    trio.addEventListener('scroll', function () {
      if (!narrow.matches) return;
      var max = trio.scrollWidth - trio.clientWidth, i = max > 0 ? Math.round(trio.scrollLeft / max * (films.length - 1)) : 0;
      if (i !== now) start(i);
    }, { passive: true });
    sync();
  });
})();
