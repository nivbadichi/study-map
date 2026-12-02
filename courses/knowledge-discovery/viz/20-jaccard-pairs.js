/* Chapter 20: Jaccard similarity on the lecture's 7-node graph (lecture-06.pdf pp. 6-9).
   Pick two nodes; the neighbourhoods, their intersection and union are marked on the graph.
   The toggle switches between the first attempt (N(v) without v) and the final version (with v). */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="20-jaccard-pairs"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var EDGES = [[1, 2], [2, 3], [2, 4], [3, 4], [4, 5], [4, 6], [4, 7], [5, 6], [5, 7], [6, 7]];
  /* positions follow the slide's drawing */
  var POS = { 1: [27, 72], 2: [159, 26], 3: [293, 30], 4: [222, 103], 5: [152, 164], 6: [238, 217], 7: [313, 164] };
  var PAIRS = [[1, 5], [4, 6], [5, 6]];
  var START = { pair: [4, 6], self: false };
  var state = { pair: START.pair.slice(), self: START.self };

  var ADJ = {};
  for (var v = 1; v <= 7; v++) ADJ[v] = [];
  EDGES.forEach(function (e) { ADJ[e[0]].push(e[1]); ADJ[e[1]].push(e[0]); });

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
  function hood(v) {
    var s = ADJ[v].slice();
    if (state.self) s.push(v);
    return s.sort(function (a, b) { return a - b; });
  }
  function set(arr) { return '{' + arr.join(', ') + '}'; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  /* ---- controls on top: the slide's three pairs and the "including v" switch ---- */
  var pairRow = html('div', 'viz-controls');
  pairRow.setAttribute('role', 'group');
  pairRow.setAttribute('aria-label', 'הזוגות מהשקף');
  var pairBtns = PAIRS.map(function (p) {
    var b = html('button', 'viz-btn', 'J(' + p[0] + ',' + p[1] + ')');
    b.type = 'button';
    b.dir = 'ltr';
    b.style.fontFamily = 'var(--font-mono)';
    b.addEventListener('click', function () { state.pair = p.slice(); render(); });
    pairRow.appendChild(b);
    return b;
  });
  var selfBtn = html('button', 'viz-btn');
  selfBtn.type = 'button';
  selfBtn.innerHTML = '<span dir="ltr">N(v)</span> כולל את <span dir="ltr">v</span>';
  selfBtn.addEventListener('click', function () { state.self = !state.self; render(); });
  pairRow.appendChild(selfBtn);

  /* ---- the graph; every node is a focusable button ---- */
  var stage = html('div', 'viz-stage');
  var plot = svg('svg', { viewBox: '0 0 340 262', role: 'group', 'aria-label': 'הגרף של 7 הצמתים. בחרו שני צמתים' });
  plot.style.maxWidth = '440px';
  plot.style.margin = '.75rem auto 0';
  stage.appendChild(plot);
  EDGES.forEach(function (e) {
    var a = POS[e[0]], b = POS[e[1]];
    plot.appendChild(svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, { stroke: 'var(--line)', strokeWidth: 2.5 }));
  });
  var nodes = {};
  Object.keys(POS).forEach(function (key) {
    var id = +key, p = POS[id];
    var g = svg('g', { tabindex: 0, role: 'button', 'aria-label': 'צומת ' + id },
      { cursor: 'pointer', outline: 'none', touchAction: 'manipulation', webkitTapHighlightColor: 'transparent', transition: 'opacity .2s ' + EASE });
    var focus = svg('circle', { cx: p[0], cy: p[1], r: 25 }, { fill: 'none', stroke: 'var(--focus)', strokeWidth: 2.5, opacity: 0 });
    var union = svg('circle', { cx: p[0], cy: p[1], r: 21 }, { fill: 'none', stroke: 'var(--accent)', strokeWidth: 3, transition: 'opacity .2s ' + EASE });
    var body = svg('circle', { cx: p[0], cy: p[1], r: 16 }, { stroke: 'var(--ink)', strokeWidth: 1.5, transition: 'fill .2s ' + EASE });
    var lab = svg('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, { fill: 'var(--ink)', fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    lab.textContent = id;
    var tag = svg('text', { x: p[0], y: p[1] - 27, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700 }, { fill: 'var(--accent-ink)', fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    if (id === 6) tag.setAttribute('y', p[1] + 38);
    g.appendChild(focus); g.appendChild(union); g.appendChild(body); g.appendChild(lab); g.appendChild(tag);
    g.addEventListener('click', function () { choose(id); });
    g.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(id); }
    });
    g.addEventListener('focus', function () { focus.style.opacity = g.matches(':focus-visible') ? 1 : 0; });
    g.addEventListener('blur', function () { focus.style.opacity = 0; });
    plot.appendChild(g);
    nodes[id] = { g: g, union: union, body: body, lab: lab, tag: tag };
  });

  var legend = html('p', 'viz-label', 'צומת מלא: בחיתוך. טבעת: באיחוד. צומת חיוור: לא בשתי השכונות.');
  legend.style.textAlign = 'center';
  legend.style.margin = '.4rem 0 0';
  var readout = html('div', 'viz-readout');
  var note = html('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  var actions = html('div', 'viz-controls');
  var reset = html('button', 'viz-btn', 'איפוס לדוגמת ההרצאה');
  reset.type = 'button';
  reset.addEventListener('click', function () { state.pair = START.pair.slice(); state.self = START.self; render(); });
  actions.appendChild(reset);

  root.appendChild(pairRow);
  root.appendChild(stage);
  root.appendChild(legend);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(actions);

  /* a new node replaces the one that was chosen earlier */
  function choose(id) {
    if (state.pair.indexOf(id) !== -1) return;
    state.pair = [state.pair[1], id];
    render();
  }

  function render() {
    var u = Math.min(state.pair[0], state.pair[1]), w = Math.max(state.pair[0], state.pair[1]);
    var Nu = hood(u), Nw = hood(w);
    var inter = Nu.filter(function (x) { return Nw.indexOf(x) !== -1; });
    var uni = Nu.concat(Nw.filter(function (x) { return Nu.indexOf(x) === -1; })).sort(function (a, b) { return a - b; });
    var num = inter.length, den = uni.length, k = gcd(num, den) || 1;

    pairBtns.forEach(function (b, i) {
      var p = PAIRS[i];
      b.setAttribute('aria-pressed', String(p[0] === u && p[1] === w));
    });
    selfBtn.setAttribute('aria-pressed', String(state.self));

    Object.keys(nodes).forEach(function (key) {
      var id = +key, n = nodes[id];
      var inI = inter.indexOf(id) !== -1, inU = uni.indexOf(id) !== -1, chosen = id === u || id === w;
      n.body.style.fill = inI ? 'var(--hl)' : 'var(--surface)';
      n.lab.style.fill = inI ? 'var(--hl-ink)' : 'var(--ink)';
      n.body.style.strokeWidth = chosen ? 3.5 : 1.5;
      n.union.style.opacity = inU ? 1 : 0;
      n.g.style.opacity = inU || chosen ? 1 : 0.45;
      n.tag.textContent = id === u ? 'u' : id === w ? 'v' : '';
      n.g.setAttribute('aria-pressed', String(chosen));
    });

    var frac = num === 0 ? '0' : num === den ? '1' : (num / k) + '/' + (den / k);
    var val = num / den;
    readout.textContent =
      'N(' + u + ') = ' + set(Nu) + '\n' +
      'N(' + w + ') = ' + set(Nw) + '\n' +
      '∩ = ' + set(inter) + '  (' + num + ')\n' +
      '∪ = ' + set(uni) + '  (' + den + ')\n' +
      'J(' + u + ',' + w + ') = ' + num + '/' + den + (frac !== num + '/' + den ? ' = ' + frac : '') +
      (val > 0 && val < 1 ? ' ≈ ' + val.toFixed(2) : '');

    var linked = ADJ[u].indexOf(w) !== -1;
    var text;
    if (!state.self && linked) {
      text = u + ' ו-' + w + ' מחוברים, אבל כל אחד מהם נכנס רק לאיחוד ולא לחיתוך, כי הוא לא שכן של עצמו. הפעילו את "N(v) כולל את v" וראו את הציון עולה.';
    } else if (state.self && linked) {
      text = 'עכשיו כל צומת הוא שכן של עצמו, ולכן ' + u + ' ו-' + w + ' המחוברים נכנסים גם לחיתוך. ' + (num === den ? 'השכונות זהות: J = 1.' : 'הציון עלה ל-' + frac + '.');
    } else if (num === 0) {
      text = 'אין ל-' + u + ' ול-' + w + ' אף שכן משותף, ולכן J = 0, בשתי הגרסאות.';
    } else {
      text = 'שכנים משותפים: ' + set(inter) + ' מתוך ' + den + ' צמתים באיחוד. ' + u + ' ו-' + w + ' לא מחוברים, ולכן ההכללה של v עצמו מגדילה כאן רק את האיחוד.';
    }
    note.textContent = text;
  }

  render();
})();
