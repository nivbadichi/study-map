/* Chapter 18: random hyperplanes for cosine distance (finding-similar-items-2.pdf, pp. 20-22).
   Two vectors x, y at angle θ; a hyperplane through the origin with normal v; h_v(p) = +1 if v·p ≥ 0, else -1.
   Draw random hyperplanes and watch the share with h(x) = h(y) approach 1 − θ/π.
   Default = the slide's first case: the hyperplane of v leaves x and y on the same side. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="18-hyperplanes"]');
  if (!root) return;

  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var AX = 20;                                   /* direction of x, degrees */
  var START = { theta: 45, phi: 100 };
  var st = { theta: START.theta, phi: START.phi, draws: 0, same: 0 };
  var shownPhi = st.phi, raf = 0;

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
  /* cubic-bezier(.23, 1, .32, 1), the site's --ease-out */
  function easeOut(x) {
    var lo = 0, hi = 1, t = x;
    function bz(a, b, u) { return 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u; }
    for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bz(0.23, 0.32, t) < x) lo = t; else hi = t; }
    return bz(1, 1, t);
  }
  var RAD = Math.PI / 180;
  function side(phi, ang) { return Math.cos((phi - ang) * RAD) >= -1e-9 ? 1 : -1; }   /* sign of v·p */
  function sgn(x) { return x > 0 ? '+1' : '−1'; }

  /* ---------- the drawing (math angles, counter-clockwise; SVG y points down) ---------- */
  var W = 300, H = 270, CX = 150, CY = 140, R = 104;
  function pt(ang, len) { return [CX + len * Math.cos(ang * RAD), CY - len * Math.sin(ang * RAD)]; }
  var pic = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'שני וקטורים x ו-y, ועל-מישור דרך הראשית עם וקטור נורמל v' });
  var clipId = 'v18-clip';
  var defs = svg('defs', {}, null, pic);
  var clip = svg('clipPath', { id: clipId }, null, defs);
  svg('circle', { cx: 0, cy: 0, r: R + 22 }, null, clip);   /* in the hyperplane group's own frame */
  svg('circle', { cx: CX, cy: CY, r: R + 22 }, 'fill:none;stroke:var(--line);stroke-width:1', pic);

  /* the hyperplane group is drawn in v's frame and rotated as one piece */
  var plane = svg('g', {}, null, pic);
  var clipped = svg('g', { 'clip-path': 'url(#' + clipId + ')' }, null, plane);
  svg('rect', { x: 0, y: -150, width: 150, height: 300 }, 'fill:var(--hl-soft)', clipped);
  svg('line', { x1: 0, y1: -140, x2: 0, y2: 140 }, 'stroke:var(--ink);stroke-width:1.6;stroke-dasharray:6 5', clipped);
  svg('line', { x1: 0, y1: 0, x2: 44, y2: 0 }, 'stroke:var(--ink);stroke-width:2', plane);
  svg('path', { d: 'M44 -5 L54 0 L44 5 Z' }, 'fill:var(--ink)', plane);
  var vLab = svg('text', { 'text-anchor': 'middle' }, 'font-family:var(--font-mono);font-size:13px;font-weight:700;fill:var(--ink)', pic);
  vLab.textContent = 'v';

  var arc = svg('path', {}, 'fill:none;stroke:var(--accent);stroke-width:2.2', pic);
  var thLab = svg('text', { 'text-anchor': 'middle' }, 'font-family:var(--font-mono);font-size:12px;fill:var(--ink)', pic);
  function vector(name) {
    var line = svg('line', { x1: CX, y1: CY }, 'stroke:var(--ink);stroke-width:2.4;stroke-linecap:round', pic);
    var tip = svg('circle', { r: 7 }, 'stroke:var(--ink);stroke-width:1.8', pic);
    var lab = svg('text', { 'text-anchor': 'middle' }, 'font-family:var(--font-mono);font-size:13px;fill:var(--ink)', pic);
    return { line: line, tip: tip, lab: lab, name: name };
  }
  var vx = vector('x'), vy = vector('y');
  svg('circle', { cx: CX, cy: CY, r: 2.5 }, 'fill:var(--ink)', pic);

  var stage = h('div', { class: 'viz-stage' }, [pic]);
  stage.style.maxWidth = '22rem';
  stage.style.margin = '0 auto';
  var legend = h('p', { class: 'viz-label', html: 'האזור המודגש הוא הצד שבו <span dir="ltr">v·p ≥ 0</span>, כלומר הדלי <span dir="ltr">+1</span>. נקודה מלאה בדלי <span dir="ltr">+1</span>, נקודה ריקה בדלי <span dir="ltr">−1</span>.' });
  legend.style.textAlign = 'center';
  legend.style.margin = '.3rem 0 0';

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
  var sTheta = slider('v18-theta', 'הזווית בין <span dir="ltr">x</span> ל-<span dir="ltr">y</span>', '0', '180');
  var sPhi = slider('v18-phi', 'הכיוון של <span dir="ltr">v</span>', '0', '359');

  var btnOne = h('button', { type: 'button', class: 'viz-btn primary', text: 'על-מישור אקראי' });
  var btnMany = h('button', { type: 'button', class: 'viz-btn', text: 'עוד 100 הגרלות' });
  var btnReset = h('button', { type: 'button', class: 'viz-btn', text: 'איפוס' });
  var readout = h('div', { class: 'viz-readout' });
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' });

  root.appendChild(stage);
  root.appendChild(legend);
  root.appendChild(sTheta.row);
  root.appendChild(sPhi.row);
  root.appendChild(h('div', { class: 'viz-controls' }, [btnOne, btnMany, btnReset]));
  root.appendChild(readout);
  root.appendChild(note);

  function drawPlane(phi) {
    plane.setAttribute('transform', 'translate(' + CX + ' ' + CY + ') rotate(' + (-phi) + ')');
    var p = pt(phi, 64);
    vLab.setAttribute('x', p[0].toFixed(1)); vLab.setAttribute('y', (p[1] + 4.5).toFixed(1));
  }
  function drawVector(vec, ang, phi) {
    var p = pt(ang, R), l = pt(ang, R + 16);
    vec.line.setAttribute('x2', p[0].toFixed(1)); vec.line.setAttribute('y2', p[1].toFixed(1));
    vec.tip.setAttribute('cx', p[0].toFixed(1)); vec.tip.setAttribute('cy', p[1].toFixed(1));
    vec.tip.style.fill = side(phi, ang) > 0 ? 'var(--hl)' : 'var(--surface)';
    vec.lab.setAttribute('x', l[0].toFixed(1)); vec.lab.setAttribute('y', (l[1] + 4.5).toFixed(1));
    vec.lab.textContent = vec.name;
  }
  function draw(phi) {
    var ay = AX + st.theta;
    drawPlane(phi);
    drawVector(vx, AX, phi);
    drawVector(vy, ay, phi);
    var a = pt(AX, 34), b = pt(ay, 34);
    arc.setAttribute('d', st.theta < 1 ? '' : 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) +
      ' A34 34 0 0 0 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1));
    var m = pt(AX + st.theta / 2, 50);
    thLab.setAttribute('x', m[0].toFixed(1)); thLab.setAttribute('y', (m[1] + 4).toFixed(1));
    thLab.textContent = 'θ';
  }

  function text() {
    var hx = side(st.phi, AX), hy = side(st.phi, AX + st.theta), p = 1 - st.theta / 180;
    sTheta.inp.value = String(st.theta); sTheta.out.textContent = 'θ = ' + st.theta + '°';
    sPhi.inp.value = String(st.phi); sPhi.out.textContent = st.phi + '°';
    readout.textContent =
      'θ = ' + st.theta + '°    1 − θ/π = ' + p.toFixed(3) + '\n' +
      'h(x) = ' + sgn(hx) + '    h(y) = ' + sgn(hy) + '\n' +
      'draws = ' + st.draws + '    h(x) = h(y): ' + st.same +
      (st.draws ? '\nshare = ' + (st.same / st.draws).toFixed(3) : '');
    var now = hx === hy
      ? 'העל-מישור לא עובר בתוך הזווית שבין <span dir="ltr">x</span> ל-<span dir="ltr">y</span>: שתיהן באותו צד, <span dir="ltr">h(x) = h(y)</span>, אותו דלי.'
      : 'העל-מישור עובר בתוך הזווית <span dir="ltr">θ</span>: <span dir="ltr">x</span> ו-<span dir="ltr">y</span> בצדדים שונים, <span dir="ltr">h(x) ≠ h(y)</span>.';
    var tally = st.draws
      ? ' אחרי ' + (st.draws === 1 ? 'הגרלה אחת' : st.draws + ' הגרלות') + ', החלק שבו <span dir="ltr">h(x) = h(y)</span> הוא <span dir="ltr">' + (st.same / st.draws).toFixed(3) +
        '</span>, והטענה בשקף צופה <span dir="ltr">1 − θ/π = ' + p.toFixed(3) + '</span>.'
      : '';
    note.innerHTML = now + tally;
  }

  function drawOne() {
    var phi = Math.floor(Math.random() * 360);
    st.draws++;
    if (side(phi, AX) === side(phi, AX + st.theta)) st.same++;
    return phi;
  }

  function settle(animate) {
    cancelAnimationFrame(raf);
    text();
    var to = st.phi, from = shownPhi;
    var delta = ((to - from) % 360 + 540) % 360 - 180;       /* the short way round */
    if (!animate || REDUCED || delta === 0) { shownPhi = to; draw(to); return; }
    var t0 = performance.now(), DUR = 240;
    (function frame(now) {
      var k = Math.min(1, (now - t0) / DUR);
      shownPhi = from + delta * easeOut(k);
      draw(shownPhi);
      if (k < 1) raf = requestAnimationFrame(frame); else { shownPhi = to; draw(to); }
    })(t0);
  }

  btnOne.addEventListener('click', function (e) {
    st.phi = drawOne();
    settle(e.detail > 0);   /* the plane turns only for a pointer press, never for the keyboard */
  });
  btnMany.addEventListener('click', function () {
    var phi = st.phi;
    for (var i = 0; i < 100; i++) phi = drawOne();
    st.phi = phi;
    settle(false);
  });
  btnReset.addEventListener('click', function () {
    st = { theta: START.theta, phi: START.phi, draws: 0, same: 0 };
    settle(false);
  });
  sTheta.inp.addEventListener('input', function () {
    st.theta = Number(sTheta.inp.value);
    st.draws = 0; st.same = 0;              /* a new angle is a new experiment */
    settle(false);
  });
  sPhi.inp.addEventListener('input', function () {
    st.phi = Number(sPhi.inp.value);
    settle(false);
  });

  settle(false);
})();
