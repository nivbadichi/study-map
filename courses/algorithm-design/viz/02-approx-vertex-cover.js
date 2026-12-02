/* Approx-Vertex-Cover on the lecture's graph (approximation-algorithms.pdf, pp. 8-13).
   "Step" picks edges in the slide's order; any edge still in E' can also be picked by hand. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="02-approx-vertex-cover"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var POS = { a: [40, 160], b: [40, 40], c: [140, 40], d: [240, 40], e: [140, 160], f: [240, 160], g: [310, 100] };
  var EDGES = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 'f'], ['e', 'f'], ['d', 'g']];
  var LECTURE = [1, 6, 7];          /* (b,c), (e,f), (d,g): the order on the slides */
  var OPT = 3;                      /* |C*| = 3, the cover {b, e, d} from p. 8 */
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';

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
  function name(i) { return EDGES[i][0] + '–' + EDGES[i][1]; }
  function pair(i) { return '(' + EDGES[i][0] + ',' + EDGES[i][1] + ')'; }
  function ltr(t) { return '<span dir="ltr">' + t + '</span>'; }

  /* state */
  var inE, A, C, removedAt, round;
  function reset() {
    inE = EDGES.map(function () { return true; });
    removedAt = EDGES.map(function () { return 0; });
    A = []; C = []; round = 0;
  }

  /* build */
  var stage = h('div', 'viz-stage');
  var svg = s('svg', { viewBox: '0 0 350 200', style: 'direction:ltr', role: 'img', 'aria-label': 'הגרף מהשקף: הצמתים a עד g ושמונה צלעות' });
  stage.appendChild(svg);
  var lines = [], hits = [], nodes = {};
  EDGES.forEach(function (e, i) {
    var p = POS[e[0]], q = POS[e[1]];
    var ln = s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], 'stroke-linecap': 'round' });
    ln.style.transition = 'stroke .2s ' + EASE + ', stroke-width .2s ' + EASE + ', opacity .2s ' + EASE;
    var hit = s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], 'stroke-width': 18, 'stroke-linecap': 'round' });
    hit.style.stroke = 'transparent';
    hit.style.cursor = 'pointer';
    hit.addEventListener('click', function () { choose(i); });
    svg.appendChild(ln); svg.appendChild(hit);
    lines.push(ln); hits.push(hit);
  });
  Object.keys(POS).forEach(function (v) {
    var g = s('g', {});
    var c = s('circle', { cx: POS[v][0], cy: POS[v][1], r: 17, 'stroke-width': 2 });
    c.style.transition = 'fill .2s ' + EASE + ', stroke .2s ' + EASE;
    var t = s('text', { x: POS[v][0], y: POS[v][1] + 5, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600 });
    t.style.fontFamily = 'var(--font-mono)';
    t.style.pointerEvents = 'none';
    t.textContent = v;
    g.appendChild(c); g.appendChild(t); svg.appendChild(g);
    nodes[v] = { c: c, t: t };
  });

  var controls = h('div', 'viz-controls');
  var stepBtn = h('button', 'viz-btn primary');
  stepBtn.innerHTML = 'צעד: שורות <span dir="ltr">4–6</span>';
  var resetBtn = h('button', 'viz-btn', 'חזרה לדוגמה');
  stepBtn.type = resetBtn.type = 'button';
  controls.appendChild(stepBtn); controls.appendChild(resetBtn);

  var pickRow = h('div', 'viz-controls');
  pickRow.appendChild(h('span', 'viz-label', 'או בחרו בעצמכם צלע מ-E′:'));
  var chips = EDGES.map(function (e, i) {
    var b = h('button', 'viz-btn', name(i));
    b.type = 'button';
    b.dir = 'ltr';
    b.setAttribute('aria-label', 'בחירת הצלע ' + name(i));
    b.addEventListener('click', function () { choose(i); });
    pickRow.appendChild(b);
    return b;
  });

  var readout = h('div', 'viz-readout');
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  root.appendChild(stage); root.appendChild(controls); root.appendChild(pickRow);
  root.appendChild(readout); root.appendChild(note);

  /* the algorithm, one round */
  function choose(i) {
    if (!inE[i]) return;
    round++;
    var u = EDGES[i][0], v = EDGES[i][1];
    A.push(i);
    [u, v].forEach(function (x) { if (C.indexOf(x) < 0) C.push(x); });
    var gone = [];
    EDGES.forEach(function (e, j) {
      if (inE[j] && (e[0] === u || e[1] === u || e[0] === v || e[1] === v)) {
        inE[j] = false; removedAt[j] = round; if (j !== i) gone.push(j);
      }
    });
    var left = inE.filter(Boolean).length;
    note.innerHTML = 'סיבוב ' + round + ': נבחרה הצלע ' + ltr(pair(i)) + '. ' + ltr(u) + ' ו-' + ltr(v) +
      ' נכנסו ל-' + ltr('C') + ', ומ-' + ltr('E′') + (gone.length
        ? ' נמחקו גם ' + gone.map(function (j) { return ltr(name(j)); }).join(', ') + ' (מקווקו). '
        : ' נמחקה רק הצלע עצמה: אף צלע אחרת שנשארה בה לא נגעה בקצוות שלה. ') +
      (left ? (left === 1 ? 'נשארה צלע אחת לא מכוסה.' : 'נשארו ' + left + ' צלעות לא מכוסות.') :
      ltr('E′') + ' ריקה, והאלגוריתם מחזיר את ' + ltr('C') + '. בכל סיבוב נכנסו שני צמתים, ולכן ' + '<span dir="ltr" style="white-space:nowrap">|C| = 2|A|</span>' + '.');
    render();
  }

  function step() {
    var next = -1;
    for (var k = 0; k < LECTURE.length; k++) if (inE[LECTURE[k]]) { next = LECTURE[k]; break; }
    if (next < 0) next = inE.indexOf(true);
    if (next >= 0) choose(next);
  }

  function render() {
    EDGES.forEach(function (e, i) {
      var ln = lines[i], picked = A.indexOf(i) >= 0;
      if (picked) {
        ln.style.stroke = 'var(--accent)'; ln.setAttribute('stroke-width', 6); ln.removeAttribute('stroke-dasharray'); ln.style.opacity = 1;
      } else if (!inE[i]) {
        ln.style.stroke = 'var(--ink-soft)'; ln.setAttribute('stroke-width', 2); ln.setAttribute('stroke-dasharray', '2 6');
        ln.style.opacity = removedAt[i] === round ? 1 : 0.5;
      } else {
        ln.style.stroke = 'var(--ink)'; ln.setAttribute('stroke-width', 2.5); ln.removeAttribute('stroke-dasharray'); ln.style.opacity = 1;
      }
      hits[i].style.cursor = inE[i] ? 'pointer' : 'default';
      chips[i].disabled = !inE[i];
    });
    Object.keys(nodes).forEach(function (v) {
      var on = C.indexOf(v) >= 0;
      nodes[v].c.style.fill = on ? 'var(--hl)' : 'var(--surface)';
      nodes[v].c.style.stroke = on ? 'var(--hl-ink)' : 'var(--ink)';
      nodes[v].t.style.fill = on ? 'var(--hl-ink)' : 'var(--ink)';
    });
    var done = inE.indexOf(true) < 0;
    stepBtn.disabled = done;
    readout.textContent =
      'A = {' + A.map(pair).join(', ') + '}\n' +
      'C = {' + C.join(', ') + '}\n' +
      '|A| = ' + A.length + '  |C| = ' + C.length + ' = 2|A|\n' +
      '|C*| = ' + OPT + '  |C| ≤ 2|C*| = ' + (2 * OPT);
  }

  stepBtn.addEventListener('click', function () {
    step();
    if (stepBtn.disabled) resetBtn.focus();   /* the run is over: keep keyboard focus inside the example */
  });
  resetBtn.addEventListener('click', function () {
    reset();
    note.innerHTML = 'כל שמונה הצלעות ב-' + ltr('E′') + ', ו-' + ltr('C') + ' ריקה. "צעד" בוחר צלע כמו בשקף; אפשר גם לגעת בצלע בגרף או לבחור אותה למטה.';
    render();
  });

  reset();
  note.innerHTML = 'כל שמונה הצלעות ב-' + ltr('E′') + ', ו-' + ltr('C') + ' ריקה. "צעד" בוחר צלע כמו בשקף; אפשר גם לגעת בצלע בגרף או לבחור אותה למטה.';
  render();
})();
