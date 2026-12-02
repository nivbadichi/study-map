/* Chapter 47: same origin or not? The slide's table (n4-network-4.pdf, p. 18): every address is compared with
   http://www.example.com/dir/page.html on scheme, host and port; the path does not count. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="47-origin-check"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, attrs, parent, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  // a Hebrew sentence with its English terms and numbers kept left-to-right
  function say(el, text) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var T = '[A-Za-z0-9](?:[A-Za-z0-9.:/_|+=#-]*[A-Za-z0-9/_|+=#])?';
    var re = new RegExp(T + '(?:\\s*[=→×+−]\\s*' + T + '|\\s' + T + ')*', 'g'), last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var sp = document.createElement('span');
      sp.dir = 'ltr';
      sp.textContent = m[0];
      el.appendChild(sp);
      last = re.lastIndex;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  }

  var BASE = 'http://www.example.com/dir/page.html';
  // the nine rows of the slide, with a short label for each button
  var ROWS = [
    ['page2.html', 'http://www.example.com/dir/page2.html'],
    ['dir2/', 'http://www.example.com/dir2/other.html'],
    ['user:pass@', 'http://username:password@www.example.com/dir2/other.html'],
    [':81', 'http://www.example.com:81/dir/other.html'],
    ['https', 'https://www.example.com/dir/other.html'],
    ['en.', 'http://en.example.com/dir/other.html'],
    ['example.com', 'http://example.com/dir/other.html'],
    ['v2.www.', 'http://v2.www.example.com/dir/other.html'],
    [':80', 'http://www.example.com:80/dir/other.html']
  ];

  // scheme://[user@]host[:port]rest  (kept as written: an explicit :80 must stay visible)
  function parse(u) {
    var m = /^\s*([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^@\/?#\s]*@)?([^:\/?#\s]*)(?::(\d*))?([^\s]*)\s*$/.exec(u);
    if (!m || !m[3]) return null;
    return { scheme: m[1].toLowerCase(), user: m[2] || '', host: m[3].toLowerCase(), port: m[4] == null ? '' : m[4], rest: m[5] || '' };
  }
  var A = parse(BASE);

  // ---- frame
  var field = h('div', { class: 'viz-row' }, root);
  h('label', { class: 'viz-label', for: 'viz47-url' }, field, 'כתובת B, שמשווים למקור A');
  var input = h('input', { id: 'viz47-url', type: 'text', inputmode: 'url', autocapitalize: 'none', autocomplete: 'off',
    spellcheck: 'false', dir: 'ltr', style: 'width:100%;font-size:1rem' }, field);

  var stage = h('div', { class: 'viz-stage', style: 'margin-top:.9rem' }, root);
  var svg = s('svg', { viewBox: '0 0 360 200', role: 'img', style: 'max-width:32rem;margin:0 auto;direction:ltr',
    'aria-label': 'השוואה של פרוטוקול, שרת, פורט ונתיב בין A ל-B' }, stage);
  var verdict = h('p', { class: 'viz-note', 'aria-live': 'polite' }, root);
  var verdictHead = h('strong', {}, verdict);
  var verdictText = h('span', {}, verdict);

  var controls = h('div', { class: 'viz-controls', role: 'group', 'aria-label': 'השורות מהטבלה בשקף' }, root);
  var presetBtns = ROWS.map(function (r) {
    var b = h('button', { type: 'button', class: 'viz-btn', dir: 'ltr', 'aria-pressed': 'false', title: r[1] }, controls, r[0]);
    b.addEventListener('click', function () { input.value = r[1]; render(); });
    return b;
  });
  var reset = h('button', { type: 'button', class: 'viz-btn' }, controls, 'איפוס');

  // ---- the board: one row per part of the address
  var PARTS = [
    { key: 'scheme', he: 'פרוטוקול' },
    { key: 'host', he: 'שרת' },
    { key: 'port', he: 'פורט' },
    { key: 'rest', he: 'נתיב (לא נחשב)' }
  ];
  var mono = 'font-family:var(--font-mono);font-size:13px;';
  var ROW_H = 48, TOP = 6;
  var rows = PARTS.map(function (p, i) {
    var y = TOP + i * ROW_H;
    var g = s('g', {}, svg);
    var bg = s('rect', { x: 2, y: y, width: 356, height: ROW_H - 6, rx: 8, style: 'fill:var(--hl-soft);opacity:0;transition:opacity .2s var(--ease-out)' }, g);
    s('text', { x: 350, y: y + 26, direction: 'rtl', 'text-anchor': 'start', style: 'font-family:var(--font-ui);font-size:12.5px;fill:var(--ink-soft)' }, g, p.he);
    var a = s('text', { x: 14, y: y + 17, style: mono + 'fill:var(--ink-soft)' }, g);
    var b = s('text', { x: 14, y: y + 35, style: mono + 'fill:var(--ink);font-weight:600' }, g);
    var lamp = s('circle', { cx: 236, cy: y + 21, r: 10, style: 'transition:fill .2s var(--ease-out)' }, g);
    var mark = s('text', { x: 236, y: y + 25.5, 'text-anchor': 'middle', style: 'font-family:var(--font-ui);font-size:13px;font-weight:700;fill:var(--surface)' }, g);
    return { bg: bg, a: a, b: b, lamp: lamp, mark: mark };
  });
  for (var k = 1; k < PARTS.length; k++) s('line', { x1: 8, y1: TOP + k * ROW_H - 3, x2: 352, y2: TOP + k * ROW_H - 3, style: 'stroke:var(--line)' }, svg);

  function shown(v, key) {
    if (key === 'port') return v === '' ? '—' : v;
    return v.length > 22 ? v.slice(0, 21) + '…' : v;
  }
  var LAMP = { same: ['var(--ok)', '✓'], diff: ['var(--err)', '✗'], maybe: ['var(--mustard)', '?', 'var(--on-accent)'], skip: ['var(--line)', '–', 'var(--ink-soft)'] };

  function render() {
    var B = parse(input.value);
    presetBtns.forEach(function (btn, i) { btn.setAttribute('aria-pressed', input.value === ROWS[i][1] ? 'true' : 'false'); });
    var res = {};
    if (B) {
      res.scheme = B.scheme === A.scheme ? 'same' : 'diff';
      res.host = B.host === A.host ? 'same' : 'diff';
      res.port = B.port === '' ? 'same' : (B.port === '80' ? 'maybe' : 'diff');
      res.rest = 'skip';
    }
    rows.forEach(function (r, i) {
      var key = PARTS[i].key;
      var av = key === 'rest' ? A.user + A.rest : A[key];
      r.a.textContent = 'A  ' + shown(av, key);
      if (!B) {
        r.b.textContent = 'B  …';
        r.lamp.style.fill = 'var(--line)'; r.mark.textContent = '';
        r.bg.style.opacity = '0';
        return;
      }
      var bv = key === 'rest' ? B.user + B.rest : B[key];
      r.b.textContent = 'B  ' + shown(bv, key);
      var st = LAMP[res[key]];
      r.lamp.style.fill = st[0];
      r.mark.textContent = st[1];
      r.mark.style.fill = st[2] || 'var(--surface)';
      r.bg.style.opacity = (res[key] === 'diff' || res[key] === 'maybe') ? '1' : '0';
    });

    verdictHead.className = '';
    if (!B) {
      verdictHead.textContent = 'זו לא כתובת שלמה. ';
      say(verdictText, 'כתבו אותה בצורה scheme://host/path, למשל כמו A.');
      return;
    }
    var why = [];
    if (res.scheme === 'diff') why.push('פרוטוקול אחר');
    if (res.host === 'diff') {
      var near = B.host.slice(-(A.host.length + 1)) === '.' + A.host || A.host.slice(-(B.host.length + 1)) === '.' + B.host;
      why.push('שרת אחר' + (near ? ' (נדרשת התאמה מדויקת: גם תת-דומיין וגם דומיין הורה הם שרת אחר)' : ''));
    }
    if (res.port === 'diff') why.push('פורט אחר');
    if (why.length) {
      verdictHead.className = 'is-bad';
      verdictHead.textContent = 'כישלון: מקור אחר. ';
      say(verdictText, why.join(', ') + '. SOP חוסמת את הגישה של A ל-DOM של B.');
    } else if (res.port === 'maybe') {
      verdictHead.textContent = 'תלוי. ';
      say(verdictText, 'הפורט 80 כתוב במפורש. זה הפורט הרגיל של http, אבל הדפדפנים לא בהכרח מתייחסים לכתובת כאותו מקור: תלוי במימוש.');
    } else {
      verdictHead.className = 'is-good';
      verdictHead.textContent = 'הצלחה: אותו מקור. ';
      say(verdictText, 'אותו פרוטוקול, שרת ופורט' + (B.user ? '. גם שם המשתמש והסיסמה שבכתובת לא משנים את המקור' : '') + '. הנתיב לא נחשב, ולכן A יכול לגשת ל-DOM של B.');
    }
  }

  input.addEventListener('input', render);
  reset.addEventListener('click', function () { input.value = ROWS[0][1]; render(); });

  input.value = ROWS[0][1];
  render();
})();
