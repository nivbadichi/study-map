/* 70 · התוכנית שכולאת את עצמה עם seccomp (s2-system-2.pdf, עמ׳ 32–33).
   מריצים שורה אחרי שורה; כל write עוברת דרך המסנן אחרי שהוא נטען. אפשר לשנות את חוק ה-write לפני הטעינה. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="70-seccomp-filter"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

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

  /* the lecture's program, slide p.32 (the four rule lines are one step here) */
  var LINES = [
    { code: 'printf("step 1: init\\n");', fd: 1, out: 'step 1: init' },
    { code: 'prctl(PR_SET_NO_NEW_PRIVS, 1);', note: 'הגדרה של התהליך עצמו. המסנן עוד לא קיים.' },
    { code: 'prctl(PR_SET_DUMPABLE, 0);', note: 'לפי ההערה בשקף: מעכשיו אסור לנפות את התהליך עם ptrace.' },
    { code: 'ctx = seccomp_init(SCMP_ACT_KILL);', note: 'ברירת המחדל של המסנן: כל קריאת מערכת שאין לה חוק הורגת את התהליך. המסנן נבנה, אבל עוד לא בתוקף.' },
    { code: 'seccomp_rule_add(ctx, SCMP_ACT_ALLOW, ...);  // x4', rules: true },
    { code: 'seccomp_load(ctx);', load: true, note: 'המסנן נטען לגרעין. מכאן והלאה כל קריאת מערכת נבדקת מול החוקים, ואי אפשר לשנות אותם.' },
    { code: 'fprintf(stdout, "step 2: ...");', fd: 1, out: "step 2: only 'write' to stdout" },
    { code: 'fprintf(stderr, "step 3: ...");', fd: 2, out: 'step 3: should be blocked' },
    { code: '}', end: true, note: 'התוכנית הגיעה לסוף main, והמסנן לא עצר אותה.' }
  ];
  var INTRO = 'לחצו "הרצת השורה הבאה". חוק ה-write למעלה מוגדר כמו בשקף; אפשר לשנות אותו עד שהמסנן נטען.';
  var KILL_LINE = '[1] 23414 invalid system call ./seccomp';   /* slide p.33 */

  /* the write rule: as on the slide, allowed only when the first argument (fd) is 1 */
  var DEFAULT_RULE = { write: true, cond: true };
  var rule = { write: true, cond: true };
  var step = 0, loaded = false, dead = false, out = [], timer = 0;

  /* ---------- the drawing: process → filter → kernel ---------- */
  var svg = s('svg', { viewBox: '0 0 360 132', role: 'img', 'aria-label': 'קריאת מערכת יוצאת מהתהליך, עוברת במסנן seccomp ומגיעה לגרעין' },
    { direction: 'ltr', fontFamily: 'var(--font-mono)', maxWidth: '520px', margin: '0 auto' });
  function box(x, he, en) {
    var r = s('rect', { x: x, y: 8, width: 100, height: 64, rx: 10 },
      { fill: 'var(--surface-2)', stroke: 'var(--line)', strokeWidth: '1.5', transition: 'stroke .2s ' + EASE + ', opacity .2s ' + EASE });
    var t1 = s('text', { x: x + 50, y: 35, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600 }, { fill: 'var(--ink)', fontFamily: 'var(--font-ui)' });
    var t2 = s('text', { x: x + 50, y: 54, 'text-anchor': 'middle', 'font-size': 11 }, { fill: 'var(--ink-soft)' });
    t1.textContent = he; t2.textContent = en;
    svg.appendChild(r); svg.appendChild(t1); svg.appendChild(t2);
    return { r: r, t1: t1, t2: t2 };
  }
  var proc = box(4, 'התהליך', './seccomp');
  var filt = box(130, 'מסנן', 'seccomp');
  var kern = box(256, 'הגרעין', 'kernel');
  [104, 230].forEach(function (x) {
    svg.appendChild(s('path', { d: 'M' + (x + 4) + ' 40 H' + (x + 20) + ' M' + (x + 15) + ' 35 L' + (x + 21) + ' 40 L' + (x + 15) + ' 45' },
      { fill: 'none', stroke: 'var(--ink-soft)', strokeWidth: '1.5', strokeLinecap: 'round', strokeLinejoin: 'round' }));
  });
  var token = s('g', {}, { opacity: '0' });
  var tokRect = s('rect', { x: -52, y: 86, width: 104, height: 26, rx: 13 }, { fill: 'var(--accent)' });
  var tokText = s('text', { x: 0, y: 103.5, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600 }, { fill: 'var(--on-accent)' });
  token.appendChild(tokRect); token.appendChild(tokText);
  svg.appendChild(token);
  var X = { proc: 54, filt: 180, kern: 306 };

  var stage = h('div', 'viz-stage');
  stage.appendChild(svg);

  /* ---------- the write rule toggles ---------- */
  var ruleRow = h('div', 'viz-controls');
  ruleRow.setAttribute('role', 'group');
  ruleRow.setAttribute('aria-label', 'חוק ה-write ברשימה הלבנה');
  ruleRow.appendChild(h('span', 'viz-label', 'חוק ה-write (לפני הטעינה):'));
  var bWrite = h('button', 'viz-btn', 'מתירים write');
  var bCond = h('button', 'viz-btn', 'רק לפלט הסטנדרטי ');
  var fdTag = h('bdi', null, '(fd 1)');
  fdTag.dir = 'ltr';
  bCond.appendChild(fdTag);
  [bWrite, bCond].forEach(function (b) { b.type = 'button'; ruleRow.appendChild(b); });
  bWrite.addEventListener('click', function () { rule.write = !rule.write; render(); });
  bCond.addEventListener('click', function () { rule.cond = !rule.cond; render(); });

  var rules = h('div', 'viz-readout');
  rules.style.fontSize = '.8rem';

  var table = h('table', 'viz-table');
  var tb = h('tbody');
  var rows = LINES.map(function (l) {
    var tr = h('tr');
    var td = h('td', null, l.code);
    td.style.textAlign = 'left';
    tr.appendChild(td);
    tb.appendChild(tr);
    return tr;
  });
  table.appendChild(tb);
  table.style.fontSize = '.8rem';
  var tableWrap = h('div', 'viz-stage');
  tableWrap.dir = 'ltr';
  tableWrap.appendChild(table);

  var term = h('div', 'viz-readout');
  term.style.fontSize = '.8rem';
  term.style.whiteSpace = 'pre-wrap';
  term.setAttribute('aria-label', 'הפלט בטרמינל');
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var controls = h('div', 'viz-controls');
  var next = h('button', 'viz-btn primary', 'הרצת השורה הבאה');
  var reset = h('button', 'viz-btn', 'איפוס');
  [next, reset].forEach(function (b) { b.type = 'button'; controls.appendChild(b); });

  root.appendChild(stage);
  root.appendChild(ruleRow);
  root.appendChild(rules);
  root.appendChild(tableWrap);
  root.appendChild(term);
  root.appendChild(note);
  root.appendChild(controls);

  /* Hebrew text with English runs (write, fd 1, KILL): each run isolated so punctuation stays put */
  function say(text) {
    note.textContent = '';
    text.split(/([A-Za-z][A-Za-z0-9 _.*-]*[A-Za-z0-9!*])/).forEach(function (part, i) {
      if (!part) return;
      if (i % 2) {
        var b = h('bdi', null, part);
        b.dir = 'ltr';
        note.appendChild(b);
      } else {
        note.appendChild(document.createTextNode(part));
      }
    });
  }

  function verdict(fd) {
    if (!loaded) return true;
    if (!rule.write) return false;
    return rule.cond ? fd === 1 : true;
  }

  function send(fd, ok) {
    clearTimeout(timer);
    tokText.textContent = 'write(fd=' + fd + ')';
    tokRect.style.fill = 'var(--accent)';
    token.style.transition = 'none';
    token.style.opacity = '1';
    token.style.transform = 'translateX(' + X.proc + 'px)';
    var land = function () {
      token.style.transform = 'translateX(' + (ok ? X.kern : X.filt) + 'px)';
      if (!ok) tokRect.style.fill = 'var(--err)';
    };
    if (reduce.matches) { land(); return; }
    token.getBoundingClientRect();   /* commit the start position before moving */
    token.style.transition = 'transform .26s ' + EASE;
    if (ok || !loaded) { land(); return; }
    /* a refused call: it travels to the filter, then stops there */
    token.style.transform = 'translateX(' + X.filt + 'px)';
    timer = setTimeout(land, 260);
  }

  function run() {
    if (dead || step >= LINES.length) return;
    var l = LINES[step];
    var msg = l.note || '';
    if (l.rules) {
      msg = 'הרשימה הלבנה: exit, exit_group, read, ו-' + (rule.write ? (rule.cond ? 'write רק כשהארגומנט הראשון הוא 1.' : 'write לכל מתאר.') : 'בלי write.');
    }
    if (l.load) loaded = true;
    if (l.fd) {
      var ok = verdict(l.fd);
      send(l.fd, ok);
      if (ok) {
        out.push(l.out);
        msg = !loaded ? 'write ל-stdout עוברת: המסנן עוד לא קיים.' :
          'write ל-fd ' + l.fd + ': ' + (rule.cond ? 'הארגומנט הראשון הוא 1, ולכן החוק מתיר.' : 'החוק מתיר write לכל מתאר.');
      } else {
        out.push(KILL_LINE);
        dead = true;
        msg = 'write ל-fd ' + l.fd + ' לא מתאימה לאף חוק, ולכן חלה ברירת המחדל KILL: התהליך נהרג, והשורה הזו לא מודפסת.';
      }
    } else {
      token.style.opacity = '0';
    }
    say(msg);
    step++;
    render();
    if (next.disabled) reset.focus();
  }

  function render() {
    bWrite.setAttribute('aria-pressed', String(rule.write));
    bCond.setAttribute('aria-pressed', String(rule.write && rule.cond));
    bWrite.disabled = loaded;
    bCond.disabled = loaded || !rule.write;
    rules.textContent = 'filter: ' + (loaded ? 'loaded' : 'not loaded yet') + '\ndefault: SCMP_ACT_KILL\nALLOW: exit, exit_group, read' +
      (rule.write ? ',\n       write' + (rule.cond ? ' if SCMP_A0 == 1' : '') : '');

    rows.forEach(function (tr, i) {
      tr.classList.toggle('is-hot', !dead && i === step);
      tr.style.opacity = i < step ? '.55' : '1';
    });
    term.textContent = '$ ./seccomp\n' + out.join('\n');

    filt.r.style.strokeDasharray = loaded ? '' : '5 4';
    filt.r.style.opacity = loaded ? '1' : '.6';
    filt.t1.textContent = loaded ? 'מסנן טעון' : 'מסנן לא טעון';
    filt.r.style.stroke = dead ? 'var(--err)' : loaded ? 'var(--ink-soft)' : 'var(--line)';
    proc.r.style.stroke = dead ? 'var(--err)' : 'var(--line)';
    proc.t1.textContent = dead ? 'נהרג' : 'התהליך';
    proc.t1.style.fill = dead ? 'var(--err)' : 'var(--ink)';
    next.disabled = dead || step >= LINES.length;
  }

  next.addEventListener('click', run);
  reset.addEventListener('click', function () {
    clearTimeout(timer);
    rule = { write: DEFAULT_RULE.write, cond: DEFAULT_RULE.cond };
    step = 0; loaded = false; dead = false; out = [];
    token.style.transition = 'none';
    token.style.opacity = '0';
    say(INTRO);
    render();
  });

  say(INTRO);
  render();
})();
