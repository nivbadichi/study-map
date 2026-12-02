/* Chapter 14: one perceptron, two inputs, threshold θ. Move the weights and see the line
   w1·x1 + w2·x2 = θ split the four inputs; AND and OR start from the lecture's weights
   (lecture-04.pdf p. 83), XOR shows that no single line works. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="14-perceptron-gate"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var POINTS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  var GATES = {
    AND: { target: [0, 0, 0, 1], w: [0.5, 0.6], t: 1 },
    OR:  { target: [0, 1, 1, 1], w: [1.2, 1.4], t: 1 },
    XOR: { target: [0, 1, 1, 0], w: null, t: null }
  };

  var state = { gate: 'AND', w1: 0.5, w2: 0.6, t: 1 };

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
  function r2(v) { return Math.round(v * 100) / 100; }
  function fmt(v) { return (v < 0 ? '−' : '') + Math.abs(r2(v)).toFixed(1); }

  /* plot area: x1, x2 from -0.5 to 1.75, drawn in a 300 x 300 box */
  var LO = -0.5, HI = 1.75, PAD = 34, SIZE = 300, SPAN = SIZE - 2 * PAD;
  function px(x) { return PAD + (x - LO) / (HI - LO) * SPAN; }
  function py(y) { return SIZE - PAD - (y - LO) / (HI - LO) * SPAN; }

  var stage = html('div', 'viz-stage');
  var plot = svg('svg', { viewBox: '0 0 ' + SIZE + ' ' + SIZE, role: 'img',
    'aria-label': 'ארבע נקודות הקלט במישור, והקו שהפרספטרון מעביר ביניהן' });
  plot.style.maxWidth = '420px';
  plot.style.margin = '0 auto';
  stage.appendChild(plot);

  /* frame and axes */
  plot.appendChild(svg('rect', { x: PAD, y: PAD, width: SPAN, height: SPAN, rx: 6 },
    { fill: 'var(--surface-2)', stroke: 'var(--line)' }));
  var region = svg('polygon', { points: '' }, { fill: 'var(--hl-soft)', transition: 'opacity .2s ' + EASE });
  plot.appendChild(region);
  plot.appendChild(svg('line', { x1: px(0), y1: py(LO), x2: px(0), y2: py(HI) }, { stroke: 'var(--line)', strokeWidth: 1.5 }));
  plot.appendChild(svg('line', { x1: px(LO), y1: py(0), x2: px(HI), y2: py(0) }, { stroke: 'var(--line)', strokeWidth: 1.5 }));
  [0, 1].forEach(function (v) {
    var a = svg('text', { x: px(v), y: SIZE - PAD + 16, 'text-anchor': 'middle', 'font-size': 12 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
    a.textContent = v; plot.appendChild(a);
    var b = svg('text', { x: PAD - 8, y: py(v) + 4, 'text-anchor': 'end', 'font-size': 12 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
    b.textContent = v; plot.appendChild(b);
  });
  var ax1 = svg('text', { x: SIZE - PAD, y: SIZE - 6, 'text-anchor': 'end', 'font-size': 13 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
  ax1.textContent = 'x1 →'; plot.appendChild(ax1);
  var ax2 = svg('text', { x: 6, y: PAD - 10, 'font-size': 13 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
  ax2.textContent = '↑ x2'; plot.appendChild(ax2);

  var line = svg('line', { x1: 0, y1: 0, x2: 0, y2: 0 }, { stroke: 'var(--ink)', strokeWidth: 2.5, strokeDasharray: '7 5' });
  plot.appendChild(line);

  /* the four inputs: filled = the gate wants 1, hollow = it wants 0 (as on the slide) */
  var dots = POINTS.map(function (p) {
    var g = svg('g', {});
    var ring = svg('circle', { cx: px(p[0]), cy: py(p[1]), r: 15 }, { fill: 'none', strokeWidth: 3, transition: 'stroke .2s ' + EASE });
    var dot = svg('circle', { cx: px(p[0]), cy: py(p[1]), r: 9 }, { stroke: 'var(--ink)', strokeWidth: 2, transition: 'fill .2s ' + EASE });
    var lab = svg('text', { x: px(p[0]) + (p[0] ? 14 : -14), y: py(p[1]) + (p[1] ? -18 : 28), 'text-anchor': 'middle', 'font-size': 11 },
      { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' });
    lab.textContent = '(' + p[0] + ',' + p[1] + ')';
    g.appendChild(ring); g.appendChild(dot); g.appendChild(lab);
    plot.appendChild(g);
    return { ring: ring, dot: dot };
  });

  /* controls */
  var gateRow = html('div', 'viz-controls');
  gateRow.setAttribute('role', 'group');
  gateRow.setAttribute('aria-label', 'איזה שער ללמד');
  gateRow.appendChild(html('span', 'viz-label', 'השער:'));
  var gateBtns = {};
  Object.keys(GATES).forEach(function (name) {
    var b = html('button', 'viz-btn', name);
    b.type = 'button';
    b.dir = 'ltr';
    b.addEventListener('click', function () { chooseGate(name); });
    gateBtns[name] = b;
    gateRow.appendChild(b);
  });

  function slider(key, label, min, max) {
    /* label and value on one line, the slider under them at full width (a big target for a thumb) */
    var wrap = html('div');
    wrap.style.display = 'grid';
    wrap.style.gridTemplateColumns = '1fr auto';
    wrap.style.alignItems = 'center';
    var id = 'viz14-' + key;
    var lab = html('label', 'viz-label');
    lab.htmlFor = id;
    lab.innerHTML = label;
    var input = document.createElement('input');
    input.type = 'range'; input.className = 'viz-range'; input.id = id;
    input.min = min; input.max = max; input.step = 0.1;
    input.dir = 'ltr';
    input.style.gridColumn = '1 / -1';
    input.style.maxWidth = 'none';
    input.style.minHeight = '40px';
    input.style.margin = '0';
    var out = html('output', 'viz-label');
    out.htmlFor = id;
    out.dir = 'ltr';
    out.style.fontFamily = 'var(--font-mono)';
    out.style.minWidth = '3.2em';
    input.addEventListener('input', function () { state[key] = r2(+input.value); render(); });
    out.style.textAlign = 'left';
    wrap.appendChild(lab); wrap.appendChild(out); wrap.appendChild(input);
    return { wrap: wrap, input: input, out: out };
  }
  var sW1 = slider('w1', 'משקל <span dir="ltr">w1</span>', -1, 2);
  var sW2 = slider('w2', 'משקל <span dir="ltr">w2</span>', -1, 2);
  var sT = slider('t', 'סף <span dir="ltr">θ</span>', -1, 2);
  var sliders = html('div');
  sliders.style.display = 'grid';
  sliders.style.gap = '.4rem';
  sliders.style.marginTop = '1rem';
  [sW1, sW2, sT].forEach(function (s) { sliders.appendChild(s.wrap); });

  var tableWrap = html('div', 'viz-stage');
  var table = html('table', 'viz-table');
  table.innerHTML = '<thead><tr><th>x1</th><th>x2</th><th>w1·x1 + w2·x2</th><th>פלט</th><th>רצוי</th></tr></thead>';
  var tbody = document.createElement('tbody');
  table.appendChild(tbody);
  tableWrap.appendChild(table);
  var cells = POINTS.map(function (p) {
    var tr = document.createElement('tr');
    var c = [0, 1, 2, 3, 4].map(function () { var td = document.createElement('td'); tr.appendChild(td); return td; });
    c[0].textContent = p[0]; c[1].textContent = p[1];
    tbody.appendChild(tr);
    return c;
  });

  var readout = html('div', 'viz-readout');
  var note = html('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var actions = html('div', 'viz-controls');
  var reset = html('button', 'viz-btn', 'איפוס לדוגמת ההרצאה');
  reset.type = 'button';
  reset.addEventListener('click', function () { chooseGate('AND'); });
  actions.appendChild(reset);

  var legend = html('p', 'viz-label', 'נקודה מלאה: השער צריך להוציא 1. נקודה ריקה: צריך להוציא 0. האזור המודגש: שם הנוירון יורה. טבעת ירוקה: צודק, אדומה: טועה.');
  legend.style.textAlign = 'center';
  legend.style.margin = '.4rem 0 0';

  root.appendChild(gateRow);
  root.appendChild(stage);
  root.appendChild(legend);
  root.appendChild(sliders);
  root.appendChild(tableWrap);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(actions);

  function chooseGate(name) {
    state.gate = name;
    var g = GATES[name];
    if (g.w) { state.w1 = g.w[0]; state.w2 = g.w[1]; state.t = g.t; }
    render();
  }

  /* the part of the plot where the neuron fires: the square clipped by w1·x + w2·y > θ */
  function firingPolygon() {
    var sq = [[LO, LO], [HI, LO], [HI, HI], [LO, HI]];
    function f(p) { return state.w1 * p[0] + state.w2 * p[1] - state.t; }
    var out = [];
    for (var i = 0; i < sq.length; i++) {
      var a = sq[i], b = sq[(i + 1) % sq.length], fa = f(a), fb = f(b);
      if (fa > 0) out.push(a);
      if ((fa > 0) !== (fb > 0)) {
        var k = fa / (fa - fb);
        out.push([a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]);
      }
    }
    return out;
  }

  function boundary() {
    var w1 = state.w1, w2 = state.w2, t = state.t, pts = [];
    if (w1 === 0 && w2 === 0) return null;
    function add(x, y) { if (x >= LO - 1e-9 && x <= HI + 1e-9 && y >= LO - 1e-9 && y <= HI + 1e-9) pts.push([x, y]); }
    if (w2 !== 0) { add(LO, (t - w1 * LO) / w2); add(HI, (t - w1 * HI) / w2); }
    if (w1 !== 0) { add((t - w2 * LO) / w1, LO); add((t - w2 * HI) / w1, HI); }
    if (pts.length < 2) return null;
    var best = [pts[0], pts[1]], d = -1;
    for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
      var dd = Math.pow(pts[i][0] - pts[j][0], 2) + Math.pow(pts[i][1] - pts[j][1], 2);
      if (dd > d) { d = dd; best = [pts[i], pts[j]]; }
    }
    return best;
  }

  function render() {
    var g = GATES[state.gate];
    Object.keys(gateBtns).forEach(function (n) { gateBtns[n].setAttribute('aria-pressed', String(n === state.gate)); });
    [[sW1, 'w1'], [sW2, 'w2'], [sT, 't']].forEach(function (pair) {
      pair[0].input.value = state[pair[1]];
      pair[0].out.textContent = fmt(state[pair[1]]);
    });

    var poly = firingPolygon();
    region.setAttribute('points', poly.map(function (p) { return px(p[0]).toFixed(1) + ',' + py(p[1]).toFixed(1); }).join(' '));
    var seg = boundary();
    if (seg) {
      line.setAttribute('x1', px(seg[0][0])); line.setAttribute('y1', py(seg[0][1]));
      line.setAttribute('x2', px(seg[1][0])); line.setAttribute('y2', py(seg[1][1]));
      line.style.opacity = 1;
    } else {
      line.style.opacity = 0;
    }

    var right = 0;
    POINTS.forEach(function (p, i) {
      var sum = r2(state.w1 * p[0] + state.w2 * p[1]);
      var out = sum > state.t ? 1 : 0;
      var want = g.target[i];
      var ok = out === want;
      if (ok) right++;
      dots[i].dot.style.fill = want ? 'var(--ink)' : 'var(--surface)';
      dots[i].ring.style.stroke = ok ? 'var(--ok)' : 'var(--err)';
      var c = cells[i];
      c[2].textContent = (sum < 0 ? '−' : '') + Math.abs(sum).toFixed(1) + (sum > state.t ? ' > ' : ' ≤ ') + fmt(state.t);
      c[3].textContent = out;
      c[4].textContent = want;
      c[3].className = ok ? 'is-good' : 'is-bad is-hot';
    });

    readout.textContent = 'w1 = ' + fmt(state.w1) + '  w2 = ' + fmt(state.w2) + '  θ = ' + fmt(state.t) +
      '\n' + state.gate + ' → ' + right + ' / 4';

    var lecture = g.w && state.w1 === g.w[0] && state.w2 === g.w[1] && state.t === g.t;
    if (state.gate === 'XOR') {
      note.textContent = right === 4 ? '' :
        'נכונים ' + right + ' מתוך 4. ב-XOR שתי הנקודות המלאות יושבות באלכסון אחד והריקות באלכסון השני, ולכן אף קו אחד לא משאיר את המלאות לבדן בצד המסומן.';
    } else if (lecture) {
      note.textContent = 'אלה המשקלות מהשקף: הקו משאיר בצד המסומן בדיוק את הנקודות שהשער צריך להוציא עליהן 1. הזיזו משקל וראו מתי נקודה עוברת צד.';
    } else if (right === 4) {
      note.textContent = 'גם המשקלות האלה מממשים את ' + state.gate + ': יש הרבה קווים שמפרידים, וכל אחד מהם הוא פרספטרון נכון.';
    } else {
      note.textContent = 'נכונים ' + right + ' מתוך 4: נקודה עם טבעת אדומה נמצאת בצד הלא נכון של הקו.';
    }
  }

  render();
})();
