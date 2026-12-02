/* Chapter 50: the path of the attacker's script in the three kinds of XSS, step by step.
   Stored follows the slide's four-step workflow (n4-network-4.pdf, p. 53); the kinds as on p. 54.
   The script is drawn as an abstract box: no code is shown. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="50-xss-paths"]');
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
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  // where the script box can be (centres)
  var P = { att: [300, 84], db: [180, 160], srv: [180, 84], url: [60, 65], page: [60, 89] };
  // the arrows: straight [x1,y1,x2,y2] or quadratic [x1,y1,cx,cy,x2,y2]
  var ARROWS = {
    post: { d: [254, 70, 226, 70], label: 'POST', lx: 240, ly: 63 },
    store: { d: [180, 106, 180, 140], label: '', lx: 0, ly: 0 },
    get: { d: [106, 62, 134, 62], label: 'GET', lx: 120, ly: 55 },
    ok: { d: [134, 94, 106, 94], label: '200', lx: 120, ly: 108 },
    link: { d: [300, 32, 180, -10, 60, 32], label: 'קישור', lx: 180, ly: 25 },
    out: { d: [60, 106, 180, 300, 300, 106], label: 'cookie', lx: 180, ly: 216 }
  };
  // per kind: for each step, where the script is, which arrows are active, does it run, is the DB involved
  var KINDS = [
    { name: 'מאוחסן', db: true, steps: [
      { at: 'att', on: [] },
      { at: 'db', on: ['post', 'store'], from: 'att' },
      { at: 'db', on: ['get'] },
      { at: 'page', on: ['ok'], run: true, from: 'db' },
      { at: 'page', on: ['out'], run: true, cookie: true }
    ], notes: [
      'XSS מאוחסן: הקוד של התוקף נשמר בשרת. לחצו "הצעד הבא".',
      'צעד 1: התוקף שולח פוסט (POST) שבתוכו סקריפט, והאתר שומר אותו במסד הנתונים כמו שהוא.',
      'צעד 2: הקורבן נכנס לדף הפוסט האחרון (GET). הוא לא לחץ על שום קישור חשוד.',
      'צעד 3: האתר עונה 200 OK עם דף שבתוכו הסקריפט. הדפדפן לא יודע שזה לא קוד של האתר, ומריץ אותו.',
      'צעד 4: הסקריפט שולח את העוגייה לשרת של התוקף. כל מבקר בדף יעבור את צעדים 2–4, והתוקף הזריק רק פעם אחת.'
    ] },
    { name: 'משתקף', db: false, steps: [
      { at: 'att', on: [] },
      { at: 'url', on: ['link'], from: 'att', arc: [180, -34] },
      { at: 'srv', on: ['get'], from: 'url' },
      { at: 'page', on: ['ok'], run: true, from: 'srv' },
      { at: 'page', on: ['out'], run: true, cookie: true }
    ], notes: [
      'XSS משתקף: הקוד לא נשמר בשום מקום. הוא יושב בכתובת. לחצו "הצעד הבא".',
      'צעד 1: התוקף מכין קישור לאתר האמיתי שבפרמטר שלו יושב סקריפט, ושולח אותו לקורבן, למשל במייל או מאחורי מקצר כתובות.',
      'צעד 2: הקורבן לוחץ, והבקשה עם הסקריפט בכתובת מגיעה לשרת האמיתי.',
      'צעד 3: השרת מחזיר את הקלט בדף בלי קידוד ובלי אימות, והסקריפט רץ בתוך האתר האמיתי. במסד הנתונים לא נשמר כלום.',
      'צעד 4: מכאן הסקריפט רץ עם כל ההרשאות של האתר, ויכול למשל לשלוח את העוגייה לתוקף. כל קורבן צריך ללחוץ על הקישור בעצמו.'
    ] },
    { name: 'מבוסס DOM', db: false, steps: [
      { at: 'att', on: [] },
      { at: 'url', on: ['link'], from: 'att', arc: [180, -34] },
      { at: 'url', on: ['get', 'ok'] },
      { at: 'page', on: [], run: true, from: 'url' },
      { at: 'page', on: ['out'], run: true, cookie: true }
    ], notes: [
      'XSS מבוסס DOM: הבאג בקוד של הדף עצמו, בצד הלקוח. לחצו "הצעד הבא".',
      'צעד 1: התוקף מכין כתובת שחלק ממנה (למשל מה שאחרי #) הוא קוד, ושולח אותה לקורבן.',
      'צעד 2: הקורבן פותח אותה, והשרת מחזיר דף תקין לגמרי, בלי לשנות בו כלום.',
      'צעד 3: סקריפט של הדף עצמו לוקח את החלק הזה מהכתובת וכותב אותו ל-innerHTML. הדפדפן מפרש אותו כ-HTML, והקוד רץ.',
      'צעד 4: מכאן הסקריפט רץ עם כל ההרשאות של האתר, ויכול למשל לשלוח את העוגייה לתוקף.'
    ] }
  ];
  var state = { kind: 0, step: 0 };

  // ---- frame
  var typeRow = h('div', { class: 'viz-controls', role: 'group', 'aria-label': 'סוג ה-XSS', style: 'margin-top:0;margin-bottom:.8rem' }, root);
  var typeBtns = KINDS.map(function (k, i) {
    var b = h('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' }, typeRow, k.name);
    b.addEventListener('click', function () { state.kind = i; state.step = 0; render(null); });
    return b;
  });
  var stage = h('div', { class: 'viz-stage' }, root);
  var svg = s('svg', { viewBox: '0 0 360 224', role: 'img', style: 'max-width:32rem;margin:0 auto;direction:ltr',
    'aria-label': 'התוקף, השרת עם מסד הנתונים והקורבן, והדרך של הסקריפט ביניהם' }, stage);
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' }, root);
  var controls = h('div', { class: 'viz-controls' }, root);
  var next = h('button', { type: 'button', class: 'viz-btn primary' }, controls, 'הצעד הבא');
  var back = h('button', { type: 'button', class: 'viz-btn' }, controls, 'צעד אחורה');
  var reset = h('button', { type: 'button', class: 'viz-btn' }, controls, 'איפוס');
  var counter = h('span', { class: 'viz-label' }, controls);

  var ui = 'font-family:var(--font-ui);';
  var mono = 'font-family:var(--font-mono);';

  // actors
  function actor(x, label) {
    s('rect', { x: x - 44, y: 34, width: 88, height: 70, rx: 10, style: 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5' }, svg);
    s('text', { x: x, y: 50, 'text-anchor': 'middle', direction: 'rtl', style: ui + 'font-size:14px;font-weight:600;fill:var(--ink)' }, svg, label);
  }
  actor(300, 'התוקף');
  actor(180, 'השרת');
  // the victim: a browser with an address bar and a page
  s('rect', { x: 16, y: 34, width: 88, height: 70, rx: 10, style: 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5' }, svg);
  s('text', { x: 60, y: 50, 'text-anchor': 'middle', direction: 'rtl', style: ui + 'font-size:14px;font-weight:600;fill:var(--ink)' }, svg, 'הקורבן');
  s('rect', { x: 22, y: 56, width: 76, height: 18, rx: 9, style: 'fill:var(--surface);stroke:var(--line)' }, svg);
  s('rect', { x: 22, y: 78, width: 76, height: 22, rx: 4, style: 'fill:var(--surface);stroke:var(--line)' }, svg);
  // the database under the server
  var db = s('g', { style: 'transition:opacity .2s var(--ease-out)' }, svg);
  s('path', { d: 'M156 146 v28 a24 7 0 0 0 48 0 v-28', style: 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5' }, db);
  s('ellipse', { cx: 180, cy: 146, rx: 24, ry: 7, style: 'fill:var(--surface);stroke:var(--ink-soft);stroke-width:1.5' }, db);
  s('text', { x: 210, y: 172, 'text-anchor': 'start', style: ui + 'font-size:11.5px;fill:var(--ink-soft)' }, db, 'מסד נתונים');

  // arrows
  var arrowEls = {};
  Object.keys(ARROWS).forEach(function (k) {
    var a = ARROWS[k], d = a.d, path, ex, ey, tx, ty;
    if (d.length === 4) { path = 'M' + d[0] + ' ' + d[1] + ' L' + d[2] + ' ' + d[3]; ex = d[2]; ey = d[3]; tx = d[2] - d[0]; ty = d[3] - d[1]; }
    else { path = 'M' + d[0] + ' ' + d[1] + ' Q' + d[2] + ' ' + d[3] + ' ' + d[4] + ' ' + d[5]; ex = d[4]; ey = d[5]; tx = d[4] - d[2]; ty = d[5] - d[3]; }
    var len = Math.sqrt(tx * tx + ty * ty), ux = tx / len, uy = ty / len;
    var g = s('g', {}, svg);
    var line = s('path', { d: path, style: 'fill:none;stroke-width:1.8;stroke-dasharray:' + (k === 'link' || k === 'out' ? '5 4' : 'none') + ';transition:stroke .2s var(--ease-out)' }, g);
    var head = s('path', { d: 'M' + ex + ' ' + ey + ' L' + (ex - 8 * ux + 4 * uy) + ' ' + (ey - 8 * uy - 4 * ux) + ' L' + (ex - 8 * ux - 4 * uy) + ' ' + (ey - 8 * uy + 4 * ux) + ' Z',
      style: 'transition:fill .2s var(--ease-out)' }, g);
    var lab = a.label ? s('text', { x: a.lx, y: a.ly, 'text-anchor': 'middle', direction: k === 'link' ? 'rtl' : 'ltr',
      style: (k === 'link' ? ui : mono) + 'font-size:12px;transition:fill .2s var(--ease-out)' }, g, a.label) : null;
    arrowEls[k] = { line: line, head: head, lab: lab };
  });

  // the script (abstract box), its "running" ring, and the cookie
  var ring = s('rect', { x: P.page[0] - 19, y: P.page[1] - 12, width: 38, height: 24, rx: 8,
    style: 'fill:none;stroke:var(--err);stroke-width:2;opacity:0;transition:opacity .2s var(--ease-out)' }, svg);
  var script = s('g', {}, svg);
  s('rect', { x: -15, y: -8, width: 30, height: 16, rx: 5, style: 'fill:var(--err)' }, script);
  s('text', { x: 0, y: 4, 'text-anchor': 'middle', style: mono + 'font-size:10px;font-weight:700;fill:var(--surface)' }, script, 'JS');
  var cookie = s('g', { style: 'opacity:0' }, svg);
  s('rect', { x: -22, y: -8, width: 44, height: 16, rx: 8, style: 'fill:var(--mustard)' }, cookie);
  s('text', { x: 0, y: 4, 'text-anchor': 'middle', style: mono + 'font-size:9.5px;font-weight:700;fill:var(--on-accent)' }, cookie, 'cookie');

  function tr(p) { return 'translate(' + p[0] + 'px,' + p[1] + 'px)'; }
  function quad(a, b, c, t) { var u = 1 - t; return u * u * a + 2 * u * t * b + t * t * c; }
  function arcFrames(d, from, to) { // d: the control point
    var f = [];
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      // follow the arc's shape, but start and end at the given points
      var x = quad(from[0], d[0], to[0], t), y = quad(from[1], d[1], to[1], t);
      f.push({ transform: tr([x, y]) });
    }
    return f;
  }
  function move(el, from, to, arc) {
    el.style.transform = tr(to);
    if (!from || (reduce && reduce.matches) || !el.animate) return;
    if (el.getAnimations) el.getAnimations().forEach(function (an) { an.cancel(); });
    var frames = arc ? arcFrames(arc, from, to) : [{ transform: tr(from) }, { transform: tr(to) }];
    el.animate(frames, { duration: arc ? 300 : 260, easing: 'cubic-bezier(.77,0,.175,1)' });
  }

  // animate: true only when "next" was pressed
  function render(animate) {
    var K = KINDS[state.kind], st = K.steps[state.step];
    typeBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === state.kind ? 'true' : 'false'); });
    db.style.opacity = K.db ? '1' : '.35';

    // arrows: the ones of this step are lit, the ones already used stay visible, the rest are faint
    var used = {};
    for (var i = 1; i < state.step; i++) K.steps[i].on.forEach(function (k) { used[k] = 1; });
    Object.keys(arrowEls).forEach(function (k) {
      var a = arrowEls[k];
      var c = st.on.indexOf(k) >= 0 ? 'var(--accent)' : (used[k] ? 'var(--ink-soft)' : 'var(--line)');
      a.line.style.stroke = c;
      a.head.style.fill = c;
      if (a.lab) a.lab.style.fill = c === 'var(--line)' ? 'var(--ink-soft)' : 'var(--ink)';
    });

    var go = animate && st.from;
    move(script, go ? P[st.from] : null, P[st.at], go && st.arc ? st.arc : null);
    ring.style.opacity = st.run ? '1' : '0';
    if (st.cookie) {
      cookie.style.opacity = '1';
      move(cookie, animate ? P.page : null, [300, 86], animate ? [180, 300] : null);
    } else {
      cookie.style.opacity = '0';
      cookie.style.transform = tr(P.page);
    }

    say(note, K.notes[state.step]);
    counter.textContent = 'צעד ' + state.step + ' מתוך 4';
    next.disabled = state.step >= 4;
    back.disabled = state.step === 0;
  }

  next.addEventListener('click', function () { if (state.step < 4) { state.step++; render(true); } });
  back.addEventListener('click', function () { if (state.step > 0) { state.step--; render(false); } });
  reset.addEventListener('click', function () { state.kind = 0; state.step = 0; render(false); });

  render(false);
})();
