/* 57 · Secret key distribution: one key per pair grows like n(n-1)/2; a KDC needs one key per person.
   Built on n3-network-3.pdf pp. 22-23 (3, 4, 6 people -> 3, 6, 15 keys; 1000 people -> "500,000").
   Plain script, no library; colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="57-key-count"]');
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
  function fmt(x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var MIN = 2, MAX = 10, START = 4;      // the slide draws 3, 4 and 6 people; 4 is the middle one
  var NAMES = 'ABCDEFGHIJ';
  var CX = 160, CY = 118, R = 88;
  var ON_SLIDE = { 3: 3, 4: 6, 6: 15 };

  // ---------- build ----------
  var s = svg('svg', { viewBox: '0 0 320 236', role: 'img' });
  var edgeLayer = svg('g');
  var nodeLayer = svg('g');
  s.appendChild(edgeLayer);
  s.appendChild(nodeLayer);
  var stage = el('div', { class: 'viz-stage' });
  s.style.maxWidth = '380px';   // phone first; on a wide screen the drawing stays at reading size
  s.style.margin = '0 auto';
  stage.appendChild(s);

  var row = el('div', { class: 'viz-row' });
  var lab = el('label', { class: 'viz-label', for: 'viz57-n' });
  var range = el('input', { id: 'viz57-n', class: 'viz-range', type: 'range', min: MIN, max: MAX, step: 1, value: START });
  row.appendChild(lab);
  row.appendChild(range);

  var controls = el('div', { class: 'viz-controls' });
  var kdcBtn = el('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' }, 'עם מרכז הפצת מפתחות (KDC)');
  var reset = el('button', { type: 'button', class: 'viz-btn' }, 'איפוס');
  controls.appendChild(kdcBtn);
  controls.appendChild(reset);

  var readout = el('div', { class: 'viz-readout' });
  var note = el('p', { class: 'viz-note', 'aria-live': 'polite' });

  root.appendChild(stage);
  root.appendChild(row);
  root.appendChild(controls);
  root.appendChild(readout);
  root.appendChild(note);

  // ---------- draw ----------
  var n = START, kdc = false, lastN = START;
  function pos(i, count) {
    var a = -Math.PI / 2 + (2 * Math.PI * i) / count;
    return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
  }
  function fadeIn(node) {
    node.style.opacity = '0';
    node.style.transition = 'opacity .22s var(--ease-out)';
    node.getBoundingClientRect();           // commit the start value so the change animates
    node.style.opacity = '1';
  }
  function draw(grew) {
    while (edgeLayer.firstChild) edgeLayer.removeChild(edgeLayer.firstChild);
    while (nodeLayer.firstChild) nodeLayer.removeChild(nodeLayer.firstChild);
    var p = [];
    for (var i = 0; i < n; i++) p.push(pos(i, n));
    var fresh = [];
    if (kdc) {
      p.forEach(function (q) {
        var ln = svg('line', { x1: CX, y1: CY, x2: q.x, y2: q.y, 'stroke-width': 2 });
        edgeLayer.appendChild(paint(ln, { stroke: 'var(--accent)' }));
      });
      var g = svg('g');
      g.appendChild(paint(svg('circle', { cx: CX, cy: CY, r: 22, 'stroke-width': 2 }), { fill: 'var(--shell)', stroke: 'var(--shell)' }));
      g.appendChild(paint(svg('text', { x: CX, y: CY + 4, 'text-anchor': 'middle', 'font-size': 11 }, 'KDC'), { fill: 'var(--shell-ink)', fontFamily: 'var(--font-mono)', fontWeight: '600' }));
      nodeLayer.appendChild(g);
    } else {
      for (var a = 0; a < n; a++) {
        for (var b = a + 1; b < n; b++) {
          var isNew = grew && b === n - 1;   // the newcomer's keys: one with everyone already there
          var ln2 = svg('line', { x1: p[a].x, y1: p[a].y, x2: p[b].x, y2: p[b].y, 'stroke-width': isNew ? 2.5 : 1.5 });
          paint(ln2, { stroke: isNew ? 'var(--accent)' : 'var(--ink-soft)', strokeOpacity: isNew ? '1' : '.45' });
          edgeLayer.appendChild(ln2);
          if (isNew) fresh.push(ln2);
        }
      }
    }
    p.forEach(function (q, i) {
      var isNewcomer = grew && !kdc && i === n - 1;
      nodeLayer.appendChild(paint(svg('circle', { cx: q.x, cy: q.y, r: 13, 'stroke-width': 2 }),
        { fill: isNewcomer ? 'var(--hl)' : 'var(--surface-2)', stroke: isNewcomer ? 'var(--hl-deep)' : 'var(--ink-soft)' }));
      nodeLayer.appendChild(paint(svg('text', { x: q.x, y: q.y + 4, 'text-anchor': 'middle', 'font-size': 11 }, NAMES[i]),
        { fill: isNewcomer ? 'var(--hl-ink)' : 'var(--ink)', fontFamily: 'var(--font-mono)', fontWeight: '600' }));
    });
    fresh.forEach(fadeIn);
  }

  function update(grew) {
    var pairs = n * (n - 1) / 2;
    lab.textContent = 'מספר אנשים: ' + n;
    range.setAttribute('aria-valuetext', n + ' אנשים');
    kdcBtn.setAttribute('aria-pressed', kdc ? 'true' : 'false');
    s.setAttribute('aria-label', kdc
      ? n + ' אנשים, וכל אחד מחובר במפתח אחד ל-KDC: ' + n + ' מפתחות'
      : n + ' אנשים, קו לכל זוג: ' + pairs + ' מפתחות');
    readout.textContent =
      'n = ' + n + '\n' +
      'pairs: ' + n + '·' + (n - 1) + '/2 = ' + pairs + ' keys\n' +
      'each person holds: ' + (n - 1) + '\n' +
      'with a KDC: ' + n + ' keys\n' +
      'n = 1000: ' + fmt(499500) + ' vs ' + fmt(1000);
    var t;
    if (kdc) {
      t = 'עם KDC כל אדם שומר מפתח אחד בלבד, משותף לו ול-KDC: ' + n + ' מפתחות במקום ' + pairs + '.';
    } else if (grew) {
      t = 'האדם ה-' + n + ' שהצטרף צריך ' + (n - 1) + ' מפתחות חדשים, אחד עם כל מי שכבר במערכת (מסומנים).';
    } else {
      t = n + ' אנשים: ' + (pairs === 1 ? 'מפתח אחד' : pairs + ' מפתחות') + ', קו אחד לכל זוג.';
    }
    if (!kdc && ON_SLIDE[n]) t += ' כמו בשקף.';
    note.textContent = t;
    draw(grew);
  }

  range.addEventListener('input', function () {
    var v = parseInt(range.value, 10);
    var grew = v === lastN + 1;
    n = v;
    lastN = v;
    update(grew);
  });
  kdcBtn.addEventListener('click', function () { kdc = !kdc; update(false); });
  reset.addEventListener('click', function () {
    n = START; lastN = START; kdc = false; range.value = START; update(false);
  });
  update(false);
})();
