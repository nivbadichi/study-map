/* Approx-Subset-Sum on the lecture's example (approximation-algorithms.pdf, pp. 41-47):
   S = {104, 102, 201, 101}, t = 308. Build L1..L4 round by round; move ε to see Trim keep more or fewer sums. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="06-trim-subset-sum"]');
  if (!root) return;

  var X = [104, 102, 201, 101], T = 308, N = X.length, OPT = 307, EPS0 = 0.4;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ltr(t) { return '<span dir="ltr">' + t + '</span>'; }
  function nowrap(t) { return '<span dir="ltr" style="white-space:nowrap">' + t + '</span>'; }
  function num(v) { return String(Math.round(v * 100000) / 100000); }

  /* ε = k/20, so δ = ε/2n = k/(40n); y > last·(1+δ)  ⇔  40n·y > last·(40n + k), in whole numbers */
  function run(k) {
    var D = 40 * N, L = [0], rounds = [];
    for (var i = 0; i < N; i++) {
      var merged = L.concat(L.map(function (y) { return y + X[i]; }))
        .sort(function (a, b) { return a - b; })
        .filter(function (y, j, arr) { return j === 0 || y !== arr[j - 1]; });
      var items = [], last = merged[0], next = [];
      merged.forEach(function (y, j) {
        if (j === 0 || D * y > last * (D + k)) {
          last = y;
          if (y > T) items.push({ y: y, st: 'over' });
          else { items.push({ y: y, st: 'keep' }); next.push(y); }
        } else items.push({ y: y, st: 'trim', by: last });
      });
      rounds.push({ x: X[i], items: items, kept: next });
      L = next;
    }
    return rounds;
  }
  var EXACT = (function () {       /* |L4| with no trimming, for comparison */
    var L = [0];
    X.forEach(function (x) {
      L = L.concat(L.map(function (y) { return y + x; })).filter(function (y, j, a) { return y <= T && a.indexOf(y) === j; });
    });
    return L.length;
  })();

  /* build */
  var row = h('div', 'viz-row');
  var lab = h('label', 'viz-label');
  lab.innerHTML = 'הפרמטר ' + ltr('ε');
  var range = h('input', 'viz-range');
  range.type = 'range'; range.min = '0.05'; range.max = '0.95'; range.step = '0.05'; range.value = String(EPS0);
  range.id = 'viz-06-eps';
  lab.htmlFor = range.id;
  var out = h('output', 'viz-label');
  out.dir = 'ltr';
  out.setAttribute('for', range.id);
  row.appendChild(lab); row.appendChild(range); row.appendChild(out);

  var params = h('div', 'viz-readout');
  var list = h('div');

  var controls = h('div', 'viz-controls');
  var stepBtn = h('button', 'viz-btn primary', 'סיבוב הבא');
  var resetBtn = h('button', 'viz-btn', 'חזרה לדוגמה');
  stepBtn.type = resetBtn.type = 'button';
  controls.appendChild(stepBtn); controls.appendChild(resetBtn);

  var readout = h('div', 'viz-readout');
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(row); root.appendChild(params); root.appendChild(list);
  root.appendChild(controls); root.appendChild(readout); root.appendChild(note);

  var shown = 0;      /* rounds on screen, 0..4 */

  function chip(it) {
    var c = h('span', null, String(it.y));
    var st = c.style;
    st.display = 'inline-block'; st.fontFamily = 'var(--font-mono)'; st.fontSize = '.86rem';
    st.padding = '.12rem .45rem'; st.borderRadius = '8px'; st.border = '1.5px solid var(--line)';
    st.background = 'var(--surface-2)'; st.color = 'var(--ink)';
    if (it.st === 'trim') {
      st.textDecoration = 'line-through'; st.color = 'var(--err)'; st.background = 'transparent'; st.borderStyle = 'dashed';
      c.title = it.y + ' נמחק בגיזום; ' + it.by + ' מייצג אותו';
    } else if (it.st === 'over') {
      st.textDecoration = 'line-through'; st.color = 'var(--ink-soft)'; st.background = 'transparent'; st.opacity = '.6';
      c.title = it.y + ' > t';
    }
    return c;
  }
  function line(title, items, isNew) {
    var wrap = h('div');
    wrap.style.marginTop = '.6rem';
    var head = h('div', 'viz-label');
    head.innerHTML = title;
    var chips = h('div');
    chips.dir = 'ltr';
    chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.25rem';
    items.forEach(function (it) { chips.appendChild(chip(it)); });
    wrap.appendChild(head); wrap.appendChild(chips);
    if (isNew && !reduce && wrap.animate) {
      wrap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' });
    }
    return wrap;
  }

  function render(animateLast) {
    var eps = Number(range.value), k = Math.round(eps * 20), d = eps / (2 * N);
    out.textContent = 'ε = ' + eps.toFixed(2);
    range.setAttribute('aria-valuetext', 'ε = ' + eps.toFixed(2));
    params.textContent = 'S = {104,102,201,101}\nt = 308\nδ = ε/2n = ' + num(d);
    var rounds = run(k);
    list.textContent = '';
    list.appendChild(line(ltr('L<sub>0</sub>'), [{ y: 0, st: 'keep' }], false));
    for (var i = 0; i < shown; i++) {
      list.appendChild(line('סיבוב ' + (i + 1) + ' · ' + ltr('L<sub>' + (i + 1) + '</sub>,  x<sub>' + (i + 1) + '</sub> = ' + rounds[i].x),
        rounds[i].items, animateLast && i === shown - 1));
    }
    stepBtn.disabled = shown >= N;

    if (shown === 0) {
      note.innerHTML = 'מתחילים מ-' + ltr('L<sub>0</sub> = ⟨0⟩') + '. בכל סיבוב: מיזוג (שורה 4), גיזום (שורה 5), והסרת מה שמעל ' + ltr('t') + ' (שורה 6).';
    } else {
      var r = rounds[shown - 1];
      var trimmed = r.items.filter(function (it) { return it.st === 'trim'; });
      var over = r.items.filter(function (it) { return it.st === 'over'; });
      note.innerHTML = 'סיבוב ' + shown + ': המיזוג נתן ' + r.items.length + ' סכומים. ' +
        (trimmed.length
          ? 'הגיזום מחק ' + trimmed.map(function (it) { return nowrap(it.y + ' ≤ ' + it.by + '·' + num(1 + d) + ' = ' + num(it.by * (1 + d))); }).join(', ') + '. '
          : 'הגיזום לא מחק דבר: כל סכום גדול מקודמו ביותר מפקטור ' + ltr('1 + δ') + '. ') +
        (over.length ? 'מעל ' + ltr('t = 308') + ' הוסר ' + over.map(function (it) { return ltr(String(it.y)); }).join(', ') + '.' : '');
    }
    if (shown === N) {
      var L = rounds[N - 1].kept, z = L[L.length - 1];
      readout.textContent = 'z* = ' + z + '   OPT = ' + OPT + '\n' +
        'OPT/z* ≈ ' + (OPT / z).toFixed(3) + '\n  ≤ 1 + ε = ' + num(1 + eps) + '\n' +
        '|L4| = ' + L.length + '   (Exact: ' + EXACT + ')';
      readout.hidden = false;
    } else {
      readout.hidden = true;
    }
  }

  stepBtn.addEventListener('click', function () {
    if (shown < N) { shown++; render(true); }
    if (stepBtn.disabled) resetBtn.focus();   /* the run is over: keep keyboard focus inside the example */
  });
  resetBtn.addEventListener('click', function () { shown = 0; range.value = String(EPS0); render(false); });
  range.addEventListener('input', function () { render(false); });
  render(false);
})();
