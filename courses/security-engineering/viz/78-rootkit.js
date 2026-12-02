/* 78 · who gets the false answer (malware.pdf pp. 44 and 46): virus.exe sits in system32.
   Hooked into the anti-virus, the virus removes itself from the anti-virus's os.listdir only;
   as a rootkit in the kernel, the folder algorithm skips it for everyone. The other files are placeholders. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="78-rootkit"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var LEVELS = [['none', 'אין יירוט'], ['av', 'הווירוס בתוך האנטי-וירוס'], ['kernel', 'רוטקיט בליבה']];
  var LECTURE = 'av';
  var level = LECTURE;
  var FILES = ['קובץ 1', 'קובץ 2', 'קובץ 3', 'virus.exe'];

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
  function label(x, y, text, style, parent) {
    if (/[\u0590-\u05FF]/.test(text)) style += ';direction:rtl';
    var t = s('text', { x: x, y: y, 'text-anchor': 'middle' }, style, parent);
    t.textContent = text;
    return t;
  }

  /* ---------- the drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 360 250', role: 'img', 'aria-label': 'המשתמש והאנטי-וירוס שואלים את מערכת ההפעלה מה יש בתיקייה' },
    'direction:ltr;font-family:var(--font-ui)', stage);
  var BOX = 'fill:var(--surface-2);stroke:var(--line);stroke-width:1.5';
  var TITLE = 'font-size:13px;font-weight:600;fill:var(--ink)';
  var MONO = 'font-family:var(--font-mono);font-size:11px;fill:var(--ink-soft)';
  var LINE = 'stroke-width:2.5;transition:stroke .2s ease';

  // the paths the question and the answer travel
  var avLine = s('line', { x1: 90, y1: 56, x2: 90, y2: 100 }, LINE, svg);
  var userLine = s('line', { x1: 270, y1: 56, x2: 270, y2: 100 }, LINE, svg);
  var diskLine = s('line', { x1: 180, y1: 140, x2: 180, y2: 178 }, LINE, svg);

  s('rect', { x: 20, y: 12, width: 140, height: 44, rx: 10 }, BOX, svg);
  label(90, 31, 'אנטי-וירוס', TITLE, svg);
  label(90, 47, 'os.listdir', MONO, svg);
  s('rect', { x: 200, y: 12, width: 140, height: 44, rx: 10 }, BOX, svg);
  label(270, 31, 'המשתמש', TITLE, svg);
  label(270, 47, 'לחיצה כפולה', 'font-size:11px;fill:var(--ink-soft)', svg);

  s('rect', { x: 20, y: 100, width: 320, height: 40, rx: 10 }, BOX, svg);
  label(180, 118, 'מערכת ההפעלה (הליבה)', TITLE, svg);
  label(180, 133, 'האלגוריתם שמחזיר את תוכן התיקייה', 'font-size:10.5px;fill:var(--ink-soft)', svg);

  s('rect', { x: 20, y: 178, width: 320, height: 62, rx: 10 }, BOX, svg);
  label(180, 195, 'system32', 'font-family:var(--font-mono);font-size:12px;font-weight:600;fill:var(--ink)', svg);
  FILES.forEach(function (f, i) {
    var x = 28 + i * 78, bad = f === 'virus.exe';
    s('rect', { x: x, y: 206, width: 70, height: 24, rx: 6 },
      'fill:var(--surface);stroke:' + (bad ? 'var(--err)' : 'var(--line)') + ';stroke-width:1.5', svg);
    label(x + 35, 222, f, bad ? 'font-family:var(--font-mono);font-size:10.5px;fill:var(--err)' : 'font-size:11px;fill:var(--ink-soft)', svg);
  });

  // the interceptor: it moves deeper, from the anti-virus's path down to the kernel's
  var POS = { none: [63, 68], av: [63, 68], kernel: [153, 149] };
  var bug = s('g', {}, 'transition:transform .28s var(--ease-io),opacity .2s var(--ease-out)', svg);
  s('rect', { x: 0, y: 0, width: 54, height: 20, rx: 6 }, 'fill:var(--err)', bug);
  label(27, 14, 'וירוס', 'font-size:11px;font-weight:700;fill:var(--surface)', bug);

  /* ---------- the controls ---------- */
  var controls = h('div', 'viz-controls', root);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'איפה הווירוס יושב');
  var btns = {};
  LEVELS.forEach(function (l) {
    var b = h('button', 'viz-btn', controls, l[1]);
    b.type = 'button';
    b.addEventListener('click', function () { level = l[0]; render(); });
    btns[l[0]] = b;
  });
  var resetBtn = h('button', 'viz-btn', controls, 'איפוס');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', function () { level = LECTURE; render(); });

  var tableWrap = h('div', 'viz-stage', root);
  var table = h('table', 'viz-table', tableWrap);
  table.style.direction = 'rtl';
  var body = h('tbody', null, table);
  var head = h('tr', null, body);   // a plain row: the shared thead style would paint it dark
  ['', 'משתמש', 'אנטי-וירוס', 'דיסק'].forEach(function (t) {
    var th = h('th', null, head, t);
    if (t) th.setAttribute('scope', 'col');
  });
  var cells = FILES.map(function (f) {
    var tr = h('tr', null, body);
    var name = h('th', null, tr, f);
    if (f === 'virus.exe') name.setAttribute('dir', 'ltr');
    return { user: h('td', null, tr), av: h('td', null, tr), disk: h('td', null, tr) };
  });

  var note = h('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  /* ---------- drawing the state ---------- */
  function render() {
    LEVELS.forEach(function (l) { btns[l[0]].setAttribute('aria-pressed', String(level === l[0])); });

    var userSees = level !== 'kernel', avSees = level === 'none';
    var p = POS[level];
    bug.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    bug.style.opacity = level === 'none' ? '0' : '1';

    var lie = 'var(--err)', truth = 'var(--ink-soft)';
    avLine.style.stroke = avSees ? truth : lie;
    avLine.style.strokeDasharray = avSees ? 'none' : '5 4';
    userLine.style.stroke = userSees ? truth : lie;
    userLine.style.strokeDasharray = userSees ? 'none' : '5 4';
    diskLine.style.stroke = level === 'kernel' ? lie : truth;
    diskLine.style.strokeDasharray = level === 'kernel' ? '5 4' : 'none';

    cells.forEach(function (c, i) {
      var isVirus = FILES[i] === 'virus.exe';
      put(c.user, !isVirus || userSees);
      put(c.av, !isVirus || avSees);
      put(c.disk, true);
    });

    note.innerHTML = message();
  }
  function put(td, shown) {
    td.textContent = shown ? '✓' : 'חסר';
    td.className = shown ? '' : 'is-bad is-hot';
  }

  function message() {
    if (level === 'none') {
      return 'שני השואלים מקבלים את כל הרשימה, כולל <span dir="ltr">virus.exe</span>. האנטי-וירוס בודק אותו מול החתימות ותופס אותו.';
    }
    if (level === 'av') {
      return 'הדוגמה מהשקף: הווירוס מיירט רק את <span dir="ltr">os.listdir</span> של האנטי-וירוס ומשמיט את עצמו מהרשימה. המשתמש עוד רואה את הקובץ, והווירוס צריך לדעת להתמודד עם כל אנטי-וירוס שקיים.';
    }
    return 'רוטקיט: אלגוריתם התיקייה בליבה תמיד מדלג על <span dir="ltr">virus.exe</span>, ולכן גם המשתמש וגם האנטי-וירוס מקבלים את אותה תשובה שקרית. הקובץ עדיין בדיסק.';
  }

  render();
})();
