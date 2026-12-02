/* 29 · זמן הדחייה של תג שגוי בשלוש דרכי השוואה (c4-crypto-4.pdf, עמ׳ 46–49). עמודות זמן מופשטות בלבד. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="29-timing-compare"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var LEN = 8;            // a short tag, for illustration only
  var DEFAULT_K = 2;      // the slide's figure: the first two bytes are already known
  var MODES = [
    { id: 'eq', label: 'השוואה ב-==' },
    { id: 'ct', label: 'הגנה 1: זמן קבוע' },
    { id: 'hh', label: 'הגנה 2: HMAC כפול' }
  ];
  // defence 2: the early exit now depends on HMAC(key, ·) values the attacker does not know,
  // so the time is unrelated to how many leading bytes were right (fixed arbitrary pattern)
  var SCRAMBLED = [3, 1, 5, 2, 1, 6, 2, 4, LEN];

  function timeFor(mode, k) {
    if (mode === 'ct') return LEN;
    if (mode === 'hh') return SCRAMBLED[k];
    return Math.min(k + 1, LEN);
  }

  function svg(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (style) e.setAttribute('style', style);
    return e;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(text, cls) {
    var b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    return b;
  }

  // ---- mode buttons ----
  var modeRow = el('div', 'viz-controls');
  modeRow.style.marginTop = '0';
  modeRow.setAttribute('role', 'group');
  modeRow.setAttribute('aria-label', 'איך השרת משווה את התג');
  var modeBtns = MODES.map(function (m) {
    var b = button(m.label);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { mode = m.id; render(); });
    modeRow.appendChild(b);
    return b;
  });
  root.appendChild(modeRow);

  // ---- stage ----
  var W = 360, CELL = 36, GAP = 6, CX0 = (W - (LEN * CELL + (LEN - 1) * GAP)) / 2;
  var CH_TOP = 74, CH_BOT = 190, BW = 26, BSTEP = 38, BX0 = (W - (8 * BSTEP + BW)) / 2;
  var H = 212;
  var stage = el('div', 'viz-stage');
  stage.style.marginTop = '.75rem';
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'שורת בתים של התג שנשלח, ומתחתיה עמודת זמן דחייה לכל מספר של בתים נכונים בהתחלה' });
  var mono = 'font-family: var(--font-mono); font-size: 12px;';

  var cells = [];
  for (var i = 0; i < LEN; i++) {
    var x = CX0 + i * (CELL + GAP);
    var r = svg('rect', { x: x, y: 8, width: CELL, height: CELL, rx: 7 },
      'stroke-width: 1.6; transition: fill .2s var(--ease-out), stroke .2s var(--ease-out), opacity .2s var(--ease-out);');
    var t = svg('text', { x: x + CELL / 2, y: 8 + CELL / 2 + 5, 'text-anchor': 'middle' }, mono + ' font-size: 15px; font-weight: 600;');
    s.appendChild(r); s.appendChild(t);
    cells.push({ r: r, t: t });
  }
  var cellCap = svg('text', { x: W / 2, y: 60, 'text-anchor': 'middle' }, mono + ' fill: var(--ink-soft); font-size: 11px;');
  s.appendChild(cellCap);

  s.appendChild(svg('line', { x1: BX0 - 6, x2: W - BX0 + 6, y1: CH_BOT, y2: CH_BOT }, 'stroke: var(--line); stroke-width: 1.2;'));
  var bars = [];
  for (var k = 0; k <= LEN; k++) {
    var bx = BX0 + k * BSTEP;
    var bar = svg('rect', { x: bx, y: CH_TOP, width: BW, height: CH_BOT - CH_TOP, rx: 4 },
      'transform-box: fill-box; transform-origin: 50% 100%;');
    var lab = svg('text', { x: bx + BW / 2, y: CH_BOT + 16, 'text-anchor': 'middle' }, mono + ' fill: var(--ink-soft);');
    lab.textContent = String(k);
    s.appendChild(bar); s.appendChild(lab);
    bars.push(bar);
  }
  stage.appendChild(s);
  root.appendChild(stage);

  var axis = el('p', 'viz-label', 'כל עמודה: זמן הדחייה כשמספר הבתים הנכונים בהתחלה הוא המספר שמתחתיה (8 = התג כולו נכון).');
  axis.style.margin = '.25rem 0 0';
  root.appendChild(axis);

  // ---- slider + readout ----
  var row = el('div', 'viz-row');
  row.style.marginTop = '.75rem';
  var lab2 = el('label', 'viz-label', 'בתים נכונים בהתחלה');
  lab2.htmlFor = 'viz29-k';
  var range = el('input', 'viz-range');
  range.type = 'range'; range.id = 'viz29-k';
  range.min = '0'; range.max = String(LEN); range.step = '1'; range.value = String(DEFAULT_K);
  range.setAttribute('dir', 'ltr');
  row.appendChild(lab2); row.appendChild(range);
  root.appendChild(row);

  var readout = el('div', 'viz-readout');
  root.appendChild(readout);

  var controls = el('div', 'viz-controls');
  var resetBtn = button('איפוס');
  controls.appendChild(resetBtn);
  root.appendChild(controls);

  var note = el('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  // ---- state ----
  var mode = 'eq';

  function render() {
    var k = +range.value, accepted = k === LEN, t = timeFor(mode, k);
    modeBtns.forEach(function (b, idx) { b.setAttribute('aria-pressed', MODES[idx].id === mode ? 'true' : 'false'); });

    for (var i = 0; i < LEN; i++) {
      var c = cells[i], ok = i < k, bad = i === k;
      if (mode === 'hh') {
        c.t.textContent = '?';
        c.r.style.fill = 'var(--surface-2)';
        c.r.style.stroke = 'var(--line)';
        c.r.style.opacity = '1';
        c.t.style.fill = 'var(--ink-soft)';
        continue;
      }
      var examined = mode === 'ct' || i <= k;
      c.t.textContent = ok ? '=' : bad ? '≠' : '·';
      c.r.style.fill = ok ? 'var(--surface-2)' : bad ? 'var(--hl-soft)' : 'var(--surface)';
      c.r.style.stroke = ok ? 'var(--ok)' : bad ? 'var(--err)' : 'var(--line)';
      c.t.style.fill = ok ? 'var(--ok)' : bad ? 'var(--err)' : 'var(--ink-soft)';
      c.r.style.opacity = examined ? '1' : '.35';
    }
    cellCap.textContent = mode === 'hh'
      ? 'compared: HMAC(key, mac) vs HMAC(key, sig_bytes)'
      : mode === 'ct' ? 'compared: every byte, always' : 'compared: until the first mismatch';

    for (var j = 0; j <= LEN; j++) {
      var tj = timeFor(mode, j);
      bars[j].style.transform = 'scaleY(' + (tj / LEN) + ')';
      bars[j].style.fill = j === LEN ? 'var(--ok)' : j === k ? 'var(--hl)' : 'var(--accent)';
      bars[j].style.stroke = j === k ? 'var(--ink)' : 'none';
      bars[j].style.strokeWidth = '1.5';
      bars[j].style.opacity = j === k ? '1' : '.45';
    }
    range.setAttribute('aria-valuetext', k + ' בתים נכונים, זמן ' + t + ' יחידות');

    var code = mode === 'eq' ? 'return HMAC(key, msg) ==\n  sig_bytes'
      : mode === 'ct' ? 'for every byte pair x, y:\n  result |= ord(x) ^ ord(y)\nreturn result == 0'
      : 'return HMAC(key, mac) ==\n  HMAC(key, sig_bytes)';
    readout.textContent = code + '\ncorrect ' + k + ' -> ' +
      (accepted ? 'accept' : 'reject') + ', time ' + t;

    var text;
    if (mode === 'eq') {
      text = accepted
        ? 'כל הבתים נכונים, והתג מתקבל. עד לכאן, כל בית נכון נוסף האריך את הדחייה ביחידה אחת.'
        : 'ההשוואה עוצרת בבית השגוי הראשון (בית ' + (k + 1) + '). כל בית נכון נוסף מאריך את הדחייה, ולכן העמודות עולות במדרגות: מהזמן רואים כמה בתים בהתחלה נכונים. זו הדליפה.';
    } else if (mode === 'ct') {
      text = 'הלולאה עוברת תמיד על כל הבתים ובודקת רק בסוף, ולכן כל העמודות באותו גובה: הזמן לא מגלה כמה בתים נכונים. השקף מזהיר שקומפיילר שמבצע אופטימיזציות עלול לשבור את זה.';
    } else {
      text = 'ההשוואה עדיין יכולה לעצור מוקדם, אבל היא משווה ערכים שהתוקף לא מכיר. הזמן משתנה, אבל לא לפי כמה בתים נכונים בתג שנשלח, ולכן אין מדרגות ללמוד מהן.';
    }
    note.textContent = text;
  }

  range.addEventListener('input', render);
  resetBtn.addEventListener('click', function () {
    mode = 'eq';
    range.value = String(DEFAULT_K);
    render();
  });

  render();
  // bars ease to their new height only after the first paint, so nothing moves on load
  requestAnimationFrame(function () {
    bars.forEach(function (b) {
      b.style.transition = 'transform .24s var(--ease-out), fill .2s var(--ease-out), opacity .2s var(--ease-out)';
    });
  });
})();
