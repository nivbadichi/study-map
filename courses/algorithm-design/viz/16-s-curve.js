/* Chapter 16: the S-curve 1 - (1 - t^r)^b with sliders for b, r, the wanted threshold s and a pair's similarity t.
   Default = the lecture's banding example (finding-similar-items-1.pdf, pp. 41-48): b = 20, r = 5, s = 0.8, t = 0.8. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="16-s-curve"]');
  if (!root) return;

  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var LECTURE = { b: 20, r: 5, s: 0.8, t: 0.8 };
  var st = { b: LECTURE.b, r: LECTURE.r, s: LECTURE.s, t: LECTURE.t };
  var shown = { b: st.b, r: st.r };        /* what the curve draws (differs from st only while it glides) */
  var raf = 0;

  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') e.className = props[k];
      else if (k === 'text') e.textContent = props[k];
      else if (k === 'html') e.innerHTML = props[k];
      else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function svg(tag, attrs, style, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (style) e.setAttribute('style', style);
    if (parent) parent.appendChild(e);
    return e;
  }
  /* cubic-bezier(.23, 1, .32, 1), the site's --ease-out, for the one JS-driven glide */
  function easeOut(x) {
    var lo = 0, hi = 1, t = x;
    function bz(a, b, u) { return 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u; }
    for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bz(0.23, 0.32, t) < x) lo = t; else hi = t; }
    return bz(1, 1, t);
  }

  function P(t, b, r) { return 1 - Math.pow(1 - Math.pow(t, r), b); }
  function thr(b, r) { return Math.pow(1 / b, 1 / r); }
  function fmt(x) {
    if (x <= 0) return '0';
    if (x >= 1) return '1';
    if (x < 0.1) return x.toPrecision(3);
    if (x > 0.99) {                                   /* show how far from 1 it is */
      var d = Math.max(4, Math.ceil(-Math.log10(1 - x)) + 1);
      return x.toFixed(Math.min(d, 8));
    }
    return x.toFixed(3);
  }
  function pct(x) {
    var p = x * 100;
    if (p > 99 && p < 100) return p.toFixed(Math.min(6, Math.max(1, Math.ceil(-Math.log10(100 - p)) + 1))) + '%';
    return (p >= 10 ? p.toFixed(1) : p >= 0.1 ? p.toFixed(2) : p > 0 ? p.toPrecision(2) : '0') + '%';
  }

  /* ---------- the plot ---------- */
  var W = 340, H = 236, X0 = 40, X1 = 326, Y0 = 200, Y1 = 14;
  function X(t) { return X0 + t * (X1 - X0); }
  function Y(p) { return Y0 - p * (Y0 - Y1); }
  var plot = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'עקומת ה-S: ההסתברות שזוג יהיה זוג מועמד כפונקציה של הדמיון שלו' });
  var TXT = 'font-family:var(--font-mono);font-size:10px;fill:var(--ink-soft)';
  for (var g = 0; g <= 5; g++) {
    var q = g / 5;
    svg('line', { x1: X(q), x2: X(q), y1: Y(0), y2: Y(1) }, 'stroke:var(--line);stroke-width:.7', plot);
    svg('line', { x1: X(0), x2: X(1), y1: Y(q), y2: Y(q) }, 'stroke:var(--line);stroke-width:.7', plot);
    svg('text', { x: X(q), y: Y0 + 14, 'text-anchor': 'middle' }, TXT, plot).textContent = q === 0 ? '0' : q === 1 ? '1' : '.' + (g * 2);
    svg('text', { x: X0 - 6, y: Y(q) + 3.5, 'text-anchor': 'end' }, TXT, plot).textContent = q === 0 ? '0' : q === 1 ? '1' : '.' + (g * 2);
  }
  svg('text', { x: (X0 + X1) / 2, y: H - 4, 'text-anchor': 'middle' }, TXT, plot).textContent = 't = sim(C1, C2)';
  var fpArea = svg('path', {}, 'fill:var(--sage);opacity:.32', plot);
  var fnArea = svg('path', {}, 'fill:var(--dusty-blue);opacity:.28', plot);
  svg('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1) }, 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:3 4;opacity:.7', plot);
  var sLine = svg('line', { y1: Y(0), y2: Y(1) }, 'stroke:var(--err);stroke-width:1.6', plot);
  var sLabel = svg('text', { y: Y(0.06), 'text-anchor': 'start' }, 'font-family:var(--font-mono);font-size:10px;fill:var(--err)', plot);
  var thLine = svg('line', { y1: Y(0), y2: Y(1) }, 'stroke:var(--ink);stroke-width:1;stroke-dasharray:2 3', plot);
  var curve = svg('path', {}, 'fill:none;stroke:var(--ink);stroke-width:2.6;stroke-linejoin:round', plot);
  var tGuide = svg('path', {}, 'fill:none;stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:3 3', plot);
  var dot = svg('circle', { r: 5.5 }, 'fill:var(--hl);stroke:var(--ink);stroke-width:1.6', plot);

  var stage = h('div', { class: 'viz-stage' }, [plot]);

  function swatch(style, text) {
    var sw = h('span', { 'aria-hidden': 'true' });
    sw.style.cssText = 'display:inline-block;width:14px;height:10px;border-radius:3px;margin-inline-end:.35rem;vertical-align:middle;' + style;
    var item = h('span', { class: 'viz-label', html: text });
    item.insertBefore(sw, item.firstChild);
    return item;
  }
  var legend = h('div', { class: 'viz-row' }, [
    swatch('background:var(--sage);opacity:.6', 'חיוביים שגויים'),
    swatch('background:var(--dusty-blue);opacity:.55', 'שליליים שגויים'),
    swatch('background:var(--err);height:3px', 'הסף הרצוי <span dir="ltr">s</span>'),
    swatch('border-top:2px dotted var(--ink);height:0', '<span dir="ltr">(1/b)<sup>1/r</sup></span>')
  ]);
  legend.style.marginTop = '.4rem';
  legend.style.gap = '.4rem 1rem';

  /* ---------- sliders ---------- */
  /* label and value on one line, the slider under them: it keeps the slider wide on a phone */
  function slider(id, label, min, max, step) {
    var inp = h('input', { type: 'range', class: 'viz-range', id: id, min: min, max: max, step: step || '1', dir: 'ltr' });
    inp.style.display = 'block';
    var out = h('output', { for: id, dir: 'ltr' });
    out.style.fontFamily = 'var(--font-mono)';
    out.style.fontSize = '.85rem';
    var head = h('div', null, [h('label', { class: 'viz-label', for: id, html: label }), out]);
    head.style.cssText = 'display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap';
    var row = h('div', null, [head, inp]);
    row.style.marginTop = '.6rem';
    return { inp: inp, out: out, row: row };
  }
  var sb = slider('v16-b', 'מספר הרצועות <span dir="ltr">b</span>', '1', '50', '1');
  var sr = slider('v16-r', 'שורות ברצועה <span dir="ltr">r</span>', '1', '10', '1');
  var ss = slider('v16-s', 'הסף הרצוי <span dir="ltr">s</span>', '0.05', '0.95', '0.05');
  var stt = slider('v16-t', 'הדמיון של הזוג <span dir="ltr">t</span>', '0', '1', '0.01');

  var PRESETS = [{ b: 20, r: 5, note: 'הטבלה' }, { b: 10, r: 5, note: 'הגרף' }, { b: 15, r: 5, note: 'פחות רצועות' }];
  var presetBtns = PRESETS.map(function (p) {
    var btn = h('button', { type: 'button', class: 'viz-btn',
      html: '<span dir="ltr">b = ' + p.b + ', r = ' + p.r + '</span> · ' + p.note });
    btn.addEventListener('click', function (e) { goTo(p.b, p.r, e.detail > 0); });
    return btn;
  });
  var btnReset = h('button', { type: 'button', class: 'viz-btn', text: 'איפוס' });
  btnReset.addEventListener('click', function () {
    st.s = LECTURE.s; st.t = LECTURE.t;
    goTo(LECTURE.b, LECTURE.r, false);
  });

  var readout = h('div', { class: 'viz-readout' });
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' });

  root.appendChild(stage);
  root.appendChild(legend);
  [sb, sr, ss, stt].forEach(function (x) { root.appendChild(x.row); });
  root.appendChild(h('div', { class: 'viz-controls', role: 'group', 'aria-label': 'דוגמאות מהשקפים' }, presetBtns));
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(h('div', { class: 'viz-controls' }, [btnReset]));

  /* ---------- drawing ---------- */
  var STEPS = 120;
  function curvePts(b, r, from, to) {
    var pts = [];
    for (var i = 0; i <= STEPS; i++) {
      var t = from + (to - from) * i / STEPS;
      pts.push(X(t).toFixed(2) + ' ' + Y(P(t, b, r)).toFixed(2));
    }
    return pts;
  }
  function area(f, b, r, lo, hi) {           /* integral of f(P) over [lo, hi], Simpson's rule */
    var n = 200, dx = (hi - lo) / n, sum = 0;
    if (hi <= lo) return 0;
    for (var i = 0; i <= n; i++) {
      var w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
      sum += w * f(P(lo + i * dx, b, r));
    }
    return sum * dx / 3;
  }

  function draw() {
    var b = shown.b, r = shown.r, s = st.s, t = st.t;
    curve.setAttribute('d', 'M' + curvePts(b, r, 0, 1).join(' L'));
    fpArea.setAttribute('d', 'M' + X(0) + ' ' + Y(0) + ' L' + curvePts(b, r, 0, s).join(' L') + ' L' + X(s) + ' ' + Y(0) + 'Z');
    fnArea.setAttribute('d', 'M' + curvePts(b, r, s, 1).join(' L') + ' L' + X(1) + ' ' + Y(1) + ' L' + X(s) + ' ' + Y(1) + 'Z');
    sLine.setAttribute('x1', X(s)); sLine.setAttribute('x2', X(s));
    sLabel.setAttribute('x', X(s) + 4); sLabel.textContent = 's';
    var th = thr(b, r);
    thLine.setAttribute('x1', X(th)); thLine.setAttribute('x2', X(th));
    var p = P(t, b, r);
    dot.setAttribute('cx', X(t)); dot.setAttribute('cy', Y(p));
    tGuide.setAttribute('d', 'M' + X(t) + ' ' + Y(0) + ' V' + Y(p) + ' H' + X(0));
  }

  function text() {
    var b = st.b, r = st.r, s = st.s, t = st.t;
    var tr = Math.pow(t, r), none = Math.pow(1 - tr, b), p = 1 - none, th = thr(b, r);
    var fp = area(function (x) { return x; }, b, r, 0, s);
    var fn = area(function (x) { return 1 - x; }, b, r, s, 1);
    readout.textContent =
      'rows of M = b·r = ' + (b * r) + '\n' +
      't^r = ' + t.toFixed(2) + '^' + r + ' = ' + fmt(tr) + '\n' +
      '(1 − t^r)^b = ' + fmt(none) + '\n' +
      '1 − (1 − t^r)^b = ' + fmt(p) + '\n' +
      '(1/b)^(1/r) ≈ ' + th.toFixed(3) + '\n' +
      'green area (FP) = ' + fmt(fp) + '\n' +
      'blue area (FN) = ' + fmt(fn);
    var where = t >= s
      ? 'הזוג דומה לפחות כמו הסף הרצוי, ולכן אנחנו רוצים שייצא מועמד: הוא יוצא בהסתברות ' + pct(p) + ', ומפוספס (שלילי שגוי) ב-' + pct(none) + '.'
      : 'הזוג פחות דומה מהסף הרצוי, ולכן לא היינו רוצים שייצא מועמד: הוא יוצא בכל זאת (חיובי שגוי) בהסתברות ' + pct(p) + '.';
    note.innerHTML = 'זוג עם דמיון <span dir="ltr">t = ' + t.toFixed(2) + '</span>. ' + where +
      ' העקומה קופצת בערך ב-<span dir="ltr">' + th.toFixed(2) + '</span>.';
    sb.inp.value = String(b); sb.out.textContent = 'b = ' + b;
    sr.inp.value = String(r); sr.out.textContent = 'r = ' + r;
    ss.inp.value = String(s); ss.out.textContent = 's = ' + s.toFixed(2);
    stt.inp.value = String(t); stt.out.textContent = 't = ' + t.toFixed(2);
    PRESETS.forEach(function (pr, i) { presetBtns[i].setAttribute('aria-pressed', String(pr.b === b && pr.r === r)); });
  }

  /* a preset press glides the curve from the old (b, r) to the new one, so you see which way it moved */
  function goTo(b, r, animate) {
    cancelAnimationFrame(raf);
    var from = { b: shown.b, r: shown.r };
    st.b = b; st.r = r;
    text();
    if (!animate || REDUCED || (from.b === b && from.r === r)) { shown.b = b; shown.r = r; draw(); return; }
    var t0 = performance.now(), DUR = 260;
    (function frame(now) {
      var k = Math.min(1, (now - t0) / DUR), e = easeOut(k);
      shown.b = from.b + (b - from.b) * e;
      shown.r = from.r + (r - from.r) * e;
      draw();
      if (k < 1) raf = requestAnimationFrame(frame); else { shown.b = b; shown.r = r; draw(); }
    })(t0);
  }

  function fromSliders() {
    cancelAnimationFrame(raf);
    st.b = Number(sb.inp.value); st.r = Number(sr.inp.value);
    st.s = Number(ss.inp.value); st.t = Number(stt.inp.value);
    shown.b = st.b; shown.r = st.r;
    text(); draw();
  }
  [sb, sr, ss, stt].forEach(function (x) { x.inp.addEventListener('input', fromSliders); });

  text(); draw();
})();
