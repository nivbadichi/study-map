/* Chapter 10: the three tables, stepped through the lecture's own run
   (PID 2410, log.txt = Inode #5120, 100B, Entry #71, Data Block #9400; lecture-04.pdf, pp. 7-10).
   Plain script, no library. Colours only through the site's CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="10-open-file-tables"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'var(--ease-out)';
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

  /* ---------- the lecture's four steps ---------- */
  var STEPS = [
    {
      code: 'PID 2410:  fd 0, 1, 2 -> /dev/pts/0\nfd 3: lowest free',
      fd3: 'fd 3  ->  NULL (Lowest Free)', fd3Hot: false,
      entry: 0, pos: 0, count: '', inode: 0, block: 0, hot: [],
      note: 'התהליך עלה עם ' + ltr('fd 0, 1, 2') + ' על המסוף. ' + ltr('fd 3') + ' הוא הפנוי הנמוך ביותר, ו-' + ltr('log.txt') + ' עדיין רק על ה-SSD.'
    },
    {
      code: 'open("log.txt", O_RDWR) = 3\nfd 3 -> #71 -> Inode #5120',
      fd3: 'fd 3  ->  Entry #71', fd3Hot: true,
      entry: 1, pos: 0, count: 'f_count: 1', inode: 1, block: 0, hot: ['entry', 'inode'],
      note: ltr('open') + ' ממלאת רשומה בכל קומה: ' + ltr('fd 3') + ' מצביע לרשומה ' + ltr('#71') + ', שמתחילה ב-' + ltr('f_pos = 0') + ' וב-' + ltr('f_count = 1') + ', וה-inode נטען מה-SSD.'
    },
    {
      code: 'read(3, buf, 40) = 40\nf_pos: 0 -> 40',
      fd3: 'fd 3  ->  Entry #71', fd3Hot: false,
      entry: 1, pos: 40, count: 'f_count: 1', inode: 1, block: 1, hot: ['pos', 'block'],
      note: ltr('read') + ' מעתיקה את הבתים ' + ltr('[0..39]') + ' החל מ-' + ltr('f_pos') + ' ומקדמת אותו ל-40, בתוך רשומה ' + ltr('#71') + '. גודל הקובץ, ' + ltr('i_size') + ', נשאר 100.'
    },
    {
      code: 'close(3) = 0\nf_count: 1 -> 0',
      fd3: 'fd 3  ->  NULL (Recycled)', fd3Hot: true,
      entry: 2, pos: 40, count: 'f_count: 1 -> 0, freed', inode: 1, block: 1, hot: ['entry'],
      note: ltr('close') + ' מפנה את ' + ltr('fd 3') + ' ומוריד את ' + ltr('f_count') + ' ל-0, ולכן רשומה ' + ltr('#71') + ' משתחררת. ה-inode ובלוק ' + ltr('#9400') + ' נשארים בזיכרון.'
    }
  ];

  /* ---------- build ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 340 482', role: 'img', 'aria-label': 'שלוש הטבלאות של הקובץ הפתוח והדיסק, בצעד הנוכחי', style: 'direction: ltr;' }, stage);

  function box(y, hgt, title) {
    s('rect', { x: 6, y: y, width: 328, height: hgt, rx: 10, style: 'fill: var(--surface-2); stroke: var(--line); stroke-width: 1.5;' }, svg);
    s('text', { x: 306, y: y + 19, direction: 'rtl', 'text-anchor': 'start', style: 'fill: var(--ink-soft); font-family: var(--font-ui); font-size: 12px; font-weight: 600;' }, svg, title);
  }
  function hotRect(x, y, w, hh) {
    return s('rect', { x: x, y: y, width: w, height: hh, rx: 5, style: 'fill: var(--hl-soft); opacity: 0;' }, svg);
  }
  function line(x, y, txt, soft) {
    return s('text', { x: x, y: y, style: MONO + (soft ? 'fill: var(--ink-soft);' : 'fill: var(--ink);') }, svg, txt);
  }

  // tier 1: per-process FD table
  box(6, 118, 'קומה 1 · טבלת ה-FD של התהליך (פרטית)');
  line(20, 46, 'fd 0  ->  stdin  (/dev/pts/0)', true);
  line(20, 66, 'fd 1  ->  stdout (/dev/pts/0)', true);
  line(20, 86, 'fd 2  ->  stderr (/dev/pts/0)', true);
  var fd3Hot = hotRect(14, 93, 260, 22);
  var fd3Txt = line(20, 109, '');

  // tier 2: system-wide open file table
  box(136, 144, 'קומה 2 · טבלת הקבצים הפתוחים (לכל המערכת)');
  line(20, 176, 'terminal entries for fd 0-2', true);
  var entry = s('g', { style: 'opacity: 0;' }, svg);
  s('rect', { x: 14, y: 186, width: 296, height: 86, rx: 8, style: 'fill: var(--surface); stroke: var(--accent); stroke-width: 1.5;' }, entry);
  var entryHot = s('rect', { x: 14, y: 186, width: 296, height: 86, rx: 8, style: 'fill: var(--hl-soft); opacity: 0;' }, entry);
  s('text', { x: 24, y: 204, style: MONO + 'fill: var(--ink); font-weight: 600;' }, entry, 'Entry #71');
  s('text', { x: 100, y: 204, style: MONO + 'fill: var(--ink-soft);' }, entry, 'f_flags: O_RDWR');
  var countTxt = s('text', { x: 24, y: 222, style: MONO + 'fill: var(--ink-soft);' }, entry, '');
  // the file as a strip of 100 bytes, 2.6 units per byte, with f_pos as a marker
  var STRIP_X = 24, STRIP_W = 240;
  s('rect', { x: STRIP_X, y: 232, width: STRIP_W, height: 12, rx: 3, style: 'fill: var(--surface-2); stroke: var(--line);' }, entry);
  var readPart = s('rect', { x: STRIP_X, y: 232, width: STRIP_W * 0.4, height: 12, rx: 3, style: 'fill: var(--accent); opacity: .45; transform-origin: ' + STRIP_X + 'px 238px; transform: scaleX(0);' }, entry);
  s('text', { x: STRIP_X + STRIP_W + 6, y: 242, style: 'font-family: var(--font-mono); font-size: 10px; fill: var(--ink-soft);' }, entry, '100B');
  var marker = s('g', { style: 'transform: translateX(0px);' }, entry);
  s('path', { d: 'M ' + STRIP_X + ' 246 l -4 6 h 8 z', style: 'fill: var(--ink);' }, marker);
  var posTxt = s('text', { x: STRIP_X - 4, y: 265, style: MONO + 'fill: var(--ink); font-weight: 600;' }, marker, 'f_pos = 0');
  var posHot = s('rect', { x: STRIP_X - 8, y: 252, width: 86, height: 18, rx: 4, style: 'fill: var(--hl-soft); opacity: 0;' }, marker);
  marker.insertBefore(posHot, marker.firstChild);

  // tier 3: VFS inode cache and page cache (RAM)
  box(290, 82, 'קומה 3 · מטמון ה-inodes ומטמון הדפים (RAM)');
  var inodeHot = hotRect(14, 314, 296, 22);
  var inodeTxt = line(20, 330, '');
  var blockHot = hotRect(14, 338, 296, 22);
  var blockTxt = line(20, 354, '');

  // the disk
  box(384, 92, 'ה-SSD · מחיצת EXT4');
  line(20, 424, '/home/itzhak/log.txt', true);
  line(20, 444, 'Inode #5120   i_size = 100B', true);
  line(20, 464, 'Extent -> Data Block #9400', true);

  // the arrows that follow fd 3 down the tiers
  function arrow(y1, y2) {
    var g = s('g', { style: 'opacity: 0;' }, svg);
    s('line', { x1: 322, y1: y1, x2: 322, y2: y2 - 5, style: 'stroke: var(--accent); stroke-width: 2.5; stroke-linecap: round;' }, g);
    s('path', { d: 'M 322 ' + y2 + ' l -5 -8 h 10 z', style: 'fill: var(--accent);' }, g);
    return g;
  }
  var a1 = arrow(112, 188);    // fd 3 -> Entry #71
  var a2 = arrow(272, 316);    // Entry #71 -> inode
  var a3 = arrow(360, 458);    // inode -> data block

  var readout = h('div', 'viz-readout', root);
  readout.setAttribute('aria-live', 'polite');
  var note = h('p', 'viz-note', root);

  var controls = h('div', 'viz-controls', root);
  var prev = h('button', 'viz-btn', controls, 'הצעד הקודם');
  var next = h('button', 'viz-btn primary', controls, 'הצעד הבא');
  var reset = h('button', 'viz-btn', controls, 'חזרה להתחלה');
  var count = h('span', 'viz-label', controls);
  [prev, next, reset].forEach(function (b) { b.type = 'button'; });

  /* ---------- render ---------- */
  var step = 0;
  function fade(node, on, animate, dur) {
    node.style.transition = animate ? 'opacity ' + (dur || 200) + 'ms ' + EASE : 'none';
    node.style.opacity = on;
  }
  function render(animate) {
    var st = STEPS[step];
    fd3Txt.textContent = st.fd3;
    fade(fd3Hot, st.fd3Hot ? 1 : 0, animate);

    fade(entry, st.entry === 0 ? 0 : st.entry === 1 ? 1 : 0.4, animate, 250);
    fade(entryHot, st.hot.indexOf('entry') > -1 ? 1 : 0, animate);
    countTxt.textContent = st.count;

    var px = STRIP_W * st.pos / 100;
    marker.style.transition = animate ? 'transform 260ms ' + EASE : 'none';
    marker.style.transform = 'translateX(' + px + 'px)';
    readPart.style.transition = animate ? 'transform 260ms ' + EASE : 'none';
    readPart.style.transform = 'scaleX(' + (st.pos / 40) + ')';
    posTxt.textContent = 'f_pos = ' + st.pos;
    fade(posHot, st.hot.indexOf('pos') > -1 ? 1 : 0, animate);

    inodeTxt.textContent = st.inode ? 'Inode #5120  i_size=100  Extent->#9400' : 'Inode #5120: not in RAM yet (SSD only)';
    inodeTxt.style.fill = st.inode ? 'var(--ink)' : 'var(--ink-soft)';
    fade(inodeHot, st.hot.indexOf('inode') > -1 ? 1 : 0, animate);
    blockTxt.textContent = st.block ? 'Page Cache: block #9400 (4KB), read once' : 'Page Cache: block #9400 not loaded';
    blockTxt.style.fill = st.block ? 'var(--ink)' : 'var(--ink-soft)';
    fade(blockHot, st.hot.indexOf('block') > -1 ? 1 : 0, animate);

    fade(a1, st.entry === 1 ? 1 : 0, animate);
    fade(a2, st.entry === 1 ? 1 : 0, animate);
    fade(a3, st.block && st.entry === 1 ? 1 : 0, animate);

    readout.textContent = st.code;
    note.innerHTML = st.note;
    count.textContent = 'צעד ' + (step + 1) + ' מתוך ' + STEPS.length;
    prev.disabled = step === 0;
    next.disabled = step === STEPS.length - 1;
  }

  // a click from the keyboard (detail 0) changes the state without motion
  function go(to, e) {
    var had = document.activeElement;
    step = Math.max(0, Math.min(STEPS.length - 1, to));
    render(!!(e && e.detail));
    // a button that just became disabled would drop keyboard focus to the page
    if (had && had.disabled) (had === next ? reset : next).focus();
  }
  prev.addEventListener('click', function (e) { go(step - 1, e); });
  next.addEventListener('click', function (e) { go(step + 1, e); });
  reset.addEventListener('click', function (e) { go(0, e); });

  render(false);
})();
