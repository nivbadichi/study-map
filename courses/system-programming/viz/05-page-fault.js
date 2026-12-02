/* Chapter 05: the Present bit and the page fault, on the lecture's own address space
   (User Stack and Heap are Anon, .text is File-backed; Swap = /dev/nvme0n1p2, EXT4 = /dev/nvme0n1p3;
   lecture-04.pdf p. 7, lecture-03.pdf p. 8). Plain script, no library. Colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="05-page-fault"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var MOVE = 'transform 280ms var(--ease-io), opacity 200ms var(--ease-out)';
  var MONO = 'font-family: var(--font-mono); font-size: 12px;';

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

  // the three pages of the slide's address space, top to bottom
  var PAGES = [
    { id: 'stack', he: 'מחסנית', label: '[0x7fff...] User Stack (Anon)', name: 'stack', anon: true, ram: 40 },
    { id: 'heap', he: 'ערימה', label: '[0x5555...] Heap (Anon)', name: 'heap', anon: true, ram: 137 },
    { id: 'text', he: '.text', label: '[0x5555...] .text (File-backed)', name: '.text', anon: false, ram: 234 }
  ];
  var RAM_Y = 190, DISK_Y = 284, CHIP_W = 66;
  var SWAP_X = { stack: 24, heap: 96 }, EXT4_X = 216;

  /* ---------- drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 340 330', role: 'img', 'aria-label': 'מרחב הכתובות, ה-RAM וה-SSD, ואיפה נמצא כל דף', style: 'direction: ltr;' }, stage);

  function box(x, y, w, hgt, title, small) {
    s('rect', { x: x, y: y, width: w, height: hgt, rx: 10, style: 'fill: var(--surface-2); stroke: var(--line); stroke-width: 1.5;' }, svg);
    s('text', { x: x + w - 10, y: y + (small ? 16 : 19), direction: 'rtl', 'text-anchor': 'start', style: 'fill: var(--ink-soft); font-family: var(--font-ui); font-size: ' + (small ? 11 : 12) + 'px; font-weight: 600;' }, svg, title);
  }

  // \u2066 ... \u2069 keep the English part of a Hebrew title in one left-to-right piece
  box(6, 6, 328, 112, 'מרחב הכתובות של התהליך, \u2066Ring 3\u2069');
  PAGES.forEach(function (p, i) {
    var y = 30 + i * 28;
    p.rowHot = s('rect', { x: 12, y: y, width: 316, height: 24, rx: 6, style: 'fill: var(--hl-soft); opacity: 0;' }, svg);
    s('text', { x: 20, y: y + 17, style: MONO + 'fill: var(--ink);' }, svg, p.label);
    p.bitBg = s('rect', { x: 268, y: y + 3, width: 54, height: 18, rx: 5, style: 'stroke-width: 1.5;' }, svg);
    p.bitTxt = s('text', { x: 295, y: y + 16, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; font-weight: 600;' }, svg, '');
  });

  s('text', { x: 170, y: 138, 'text-anchor': 'middle', style: MONO + 'font-size: 10.5px; fill: var(--ink-soft);' }, svg, 'MMU: PML4 -> PDPT -> PD -> PT, 4KB pages');

  box(6, 150, 328, 76, 'זיכרון פיזי · \u206664 GB DDR5 RAM\u2069');
  PAGES.forEach(function (p) {
    s('rect', { x: p.ram, y: RAM_Y, width: CHIP_W, height: 24, rx: 6, style: 'fill: none; stroke: var(--line); stroke-dasharray: 4 3;' }, svg);
  });

  box(6, 236, 328, 88, 'גיבוי · \u20662 TB NVMe SSD\u2069');
  box(14, 256, 154, 62, 'Swap · nvme0n1p2', true);
  box(174, 256, 152, 62, 'EXT4 · nvme0n1p3', true);
  // the executable always stays on EXT4: a quiet copy of .text that never moves
  s('rect', { x: EXT4_X, y: DISK_Y, width: CHIP_W, height: 24, rx: 6, style: 'fill: var(--surface); stroke: var(--ink-soft); stroke-dasharray: 3 3;' }, svg);
  s('text', { x: EXT4_X + CHIP_W / 2, y: DISK_Y + 16, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; fill: var(--ink-soft);' }, svg, '.text');

  // one chip per page: where its contents are right now
  PAGES.forEach(function (p) {
    p.chip = s('g', { style: 'transform: translate(' + p.ram + 'px, ' + RAM_Y + 'px);' }, svg);
    s('rect', { x: 0, y: 0, width: CHIP_W, height: 24, rx: 6, style: 'fill: ' + (p.anon ? 'var(--accent)' : 'var(--teal)') + ';' }, p.chip);
    s('text', { x: CHIP_W / 2, y: 16, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; font-weight: 600; fill: var(--on-accent);' }, p.chip, p.name);
  });

  var readout = h('div', 'viz-readout', root);
  readout.setAttribute('aria-live', 'polite');
  var note = h('p', 'viz-note', root);

  /* ---------- controls ---------- */
  function btn(parent, label, cls) {
    var b = h('button', 'viz-btn' + (cls ? ' ' + cls : ''), parent, label);
    b.type = 'button';
    return b;
  }
  var row1 = h('div', 'viz-controls', root);
  h('span', 'viz-label', row1, 'הדף:');
  PAGES.forEach(function (p) { p.btn = btn(row1, p.id === 'text' ? ltr('.text') : p.he); });
  var row2 = h('div', 'viz-controls', root);
  var bAccess = btn(row2, 'גש לדף', 'primary');
  var bEvict = btn(row2, 'פנה מה-RAM');
  var bReset = btn(row2, 'חזרה להתחלה');

  /* ---------- state ---------- */
  var sel, present, where, last, msg;
  function fresh() {
    sel = 1;
    present = { stack: 1, heap: 1, text: 1 };
    where = { stack: 'ram', heap: 'ram', text: 'ram' };
    last = 'all pages: Present = 1 (in RAM)';
    msg = 'בחרו דף, פנו אותו מה-RAM, ואז גשו אליו: מאיפה ה-kernel יביא אותו?';
  }

  function place(p, animate, from) {
    var c = p.chip;
    if (from) {                         // start the move from the disk the page comes back from
      c.style.transition = 'none';
      c.style.transform = 'translate(' + from + 'px, ' + DISK_Y + 'px)';
      c.style.opacity = 1;
      c.getBoundingClientRect();        // commit the start position before moving
    }
    c.style.transition = animate ? MOVE : 'none';
    var w = where[p.id];
    if (w === 'ram') { c.style.transform = 'translate(' + p.ram + 'px, ' + RAM_Y + 'px)'; c.style.opacity = 1; }
    else if (w === 'swap') { c.style.transform = 'translate(' + SWAP_X[p.id] + 'px, ' + DISK_Y + 'px)'; c.style.opacity = 1; }
    else { c.style.opacity = 0; }       // a code page leaves RAM: nothing is written, EXT4 already has it
  }

  function access(animate) {
    var p = PAGES[sel];
    if (present[p.id]) {
      last = 'access ' + p.name + '\nPresent = 1 -> translated, access done';
      msg = 'ביט ה-' + ltr('Present') + ' הוא 1: הדף ב-RAM, ה-MMU מתרגם את הכתובת והגישה מתבצעת מיד.';
      return null;
    }
    var from = p.anon ? SWAP_X[p.id] : EXT4_X;
    present[p.id] = 1;
    where[p.id] = 'ram';
    last = 'access ' + p.name + '\nPresent = 0 -> page fault\nfetch from ' + (p.anon ? 'Swap (nvme0n1p2)' : 'EXT4 (nvme0n1p3)') + '\nPresent = 1';
    msg = 'ביט ה-' + ltr('Present') + ' הוא 0, ולכן נוצרה פסיקת דף (' + ltr('Page Fault') + '). ה-kernel תופס אותה ומביא את הדף ' +
      (p.anon ? 'האנונימי ממחיצת ה-' + ltr('Swap') : 'המגובה בקובץ מקובץ ההרצה שבמחיצת ה-' + ltr('EXT4')) + ', ואז הגישה מתבצעת.';
    return from;
  }
  function evict() {
    var p = PAGES[sel];
    if (!present[p.id]) return;
    present[p.id] = 0;
    where[p.id] = p.anon ? 'swap' : 'gone';
    last = 'evict ' + p.name + '\n' + (p.anon ? 'Anon -> written to Swap' : 'File-backed: not written') + '\nPresent = 0';
    msg = p.anon
      ? 'לדף אנונימי אין קובץ מאחוריו, ולכן ה-kernel כותב אותו למחיצת ה-' + ltr('Swap') + '. ביט ה-' + ltr('Present') + ' שלו עכשיו 0.'
      : 'לדף הקוד כבר יש מקור בקובץ ההרצה במחיצת ה-' + ltr('EXT4') + ', ולכן הוא לא נכתב ל-' + ltr('Swap') + '. ביט ה-' + ltr('Present') + ' שלו עכשיו 0.';
  }

  /* ---------- render ---------- */
  function render(animate, movedFrom) {
    PAGES.forEach(function (p, i) {
      var on = present[p.id];
      p.rowHot.style.opacity = i === sel ? 1 : 0;
      p.bitBg.style.fill = on ? 'var(--ok-bg)' : 'var(--err-bg)';
      p.bitBg.style.stroke = on ? 'var(--ok-line)' : 'var(--err-line)';
      p.bitTxt.style.fill = on ? 'var(--ok-ink)' : 'var(--err-ink)';
      p.bitTxt.textContent = 'P = ' + on;
      p.btn.setAttribute('aria-pressed', String(i === sel));
      place(p, animate, i === sel ? movedFrom : null);
    });
    bEvict.disabled = !present[PAGES[sel].id];
    readout.textContent = last;
    note.innerHTML = msg;
  }

  // a click from the keyboard (detail 0) updates without motion
  function on(b, fn) {
    b.addEventListener('click', function (e) {
      var had = document.activeElement;
      var animate = !!e.detail;
      render(animate, fn());
      if (had && had.disabled) bAccess.focus();
    });
  }
  PAGES.forEach(function (p, i) {
    on(p.btn, function () {
      sel = i;
      last = p.name + ': Present = ' + present[p.id] + (p.anon ? '  (Anon)' : '  (File-backed)');
      msg = present[p.id] ? 'הדף הזה נמצא עכשיו ב-RAM.' : 'הדף הזה לא נמצא עכשיו ב-RAM. מה יקרה כשניגש אליו?';
      return null;
    });
  });
  on(bAccess, function () { return access(); });
  on(bEvict, function () { evict(); return null; });
  on(bReset, function () { fresh(); return null; });

  fresh();
  render(false, null);
})();
