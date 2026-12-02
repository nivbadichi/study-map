/* Greedy-Set-Cover on the lecture's instance (approximation-algorithms.pdf, pp. 28-33):
   12 points in 4 rows x 3 columns, six sets; each step shows |S ∩ U|, and the price 1/k paid by each new point.
   When the run is over, pick a set to check inequality (2), or C* to check inequality (1). */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="05-greedy-set-cover"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var XS = [70, 160, 250], YS = [40, 100, 160, 220];
  /* point id = row * 3 + column, as in the slide's drawing */
  var SETS = [
    { n: 'S1', pts: [0, 1, 2, 3, 4, 5], col: '--clay', shape: 'rect', r: [40, 20, 240, 102], lab: [113, 75] },
    { n: 'S2', pts: [4, 5, 7, 8], col: '--sage', shape: 'rect', r: [136, 80, 132, 100], lab: [205, 136] },
    { n: 'S3', pts: [0, 3, 6, 9], col: '--mustard', shape: 'rect', r: [50, 14, 40, 232], lab: [70, 264] },
    { n: 'S4', pts: [1, 4, 6, 7, 10], col: '--plum', shape: 'path', d: 'M141 18 H179 V248 H141 V182 H56 V138 H141 Z', lab: [160, 264] },
    { n: 'S5', pts: [2, 5, 8, 11], col: '--slate', shape: 'rect', r: [229, 14, 44, 232], lab: [251, 264] },
    { n: 'S6', pts: [9, 10], col: '--dusty-blue', shape: 'rect', r: [54, 203, 124, 34], lab: [115, 226] }
  ];
  var OPT = [2, 3, 4];               /* C* = {S3, S4, S5}, p. 28 */
  var H = { 2: 1.5, 4: 25 / 12, 5: 137 / 60, 6: 49 / 20 };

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
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  /* a sum of prices kept in sixths (every price is 1/1, 1/2, 1/3 or 1/6) */
  function frac(six) {
    var g = gcd(six, 6), n = six / g, d = 6 / g;
    return d === 1 ? String(n) : n + '/' + d;
  }

  /* state */
  var U, chosen, price, coveredAt, pick;
  function reset() {
    U = []; for (var i = 0; i < 12; i++) U.push(true);
    chosen = []; price = []; coveredAt = []; pick = null;
  }
  function gain(k) { return SETS[k].pts.filter(function (p) { return U[p]; }).length; }
  function best() {
    var b = -1, bg = 0;
    SETS.forEach(function (S, k) { var g = gain(k); if (g > bg) { bg = g; b = k; } });  /* ties: lowest index, as on the slide */
    return b;
  }
  function done() { return U.indexOf(true) < 0; }

  /* build */
  var stage = h('div', 'viz-stage');
  var svg = s('svg', { viewBox: '0 0 320 274', style: 'direction:ltr', role: 'img', 'aria-label': 'המופע מהשקף: 12 נקודות ושש קבוצות S1 עד S6' });
  stage.appendChild(svg);
  var outlines = SETS.map(function (S) {
    var el = S.shape === 'rect'
      ? s('rect', { x: S.r[0], y: S.r[1], width: S.r[2], height: S.r[3], rx: 14, fill: 'none' })
      : s('path', { d: S.d, fill: 'none', 'stroke-linejoin': 'round' });
    el.style.stroke = 'var(' + S.col + ')';
    el.style.transition = 'stroke-width .2s ' + EASE + ', opacity .2s ' + EASE;
    svg.appendChild(el);
    var t = s('text', { x: S.lab[0], y: S.lab[1], 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700 });
    t.style.fill = 'var(--ink)'; t.style.fontFamily = 'var(--font-mono)';
    t.textContent = S.n;
    svg.appendChild(t);
    return el;
  });
  var dots = [], prices = [];
  for (var p = 0; p < 12; p++) {
    var x = XS[p % 3], y = YS[Math.floor(p / 3)];
    var c = s('circle', { cx: x, cy: y, r: 8, 'stroke-width': 1.5 });
    c.style.transition = 'fill .2s ' + EASE;
    var t = s('text', { x: x + 11, y: y + 4, 'font-size': 11, 'font-weight': 600 });
    t.style.fill = 'var(--ink)'; t.style.fontFamily = 'var(--font-mono)';
    t.style.transition = 'opacity .2s ' + EASE;
    svg.appendChild(c); svg.appendChild(t);
    dots.push(c); prices.push(t);
  }

  var tableWrap = h('div', 'viz-stage');
  var table = h('table', 'viz-table');
  var thead = h('tbody'), hr = h('tr');  /* a plain row: the stylesheet's dark thead clashes with .viz-table th */
  ['', '|S|', '|S ∩ U|', 'צעד', 'מחיר'].forEach(function (t) { hr.appendChild(h('th', null, t)); });
  thead.appendChild(hr); table.appendChild(thead);
  var tbody = h('tbody');
  var cells = SETS.map(function (S) {
    var tr = h('tr');
    var row = [h('th', null, S.n), h('td', null, String(S.pts.length)), h('td'), h('td'), h('td')];
    row.forEach(function (td) { tr.appendChild(td); });
    tbody.appendChild(tr);
    return row;
  });
  table.appendChild(tbody); tableWrap.appendChild(table);

  var controls = h('div', 'viz-controls');
  var stepBtn = h('button', 'viz-btn primary');
  stepBtn.innerHTML = 'צעד: שורות <span dir="ltr">4–6</span>';
  var resetBtn = h('button', 'viz-btn', 'חזרה לדוגמה');
  stepBtn.type = resetBtn.type = 'button';
  controls.appendChild(stepBtn); controls.appendChild(resetBtn);

  var checkRow = h('div', 'viz-controls');
  checkRow.appendChild(h('span', 'viz-label', 'בסוף ההרצה, בדקו קבוצה:'));
  var checks = SETS.map(function (S, k) { return mkCheck(S.n, k); });
  checks.push(mkCheck('C*', 'opt'));
  function mkCheck(label, key) {
    var b = h('button', 'viz-btn', label);
    b.type = 'button'; b.dir = 'ltr';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { pick = pick === key ? null : key; render(); });
    checkRow.appendChild(b);
    return b;
  }

  var readout = h('div', 'viz-readout');
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(stage); root.appendChild(tableWrap); root.appendChild(controls);
  root.appendChild(checkRow); root.appendChild(readout); root.appendChild(note);

  function setSum(k) {      /* Σ c_x over the points of set k, in sixths, with its terms */
    var six = 0, terms = [];
    SETS[k].pts.forEach(function (p) { six += 6 / price[p]; terms.push(price[p] === 1 ? '1' : '1/' + price[p]); });
    return { six: six, terms: terms };
  }

  function step() {
    var k = best();
    if (k < 0) return;
    var g = gain(k), tie = SETS.filter(function (S, j) { return j !== k && gain(j) === g; }).map(function (S) { return S.n; });
    SETS[k].pts.forEach(function (p) { if (U[p]) { U[p] = false; price[p] = g; coveredAt[p] = chosen.length + 1; } });
    chosen.push({ k: k, g: g });
    var cost = g === 1 ? '1' : '1/' + g;
    note.innerHTML = 'צעד ' + chosen.length + ': ' + ltr(SETS[k].n) + ' מכסה ' + g + (g === 1 ? ' איבר חדש' : ' איברים חדשים') +
      (tie.length ? ', בתיקו עם ' + tie.map(ltr).join(', ') + ' (כמו בשקף, נבחרת ' + ltr(SETS[k].n) + ')' : ', יותר מכל קבוצה אחרת') +
      (g === 1 ? '. האיבר היחיד משלם לבד את כל המחיר, ' + ltr('1') + '.' : '. המחיר 1 מתחלק ביניהם: כל אחד משלם ' + ltr(cost) + '.') +
      (done() ? ' כל הנקודות מכוסות. עכשיו בחרו קבוצה למטה ובדקו את אי-שוויון (2), או ' + ltr('C*') + ' לאי-שוויון (1).' : '');
    render();
  }

  function render() {
    var fin = done(), next = fin ? -1 : best(), last = chosen.length ? chosen[chosen.length - 1].k : -1;
    var inC = chosen.map(function (o) { return o.k; });
    SETS.forEach(function (S, k) {
      var on = inC.indexOf(k) >= 0;
      var sel = pick === k || (pick === 'opt' && OPT.indexOf(k) >= 0);
      outlines[k].setAttribute('stroke-width', sel || k === last ? 4 : on ? 2.5 : 1.5);
      outlines[k].style.opacity = pick != null ? (sel ? 1 : 0.25) : (on || k === next ? 1 : 0.55);
      var row = cells[k], g = gain(k);
      row[2].textContent = fin ? '–' : String(g);
      row[2].className = k === next ? 'is-hot' : '';
      var idx = inC.indexOf(k);
      row[3].textContent = idx >= 0 ? String(idx + 1) : '';
      row[4].textContent = idx >= 0 ? (chosen[idx].g === 1 ? '1' : '1/' + chosen[idx].g) : '';
      row[0].className = k === last ? 'is-hot' : '';
    });
    for (var p = 0; p < 12; p++) {
      var by = -1;
      if (!U[p]) for (var j = 0; j < chosen.length; j++) if (coveredAt[p] === j + 1) by = chosen[j].k;
      dots[p].style.fill = by >= 0 ? 'var(' + SETS[by].col + ')' : 'var(--surface)';
      dots[p].style.stroke = 'var(--ink)';
      prices[p].textContent = U[p] ? '' : (price[p] === 1 ? '1' : '1/' + price[p]);
    }
    stepBtn.disabled = fin;
    checks.forEach(function (b, i) {
      var key = i < SETS.length ? i : 'opt';
      b.disabled = !fin;
      b.setAttribute('aria-pressed', String(pick === key));
    });

    var left = U.filter(Boolean).length;
    /* every step hands out exactly 1 (g points × 1/g), so the sum of prices is |C| */
    var parts = chosen.map(function () { return '1'; });
    var lines = [
      'C = {' + inC.map(function (k) { return SETS[k].n; }).join(', ') + '}  |U| = ' + left,
      'Σ c_x = ' + (parts.length ? parts.join('+') + ' = ' + chosen.length : '0') + ' = |C|'
    ];
    if (fin && typeof pick === 'number') {
      var r = setSum(pick), m = SETS[pick].pts.length;
      lines.push(SETS[pick].n + ': ' + r.terms.join('+'));
      lines.push('  = ' + frac(r.six) + ' ≤ H(' + m + ') ≈ ' + H[m].toFixed(2) + '  (2)');
    } else if (fin && pick === 'opt') {
      var tot = 0, bits = OPT.map(function (k) { var r = setSum(k); tot += r.six; return frac(r.six); });
      lines.push('C*: ' + bits.join(' + ') + ' = ' + frac(tot));
      lines.push('  ≥ Σ c_x = |C| = ' + chosen.length + '  (1)');
    }
    readout.textContent = lines.join('\n');
  }

  stepBtn.addEventListener('click', function () {
    step();
    if (stepBtn.disabled) resetBtn.focus();   /* the run is over: keep keyboard focus inside the example */
  });
  function start() {
    reset();
    note.innerHTML = 'אף נקודה עוד לא מכוסה: ' + ltr('U = X') + '. בעמודה ' + ltr('|S ∩ U|') + ' מסומנת הקבוצה שהחמדן יבחר עכשיו. לחצו "צעד".';
    render();
  }
  resetBtn.addEventListener('click', start);
  start();
})();
