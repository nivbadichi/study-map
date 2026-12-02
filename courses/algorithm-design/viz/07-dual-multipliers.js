/* Dual multipliers on the lecture's LP (lp-approximation.pdf, pp. 2-9):
   minimize 7x1 + x2 + 5x3  s.t.  x1 − x2 + 3x3 ≥ 10,  5x1 + 2x2 − x3 ≥ 6,  x ≥ 0.
   Multiply the constraints by y1, y2 ≥ 0; if every summed coefficient is at most the objective's, 10y1 + 6y2 is a lower bound. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="07-dual-multipliers"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var A = [[1, -1, 3], [5, 2, -1]], B = [10, 6], C = [7, 1, 5];
  var UPPER = 30, OPT = 26, Y0 = [1, 1];
  var MAXV = 36, X0 = 20, X1 = 320;                     /* number line 0..36 */

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function s(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function ltr(t) { return '<span dir="ltr">' + t + '</span>'; }
  function num(v) { return String(Math.round(v * 100) / 100); }
  function px(v) { return X0 + (X1 - X0) * Math.min(v, MAXV) / MAXV; }

  /* sliders */
  var ranges = [];
  function slider(i) {
    var row = h('div', 'viz-row');
    var lab = h('label', 'viz-label');
    lab.innerHTML = 'המכפיל של אילוץ ' + (i + 1) + ', ' + ltr('y<sub>' + (i + 1) + '</sub>');
    var r = h('input', 'viz-range');
    r.type = 'range'; r.min = '0'; r.max = '3'; r.step = '0.25'; r.value = String(Y0[i]);
    r.id = 'viz-07-y' + (i + 1);
    lab.htmlFor = r.id;
    var o = h('output', 'viz-label');
    o.dir = 'ltr'; o.setAttribute('for', r.id);
    row.appendChild(lab); row.appendChild(r); row.appendChild(o);
    r.addEventListener('input', render);
    ranges.push({ r: r, o: o });
    return row;
  }
  root.appendChild(slider(0));
  root.appendChild(slider(1));

  /* table: the two constraints, their weighted sum, the objective */
  var wrap = h('div', 'viz-stage');
  var table = h('table', 'viz-table');
  var thead = h('tbody'), hr = h('tr');  /* a plain row: the stylesheet's dark thead clashes with .viz-table th */
  ['', 'x1', 'x2', 'x3', 'b'].forEach(function (t) { hr.appendChild(h('th', null, t)); });
  thead.appendChild(hr); table.appendChild(thead);
  var tbody = h('tbody');
  function mkRow(label, vals) {
    var tr = h('tr'), th = h('th', null, label), tds = [];
    tr.appendChild(th);
    vals.forEach(function (v) { var td = h('td', null, v == null ? '' : String(v)); tds.push(td); tr.appendChild(td); });
    tbody.appendChild(tr);
    return { th: th, tds: tds };
  }
  var r1 = mkRow('y1 ×', A[0].concat(B[0]));
  var r2 = mkRow('y2 ×', A[1].concat(B[1]));
  var rs = mkRow('Σ', [0, 0, 0, 0]);
  var rc = mkRow('c', C.concat([null]));
  table.appendChild(tbody); wrap.appendChild(table);
  root.appendChild(wrap);

  /* number line: the bound moves; 26 and the upper bound 30 stay */
  var stage = h('div', 'viz-stage');
  var svg = s('svg', { viewBox: '0 0 340 80', style: 'direction:ltr', role: 'img', 'aria-label': 'ציר המספרים: החסם התחתון מול 26 ומול החסם העליון 30' });
  stage.appendChild(svg);
  var axis = s('line', { x1: X0, y1: 44, x2: X1, y2: 44, 'stroke-width': 2 });
  axis.style.stroke = 'var(--line)';
  svg.appendChild(axis);
  function tick(v, label, y, col) {
    var l = s('line', { x1: px(v), y1: 36, x2: px(v), y2: 52, 'stroke-width': 2 });
    l.style.stroke = col;
    var t = s('text', { x: px(v), y: y, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600 });
    t.style.fill = col; t.style.fontFamily = 'var(--font-mono)';
    t.textContent = label;
    svg.appendChild(l); svg.appendChild(t);
  }
  tick(0, '0', 68, 'var(--ink-soft)');
  tick(OPT, '26', 68, 'var(--ink)');
  tick(UPPER, '30 ↑', 68, 'var(--ink-soft)');
  var band = s('rect', { y: 40, height: 8, rx: 4 });
  band.style.fill = 'var(--hl-soft)';
  svg.insertBefore(band, axis.nextSibling);
  var marker = s('g', {});
  var dot = s('circle', { cx: 0, cy: 44, r: 7, 'stroke-width': 2.5 });
  var mlab = s('text', { x: 0, y: 24, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 });
  mlab.style.fontFamily = 'var(--font-mono)';
  marker.appendChild(dot); marker.appendChild(mlab);
  svg.appendChild(marker);
  root.appendChild(stage);

  var controls = h('div', 'viz-controls');
  var presets = [[1, 0], [1, 1], [2, 1]].map(function (y) {
    var b = h('button', 'viz-btn', 'y = (' + y[0] + ', ' + y[1] + ')');
    b.type = 'button'; b.dir = 'ltr';
    b.addEventListener('click', function () { set(y); });
    controls.appendChild(b);
    return { b: b, y: y };
  });
  var resetBtn = h('button', 'viz-btn primary', 'חזרה לדוגמה');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', function () { set(Y0); });
  controls.appendChild(resetBtn);
  root.appendChild(controls);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  function set(y) { ranges[0].r.value = String(y[0]); ranges[1].r.value = String(y[1]); render(); }

  function render() {
    var y = [Number(ranges[0].r.value), Number(ranges[1].r.value)];
    ranges.forEach(function (o, i) {
      o.o.textContent = 'y' + (i + 1) + ' = ' + num(y[i]);
      o.r.setAttribute('aria-valuetext', 'y' + (i + 1) + ' = ' + num(y[i]));
    });
    var sum = [0, 1, 2].map(function (j) { return y[0] * A[0][j] + y[1] * A[1][j]; });
    var bound = y[0] * B[0] + y[1] * B[1];
    var bad = [];
    sum.forEach(function (v, j) {
      var td = rs.tds[j], ok = v <= C[j] + 1e-9;
      td.textContent = num(v);
      td.className = ok ? 'is-good' : 'is-bad';
      rc.tds[j].className = ok ? '' : 'is-bad';
      if (!ok) bad.push(j);
    });
    rs.tds[3].textContent = num(bound);
    rs.tds[3].className = bad.length ? '' : 'is-hot';

    var valid = !bad.length;
    marker.style.transform = 'translateX(' + px(bound) + 'px)';
    dot.style.fill = valid ? 'var(--hl)' : 'var(--surface)';
    dot.style.stroke = valid ? 'var(--ok)' : 'var(--err)';
    mlab.style.fill = valid ? 'var(--ink)' : 'var(--err)';
    mlab.textContent = num(bound) + (bound > MAXV ? '+' : '');
    band.setAttribute('x', valid ? px(bound) : px(UPPER));
    band.setAttribute('width', valid ? Math.max(0, px(UPPER) - px(bound)) : 0);

    presets.forEach(function (p) { p.b.setAttribute('aria-pressed', String(p.y[0] === y[0] && p.y[1] === y[1])); });

    if (valid && Math.abs(bound - OPT) < 1e-9) {
      note.innerHTML = 'החסם התחתון הגיע ל-26, בדיוק הערך של ' + ltr('x = (7/4, 0, 11/4)') + '. החסמים נפגשים, ולכן שני הפתרונות אופטימליים.';
    } else if (valid) {
      note.innerHTML = 'כל מקדם בשורה ' + ltr('Σ') + ' קטן או שווה למקדם במטרה, ולכן ' + ltr('7x1 + x2 + 5x3 ≥ ' + num(bound)) +
        ': חסם תחתון חוקי. האופטימום נמצא בין ' + num(bound) + ' ל-30 (המקטע המסומן).';
    } else {
      note.innerHTML = 'בשורה ' + ltr('Σ') + ' יש מקדם שגדול מהמקדם במטרה: ' +
        bad.map(function (j) { return '<span dir="ltr" style="white-space:nowrap">x' + (j + 1) + ': ' + num(sum[j]) + ' &gt; ' + C[j] + '</span>'; }).join(', ') +
        '. לכן הסכום כבר לא חוסם את המטרה מלמטה, ו-' + ltr(num(bound)) + ' אינו חסם.';
    }
  }

  render();
  /* transitions only after the first paint: nothing moves on page load */
  requestAnimationFrame(function () {
    marker.style.transition = 'transform .16s ' + EASE;
    dot.style.transition = 'fill .16s ' + EASE + ', stroke .16s ' + EASE;
  });
})();
