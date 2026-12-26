/* Fensterbreite ohne Scrollleiste als --vw, für Elemente über die volle Breite (Großschrift, 18.12.2026) */
(function () {
  var r = document.documentElement;
  function f() { r.style.setProperty('--vw', r.clientWidth + 'px'); }
  f(); window.addEventListener('resize', f);
})();
/* Redesign: gemeinsame Skripte aller Seiten (Nach oben, Hell/Dunkel, Kopfzeile). Seit 17.12.2026 aus redesign/index.html ausgelagert */
// Nach oben: erscheint, sobald gescrollt wurde; ganz oben wieder weg
(function () {
  var b = document.querySelector('.to-top');
  function f() {
    var on = window.scrollY > 40;
    b.classList.toggle('is-shown', on);
    b.tabIndex = on ? 0 : -1;
  }
  b.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    document.querySelector('.top a').focus({ preventScroll: true });
  });
  window.addEventListener('scroll', f, { passive: true }); f();
})();

// Umschalter hell/dunkel
(function () {
  var root = document.documentElement;
  var modes = document.querySelectorAll('.theme-switch__mode');
  function sync() {
    var current = root.dataset.theme === 'light' ? 'light' : 'dark';
    modes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === current)); });
  }
  modes.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.mode === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
      try { localStorage.setItem('theme', b.dataset.mode); } catch (e) {}
      sync();
    });
  });
  sync();
})();

// Text-Roll beim Hover auf Menüpunkten und dem Button im Einstieg, auf allen Seiten gleich (bis 22.12.2026 nur auf der Startseite).
// Zerlegt den Text in Wörter und Buchstaben (.char mit laufender Nummer --char), den Rest macht redesign.css; Vorlesetext bleibt ganz.
(function () {
  document.querySelectorAll('.top__link, .hero__actions .button').forEach(function (el) {
    var text = el.textContent.replace(/\s+/g, ' ').trim(), n = 0;
    var roll = document.createElement('span');
    roll.className = 'roll'; roll.setAttribute('aria-hidden', 'true');
    text.split(' ').forEach(function (word, i) {
      if (i) roll.appendChild(document.createTextNode(' '));
      var w = document.createElement('span'); w.style.display = 'inline-block';
      Array.from(word).forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'char'; s.textContent = c; s.style.setProperty('--char', ++n);
        w.appendChild(s);
      });
      roll.appendChild(w);
    });
    el.setAttribute('aria-label', text);
    el.replaceChildren(roll);
  });
})();

// Kopfzeile: beim Runterscrollen ausblenden, beim Hochscrollen zeigen
(function () {
  var header = document.querySelector('.top');
  var last = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);
    // Nur bei Tastaturfokus sichtbar halten; nach einem Mausklick (z. B. Hell-Dunkel-Schalter) darf sie verschwinden
    if (header.querySelector(':focus-visible')) { header.classList.remove('is-hidden'); }
    else if (y > last && y > 120) header.classList.add('is-hidden');
    else if (y < last) header.classList.remove('is-hidden');
    last = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  header.addEventListener('focusin', function () { if (header.querySelector(':focus-visible')) header.classList.remove('is-hidden'); });
  onScroll();
})();

