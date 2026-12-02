/* Chapter 07: the T4 cutpoint. Choosing 5, 7 or 9 folds the T4 table (lecture-02.pdf pp.78-80) into
   TP / FN / FP / TN and moves the point on the ROC curve (p.82). Positive = hypothyroid = the low side. */
(function () {
  var root = document.querySelector('.viz[data-viz="07-t4-roc"]');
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

  var BANDS = [
    { label: '≤ 5', hypo: 18, eu: 1 },
    { label: '5.1 – 7', hypo: 7, eu: 17 },
    { label: '7.1 – 9', hypo: 4, eu: 36 },
    { label: '≥ 9', hypo: 3, eu: 39 }
  ];
  /* cutpoint -> how many bands count as positive, and the slide's rounded values */
  var CUTS = [
    { t: 5, n: 1, sens: '0.56', spec: '0.99', fpr: '0.01' },
    { t: 7, n: 2, sens: '0.78', spec: '0.81', fpr: '0.19' },
    { t: 9, n: 3, sens: '0.91', spec: '0.42', fpr: '0.58' }
  ];

  /* layout: the T4 table and the 2x2 on top, the ROC plot under them */
  var top = html('div', 'viz-row', root);
  top.style.justifyContent = 'center';
  top.style.alignItems = 'flex-start';

  var wrapA = html('div', 'viz-stage', top);
  wrapA.style.width = 'auto';
  var tA = html('table', 'viz-table', wrapA);
  var hA = html('tr', null, html('thead', null, tA));
  ['T4', 'Hypo', 'Eu'].forEach(function (t) { html('th', null, hA, t).style.color = 'var(--shell-ink)'; });
  var bA = html('tbody', null, tA);
  var bandRows = BANDS.map(function (b) {
    var tr = html('tr', null, bA);
    html('td', null, tr, b.label); html('td', null, tr, String(b.hypo)); html('td', null, tr, String(b.eu));
    return tr;
  });
  var tot = html('tr', null, bA);
  html('th', null, tot, 'Σ'); html('th', null, tot, '32'); html('th', null, tot, '93');

  var wrapB = html('div', 'viz-stage', top);
  wrapB.style.width = 'auto';
  var tB = html('table', 'viz-table', wrapB);
  var hB = html('tr', null, html('thead', null, tB));
  ['', 'test +', 'test −'].forEach(function (t) { html('th', null, hB, t).style.color = 'var(--shell-ink)'; });
  var bB = html('tbody', null, tB);
  var r1 = html('tr', null, bB); html('th', null, r1, 'Hypo');
  var cTP = html('td', null, r1), cFN = html('td', null, r1);
  var r2 = html('tr', null, bB); html('th', null, r2, 'Eu');
  var cFP = html('td', null, r2), cTN = html('td', null, r2);

  /* ROC plot */
  var W = 300, HGT = 230, L = 42, R = 288, T = 12, B = 196;
  function X(v) { return L + v * (R - L); }
  function Y(v) { return B - v * (B - T); }
  var stage = html('div', 'viz-stage', root);
  stage.style.maxWidth = '420px';
  stage.style.margin = '.5rem auto 0';
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + HGT, role: 'img', direction: 'ltr',
    'aria-label': 'עקומת ROC של T4: שלוש נקודות לספים 5, 7 ו-9, והנקודה של הסף הנבחר מודגשת' }, stage);
  var mono = 'font-family:var(--font-mono);font-size:11px;fill:var(--ink-soft)';
  svg('rect', { x: L, y: T, width: R - L, height: B - T, style: 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1' }, s);
  [0, 0.5, 1].forEach(function (v) {
    svg('text', { x: X(v), y: B + 13, 'text-anchor': 'middle', style: mono }, s).textContent = String(v);
    svg('text', { x: L - 5, y: Y(v) + 3.5, 'text-anchor': 'end', style: mono }, s).textContent = String(v);
  });
  svg('text', { x: (L + R) / 2, y: B + 27, 'text-anchor': 'middle', style: mono }, s).textContent = '1 − specificity (FPR)';
  svg('text', { x: 11, y: (T + B) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 11 ' + (T + B) / 2 + ')', style: mono }, s).textContent = 'sensitivity (TPR)';
  /* the 45-degree line: a test that guesses at random */
  svg('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), style: 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:4 4' }, s);
  var pts = [[0, 0]].concat(CUTS.map(function (c) { return [+c.fpr, +c.sens]; }), [[1, 1]]);
  svg('polyline', { points: pts.map(function (p) { return X(p[0]) + ',' + Y(p[1]); }).join(' '),
    style: 'fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round' }, s);

  var guideV = svg('line', { style: 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:2 3' }, s);
  var guideH = svg('line', { style: 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:2 3' }, s);
  var marks = CUTS.map(function (c) {
    var g = svg('g', {}, s);
    var cx = X(+c.fpr), cy = Y(+c.sens);
    svg('circle', { cx: cx, cy: cy, r: 4, style: 'fill:var(--ink)' }, g);
    svg('text', { x: cx + 7, y: cy - 7, style: 'font-family:var(--font-mono);font-size:13px;font-weight:700;fill:var(--ink)' }, g).textContent = String(c.t);
    return g;
  });
  var ring = svg('circle', { r: 9, style: 'fill:var(--hl-soft);stroke:var(--ink);stroke-width:2' }, s);
  s.insertBefore(ring, marks[0]);

  var controls = html('div', 'viz-controls', root);
  html('span', 'viz-label', controls, 'הסף (cutpoint):');
  var btns = CUTS.map(function (c, i) {
    var b = html('button', 'viz-btn', controls, String(c.t));
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'סף ' + c.t);
    b.addEventListener('click', function () { show(i); });
    return b;
  });
  var reset = html('button', 'viz-btn', controls, 'איפוס');
  reset.type = 'button';
  reset.addEventListener('click', function () { show(0); });

  var readout = html('div', 'viz-readout', root);
  var note = html('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  function show(i) {
    var c = CUTS[i], tp = 0, fp = 0;
    BANDS.forEach(function (b, k) {
      var pos = k < c.n;
      for (var q = 0; q < bandRows[k].children.length; q++) bandRows[k].children[q].classList.toggle('is-hot', pos);
      if (pos) { tp += b.hypo; fp += b.eu; }
    });
    var fn = 32 - tp, tn = 93 - fp;
    cTP.textContent = 'TP ' + tp; cFN.textContent = 'FN ' + fn;
    cFP.textContent = 'FP ' + fp; cTN.textContent = 'TN ' + tn;
    cTP.className = 'is-good'; cTN.className = 'is-good'; cFN.className = 'is-bad'; cFP.className = 'is-bad';
    btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === i)); });
    marks.forEach(function (m, j) { m.style.opacity = j === i ? '1' : '.55'; });

    var cx = X(+c.fpr), cy = Y(+c.sens);
    ring.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
    guideV.setAttribute('x1', cx); guideV.setAttribute('x2', cx); guideV.setAttribute('y1', cy); guideV.setAttribute('y2', B);
    guideH.setAttribute('x1', L); guideH.setAttribute('x2', cx); guideH.setAttribute('y1', cy); guideH.setAttribute('y2', cy);

    readout.textContent =
      'cutpoint ' + c.t + '\n' +
      'TP=' + tp + ' FN=' + fn + ' FP=' + fp + ' TN=' + tn + '\n' +
      'Sens = ' + tp + '/32 = ' + c.sens + '\n' +
      'Spec = ' + tn + '/93 = ' + c.spec + '\n' +
      'ROC point = (' + c.fpr + ', ' + c.sens + ')';
    var msgs = [
      'סף נמוך: רק השורה הראשונה נחשבת חיובית. כמעט אין אזעקות שווא (FP 1), אבל 14 חולים מתפספסים. הנקודה צמודה לגבול השמאלי.',
      'בסף 7 גם השורה השנייה נחשבת חיובית. לעומת סף 5 נתפסים עוד 7 חולים, אבל גם 17 בריאים מסומנים בטעות. הנקודה למעלה ומימין לנקודה של 5.',
      'סף 9: תופסים 29 מ-32 החולים, אבל 54 בריאים מסומנים בטעות. הרגישות הכי גבוהה, הסגוליות הכי נמוכה, והנקודה הכי ימינה.'
    ];
    note.textContent = msgs[i];
  }

  ring.style.transition = 'none';
  show(0);
  void s.getBoundingClientRect();
  ring.style.transition = 'transform .25s var(--ease-out)';
})();
