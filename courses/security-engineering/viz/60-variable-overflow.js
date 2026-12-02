/* 60 · Variable overflow: gets() copies the whole line into an 8-cell buffer; the 9th character lands on auth.
   Built on s1-secure-coding.pdf pp. 7-10 (supplied_password[8], auth right after it, the input "aaaaaaaa1").
   Abstract cells only; plain script, no library; colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="60-variable-overflow"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function paint(n, styles) { Object.keys(styles).forEach(function (k) { n.style[k] = styles[k]; }); return n; }

  var LECTURE = 'aaaaaaaa1';          // the input typed in the lecture's video
  var BUF = 8, CELLS = 10, W = 30, GAP = 2, X0 = 10, Y0 = 34;
  var MONO = 'var(--font-mono)';
  var TR = 'fill .16s var(--ease-out), stroke .16s var(--ease-out)';

  // ---------- the drawing ----------
  var s = svg('svg', { viewBox: '0 0 340 196', role: 'img' });
  s.setAttribute('direction', 'ltr');
  s.appendChild(paint(svg('text', { x: X0, y: 20, 'font-size': 11 }, 'memory →'), { fill: 'var(--ink-soft)', fontFamily: MONO }));
  var cells = [];
  for (var i = 0; i < CELLS; i++) {
    var x = X0 + i * (W + GAP);
    var r = svg('rect', { x: x, y: Y0, width: W, height: 40, rx: 4, 'stroke-width': 1.5 });
    if (i === CELLS - 1) r.setAttribute('stroke-dasharray', '4 3');
    paint(r, { transition: TR });
    var t = svg('text', { x: x + W / 2, y: Y0 + 26, 'text-anchor': 'middle', 'font-size': 15 });
    paint(t, { fontFamily: MONO, fontWeight: '600' });
    s.appendChild(r);
    s.appendChild(t);
    cells.push({ r: r, t: t });
  }
  // brackets under the cells, as on the slide
  function bracket(from, to, label, y) {
    var x1 = X0 + from * (W + GAP) + 2, x2 = X0 + to * (W + GAP) + W - 2;
    var d = 'M' + x1 + ' ' + (y - 6) + ' V' + y + ' H' + x2 + ' V' + (y - 6);
    s.appendChild(paint(svg('path', { d: d, fill: 'none', 'stroke-width': 1.2 }), { stroke: 'var(--ink-soft)' }));
    s.appendChild(paint(svg('text', { x: (x1 + x2) / 2, y: y + 15, 'text-anchor': 'middle', 'font-size': 11 }, label), { fill: 'var(--ink-soft)', fontFamily: MONO }));
  }
  bracket(0, BUF - 1, 'supplied_password[8]', 88);
  bracket(BUF, BUF, 'auth', 88);
  bracket(BUF + 1, BUF + 1, '…', 88);

  // the decision the program then makes
  var box = svg('rect', { x: 10, y: 126, width: 320, height: 58, rx: 10, 'stroke-width': 1.5 });
  paint(box, { fill: 'var(--surface-2)', stroke: 'var(--line)', transition: TR });
  s.appendChild(box);
  var line1 = paint(svg('text', { x: 24, y: 149, 'font-size': 12.5 }), { fill: 'var(--ink)', fontFamily: MONO });
  var line2 = paint(svg('text', { x: 24, y: 171, 'font-size': 12.5 }), { fontFamily: MONO, fontWeight: '700', transition: TR });
  s.appendChild(line1);
  s.appendChild(line2);

  var stage = el('div', { class: 'viz-stage' });
  s.style.maxWidth = '500px';   // phone first; on a wide screen the drawing stays at reading size
  s.style.margin = '0 auto';
  stage.appendChild(s);

  var row = el('div', { class: 'viz-row' });
  var lab = el('label', { class: 'viz-label', for: 'viz60-len' });
  var range = el('input', { id: 'viz60-len', class: 'viz-range', type: 'range', min: 0, max: LECTURE.length, step: 1, value: LECTURE.length });
  row.appendChild(lab);
  row.appendChild(range);
  row.style.marginTop = '.75rem';

  var controls = el('div', { class: 'viz-controls' });
  var reset = el('button', { type: 'button', class: 'viz-btn' }, 'איפוס לדוגמה מההרצאה');
  controls.appendChild(reset);

  var readout = el('div', { class: 'viz-readout' });
  var note = el('p', { class: 'viz-note', 'aria-live': 'polite' });

  root.appendChild(stage);
  root.appendChild(row);
  root.appendChild(controls);
  root.appendChild(readout);
  root.appendChild(note);

  // ---------- state ----------
  function update(len) {
    var input = LECTURE.slice(0, len);
    // what gets() leaves in memory: the characters, then the '\0' it adds at the end
    var mem = [];
    for (var i = 0; i < CELLS; i++) mem.push(null);
    for (var j = 0; j < input.length; j++) mem[j] = input[j];
    if (input.length < CELLS) mem[input.length] = '\\0';
    var authByte = mem[BUF];                       // null: never written, still false (0)
    var authTrue = authByte !== null && authByte !== '\\0';

    cells.forEach(function (c, i) {
      var v = mem[i];
      var outside = i >= BUF;
      var written = v !== null;
      var fill = 'var(--surface)', stroke = 'var(--line)', ink = 'var(--ink)';
      if (written && !outside) { fill = 'var(--hl-soft)'; stroke = 'var(--hl-deep)'; }
      if (written && outside) { fill = 'var(--err-bg)'; stroke = 'var(--err)'; ink = 'var(--err-ink)'; }
      if (i === BUF && !written) { fill = 'var(--surface-2)'; stroke = 'var(--ink-soft)'; }
      c.r.style.fill = fill;
      c.r.style.stroke = stroke;
      c.t.style.fill = v === '\\0' ? 'var(--ink-soft)' : ink;
      c.t.style.fontSize = v === '\\0' ? '11px' : '15px';
      c.t.textContent = written ? v : (i === BUF ? '0' : '');
    });

    line1.textContent = 'strcmp(...) == 0 ?  no  (wrong password)';
    line2.textContent = authTrue ? "if (auth): auth = '" + authByte + "' ≠ 0  →  TRUE" : 'if (auth): auth = 0  →  FALSE';
    line2.style.fill = authTrue ? 'var(--err)' : 'var(--ok)';
    box.style.stroke = authTrue ? 'var(--err)' : 'var(--line)';

    var bytes = input.length + 1;
    var over = Math.max(0, bytes - BUF);
    readout.textContent =
      'gets() ← "' + input + '" + \'\\0\'\n' +
      'bytes: ' + bytes + ' · buffer: ' + BUF + ' · past end: ' + over + '\n' +
      'auth: ' + (authTrue ? "'" + authByte + "' (not 0 → true)" : '0 (false)');
    lab.textContent = 'אורך הקלט: ' + input.length + ' תווים';
    range.setAttribute('aria-valuetext', input.length + ' תווים');
    s.setAttribute('aria-label', 'החוצץ supplied_password בשמונה תאים, ואחריו auth. ' + (authTrue ? 'auth נדרס והבדיקה עוברת.' : 'auth הוא 0 והבדיקה נכשלת.'));

    var t;
    if (input.length < BUF) t = 'הקלט, עם ה-\\0 שבסופו, נכנס לחוצץ. auth נשאר 0, והבדיקה נכשלת כמו שצריך.';
    else if (input.length === BUF) t = 'שמונה תווים ממלאים את החוצץ, וה-\\0 שבסוף כבר נכתב על auth. הוא עדיין 0, אז הבדיקה נכשלת, אבל הקלט כבר גלש.';
    else t = 'התו התשיעי, 1, נוחת על auth. הסיסמה שגויה, אבל auth כבר לא 0, ולכן if (auth) עובר.';
    note.textContent = t;
  }

  range.addEventListener('input', function () { update(parseInt(range.value, 10)); });
  reset.addEventListener('click', function () { range.value = LECTURE.length; update(LECTURE.length); });
  update(LECTURE.length);
})();
