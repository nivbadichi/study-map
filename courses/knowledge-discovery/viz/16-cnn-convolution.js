/* Chapter 16: convolution, one window at a time. The 9x9 X and the three 3x3 features are the
   lecture's (lecture-04.pdf pp. 133-148); each step lines a feature up with one patch, multiplies
   cell by cell, adds and divides by 9, and writes the result into the 7x7 map. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="16-cnn-convolution"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var MOVE = 'transform .2s cubic-bezier(.77, 0, .175, 1)';
  var FADE = 'opacity .2s cubic-bezier(.23, 1, .32, 1)';

  var X = [
    [-1, -1, -1, -1, -1, -1, -1, -1, -1],
    [-1,  1, -1, -1, -1, -1, -1,  1, -1],
    [-1, -1,  1, -1, -1, -1,  1, -1, -1],
    [-1, -1, -1,  1, -1,  1, -1, -1, -1],
    [-1, -1, -1, -1,  1, -1, -1, -1, -1],
    [-1, -1, -1,  1, -1,  1, -1, -1, -1],
    [-1, -1,  1, -1, -1, -1,  1, -1, -1],
    [-1,  1, -1, -1, -1, -1, -1,  1, -1],
    [-1, -1, -1, -1, -1, -1, -1, -1, -1]
  ];
  var FEATURES = [
    { name: 'מאפיין 1', shape: '\\', f: [[1, -1, -1], [-1, 1, -1], [-1, -1, 1]] },
    { name: 'מאפיין 2', shape: 'X', f: [[1, -1, 1], [-1, 1, -1], [1, -1, 1]] },
    { name: 'מאפיין 3', shape: '/', f: [[-1, -1, 1], [-1, 1, -1], [1, -1, -1]] }
  ];
  var START = { feature: 0, r: 1, c: 1 }; /* the lecture's first filtering example: rows 2-4, columns 2-4 */

  var state = { feature: 0, r: 1, c: 1, filled: {} };

  function svg(tag, attrs, style) {
    var el = document.createElementNS(NS, tag);
    if (tag === 'svg') el.style.direction = 'ltr';
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (style) for (var p in style) el.style[p] = style[p];
    return el;
  }
  function html(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function minus(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

  /* filtering at map cell (r, c): products, their sum, and the value as the slides print it (2 digits, cut) */
  function filter(fi, r, c) {
    var f = FEATURES[fi].f, prod = [], sum = 0;
    for (var i = 0; i < 3; i++) {
      prod.push([]);
      for (var j = 0; j < 3; j++) { var p = f[i][j] * X[r + i][c + j]; prod[i].push(p); sum += p; }
    }
    return { prod: prod, sum: sum, value: Math.trunc(sum * 100 / 9) / 100 };
  }
  function show(v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2); }

  /* ---- the picture: 9x9 X ---- */
  var IC = 32;
  var row = html('div', 'viz-row');
  row.style.justifyContent = 'center';
  row.style.alignItems = 'flex-start';
  function panel(title) {
    var p = html('div');
    p.style.flex = '1 1 240px';
    p.style.maxWidth = '300px';
    var t = html('p', 'viz-label', title);
    t.style.textAlign = 'center';
    t.style.margin = '0 0 .35rem';
    p.appendChild(t);
    row.appendChild(p);
    return p;
  }
  var imgPanel = panel('התמונה: X של 9 על 9 (1 ו־−1)');
  var img = svg('svg', { viewBox: '0 0 ' + 9 * IC + ' ' + 9 * IC, role: 'img',
    'aria-label': 'תמונת ה-X כמספרים, עם חלון של 3 על 3 על החתיכה הנוכחית' });
  imgPanel.appendChild(img);
  for (var i = 0; i < 9; i++) for (var j = 0; j < 9; j++) {
    var on = X[i][j] === 1;
    img.appendChild(svg('rect', { x: j * IC + 1, y: i * IC + 1, width: IC - 2, height: IC - 2, rx: 4 },
      { fill: on ? 'var(--ink)' : 'var(--surface-2)', stroke: 'var(--line)' }));
    var tx = svg('text', { x: j * IC + IC / 2, y: i * IC + IC / 2 + 4, 'text-anchor': 'middle', 'font-size': 11 },
      { fill: on ? 'var(--surface)' : 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
    tx.textContent = on ? '1' : '−1';
    img.appendChild(tx);
  }
  /* the window: a frame plus one marker per cell that does not match the feature */
  var win = svg('g', {});
  var marks = [];
  for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) {
    var m = svg('rect', { x: b * IC + 4, y: a * IC + 4, width: IC - 8, height: IC - 8, rx: 3 },
      { fill: 'none', stroke: 'var(--err)', strokeWidth: 2.5, strokeDasharray: '4 3', transition: FADE });
    win.appendChild(m);
    marks.push(m);
  }
  win.appendChild(svg('rect', { x: 1.5, y: 1.5, width: 3 * IC - 3, height: 3 * IC - 3, rx: 6 },
    { fill: 'none', stroke: 'var(--hl-deep)', strokeWidth: 4 }));
  img.appendChild(win);

  /* ---- the map: 7x7 ---- */
  var MC = 40;
  var mapPanel = panel('מפת התוצאות: 7 על 7');
  var map = svg('svg', { viewBox: '0 0 ' + 7 * MC + ' ' + 7 * MC, role: 'img',
    'aria-label': 'מפת התוצאות של הסינון, תא לכל מיקום של החלון' });
  mapPanel.appendChild(map);
  var mapCells = [];
  for (var r = 0; r < 7; r++) {
    mapCells.push([]);
    for (var c = 0; c < 7; c++) {
      var g = svg('g', { 'aria-hidden': 'true' }, { cursor: 'pointer', touchAction: 'manipulation', webkitTapHighlightColor: 'transparent' });
      var base = svg('rect', { x: c * MC + 1, y: r * MC + 1, width: MC - 2, height: MC - 2, rx: 5 },
        { fill: 'var(--surface-2)', stroke: 'var(--line)' });
      var fill = svg('rect', { x: c * MC + 1, y: r * MC + 1, width: MC - 2, height: MC - 2, rx: 5 },
        { fill: 'var(--accent)', opacity: 0, transition: FADE });
      var t = svg('text', { x: c * MC + MC / 2, y: r * MC + MC / 2 + 4, 'text-anchor': 'middle', 'font-size': 11 },
        { fontFamily: 'var(--font-mono)', fill: 'var(--ink)', transition: FADE });
      g.appendChild(base); g.appendChild(fill); g.appendChild(t);
      (function (rr, cc) { g.addEventListener('click', function () { moveTo(rr, cc); }); })(r, c);
      map.appendChild(g);
      mapCells[r].push({ fill: fill, text: t });
    }
  }
  var cursor = svg('rect', { x: 1.5, y: 1.5, width: MC - 3, height: MC - 3, rx: 6 },
    { fill: 'none', stroke: 'var(--hl-deep)', strokeWidth: 3.5, pointerEvents: 'none' });
  map.appendChild(cursor);

  /* ---- controls ---- */
  var featRow = html('div', 'viz-controls');
  featRow.setAttribute('role', 'group');
  featRow.setAttribute('aria-label', 'איזה מאפיין להעביר על התמונה');
  var featBtns = FEATURES.map(function (ft, k) {
    var bt = html('button', 'viz-btn');
    bt.type = 'button';
    bt.innerHTML = ft.name + ' <span dir="ltr">(' + ft.shape + ')</span>';
    bt.addEventListener('click', function () {
      if (state.feature === k) return;
      state.feature = k; state.filled = {};
      state.filled[state.r + ',' + state.c] = true;
      render();
    });
    featRow.appendChild(bt);
    return bt;
  });

  var readout = html('div', 'viz-readout');
  var note = html('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var steps = html('div', 'viz-controls');
  function button(label, cls, fn) {
    var bt = html('button', 'viz-btn' + (cls ? ' ' + cls : ''), label);
    bt.type = 'button';
    bt.addEventListener('click', fn);
    steps.appendChild(bt);
    return bt;
  }
  var prevBtn = button('המיקום הקודם', '', function () { var k = state.r * 7 + state.c - 1; if (k >= 0) moveTo(Math.floor(k / 7), k % 7); });
  var nextBtn = button('המיקום הבא', 'primary', function () { var k = state.r * 7 + state.c + 1; if (k < 49) moveTo(Math.floor(k / 7), k % 7); });
  button('מלא את כל המפה', '', function () {
    for (var rr = 0; rr < 7; rr++) for (var cc = 0; cc < 7; cc++) state.filled[rr + ',' + cc] = true;
    render();
  });
  button('איפוס לדוגמת ההרצאה', '', function () {
    state.feature = START.feature; state.r = START.r; state.c = START.c; state.filled = {};
    state.filled[START.r + ',' + START.c] = true;
    render();
  });

  root.appendChild(featRow);
  root.appendChild(row);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(steps);

  function moveTo(r, c) {
    state.r = r; state.c = c;
    state.filled[r + ',' + c] = true;
    render();
  }

  function render() {
    var res = filter(state.feature, state.r, state.c);
    featBtns.forEach(function (bt, k) { bt.setAttribute('aria-pressed', String(k === state.feature)); });
    win.style.transform = 'translate(' + state.c * IC + 'px,' + state.r * IC + 'px)';
    cursor.style.transform = 'translate(' + state.c * MC + 'px,' + state.r * MC + 'px)';
    var bad = 0;
    for (var k = 0; k < 9; k++) {
      var miss = res.prod[Math.floor(k / 3)][k % 3] < 0;
      if (miss) bad++;
      marks[k].style.opacity = miss ? 1 : 0;
    }
    var count = 0;
    for (var r = 0; r < 7; r++) for (var c = 0; c < 7; c++) {
      var cell = mapCells[r][c];
      if (state.filled[r + ',' + c]) {
        count++;
        var v = filter(state.feature, r, c).value;
        cell.fill.style.opacity = Math.max(0, v) * 0.85;
        cell.text.textContent = show(v);
        cell.text.style.fill = v >= 0.5 ? 'var(--on-accent)' : 'var(--ink)';
        cell.text.style.opacity = 1;
      } else {
        cell.fill.style.opacity = 0;
        cell.text.textContent = '·';
        cell.text.style.fill = 'var(--ink-soft)';
        cell.text.style.opacity = 0.6;
      }
    }
    prevBtn.disabled = state.r === 0 && state.c === 0;
    nextBtn.disabled = state.r === 6 && state.c === 6;

    /* the nine products, and beside them the sum and the division (short lines: it fits a phone) */
    var side = ['f × x','Σ = ' + minus(res.sum), minus(res.sum) + ' / 9 = ' + show(res.value)];
    readout.textContent = res.prod.map(function (line, n) {
      return line.map(function (p) { return (p < 0 ? '−1' : ' 1'); }).join('  ') + (side[n] ? '    ' + side[n] : '');
    }).join('\n');

    var where = 'שורות ' + (state.r + 1) + '–' + (state.r + 3) + ', עמודות ' + (state.c + 1) + '–' + (state.c + 3);
    var text;
    if (count === 49) {
      text = state.feature === 1
        ? 'המפה מלאה. ה-1.00 של ההצטלבות יושב במרכז, איפה שהקווים של ה-X נחתכים.'
        : 'המפה מלאה. ה-1.00 יושבים לאורך האלכסון ' + (state.feature === 0 ? '\\' : '/') + ', בדיוק איפה שעובר הקו הזה של ה-X.';
    } else if (bad === 0) {
      text = where + ': כל תשעת הפיקסלים תואמים, כל מכפלה היא 1, והתוצאה 1.00: התאמה מושלמת.';
    } else {
      text = where + ': ' + (9 - bad) + ' פיקסלים תואמים ו-' + bad + ' לא (מסומנים באדום במסגרת), ולכן ההתאמה חלקית: ' + show(res.value) + '.';
    }
    note.textContent = text;
  }

  state.filled[START.r + ',' + START.c] = true;
  render();
  /* motion only after the first paint: nothing moves on page load */
  requestAnimationFrame(function () { win.style.transition = MOVE; cursor.style.transition = MOVE; });
})();
