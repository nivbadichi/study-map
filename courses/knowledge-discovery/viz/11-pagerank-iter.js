/* Chapter 11: PageRank example 1 (lecture-03.pdf pp.67-71). A -> C, B -> C, C -> D, delta = 0.15, N = 4,
   everyone starts at 0.25. Each press runs one iteration of P[j] = delta/N + (1 - delta) * sum T[i,j] * P[i]. */
(function () {
  var root = document.querySelector('.viz[data-viz="11-pagerank-iter"]');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function html(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /* the slide prints up to six decimals and drops trailing zeros (0.0375, 0.10125, 0.123563) */
  function fmt(v) {
    var r = Math.round(v * 1e6 + 1e-9) / 1e6;
    return String(r);
  }

  var NAMES = ['A', 'B', 'C', 'D'];
  var LINKS = [[0, 2], [1, 2], [2, 3]];   /* from, to */
  var DELTA = 0.15, N = 4, ITER = 3;
  var POS = [[46, 40], [46, 120], [170, 80], [294, 80]];

  var stage = html('div', 'viz-stage', root);
  var s = svg('svg', { viewBox: '0 0 340 160', role: 'img', direction: 'ltr',
    'aria-label': 'ארבעה דפים: A ו-B מצביעים על C, ו-C מצביע על D. גודל כל עיגול לפי הדירוג שלו' }, stage);
  var defs = svg('defs', {}, s);
  var mk = svg('marker', { id: 'viz11-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
  svg('path', { d: 'M0 0 L10 5 L0 10 z', style: 'fill:var(--ink-soft)' }, mk);

  LINKS.forEach(function (l) {
    var a = POS[l[0]], b = POS[l[1]];
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    var ux = dx / len, uy = dy / len, pad = 36;
    svg('line', { x1: a[0] + ux * pad, y1: a[1] + uy * pad, x2: b[0] - ux * pad, y2: b[1] - uy * pad,
      'marker-end': 'url(#viz11-arrow)', style: 'stroke:var(--ink-soft);stroke-width:1.6' }, s);
  });
  /* each node: a disc whose area follows the rank (scaled around its centre), then the name and value */
  var nodes = POS.map(function (p, i) {
    var g = svg('g', { transform: 'translate(' + p[0] + ' ' + p[1] + ')' }, s);
    var disc = svg('circle', { r: 32, style: 'fill:var(--tint-2);stroke:var(--accent);stroke-width:2;transform-box:fill-box;transform-origin:center' }, g);
    svg('text', { y: -2, 'text-anchor': 'middle', style: 'font-family:var(--font-display);font-size:16px;font-weight:700;fill:var(--ink)' }, g).textContent = NAMES[i];
    var val = svg('text', { y: 15, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:11px;fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:3px' }, g);
    return { disc: disc, val: val };
  });

  /* one row per iteration, so the newest values always appear at the bottom, in view;
     A and B always hold the same value, so they share a column to fit a phone */
  var tableWrap = html('div', 'viz-stage', root);
  tableWrap.dir = 'ltr';
  var table = html('table', 'viz-table', tableWrap);
  table.style.fontSize = '.74rem';
  var hr = html('tr', null, html('thead', null, table));
  ['iter', 'A = B', 'C', 'D'].forEach(function (t) { html('th', null, hr, t).style.color = 'var(--shell-ink)'; });
  var tbody = html('tbody', null, table);
  var cells = [];   /* cells[iteration][page] */
  for (var c = 0; c <= ITER; c++) {
    var tr = html('tr', null, tbody);
    html('th', null, tr, c === 0 ? 'start' : String(c));
    cells.push([0, 2, 3].map(function () { return html('td', null, tr, '—'); }));
  }

  var controls = html('div', 'viz-controls', root);
  var stepBtn = html('button', 'viz-btn primary', controls, 'איטרציה הבאה');
  stepBtn.type = 'button';
  var reset = html('button', 'viz-btn', controls, 'איפוס');
  reset.type = 'button';
  var readout = html('div', 'viz-readout', root);
  var note = html('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  var history, it;

  function iterate(P) {
    return NAMES.map(function (n, j) {
      var sum = 0;
      LINKS.forEach(function (l) { if (l[1] === j) sum += 1 * P[l[0]]; });
      return DELTA / N + (1 - DELTA) * sum;
    });
  }
  function draw(animate) {
    var P = history[it];
    nodes.forEach(function (nd, i) {
      nd.disc.style.transition = animate ? 'transform .26s var(--ease-out)' : 'none';
      /* disc area follows the rank (radius ~ sqrt); a floor keeps the smallest disc visible */
      nd.disc.style.transform = 'scale(' + Math.max(0.35, Math.sqrt(P[i] / 0.45)).toFixed(3) + ')';
      nd.val.textContent = fmt(P[i]);
    });
    cells.forEach(function (row, c) {
      row.forEach(function (td, k) {
        td.textContent = c <= it ? fmt(history[c][[0, 2, 3][k]]) : '—';
        td.classList.toggle('is-hot', c === it && it > 0);
      });
    });
    stepBtn.disabled = it >= ITER;
  }
  function explain() {
    if (it === 0) {
      readout.textContent = 'P[A..D] = 0.25\nδ/N = 0.15/4 = 0.0375';
      note.textContent = 'מתחילים עם דירוג שווה לכולם, 0.25. בכל איטרציה כל דף מקבל 0.0375 קבוע, ועוד 0.85 מהדירוג של הדפים שמצביעים עליו, מהאיטרציה הקודמת.';
      return;
    }
    var p = history[it - 1], q = history[it];
    readout.textContent =
      'P[A] = P[B] = 0.0375 + 0\n' +
      'P[C] = 0.0375\n' +
      '  + 0.85·(' + fmt(p[0]) + ' + ' + fmt(p[1]) + ')\n' +
      '  = ' + fmt(q[2]) + '\n' +
      'P[D] = 0.0375 + 0.85·' + fmt(p[2]) + '\n' +
      '  = ' + fmt(q[3]);
    var msgs = [
      'אף דף לא מצביע על A ועל B, אז נשאר להם רק 0.0375. C קיבל את ה-0.25 של שניהם וקפץ ל-0.4625. D קיבל את ה-0.25 הישן של C.',
      'C ירד ל-0.10125, כי A ו-B שמצביעים עליו כבר חלשים. D עלה ל-0.430625: הוא קיבל את הדירוג הגבוה של C מהאיטרציה הקודמת.',
      'C לא השתנה. D ירד ל-0.123563, כי עכשיו הגיע אליו הדירוג הנמוך של C. כמו בשקף: A ו-B הכי נמוכים, C גבוה, ו-D הגבוה ביותר.'
    ];
    note.textContent = msgs[it - 1];
  }

  function start() {
    history = [[0.25, 0.25, 0.25, 0.25]];
    it = 0;
    draw(false);
    explain();
  }
  stepBtn.addEventListener('click', function () {
    if (it >= ITER) return;
    history.push(iterate(history[it]));
    it++;
    draw(true);
    explain();
  });
  reset.addEventListener('click', start);
  start();
})();
