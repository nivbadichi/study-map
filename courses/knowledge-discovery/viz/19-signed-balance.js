/* Chapter 19: a complete signed network on A, B, C, D (lecture-05.pdf p. 127). Flip any edge
   between friend (+) and enemy (−); every triangle is checked (balanced = an even number of
   negative edges), and a balanced network shows its one or two coalitions. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="19-signed-balance"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var N = ['A', 'B', 'C', 'D'];
  var EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  var PRESETS = {
    left:  { label: 'הרשת השמאלית בשקף', signs: [-1, 1, -1, 1, 1, -1] },
    right: { label: 'הרשת הימנית בשקף', signs: [1, -1, -1, -1, -1, 1] }
  };
  var TRIANGLES = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
  var state = { signs: PRESETS.left.signs.slice() };

  /* layout as on the slide: A on top, B under it, C and D at the bottom; A-C and A-D bend outwards */
  var P = [[170, 34], [170, 120], [70, 222], [270, 222]];
  var PATHS = [
    'M170,34 L170,120',
    'M170,34 C40,34 40,222 70,222',
    'M170,34 C300,34 300,222 270,222',
    'M170,120 L70,222',
    'M170,120 L270,222',
    'M70,222 L270,222'
  ];
  var BADGE = [[170, 77], [60, 128], [280, 128], [120, 171], [220, 171], [170, 222]];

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
  function sign(s) { return s > 0 ? '+' : '−'; }
  function edgeName(k) { return N[EDGES[k][0]] + '–' + N[EDGES[k][1]]; }
  function signOf(a, b) {
    for (var k = 0; k < EDGES.length; k++) {
      if ((EDGES[k][0] === a && EDGES[k][1] === b) || (EDGES[k][0] === b && EDGES[k][1] === a)) return state.signs[k];
    }
    return 0;
  }

  var presetRow = html('div', 'viz-controls');
  presetRow.setAttribute('role', 'group');
  presetRow.setAttribute('aria-label', 'רשתות מהשקף');
  var presetBtns = {};
  Object.keys(PRESETS).forEach(function (k) {
    var b = html('button', 'viz-btn', PRESETS[k].label);
    b.type = 'button';
    b.addEventListener('click', function () { state.signs = PRESETS[k].signs.slice(); lastFlip = null; render(); });
    presetBtns[k] = b; presetRow.appendChild(b);
  });

  var stage = html('div', 'viz-stage');
  var plot = svg('svg', { viewBox: '35 10 270 236', role: 'img', 'aria-label': 'רשת חתומה מלאה על ארבעה צמתים' });
  plot.style.maxWidth = '420px';
  plot.style.margin = '.75rem auto 0';
  stage.appendChild(plot);

  var paths = PATHS.map(function (d) {
    var p = svg('path', { d: d, fill: 'none' }, { strokeWidth: 3, transition: 'stroke .2s ' + EASE });
    plot.appendChild(p);
    return p;
  });
  P.forEach(function (p, i) {
    plot.appendChild(svg('circle', { cx: p[0], cy: p[1], r: 19 }, { fill: 'var(--surface)', stroke: 'var(--ink)', strokeWidth: 2 }));
    var t = svg('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 }, { fill: 'var(--ink)', fontFamily: 'var(--font-mono)' });
    t.textContent = N[i];
    plot.appendChild(t);
  });
  /* the sign badges: a pointer shortcut to the same toggles as the buttons below */
  var badges = BADGE.map(function (b, k) {
    var g = svg('g', { 'aria-hidden': 'true' }, { cursor: 'pointer', touchAction: 'manipulation', webkitTapHighlightColor: 'transparent' });
    var c = svg('circle', { cx: b[0], cy: b[1], r: 15 }, { stroke: 'var(--line)', strokeWidth: 1.5, transition: 'fill .2s ' + EASE });
    var t = svg('text', { x: b[0], y: b[1] + 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700 }, { fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    g.appendChild(c); g.appendChild(t);
    g.addEventListener('click', function () { flip(k); });
    plot.appendChild(g);
    return { c: c, t: t };
  });

  var edgeRow = html('div', 'viz-controls');
  edgeRow.setAttribute('role', 'group');
  edgeRow.setAttribute('aria-label', 'הפיכת הסימן של קשת');
  var edgeBtns = EDGES.map(function (_, k) {
    var b = html('button', 'viz-btn');
    b.type = 'button';
    b.dir = 'ltr';
    b.style.fontFamily = 'var(--font-mono)';
    b.addEventListener('click', function () { flip(k); });
    edgeRow.appendChild(b);
    return b;
  });

  var tableWrap = html('div', 'viz-stage');
  var table = html('table', 'viz-table');
  table.innerHTML = '<thead><tr><th>משולש</th><th>סימנים</th><th>שליליות</th><th>מאוזן?</th></tr></thead>';
  var tbody = document.createElement('tbody');
  table.appendChild(tbody);
  tableWrap.appendChild(table);
  var rows = TRIANGLES.map(function (tri) {
    var tr = document.createElement('tr');
    var c = [0, 1, 2, 3].map(function () { var td = document.createElement('td'); tr.appendChild(td); return td; });
    c[0].textContent = tri.map(function (i) { return N[i]; }).join('');
    tbody.appendChild(tr);
    return c;
  });

  var readout = html('div', 'viz-readout');
  var note = html('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  var actions = html('div', 'viz-controls');
  var reset = html('button', 'viz-btn', 'איפוס לדוגמת ההרצאה');
  reset.type = 'button';
  reset.addEventListener('click', function () { state.signs = PRESETS.left.signs.slice(); lastFlip = null; render(); });
  actions.appendChild(reset);

  root.appendChild(presetRow);
  root.appendChild(stage);
  root.appendChild(edgeRow);
  root.appendChild(tableWrap);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(actions);

  var lastFlip = null;
  function flip(k) { state.signs[k] = -state.signs[k]; lastFlip = k; render(); }

  function render() {
    Object.keys(PRESETS).forEach(function (k) {
      var same = PRESETS[k].signs.every(function (s, i) { return s === state.signs[i]; });
      presetBtns[k].setAttribute('aria-pressed', String(same));
    });
    state.signs.forEach(function (s, k) {
      paths[k].style.stroke = s > 0 ? 'var(--ok)' : 'var(--err)';
      paths[k].style.strokeDasharray = s > 0 ? 'none' : '8 6';
      badges[k].c.style.fill = s > 0 ? 'var(--ok-bg)' : 'var(--err-bg)';
      badges[k].t.style.fill = s > 0 ? 'var(--ok-ink)' : 'var(--err-ink)';
      badges[k].t.textContent = sign(s);
      edgeBtns[k].textContent = edgeName(k) + '  ' + sign(s);
      edgeBtns[k].setAttribute('aria-label', 'קשת ' + edgeName(k) + ': ' + (s > 0 ? 'חברים' : 'אויבים') + '. לחיצה הופכת את הסימן');
    });

    var badTri = [];
    TRIANGLES.forEach(function (tri, i) {
      var s = [signOf(tri[0], tri[1]), signOf(tri[0], tri[2]), signOf(tri[1], tri[2])];
      var neg = s.filter(function (x) { return x < 0; }).length;
      var ok = neg % 2 === 0;
      if (!ok) badTri.push(tri.map(function (n) { return N[n]; }).join(''));
      var c = rows[i];
      c[1].textContent = s.map(sign).join(' ');
      c[2].textContent = neg;
      c[3].textContent = ok ? 'כן' : 'לא';
      c[3].className = ok ? 'is-good' : 'is-bad is-hot';
    });

    if (badTri.length === 0) {
      /* balanced: L = A and its friends, R = A's enemies */
      var L = [0], R = [];
      for (var v = 1; v < 4; v++) (signOf(0, v) > 0 ? L : R).push(v);
      var nm = function (arr) { return '{' + arr.map(function (i) { return N[i]; }).join(', ') + '}'; };
      readout.hidden = false;
      readout.textContent = R.length ? 'L = ' + nm(L) + '    R = ' + nm(R) : 'L = ' + nm(L);
      note.textContent = 'כל ארבעת המשולשים מאוזנים, ולכן הרשת מאוזנת. ' +
        (R.length ? 'היא מתחלקת לשתי קואליציות: חברים בתוך כל אחת, ואויבים בין שתיהן.' : 'כולם חברים של כולם: קואליציה אחת.');
    } else {
      readout.hidden = true;
      note.textContent = (lastFlip !== null ? 'הקשת ' + edgeName(lastFlip) + ' נמצאת בשני משולשים, ולכן היפוך שלה משנה את שניהם. ' : '') +
        'משולש עם מספר אי-זוגי של קשתות שליליות לא מאוזן, ומספיק משולש אחד כזה כדי שהרשת כולה לא תהיה מאוזנת.';
    }
  }

  render();
})();
