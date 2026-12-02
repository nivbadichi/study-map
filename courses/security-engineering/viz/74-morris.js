/* 74 · the Morris worm's flaw (malware.pdf p. 9): it did not check whether a computer was already infected,
   so it infected the same computers again and again, each copy one more process, until they were useless.
   An abstract model: six computers, a copy is a box. The six and the four-copy "unusable" mark are an
   illustration, not a number from the slides. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="74-morris"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var N = 6, DOWN_AT = 4;
  // two rows of three; computer 1 sits top right, as Hebrew reads
  var POS = [[250, 22], [135, 22], [20, 22], [250, 132], [135, 132], [20, 132]];
  var W = 90, H = 76;
  var EDGES = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var st;
  var checks = false;   // the lecture's worm does not check

  function fresh() {
    st = { step: 0, copies: [1, 0, 0, 0, 0, 0], down: [false, false, false, false, false, false],
      hot: [], skipped: [], last: 'start', fresh: [] };
  }

  function s(tag, attrs, style, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (style) n.setAttribute('style', style);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function neighbours(i) {
    var out = [];
    EDGES.forEach(function (e) { if (e[0] === i) out.push(e[1]); else if (e[1] === i) out.push(e[0]); });
    return out;
  }
  function edgeIndex(a, b) {
    for (var k = 0; k < EDGES.length; k++) {
      if ((EDGES[k][0] === a && EDGES[k][1] === b) || (EDGES[k][0] === b && EDGES[k][1] === a)) return k;
    }
    return -1;
  }

  /* ---------- the drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 360 230', role: 'img', 'aria-label': 'שישה מחשבים מחוברים ועותקי התולעת בכל אחד' },
    'direction:ltr;font-family:var(--font-ui)', stage);

  var edgeEls = EDGES.map(function (e) {
    var a = POS[e[0]], b = POS[e[1]];
    return s('line', { x1: a[0] + W / 2, y1: a[1] + H / 2, x2: b[0] + W / 2, y2: b[1] + H / 2 },
      'stroke:var(--line);stroke-width:2;transition:stroke .2s ease', svg);
  });

  var boxes = POS.map(function (p, i) {
    var g = s('g', {}, null, svg);
    var frame = s('rect', { x: p[0], y: p[1], width: W, height: H, rx: 10 },
      'fill:var(--surface);stroke:var(--line);stroke-width:1.5;transition:stroke .2s ease,fill .2s ease', g);
    s('text', { x: p[0] + W / 2, y: p[1] + 17, 'text-anchor': 'middle' },
      'direction:rtl;font-size:12px;font-weight:600;fill:var(--ink)', g).textContent = 'מחשב ' + (i + 1);
    var squares = [];
    for (var k = 0; k < DOWN_AT; k++) {
      squares.push(s('rect', { x: p[0] + W - 26 - k * 18, y: p[1] + 26, width: 14, height: 14, rx: 3 },
        'fill:var(--err);transform-box:fill-box;transform-origin:center;transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)', g));
    }
    s('rect', { x: p[0] + 10, y: p[1] + 48, width: W - 20, height: 6, rx: 3 }, 'fill:var(--surface-2);stroke:var(--line)', g);
    var load = s('rect', { x: p[0] + 10, y: p[1] + 48, width: W - 20, height: 6, rx: 3 },
      'transform-box:fill-box;transform-origin:right center;transition:transform .25s var(--ease-out),fill .2s ease', g);
    var status = s('text', { x: p[0] + W / 2, y: p[1] + 69, 'text-anchor': 'middle' }, 'direction:rtl;font-size:11px', g);
    return { frame: frame, squares: squares, load: load, status: status };
  });

  /* ---------- the controls ---------- */
  var controls = h('div', 'viz-controls', root);
  var stepBtn = h('button', 'viz-btn primary', controls, 'צעד');
  var checkBtn = h('button', 'viz-btn', controls, 'התולעת בודקת אם כבר נגוע');
  var resetBtn = h('button', 'viz-btn', controls, 'איפוס');
  [stepBtn, checkBtn, resetBtn].forEach(function (b) { b.type = 'button'; });

  var readout = h('div', 'viz-readout', root);
  var note = h('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  /* ---------- one step of the spread ---------- */
  function senders() {
    var out = [];
    for (var i = 0; i < N; i++) if (st.copies[i] > 0 && !st.down[i]) out.push(i);
    return out;
  }
  function canMove() {
    var any = false;
    senders().forEach(function (i) {
      neighbours(i).forEach(function (t) {
        if (st.down[t]) return;
        if (!checks || st.copies[t] === 0) any = true;
      });
    });
    return any;
  }

  function step() {
    var add = [0, 0, 0, 0, 0, 0];
    var hot = [], skipped = [];
    senders().forEach(function (i) {
      neighbours(i).forEach(function (t) {
        if (st.down[t]) return;
        var e = edgeIndex(i, t);
        if (checks && (st.copies[t] > 0 || add[t] > 0)) { if (hot.indexOf(e) < 0) skipped.push(e); return; }
        add[t]++;
        hot.push(e);
      });
    });
    var before = st.down.slice();
    st.fresh = [];
    for (var i = 0; i < N; i++) {
      for (var k = 0; k < add[i]; k++) st.fresh.push([i, st.copies[i] + k]);
      st.copies[i] += add[i];
      st.down[i] = st.copies[i] >= DOWN_AT;
    }
    st.newlyDown = [];
    for (var j = 0; j < N; j++) if (st.down[j] && !before[j]) st.newlyDown.push(j + 1);
    st.hot = hot;
    st.skipped = skipped.filter(function (e) { return hot.indexOf(e) < 0; });
    st.step++;
    st.last = 'step';
  }

  /* ---------- drawing the state ---------- */
  function render() {
    checkBtn.setAttribute('aria-pressed', String(checks));
    var more = canMove();
    stepBtn.disabled = !more;

    edgeEls.forEach(function (el, k) {
      var hot = st.hot.indexOf(k) >= 0, skip = st.skipped.indexOf(k) >= 0;
      el.style.stroke = hot ? 'var(--err)' : skip ? 'var(--ok)' : 'var(--line)';
      el.style.strokeWidth = hot || skip ? '2.5' : '2';
      el.style.strokeDasharray = skip ? '5 4' : 'none';
    });

    boxes.forEach(function (b, i) {
      var c = st.copies[i], down = st.down[i];
      b.squares.forEach(function (sq, k) {
        var on = k < c;
        var isNew = st.fresh.some(function (f) { return f[0] === i && f[1] === k; });
        if (on && isNew && !reduce) {
          sq.style.transition = 'none';
          sq.style.opacity = '0';
          sq.style.transform = 'scale(0.6)';
          sq.getBoundingClientRect();
          sq.style.transition = '';
        }
        sq.style.opacity = on ? '1' : '0';
        sq.style.transform = 'scale(1)';
      });
      b.load.style.transform = 'scaleX(' + Math.min(c / DOWN_AT, 1).toFixed(3) + ')';
      b.load.style.fill = down ? 'var(--err)' : 'var(--mustard)';
      b.frame.style.stroke = down ? 'var(--err)' : c > 0 ? 'var(--ink-soft)' : 'var(--line)';
      b.frame.style.fill = down ? 'var(--err-bg)' : 'var(--surface)';
      b.status.textContent = down ? 'לא שמיש' : c > 0 ? 'נגוע' : 'נקי';
      b.status.style.fill = down ? 'var(--err)' : c > 0 ? 'var(--ink)' : 'var(--ink-soft)';
    });

    var infected = st.copies.filter(function (c) { return c > 0; }).length;
    var downN = st.down.filter(Boolean).length;
    var total = st.copies.reduce(function (a, c) { return a + c; }, 0);
    readout.textContent =
      'step: ' + st.step + '\n' +
      'infected: ' + infected + '/' + N + '   unusable: ' + downN + '/' + N + '\n' +
      'copies of the worm: ' + total;

    note.textContent = message(more, downN);
  }

  function message(more, downN) {
    if (st.last === 'start') {
      return checks
        ? 'עכשיו התולעת בודקת קודם אם המחשב כבר נגוע. מחשב 1 נגוע; לחצו "צעד" והשוו.'
        : 'מחשב 1 נגוע. בכל צעד, כל מחשב נגוע שעוד עובד שולח את התולעת לכל מחשב שמחובר אליו. לחצו "צעד".';
    }
    if (!more) {
      return checks
        ? 'התולעת הגיעה לכל המחשבים, אבל בכל אחד יש עותק אחד ואף אחד לא קרס. הפגם, לא ההתפשטות, הוא שהפך את הניסוי למניעת שירות.'
        : 'כל המחשבים לא שמישים: מניעת שירות שאיש לא התכוון אליה, בדיוק כמו שהשקף מתאר.';
    }
    if (checks) {
      return 'קו ירוק מקווקו: התולעת בדקה, ראתה שהמחשב כבר נגוע, ודילגה עליו. לכן אין עותק שני באף מחשב.';
    }
    var crashed = st.newlyDown.length
      ? ' מחשב ' + st.newlyDown.join(' ומחשב ') + ' כבר לא שמיש.'
      : '';
    return 'התולעת לא בודקת אם המחשב כבר נגוע, ולכן גם מחשבים נגועים מקבלים עוד עותק. כל עותק הוא עוד תהליך שתופס זיכרון ומאט.' + crashed;
  }

  stepBtn.addEventListener('click', function () { step(); render(); });
  checkBtn.addEventListener('click', function () { checks = !checks; fresh(); render(); });
  resetBtn.addEventListener('click', function () { checks = false; fresh(); render(); });

  fresh();
  render();
})();