// Hauptmenü: unter 48 em ein Knopf „Menü“ in der Kopfzeile, das Menü fährt als Vollbild von oben ein (18.12.2026).
// Ohne Skript bleiben die Menüpunkte als Reihe sichtbar.
(function () {
  var header = document.querySelector('.top');
  var toggle = header && header.querySelector('.top__toggle');
  if (!toggle) return;
  var panel = header.querySelector('.top__panel');
  var text = toggle.querySelector('.top__toggle-text');
  var links = panel.querySelectorAll('a');
  var mobile = matchMedia('(max-width: 47.99em)');
  toggle.hidden = false;
  header.classList.add('is-enhanced');
  requestAnimationFrame(function () { requestAnimationFrame(function () { header.classList.add('is-ready'); }); });

  // Alles außer der Kopfzeile ist bei offenem Menü nicht erreichbar (Tab bleibt im Menü und in der Kopfzeile)
  // (Geschwister der Kopfzeile und ihrer Eltern bis hinauf zum body; die Kopfzeile steckt z. B. in .page-top)
  function rest() {
    var out = [];
    for (var el = header; el && el !== document.body; el = el.parentElement) {
      Array.prototype.forEach.call(el.parentElement.children, function (sib) { if (sib !== el && sib.tagName !== 'SCRIPT') out.push(sib); });
    }
    return out;
  }
  function setOpen(open, returnFocus) {
    header.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    text.textContent = open ? 'Schließen' : 'Menü';
    rest().forEach(function (el) { el.inert = open; });
    syncInert();
    if (open) links[0].focus();
    else if (returnFocus) toggle.focus({ preventScroll: true });
  }
  function syncInert() { panel.inert = mobile.matches && !header.classList.contains('is-open'); }
  toggle.addEventListener('click', function () { setOpen(!header.classList.contains('is-open'), true); });
  links.forEach(function (a) { a.addEventListener('click', function () { if (header.classList.contains('is-open')) setOpen(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, true);
  });
  function onBreakpoint() { if (!mobile.matches && header.classList.contains('is-open')) setOpen(false); syncInert(); }
  // Beim Wechsel über die Grenze ohne Bewegung, sonst fährt das geschlossene Menü einmal sichtbar hoch
  mobile.addEventListener('change', function () {
    header.classList.remove('is-ready');
    onBreakpoint();
    requestAnimationFrame(function () { requestAnimationFrame(function () { header.classList.add('is-ready'); }); });
  });
  window.addEventListener('resize', onBreakpoint);
  syncInert();
})();

// Kapitel-Menü der Case Studies: unter 60 em ein Knopf, der die Kapitel als Vollbild-Menü von oben einfahren lässt.
// Ohne Skript bleiben die Kapitel als waagerechte Reiter sichtbar.
(function () {
  var nav = document.querySelector('.chapter-tabs');
  if (!nav) return;
  var toggle = nav.querySelector('.chapter-tabs__toggle');
  var close = nav.querySelector('.chapter-tabs__close');
  var panel = nav.querySelector('.chapter-tabs__panel');
  var label = nav.querySelector('.chapter-tabs__current');
  var links = nav.querySelectorAll('.chapter-tabs__list a');
  var mobile = matchMedia('(max-width: 59.99em)');
  toggle.hidden = false; close.hidden = false;
  nav.classList.add('is-enhanced');
  requestAnimationFrame(function () { requestAnimationFrame(function () { nav.classList.add('is-ready'); }); });

  function setOpen(open, returnFocus) {
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    syncInert();
    if (open) (nav.querySelector('.chapter-tabs__list a[aria-current]') || links[0]).focus();
    else if (returnFocus) toggle.focus({ preventScroll: true });
  }
  // Hinter dem geschlossenen Menü nichts per Tab erreichbar machen (nur mobil)
  function syncInert() { panel.inert = mobile.matches && !nav.classList.contains('is-open'); }
  toggle.addEventListener('click', function () { setOpen(true); });
  close.addEventListener('click', function () { setOpen(false, true); });
  links.forEach(function (a) { a.addEventListener('click', function () { if (mobile.matches) setOpen(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false, true);
  });
  function onBreakpoint() { if (!mobile.matches && nav.classList.contains('is-open')) setOpen(false); syncInert(); }
  mobile.addEventListener('change', onBreakpoint);
  window.addEventListener('resize', onBreakpoint); // Sicherheitsnetz, falls ein Browser das change-Ereignis auslässt
  syncInert();

  // Name des aktuellen Kapitels im Knopf (das Skript der Seite setzt aria-current beim Scrollen)
  function syncLabel() {
    var a = nav.querySelector('.chapter-tabs__list a[aria-current]');
    label.textContent = a ? ' ' + a.textContent : ''; // Leerzeichen, damit Screenreader „Kapitel Problem“ lesen
  }
  new MutationObserver(syncLabel).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
  syncLabel();
})();

// Weiches Scrollen mit dem Mausrad (Lenis, Wunsch 18.12.2026, auf allen Redesign-Seiten). Touch bleibt nativ.
// Reduzierte Bewegung: aus. Während ein Vollbild-Menü offen ist, steht die Seite; Menüs selbst scrollen normal.
document.addEventListener('DOMContentLoaded', function () {
  if (!window.Lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lenis = new Lenis({ autoRaf: true, lerp: 0.1, anchors: true });
  window.lenis = lenis;
  document.querySelectorAll('.top__panel, .chapter-tabs__panel').forEach(function (p) { p.setAttribute('data-lenis-prevent', ''); });
  var root = document.documentElement;
  new MutationObserver(function () { if (root.classList.contains('is-menu-open')) lenis.stop(); else lenis.start(); })
    .observe(root, { attributes: true, attributeFilter: ['class'] });
});
