/* Chapter 02: the kernel bit in the PSW and the CU's decision at ID, with trap and return
   (cpu-modes.pdf p. 7 decision table, p. 9-10 privileged examples, p. 14 PSW with 1 = kernel, p. 16 trap/return).
   Plain script, no library. Colours only through the site's CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="02-cpu-modes"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var MONO = 'font-family: var(--font-mono); font-size: 12px;';
  var UI = 'font-family: var(--font-ui); font-size: 12px;';

  function s(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, cls, parent, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    if (parent) parent.appendChild(n);
    return n;
  }
  function ltr(t) { return '<span dir="ltr">' + t + '</span>'; }

  var OPS = [
    { id: 'add', op: 'ADD', tok: 'ADD', priv: false },
    { id: 'cli', op: 'disable interrupts', tok: 'disable intr', priv: true },
    { id: 'halt', op: 'HALT', tok: 'HALT', priv: true }
  ];

  /* ---------- drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 340 206', role: 'img', 'aria-label': 'ה-PSW עם ביט הגרעין, ושלבי ID ו-IE של ההוראה האחרונה', style: 'direction: ltr;' }, stage);

  s('rect', { x: 6, y: 6, width: 328, height: 194, rx: 10, style: 'fill: var(--surface-2); stroke: var(--line); stroke-width: 1.5;' }, svg);
  var who = s('text', { x: 322, y: 25, direction: 'rtl', 'text-anchor': 'start', style: UI + 'fill: var(--ink-soft); font-weight: 600;' }, svg, '');

  // the PSW: a few status bits, one of them the kernel bit
  s('text', { x: 18, y: 61, style: MONO + 'fill: var(--ink-soft); font-weight: 600;' }, svg, 'PSW');
  [['C', 'carry'], ['Z', 'zero'], ['...', '']].forEach(function (b, i) {
    var x = 56 + i * 40;
    s('rect', { x: x, y: 40, width: 34, height: 30, rx: 5, style: 'fill: var(--surface); stroke: var(--line);' }, svg);
    s('text', { x: x + 17, y: 60, 'text-anchor': 'middle', style: MONO + 'fill: var(--ink-soft);' }, svg, b[0]);
  });
  var kBox = s('rect', { x: 176, y: 38, width: 40, height: 34, rx: 6, style: 'stroke-width: 2;' }, svg);
  var kVal = s('text', { x: 196, y: 61, 'text-anchor': 'middle', style: MONO + 'font-size: 15px; font-weight: 700; fill: var(--ink);' }, svg, '0');
  s('text', { x: 196, y: 86, 'text-anchor': 'middle', style: MONO + 'font-size: 10px; fill: var(--ink-soft);' }, svg, 'kernel bit');
  var modeTxt = s('text', { x: 224, y: 60, style: MONO + 'fill: var(--ink); font-weight: 600;' }, svg, '');

  // the decision: ID, then IE or an exception
  function stageBox(x, y, w, label) {
    var r = s('rect', { x: x, y: y, width: w, height: 32, rx: 7, style: 'fill: var(--surface); stroke: var(--line); stroke-width: 1.5;' }, svg);
    s('text', { x: x + 8, y: y + 21, style: MONO + 'font-size: 11px; fill: var(--ink-soft);' }, svg, label);
    return r;
  }
  var idBox = stageBox(16, 108, 96, 'ID');
  var ieBox = stageBox(150, 108, 176, 'IE');
  var exBox = stageBox(150, 156, 176, 'exc');
  var exLabel = s('text', { x: 186, y: 177, style: MONO + 'font-size: 11px; fill: var(--ink-soft);' }, svg, '-> ISR -> kill');
  s('path', { d: 'M 114 124 H 144 m -6 -5 l 6 5 l -6 5', style: 'fill: none; stroke: var(--ink-soft); stroke-width: 1.5;' }, svg);
  s('path', { d: 'M 64 142 V 172 H 144 m -6 -5 l 6 5 l -6 5', style: 'fill: none; stroke: var(--ink-soft); stroke-width: 1.5;' }, svg);

  // the instruction travelling through the stages
  var token = s('g', { style: 'opacity: 0;' }, svg);
  var tokBg = s('rect', { x: 0, y: 0, width: 84, height: 22, rx: 5, style: 'fill: var(--accent);' }, token);
  var tokTxt = s('text', { x: 42, y: 15, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; font-weight: 700; fill: var(--on-accent);' }, token, '');

  var TOK = { id: [36, 113], ie: [236, 113], ex: [236, 161] };

  /* ---------- the lecture's table (cpu-modes.pdf p. 7) ---------- */
  var tbl = h('table', 'viz-table', root);
  tbl.style.direction = 'rtl';
  tbl.innerHTML = '<thead><tr><th>סוג ההוראה</th><th>הליבה במצב ' + ltr('kernel') + '</th><th>הליבה במצב ' + ltr('user') + '</th></tr></thead>' +
    '<tbody><tr><th>לא מיוחסת</th><td>' + ltr('IE') + '</td><td>' + ltr('IE') + '</td></tr>' +
    '<tr><th>מיוחסת</th><td>' + ltr('IE') + '</td><td>' + ltr('exception') + '</td></tr></tbody>';
  // the site's table header is navy: keep its own light ink over the viz-table grey
  Array.prototype.forEach.call(tbl.querySelectorAll('thead th'), function (th) { th.style.color = 'var(--shell-ink)'; });
  var cells = tbl.querySelectorAll('td');   // [np-k, np-u, p-k, p-u]

  var readout = h('div', 'viz-readout', root);
  readout.setAttribute('aria-live', 'polite');
  var note = h('p', 'viz-note', root);

  function btn(parent, label, cls) {
    var b = h('button', 'viz-btn' + (cls ? ' ' + cls : ''), parent, label);
    b.type = 'button';
    return b;
  }
  var row1 = h('div', 'viz-controls', root);
  h('span', 'viz-label', row1, 'בצע הוראה:');
  OPS.forEach(function (o) { o.btn = btn(row1, o.id === 'cli' ? 'חסום פסיקות' : ltr(o.op)); });
  var row2 = h('div', 'viz-controls', root);
  var bTrap = btn(row2, 'קריאת מערכת ' + ltr('(trap)'), 'primary');
  var bRet = btn(row2, ltr('return'));
  var bReset = btn(row2, 'חזרה להתחלה');

  /* ---------- state ---------- */
  var kernel, over, last, msg, decision;
  function fresh() {
    kernel = 0; over = ''; decision = null;
    last = 'kernel bit = 0  (user mode)\nthe process is running';
    msg = 'תהליך רץ במצב משתמש. נסו הוראות שונות, ונסו גם לעבור דרך קריאת מערכת.';
  }

  function exec(o) {
    var ok = !o.priv || kernel;
    decision = { op: o, ok: ok, cell: (o.priv ? 2 : 0) + (kernel ? 0 : 1) };
    last = 'kernel bit = ' + kernel + '  (' + (kernel ? 'kernel' : 'user') + ' mode)\n' +
      'ID: ' + o.op + ' is ' + (o.priv ? 'privileged' : 'non-privileged') + '\n' + (ok ? '-> IE' : '-> exception -> ISR -> process killed');
    if (!ok) {
      over = 'killed';
      msg = (o.id === 'halt' ? ltr('HALT') : 'חסימת פסיקות') + ' היא הוראה מיוחסת, והליבה במצב משתמש: ה-CU מייצרת ' + ltr('exception') + ', וה-ISR של הגרעין מסיימת את התהליך.';
    } else if (o.id === 'halt') {
      over = 'halted';
      msg = 'במצב גרעין ' + ltr('HALT') + ' עוברת ל-IE ומבוצעת: המעבד נעצר, ואיתו כל המחשב. לכן רק קוד הגרעין יכול לכלול אותה.';
    } else if (o.priv) {
      msg = 'במצב גרעין ה-CU מבצעת כל הוראה, גם מיוחסת: חסימת הפסיקות עוברת ל-IE.';
    } else {
      msg = ltr('ADD') + ' לא מיוחסת, ולכן היא עוברת ל-IE ' + (kernel ? 'גם במצב גרעין.' : 'גם במצב משתמש.');
    }
  }
  function trap() {
    kernel = 1; decision = null;
    last = 'trap: kernel bit 0 -> 1\nkernel code executes the system call';
    msg = 'קריאת מערכת: ' + ltr('trap') + ' מעביר את הליבה למצב גרעין, וביט הגרעין הופך ל-1. מה שרץ עכשיו הוא קוד הגרעין, לא קוד התהליך.';
  }
  function ret() {
    kernel = 0; decision = null;
    last = 'return: kernel bit 1 -> 0\nprocess continues after the system call';
    msg = ltr('return') + ': הליבה חוזרת למצב משתמש, והתהליך ממשיך מהנקודה שאחרי קריאת המערכת.';
  }

  /* ---------- render ---------- */
  function moveToken(to, animate, from) {
    if (from) {
      token.style.transition = 'none';
      token.style.transform = 'translate(' + from[0] + 'px, ' + from[1] + 'px)';
      token.style.opacity = 1;
      token.getBoundingClientRect();
    }
    token.style.transition = animate ? 'transform 260ms var(--ease-io), opacity 180ms var(--ease-out)' : 'none';
    if (to) { token.style.transform = 'translate(' + to[0] + 'px, ' + to[1] + 'px)'; token.style.opacity = 1; }
    else token.style.opacity = 0;
  }

  function render(animate) {
    kVal.textContent = String(kernel);
    kBox.style.fill = kernel ? 'var(--hl)' : 'var(--surface)';
    kBox.style.stroke = kernel ? 'var(--hl-deep)' : 'var(--ink-soft)';
    kVal.style.fill = kernel ? 'var(--hl-ink)' : 'var(--ink)';
    modeTxt.textContent = kernel ? '-> kernel mode' : '-> user mode';
    who.textContent = over === 'killed' ? 'התהליך הסתיים (exception)'
      : over === 'halted' ? 'המעבד נעצר (HALT)'
      : kernel ? 'רץ עכשיו: קוד הגרעין' : 'רץ עכשיו: התהליך, במצב משתמש';

    var d = decision;
    ieBox.style.stroke = d && d.ok ? 'var(--ok)' : 'var(--line)';
    exBox.style.stroke = d && !d.ok ? 'var(--err)' : 'var(--line)';
    exLabel.style.fill = d && !d.ok ? 'var(--err-ink)' : 'var(--ink-soft)';
    if (d) {
      tokTxt.textContent = d.op.tok;
      moveToken(d.ok ? TOK.ie : TOK.ex, animate, TOK.id);
    } else moveToken(null, animate);
    Array.prototype.forEach.call(cells, function (c, i) {
      c.classList.toggle('is-hot', !!d && d.cell === i);
      c.classList.toggle('is-bad', !!d && d.cell === i && !d.ok);
      c.classList.toggle('is-good', !!d && d.cell === i && d.ok);
    });

    OPS.forEach(function (o) { o.btn.disabled = !!over; });
    bTrap.disabled = !!over || kernel === 1;
    bRet.disabled = !!over || kernel === 0;
    readout.textContent = last;
    note.innerHTML = msg;
  }

  // a click from the keyboard (detail 0) updates without motion
  function on(b, fn) {
    b.addEventListener('click', function (e) {
      var had = document.activeElement;
      fn();
      render(!!e.detail);
      if (had && had.disabled) (bTrap.disabled ? (bRet.disabled ? bReset : bRet) : bTrap).focus();
    });
  }
  OPS.forEach(function (o) { on(o.btn, function () { exec(o); }); });
  on(bTrap, trap);
  on(bRet, ret);
  on(bReset, fresh);

  fresh();
  render(false);
})();
