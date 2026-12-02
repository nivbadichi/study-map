/* 23 · פרדוקס יום ההולדת: הסתברות התנגשות מול מספר הדגימות, B = 10^6 (c4-crypto-4.pdf, עמ׳ 10–11) */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="23-birthday"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var B = 1e6;               // the slide's example: one million possible values
  var NMAX = 5000;           // the slide's axis runs to 5000 samples
  var DEFAULT_N = 1200;      // n = 1.2 * sqrt(B), the theorem's point
  var W = 360, H = 210, L = 40, R = 22, T = 12, BOT = 34;
  var PW = W - L - R, PH = H - T - BOT;

  // exact Pr[some two equal] = 1 - prod_{i=1}^{n-1} (1 - i/B), kept as a running log-sum
  var logAll = new Float64Array(NMAX + 1);
  for (var i = 1; i <= NMAX; i++) logAll[i] = logAll[i - 1] + Math.log(1 - (i - 1) / B);
  function prob(n) { return n < 2 ? 0 : 1 - Math.exp(logAll[n]); }
  function x(n) { return L + (n / NMAX) * PW; }
  function y(p) { return T + (1 - p) * PH; }

  function svg(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (style) e.setAttribute('style', style);
    return e;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(n) { return n.toLocaleString('en-US'); }

  // ---- stage ----
  var stage = el('div', 'viz-stage');
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'עקומת הסתברות ההתנגשות מול מספר הדגימות, עבור מיליון ערכים אפשריים' });
  var mono = 'font-family: var(--font-mono); font-size: 11px; fill: var(--ink-soft);';

  // grid + axes
  [0, 0.5, 0.9, 1].forEach(function (p) {
    s.appendChild(svg('line', { x1: L, x2: W - R, y1: y(p), y2: y(p) },
      'stroke: var(--line); stroke-width: 1;' + (p === 0.5 || p === 0.9 ? ' stroke-dasharray: 3 4;' : '')));
    var t = svg('text', { x: L - 6, y: y(p) + 4, 'text-anchor': 'end' }, mono);
    t.textContent = p === 0 ? '0' : p === 1 ? '1' : String(p);
    s.appendChild(t);
  });
  [0, 1000, 2000, 3000, 4000, 5000].forEach(function (n) {
    var t = svg('text', { x: x(n), y: H - BOT + 16, 'text-anchor': 'middle' }, mono);
    t.textContent = fmt(n);
    s.appendChild(t);
  });
  var xl = svg('text', { x: W - R, y: H - 4, 'text-anchor': 'end' }, mono);
  xl.textContent = 'n (samples)';
  s.appendChild(xl);

  // the curve
  var d = '';
  for (var n = 0; n <= NMAX; n += 20) d += (n ? 'L' : 'M') + x(n).toFixed(1) + ' ' + y(prob(n)).toFixed(1);
  s.appendChild(svg('path', { d: d, fill: 'none' }, 'stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round;'));

  // rug of simulated first collisions (filled on demand)
  var rug = svg('g', {});
  s.appendChild(rug);

  // the moving marker
  var vline = svg('line', { y1: T, y2: H - BOT }, 'stroke: var(--ink); stroke-width: 1.2;');
  var hline = svg('line', { x1: L }, 'stroke: var(--ink); stroke-width: 1; stroke-dasharray: 2 3; opacity: .55;');
  var dot = svg('circle', { r: 5.5 }, 'fill: var(--hl); stroke: var(--ink); stroke-width: 1.5;');
  s.appendChild(hline); s.appendChild(vline); s.appendChild(dot);
  stage.appendChild(s);
  root.appendChild(stage);

  // ---- controls ----
  var row = el('div', 'viz-row');
  row.style.marginTop = '.75rem';
  var lab = el('label', 'viz-label', 'מספר דגימות n');
  lab.htmlFor = 'viz23-n';
  var range = el('input', 'viz-range');
  range.type = 'range'; range.id = 'viz23-n';
  range.min = '0'; range.max = String(NMAX); range.step = '50'; range.value = String(DEFAULT_N);
  range.setAttribute('dir', 'ltr');
  row.appendChild(lab); row.appendChild(range);
  root.appendChild(row);

  var readout = el('div', 'viz-readout');
  readout.setAttribute('aria-live', 'polite');
  root.appendChild(readout);

  var controls = el('div', 'viz-controls');
  var drawBtn = el('button', 'viz-btn primary', 'הגרילו עד התנגשות');
  drawBtn.type = 'button';
  var resetBtn = el('button', 'viz-btn', 'איפוס');
  resetBtn.type = 'button';
  controls.appendChild(drawBtn); controls.appendChild(resetBtn);
  root.appendChild(controls);

  var note = el('p', 'viz-note');
  root.appendChild(note);

  // ---- state ----
  var runs = [];

  function render() {
    var n = +range.value, p = prob(n);
    vline.setAttribute('x1', x(n)); vline.setAttribute('x2', x(n));
    hline.setAttribute('x2', x(n)); hline.setAttribute('y1', y(p)); hline.setAttribute('y2', y(p));
    dot.setAttribute('cx', x(n)); dot.setAttribute('cy', y(p));
    range.setAttribute('aria-valuetext', n + ' דגימות, הסתברות ' + p.toFixed(2));

    var lines = 'B = 10^6,  sqrt(B) = 1000' +
      '\nn = ' + fmt(n) + ',  n/sqrt(B) = ' + (n / 1000).toFixed(2) +
      '\nPr[two equal] = ' + p.toFixed(3);
    if (runs.length) {
      var sorted = runs.slice().sort(function (a, b) { return a - b; });
      lines += '\nruns: ' + runs.length + ',  last: ' + fmt(runs[runs.length - 1]) +
        '\nmedian of runs: ' + fmt(sorted[Math.floor((sorted.length - 1) / 2)]);
    }
    readout.textContent = lines;

    var pct = Math.round(p * 100);
    if (n === DEFAULT_N) {
      note.textContent = 'זו הנקודה מהמשפט: n = 1.2 · √B = 1200. מתוך מיליון ערכים אפשריים, הסיכוי לשתי דגימות שוות כבר מעל חצי.';
    } else if (n < 2) {
      note.textContent = 'עם דגימה אחת או בלי דגימות אין זוג שיכול להתנגש.';
    } else {
      note.textContent = fmt(n) + ' דגימות מתוך מיליון ערכים אפשריים נותנות סיכוי של בערך ' + pct +
        '% לשתיים שוות. ' + (n < 1000 ? 'עדיין מתחת לשורש של B.' : n < 2200 ? 'בסביבת השורש של B העקומה מטפסת הכי מהר.' : 'הרבה פחות ממיליון, וההתנגשות כמעט ודאית.');
    }
  }

  // one experiment: draw uniform values from {1..B} until the first repeat
  function drawOnce() {
    var seen = new Set(), k = 0;
    while (true) {
      var v = 1 + Math.floor(Math.random() * B);
      k++;
      if (seen.has(v)) return k;
      seen.add(v);
    }
  }

  drawBtn.addEventListener('click', function () {
    var k = drawOnce();
    runs.push(k);
    var px = x(Math.min(k, NMAX));
    var tick = svg('line', { x1: px, x2: px, y1: H - BOT - 10, y2: H - BOT },
      'stroke: var(--err); stroke-width: 2; stroke-linecap: round; opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(.3); transition: opacity .22s var(--ease-out), transform .22s var(--ease-out);');
    rug.appendChild(tick);
    if (rug.childNodes.length > 60) rug.removeChild(rug.firstChild);
    // older ticks fade back so the newest one reads as "this run"
    for (var i = 0; i < rug.childNodes.length - 1; i++) rug.childNodes[i].style.opacity = '.45';
    requestAnimationFrame(function () { tick.style.opacity = '1'; tick.style.transform = 'scaleY(1)'; });
    render();
    note.textContent = 'בהגרלה הזו ההתנגשות הראשונה הגיעה בדגימה ' + fmt(k) +
      '. כל קו אדום על הציר הוא הגרלה אחת; לחצו עוד כמה פעמים וראו איפה הם מתקבצים.';
  });

  resetBtn.addEventListener('click', function () {
    runs = [];
    while (rug.firstChild) rug.removeChild(rug.firstChild);
    range.value = String(DEFAULT_N);
    render();
  });

  range.addEventListener('input', render);
  render();
})();
