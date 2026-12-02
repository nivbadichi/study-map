/* 64 · readPIN עם קלט ארוך: מחסנית רגילה, קנרית, מחסנית בטוחה (s1-secure-coding.pdf, עמ׳ 47, 51, 53–54).
   הקלט מצויר כתאים מופשטים שמתמלאים מילה אחרי מילה (4 בתים כל אחת), מהכתובת הנמוכה כלפי מעלה. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="64-overflow-guard"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var CANARY = '0x01002236', WRITTEN = '0x37363534';   /* the two values on slide p.47 */
  var MAX = 7, DEFAULT_LEN = 7, DEFAULT_MODE = 'canary';

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function s(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    for (var p in style || {}) e.style[p] = style[p];
    return e;
  }

  /* cells from the low address (index 0, bottom) up */
  var MODES = {
    normal: { name: 'מחסנית רגילה', cols: [{ x: 64, w: 212, cells: ['buf', 'buf', 'buf', 'buf', 'bp', 'ip', 'caller'] }] },
    canary: { name: 'עם קנרית', cols: [{ x: 64, w: 212, cells: ['buf', 'buf', 'buf', 'buf', 'canary', 'bp', 'ip'] }] },
    safe: { name: 'מחסנית בטוחה', cols: [
      { x: 4, w: 160, title: 'Unsafe Stack', cells: ['buf', 'buf', 'buf', 'buf', 'other', 'other', 'other'] },
      { x: 196, w: 160, title: 'Safe Stack', cells: [null, null, null, null, null, 'bp', 'ip'], fixed: true }
    ] }
  };
  var LABEL = {
    buf: ['buffer', 'החוצץ, 16 בתים', 'קלט'],
    canary: [CANARY, 'קנרית', 'נדרסה'],
    bp: ['BP', 'מצביע בסיס שמור', 'נדרס'],
    ip: ['IP', 'כתובת החזרה', 'נדרסה'],
    caller: ['···', 'המסגרת של הקוראת', 'נדרסה'],
    other: ['···', 'משתנים של פונקציה אחרת', 'נדרסו']
  };
  var ROW = 40, TOP = 26, CH = 34, H = TOP + ROW * MAX + 6;

  var mode = DEFAULT_MODE, len = DEFAULT_LEN, leak = false, outcome = null;

  /* ---------- controls ---------- */
  var modeRow = h('div', 'viz-controls');
  modeRow.setAttribute('role', 'group');
  modeRow.setAttribute('aria-label', 'סוג המחסנית');
  modeRow.style.marginTop = '0';
  var modeBtns = {};
  ['normal', 'canary', 'safe'].forEach(function (m) {
    var b = h('button', 'viz-btn', MODES[m].name);
    b.type = 'button';
    b.addEventListener('click', function () { mode = m; outcome = null; build(); });
    modeRow.appendChild(b);
    modeBtns[m] = b;
  });

  var stage = h('div', 'viz-stage');
  var svg;

  var sliderRow = h('div', 'viz-row');
  sliderRow.style.marginTop = '.75rem';
  var lab = h('label', 'viz-label');
  var range = h('input', 'viz-range');
  range.type = 'range'; range.min = '0'; range.max = String(MAX); range.step = '1';
  range.id = 'viz64-len';
  lab.htmlFor = range.id;
  sliderRow.appendChild(lab);
  sliderRow.appendChild(range);
  range.addEventListener('input', function () { len = +range.value; outcome = null; paint(); });

  var readout = h('div', 'viz-readout');
  readout.style.fontSize = '.8rem';
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var controls = h('div', 'viz-controls');
  var go = h('button', 'viz-btn primary', 'חזרה מהפונקציה (ret)');
  var leakBtn = h('button', 'viz-btn', 'הקנרית דלפה (באג printf)');
  var reset = h('button', 'viz-btn', 'איפוס');
  [go, leakBtn, reset].forEach(function (b) { b.type = 'button'; controls.appendChild(b); });
  go.addEventListener('click', function () { outcome = judge(); paint(); });
  leakBtn.addEventListener('click', function () { leak = !leak; outcome = null; paint(); });
  reset.addEventListener('click', function () {
    mode = DEFAULT_MODE; len = DEFAULT_LEN; leak = false; outcome = null; build();
  });

  root.appendChild(modeRow);
  root.appendChild(stage);
  root.appendChild(sliderRow);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(controls);

  /* ---------- the drawing ---------- */
  var cells = [], bar = null;

  function build() {
    stage.textContent = '';
    cells = [];
    svg = s('svg', { viewBox: '0 0 360 ' + H, role: 'img', 'aria-label': 'המחסנית מהכתובת הנמוכה למטה אל הגבוהה למעלה' },
      { direction: 'ltr', fontFamily: 'var(--font-mono)', maxWidth: '440px', margin: '0 auto' });
    MODES[mode].cols.forEach(function (col, ci) {
      if (col.title) {
        var tt = s('text', { x: col.x + col.w / 2, y: 14, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600 }, { fill: 'var(--ink-soft)' });
        tt.textContent = col.title;
        svg.appendChild(tt);
      }
      col.cells.forEach(function (kind, i) {
        if (!kind) return;
        var y = TOP + (MAX - 1 - i) * ROW;
        var r = s('rect', { x: col.x, y: y, width: col.w, height: CH, rx: 6 },
          { strokeWidth: '1.5', transition: 'fill .2s ' + EASE + ', stroke .2s ' + EASE });
        var main = s('text', { x: col.x + col.w / 2, y: y + 15, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600 }, { fill: 'var(--ink)' });
        var sub = s('text', { x: col.x + col.w / 2, y: y + 29, 'text-anchor': 'middle', 'font-size': 11 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-ui)' });
        svg.appendChild(r); svg.appendChild(main); svg.appendChild(sub);
        cells.push({ kind: kind, i: i, inInput: ci === 0 && !col.fixed, r: r, main: main, sub: sub });
      });
    });
    /* the bar beside the first column shows how far the input reached */
    var c0 = MODES[mode].cols[0];
    var bx = c0.x + c0.w + 8, bottom = TOP + MAX * ROW - (ROW - CH);
    svg.appendChild(s('rect', { x: bx, y: TOP, width: 6, height: bottom - TOP, rx: 3 }, { fill: 'var(--surface-2)' }));
    bar = s('rect', { x: bx, y: TOP, width: 6, height: bottom - TOP, rx: 3 },
      { fill: 'var(--hl-deep)', transformBox: 'fill-box', transformOrigin: '50% 100%' });
    svg.appendChild(bar);
    stage.appendChild(svg);
    paint();
    requestAnimationFrame(function () { bar.style.transition = 'transform .24s ' + EASE; });
  }

  function paint() {
    range.value = String(len);
    lab.textContent = 'אורך הקלט: ' + len + ' מילים (' + len * 4 + ' בתים)';
    for (var m in modeBtns) modeBtns[m].setAttribute('aria-pressed', String(m === mode));
    leakBtn.hidden = mode !== 'canary';
    leakBtn.setAttribute('aria-pressed', String(leak));
    bar.style.transform = 'scaleY(' + (len / MAX) + ')';

    cells.forEach(function (c) {
      var hit = c.inInput && c.i < len;
      var L = LABEL[c.kind];
      var main = L[0], sub = hit ? L[2] : L[1];
      var bad = hit && c.kind !== 'buf';
      if (c.kind === 'canary' && hit) main = leak ? CANARY : WRITTEN;
      if (c.kind === 'canary' && hit && leak) { sub = 'נכתב אותו ערך'; bad = false; }
      c.main.textContent = main;
      c.sub.textContent = sub;
      c.r.style.fill = hit ? 'var(--hl-soft)' : c.kind === 'buf' ? 'var(--surface-2)' : 'var(--surface)';
      c.r.style.stroke = bad ? 'var(--err)' : 'var(--line)';
      c.sub.style.fill = bad ? 'var(--err)' : 'var(--ink-soft)';
      c.main.style.fill = bad ? 'var(--err)' : 'var(--ink)';
      if (outcome && outcome.mark[c.kind]) {
        c.r.style.stroke = outcome.mark[c.kind] === 'ok' ? 'var(--ok)' : 'var(--err)';
        c.r.style.strokeWidth = '3';
      } else {
        c.r.style.strokeWidth = '1.5';
      }
    });

    if (!outcome) {
      readout.textContent = 'input: ' + len * 4 + ' bytes (' + len + ' words)';
      note.textContent = '';
      mixed(note, reached() + ' לחצו "חזרה מהפונקציה" כדי לראות מה קורה ברגע ה-ret.');
    } else {
      readout.textContent = outcome.line;
      note.textContent = '';
      var tag = h('strong', outcome.good ? 'is-good' : 'is-bad', outcome.head + ' ');
      note.appendChild(tag);
      mixed(note, outcome.text);
    }
  }

  /* Hebrew text with English runs (ret, BP, Wrong PIN!): each run isolated so punctuation stays put */
  function mixed(el, text) {
    text.split(/([A-Za-z][A-Za-z0-9 .*_-]*[A-Za-z0-9!*])/).forEach(function (part, i) {
      if (!part) return;
      if (i % 2) {
        var b = h('bdi', null, part);
        b.dir = 'ltr';
        el.appendChild(b);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  function reached() {
    if (len === 0) return 'עוד לא הוקלד כלום.';
    if (len <= 4) return 'הקלט נשאר בתוך החוצץ.';
    var names = { canary: 'הקנרית', bp: 'BP השמור', ip: 'כתובת החזרה (IP)', caller: 'המסגרת של הקוראת', other: 'משתנים של פונקציה אחרת' };
    var hit = [];
    cells.forEach(function (c) { if (c.inInput && c.i < len && c.kind !== 'buf' && hit.indexOf(names[c.kind]) < 0) hit.push(names[c.kind]); });
    return 'הקלט גלש מהחוצץ ודרס את: ' + hit.join(', ') + '.';
  }

  function plain(over) {   /* what happens at ret once nothing stops it; over = words past the buffer that matter */
    if (over.ip) return { good: false, head: 'מצב מוזר.', mark: { ip: 'bad' },
      line: 'ret → address built from input',
      text: 'המעבד קופץ לכתובת שנבנתה מהקלט. בדרך כלל אין שם כלום, ומערכת ההפעלה עוצרת את התוכנית (segmentation fault). תוקף שבוחר את הכתובת קובע לאן קופצים.' };
    if (over.bp) return { good: false, head: 'חוזרים, אבל עם נזק.', mark: { ip: 'ok', bp: 'bad' },
      line: 'ret → correct return address\nsaved BP is overwritten',
      text: 'כתובת החזרה שלמה, אז הפונקציה חוזרת למקום הנכון. אבל pop ebp נותנת לקוראת BP דרוס, והיא לא תמצא נכון את המשתנים שלה.' };
    return { good: true, head: 'חוזרים כרגיל.', mark: { ip: 'ok' },
      line: 'ret → correct return address', text: 'שום דבר שקובע לאן חוזרים לא נדרס.' };
  }

  function judge() {
    if (mode === 'safe') {
      return { good: true, head: 'חוזרים כרגיל.', mark: { ip: 'ok', bp: 'ok' },
        line: 'ret → return address from\nthe safe stack (untouched)',
        text: 'כתובת החזרה יושבת במחסנית הבטוחה, והגלישה לא מגיעה אליה.' +
          (len > 4 ? ' הקלט דרס רק משתנים במחסנית הלא בטוחה, ובהדגמה התוכנית עונה Wrong PIN! וממשיכה.' : '') };
    }
    if (mode === 'normal') return plain({ bp: len >= 5, ip: len >= 6 });
    /* canary: index 4 is the canary, 5 BP, 6 IP */
    if (len >= 5 && !leak) {
      return { good: true, head: 'הקנרית תפסה את הגלישה.', mark: { canary: 'bad' },
        line: 'check canary:\n' + CANARY + ' != ' + WRITTEN + '\n→ exit\n*** stack smashing detected ***',
        text: 'לפני ה-ret הערך השמור מושווה לערך שבמחסנית. הם שונים, ולכן התוכנית נעצרת ולא קופצת לכתובת הדרוסה.' };
    }
    var r = plain({ bp: len >= 6, ip: len >= 7 });
    r.mark.canary = 'ok';
    r.line = 'check canary:\n' + CANARY + ' == ' + CANARY + '\n→ continue\n' + r.line;
    if (len >= 5) r.text = 'התוקף ידע את הקנרית וכתב בדיוק אותו ערך, אז הבדיקה עוברת. ' + r.text;
    return r;
  }

  build();
})();
