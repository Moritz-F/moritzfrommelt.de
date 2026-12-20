// Case Study Second Brain: Verdichtungs-Demo, nachgebaut aus der App (Seite „So funktioniert's“).
// Ohne Skript steht der Stand Ebene 3 da. Mit Skript läuft die Demo in Schleife, sobald sie im Bild ist;
// ein Klick auf eine Ebene hält sie an. Bei reduzierter Bewegung läuft nichts von selbst.
(function () {
  var demo = document.querySelector('.sb-demo');
  if (!demo) return;
  var steps = Array.prototype.slice.call(demo.querySelectorAll('.sb-demo__step'));
  var rows = Array.prototype.slice.call(demo.querySelectorAll('.sb-demo__row'));
  var toggle = demo.querySelector('.sb-demo__toggle');
  var stage = demo.querySelector('.sb-demo__stage');
  var bars = Array.prototype.slice.call(demo.parentNode.querySelectorAll('.sb-demo__progress b'));
  var progress = demo.parentNode.querySelector('.sb-demo__progress');
  var summary = demo.querySelector('.sb-demo__summary p');
  var fullText = summary.getAttribute('data-text');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = { 1: 1600, 2: 2200, 3: 2200, 4: 4200 };
  var step = 1, auto = !reduced, inView = false, timer = null, typer = null;

  function type() {
    clearInterval(typer);
    if (reduced) { summary.textContent = fullText; return; }
    var n = 0;
    summary.innerHTML = '<span class="sb-demo__caret"></span>';
    typer = setInterval(function () {
      n += 2;
      summary.textContent = fullText.slice(0, n);
      if (n < fullText.length) summary.insertAdjacentHTML('beforeend', '<span class="sb-demo__caret"></span>');
      else clearInterval(typer);
    }, 22);
  }

  function render() {
    demo.setAttribute('data-step', step);
    steps.forEach(function (b, i) {
      var n = i + 1;
      b.classList.toggle('is-done', n < step);
      if (n === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    progress.hidden = !auto;
    bars.forEach(function (t, i) {
      var n = i + 1;
      t.style.transition = 'none';
      t.style.transform = 'scaleX(' + (n < step ? 1 : 0) + ')';
      if (n === step && auto && inView) {
        t.getBoundingClientRect(); // Neustart der Übergangs-Animation erzwingen
        t.style.transition = 'transform ' + DUR[n] + 'ms linear';
        t.style.transform = 'scaleX(1)';
      }
    });
    rows.forEach(function (r, i) { r.classList.toggle('is-on', step >= i + 1); });
    if (step === 4) type(); else { clearInterval(typer); summary.textContent = ''; }
    toggle.textContent = auto ? 'Anhalten' : 'Automatisch abspielen';
  }

  function schedule() {
    clearTimeout(timer);
    if (!auto || !inView) return;
    timer = setTimeout(function () { step = step >= 4 ? 1 : step + 1; render(); schedule(); }, DUR[step]);
  }

  steps.forEach(function (b, i) {
    b.addEventListener('click', function () { auto = false; step = i + 1; render(); schedule(); });
  });
  toggle.addEventListener('click', function () { auto = !auto; render(); schedule(); });
  if (!reduced) toggle.hidden = false;

  // Feste Höhe: jede Ebene einmal ohne Übergang messen, die höchste gilt (auch nach Größenänderung)
  function measure() {
    var keep = demo.getAttribute('data-step'), max = 0;
    demo.classList.add('is-measuring');
    stage.style.minHeight = '';
    summary.textContent = fullText; // mit Schreibmarke messen, sie kann eine Zeile mehr brauchen
    summary.insertAdjacentHTML('beforeend', '<span class="sb-demo__caret"></span>');
    [1, 2, 3, 4].forEach(function (n) { demo.setAttribute('data-step', n); max = Math.max(max, stage.offsetHeight); });
    demo.setAttribute('data-step', keep);
    summary.textContent = step === 4 ? fullText : '';
    stage.style.minHeight = max + 'px';
    stage.offsetHeight;
    demo.classList.remove('is-measuring');
  }
  var rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(measure, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  step = 1;
  render();
  measure();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      render(); schedule();
    }, { threshold: 0.4 }).observe(demo);
  } else { inView = true; schedule(); }
})();

// Vorher/Nachher-Umschalter: zeigt ein Bild in voller Breite, die Knöpfe wechseln. Ohne Skript stehen beide untereinander.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.sb-switch'), function (fig) {
    var tabs = fig.querySelector('.sb-switch__tabs');
    var buttons = tabs.querySelectorAll('button');
    function show(side) {
      fig.setAttribute('data-show', side);
      Array.prototype.forEach.call(buttons, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-side') === side)); });
    }
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-side')); });
    });
    tabs.hidden = false;
    fig.classList.add('is-ready');
    show(fig.getAttribute('data-show') || 'after');
  });
})();
