/* Chapter 04: binary entropy. A slider moves p(head) and a point along the curve H(X) from the slide
   (lecture-02.pdf p.6). Presets are the lecture's own coins: 1/2, 1/3, 1/10, and play = 9/14 from p.10. */
(function () {
  var root = document.querySelector('.viz[data-viz="04-binary-entropy"]');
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
  function H(p) {
    if (p <= 0 || p >= 1) return 0;
    return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  }
  function f3(x) { return (Math.round(x * 1000) / 1000).toFixed(3); }

  /* plot area inside the viewBox */
  var W = 340, HGT = 232, L = 40, R = 325, T = 14, B = 172;
  function X(p) { return L + p * (R - L); }
  function Y(h) { return B - h * (B - T); }

  var stage = html('div', 'viz-stage', root);
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + HGT, role: 'img', direction: 'ltr',
    'aria-label': 'גרף האנטרופיה של מטבע לפי ההסתברות לעץ, עם נקודה שזזה לפי הבחירה' }, stage);
  var mono = 'font-family:var(--font-mono);font-size:11.5px;fill:var(--ink-soft)';

  /* axes and grid */
  [0, 0.5, 1].forEach(function (h) {
    svg('line', { x1: L, x2: R, y1: Y(h), y2: Y(h), style: 'stroke:var(--line);stroke-width:1' }, s);
    svg('text', { x: L - 6, y: Y(h) + 3.5, 'text-anchor': 'end', style: mono }, s).textContent = h.toFixed(1);
  });
  [0, 0.25, 0.5, 0.75, 1].forEach(function (p) {
    svg('line', { x1: X(p), x2: X(p), y1: B, y2: B + 4, style: 'stroke:var(--ink-soft);stroke-width:1' }, s);
    svg('text', { x: X(p), y: B + 15, 'text-anchor': 'middle', style: mono }, s).textContent = String(p);
  });
  svg('line', { x1: L, x2: R, y1: B, y2: B, style: 'stroke:var(--ink-soft);stroke-width:1.2' }, s);
  svg('line', { x1: L, x2: L, y1: T - 4, y2: B, style: 'stroke:var(--ink-soft);stroke-width:1.2' }, s);
  svg('text', { x: (L + R) / 2, y: B + 29, 'text-anchor': 'middle', style: mono }, s).textContent = 'Pr(X = 1) = p(head)';
  svg('text', { x: 12, y: (T + B) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 12 ' + (T + B) / 2 + ')', style: mono }, s).textContent = 'H(X)';

  /* the curve */
  var d = '';
  for (var i = 0; i <= 200; i++) {
    var p = i / 200;
    d += (i ? 'L' : 'M') + X(p).toFixed(2) + ' ' + Y(H(p)).toFixed(2);
  }
  svg('path', { d: d, style: 'fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round' }, s);

  /* the moving point: guides, dot and value tag live in one group moved by transform */
  var guideV = svg('line', { style: 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:3 3' }, s);
  var guideH = svg('line', { style: 'stroke:var(--ink-soft);stroke-width:1;stroke-dasharray:3 3' }, s);
  var dot = svg('g', {}, s);
  svg('circle', { r: 6.5, style: 'fill:var(--hl);stroke:var(--ink);stroke-width:2' }, dot);
  var tag = svg('text', { y: -12, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:13px;font-weight:700;fill:var(--ink)' }, dot);

  /* the coin as a split bar: head share and tail share */
  var barY = 210, barH = 16;
  var barHead = svg('rect', { x: L, y: barY, height: barH, rx: 3, style: 'fill:var(--accent)' }, s);
  var barTail = svg('rect', { y: barY, height: barH, rx: 3, style: 'fill:var(--surface-2);stroke:var(--line)' }, s);
  var barTxt = 'font-family:var(--font-mono);font-size:11px;font-weight:700;';
  var headTxt = svg('text', { x: L + 5, y: barY + 12, style: barTxt + 'fill:var(--on-accent)' }, s);
  var tailTxt = svg('text', { x: R - 5, y: barY + 12, 'text-anchor': 'end', style: barTxt + 'fill:var(--ink-soft)' }, s);

  /* controls */
  var row = html('div', 'viz-row', root);
  row.style.marginTop = '.75rem';
  var lab = html('label', 'viz-label', row, 'ההסתברות לעץ, p(head)');
  var range = html('input', 'viz-range', row);
  range.type = 'range'; range.min = '0'; range.max = '1'; range.step = '0.01';
  range.id = 'viz04-p'; lab.htmlFor = range.id;
  range.setAttribute('dir', 'ltr');

  var controls = html('div', 'viz-controls', root);
  var presets = [
    { p: 1 / 3, label: '1/3' },
    { p: 1 / 10, label: '1/10' },
    { p: 1 / 2, label: 'הוגן 1/2' },
    { p: 9 / 14, label: 'גולף 9/14' }
  ];
  var presetBtns = presets.map(function (pr) {
    var b = html('button', 'viz-btn', controls, pr.label);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { set(pr.p, pr.label, true); });
    return b;
  });
  var reset = html('button', 'viz-btn', controls, 'איפוס');
  reset.type = 'button';
  reset.addEventListener('click', function () { set(1 / 3, '1/3', true); });

  var readout = html('div', 'viz-readout', root);
  var note = html('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  function set(p, label, animate) {
    dot.style.transition = animate ? 'transform .22s var(--ease-out)' : 'none';
    var h = H(p), x = X(p), y = Y(h);
    dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    tag.textContent = f3(h);
    tag.setAttribute('text-anchor', p > 0.85 ? 'end' : p < 0.15 ? 'start' : 'middle');
    guideV.setAttribute('x1', x); guideV.setAttribute('x2', x); guideV.setAttribute('y1', y); guideV.setAttribute('y2', B);
    guideH.setAttribute('x1', L); guideH.setAttribute('x2', x); guideH.setAttribute('y1', y); guideH.setAttribute('y2', y);
    var wHead = (R - L) * p;
    barHead.setAttribute('width', Math.max(0, wHead));
    barTail.setAttribute('x', L + wHead); barTail.setAttribute('width', Math.max(0, R - L - wHead));
    headTxt.textContent = wHead > 74 ? 'head ' + f3(p) : '';
    tailTxt.textContent = R - L - wHead > 74 ? 'tail ' + f3(1 - p) : '';
    range.value = String(Math.round(p * 100) / 100);
    range.setAttribute('aria-valuetext', 'p = ' + f3(p) + ', H = ' + f3(h));
    presetBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(label === presets[i].label)); });

    var ps = label && label.indexOf('/') > -1 ? label.replace(/^[^0-9]*/, '') : f3(p);
    var qs = label && label.indexOf('/') > -1 ? complement(label) : f3(1 - p);
    readout.textContent =
      'p(head) = ' + ps + '\n' +
      'p(tail) = ' + qs + '\n' +
      'H = −[' + ps + '·log ' + ps + '\n' +
      '    + ' + qs + '·log ' + qs + ']\n' +
      '  = ' + f3(h) + ' bit (log₂)';

    var msg;
    if (p <= 0 || p >= 1) msg = 'התוצאה ודאית: המטבע נופל תמיד על אותו צד, אין שום הפתעה, ולכן H = 0.';
    else if (Math.abs(p - 0.5) < 0.005) msg = 'זה השיא של הקשת: במטבע הוגן הכי קשה לנחש, ביט אחד בדיוק.';
    else if (label === '1/3') msg = 'הדוגמה הראשונה בשקף: בערך 0.918, ובשקף הוא מעוגל ל-0.9. קצת מתחת לשיא, כי המטבע מוטה מעט.';
    else if (label === '1/10') msg = 'הדוגמה השנייה בשקף: בערך 0.469 (בשקף כתוב 0.476). מטבע מוטה מאוד, קל לנחש, אנטרופיה נמוכה.';
    else if (label === 'גולף 9/14') msg = 'עמודת play בתרגיל הגולף: 9 yes ו-5 no. בערך 0.94, המספר שממנו מתחיל עץ ההחלטה בפרק הבא.';
    else msg = 'ככל ש-p רחוק יותר מ-0.5 המטבע מוטה יותר, קל יותר לנחש, והאנטרופיה יורדת. ' +
      'p ו-1−p נותנים אותו ערך, כי הקשת סימטרית.';
    note.textContent = msg;
  }
  function complement(label) {
    var m = label.match(/(\d+)\/(\d+)/);
    return (m[2] - m[1]) + '/' + m[2];
  }

  range.addEventListener('input', function () { set(parseFloat(range.value), null, false); });
  set(1 / 3, '1/3', false);
})();
