/* Chapter 11: FILE* vs int fd. Write to log.txt (or the terminal) and watch when bytes cross into Ring 0.
   Rules only from lecture-04.pdf p. 12: every int fd call is a Ring 3 -> Ring 0 switch; FILE* batches small
   writes in a 4KB RAM buffer and flushes on: buffer full, fflush(), fclose(), or \n on a TTY.
   Plain script, no library. Colours only through the site's CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="11-stdio-buffer"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'var(--ease-out)';
  var MONO = 'font-family: var(--font-mono); font-size: 12px;';
  var CAP = 4096;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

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
  function fmt(n) { return n.toLocaleString('en-US'); }

  /* ---------- drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 340 250', role: 'img', 'aria-label': 'החוצץ במרחב המשתמש, הגבול ל-Ring 0, ומה שה-kernel קיבל', style: 'direction: ltr;' }, stage);

  function lane(y, hgt, title) {
    s('rect', { x: 6, y: y, width: 328, height: hgt, rx: 10, style: 'fill: var(--surface-2); stroke: var(--line); stroke-width: 1.5;' }, svg);
    s('text', { x: 322, y: y + 19, direction: 'rtl', 'text-anchor': 'start', style: 'fill: var(--ink-soft); font-family: var(--font-ui); font-size: 12px; font-weight: 600;' }, svg, title);
  }
  lane(6, 112, 'Ring 3 · התוכנית, במרחב המשתמש');
  var progTxt = s('text', { x: 20, y: 48, style: MONO + 'fill: var(--ink);' }, svg, '');

  var bufG = s('g', {}, svg);
  var BX = 20, BW = 300;
  s('text', { x: BX, y: 72, style: MONO + 'fill: var(--ink-soft); font-size: 11px;' }, bufG, 'FILE* buffer, 4KB');
  s('rect', { x: BX, y: 80, width: BW, height: 22, rx: 5, style: 'fill: var(--surface); stroke: var(--line); stroke-width: 1.5;' }, bufG);
  var fill = s('rect', { x: BX, y: 80, width: BW, height: 22, rx: 5, style: 'fill: var(--accent); opacity: .55; transform-origin: ' + BX + 'px 91px; transform: scaleX(0);' }, bufG);
  var fillTxt = s('text', { x: BX + BW - 8, y: 72, 'text-anchor': 'end', style: MONO + 'fill: var(--ink); font-size: 11px;' }, bufG, '');
  var noBuf = s('text', { x: 20, y: 90, style: MONO + 'fill: var(--ink-soft); font-size: 11px;' }, svg, 'int fd: no buffer in user space');

  // the boundary that every write must cross
  s('line', { x1: 6, y1: 134, x2: 334, y2: 134, style: 'stroke: var(--ink-soft); stroke-width: 1.5; stroke-dasharray: 5 4;' }, svg);
  s('rect', { x: 14, y: 124, width: 70, height: 20, rx: 6, style: 'fill: var(--shell); ' }, svg);
  s('text', { x: 49, y: 138, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; fill: var(--shell-ink); font-weight: 600;' }, svg, 'SYSCALL');
  var countBg = s('rect', { x: 186, y: 124, width: 140, height: 20, rx: 6, style: 'fill: var(--hl); opacity: 1;' }, svg);
  var countTxt = s('text', { x: 256, y: 138, 'text-anchor': 'middle', style: MONO + 'font-size: 11px; fill: var(--hl-ink); font-weight: 600;' }, svg, '');

  lane(156, 88, 'Ring 0 · ה-kernel');
  var kTxt = s('text', { x: 20, y: 200, style: MONO + 'fill: var(--ink);' }, svg, '');
  var kSub = s('text', { x: 20, y: 222, style: MONO + 'fill: var(--ink-soft); font-size: 11px;' }, svg, '');

  // one packet that drops from Ring 3 to Ring 0 when bytes cross
  var packet = s('rect', { x: 150, y: 84, width: 40, height: 14, rx: 4, style: 'fill: var(--accent); opacity: 0;' }, svg);

  var readout = h('div', 'viz-readout', root);
  readout.setAttribute('aria-live', 'polite');
  var note = h('p', 'viz-note', root);

  /* ---------- controls ---------- */
  function btn(parent, label, cls) {
    var b = h('button', 'viz-btn' + (cls ? ' ' + cls : ''), parent);
    b.type = 'button';
    b.innerHTML = label;
    return b;
  }
  var row1 = h('div', 'viz-controls', root);
  h('span', 'viz-label', row1, 'איך כותבים:');
  var mFile = btn(row1, ltr('FILE*'));
  var mFd = btn(row1, ltr('int fd'));
  h('span', 'viz-label', row1, 'לאן:');
  var oFile = btn(row1, 'קובץ רגיל');
  var oTty = btn(row1, 'מסוף ' + ltr('(TTY)'));

  var row2 = h('div', 'viz-controls', root);
  var wChar = btn(row2, 'כתוב תו', 'primary');
  var wNl = btn(row2, 'כתוב ' + ltr('\\n'));
  var wKb = btn(row2, 'כתוב ' + ltr('1KB'));
  var bFlush = btn(row2, ltr('fflush()'));
  var bClose = btn(row2, ltr('fclose()'));
  var bReset = btn(row2, 'חזרה להתחלה');

  /* ---------- state ---------- */
  var st;
  function fresh(mode, tty) {
    st = { mode: mode, tty: tty, buf: 0, kernel: 0, trips: 0, closed: false, last: '', msg: '' };
  }

  function drop(animate) {
    if (!animate || reduce.matches || !packet.animate) return;
    packet.animate(
      [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 1, transform: 'translateY(96px)', offset: 0.8 }, { opacity: 0, transform: 'translateY(104px)' }],
      { duration: 300, easing: 'cubic-bezier(.23, 1, .32, 1)' }
    );
  }
  function pulseCount(animate) {
    if (!animate || reduce.matches || !countBg.animate) return;
    countBg.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  }

  // bytes cross into the kernel in one write(): one Ring 0 transition
  function cross(n, animate) {
    st.kernel += n;
    st.trips += 1;
    drop(animate);
    pulseCount(animate);
  }
  function flush(reason, animate) {
    var n = st.buf;
    if (!n) return false;
    st.buf = 0;
    cross(n, animate);
    st.last = reason + ' -> write(fd, buf, ' + n + ')';
    return true;
  }

  function write(n, isNl, animate) {
    if (st.closed) return;
    var what = isNl ? "'\\n'" : n === 1 ? "'a'" : '1024 B';
    if (st.mode === 'fd') {
      cross(n, animate);
      st.last = 'write(fd, buf, ' + n + ')';
      st.msg = 'בלי חוצץ: כל ' + ltr('write') + ' היא מעבר נפרד ל-' + ltr('Ring 0') + ', גם בשביל ' + (n === 1 ? 'בית אחד' : ltr('1KB')) + '.';
      return;
    }
    // FILE*: bytes go into the program's own buffer; a full buffer is flushed at once
    var left = n, flushed = false;
    while (left > 0) {
      var take = Math.min(left, CAP - st.buf);
      st.buf += take;
      left -= take;
      if (st.buf === CAP) { flush('buffer full', animate); flushed = true; }
    }
    if (flushed) {
      st.msg = 'החוצץ התמלא (' + ltr('4,096') + ' בתים), ולכן כל מה שנאסף עבר ל-kernel במעבר אחד' + (st.buf ? ', והשאר מחכה בחוצץ.' : '.');
      return;
    }
    if (isNl && st.tty) {
      flush("'\\n' on TTY", animate);
      st.msg = 'על מסוף, ' + ltr('\\n') + ' מרוקן את החוצץ: מעבר אחד ל-' + ltr('Ring 0') + ', והשורה מופיעה מיד.';
      return;
    }
    st.last = what + ' -> buffer';
    st.msg = isNl
      ? 'על קובץ רגיל ' + ltr('\\n') + ' לא מרוקן את החוצץ: השורה מחכה בזיכרון של התוכנית, וה-kernel עוד לא ראה אותה.'
      : 'הבתים נכנסו לחוצץ שבזיכרון של התוכנית. אין מעבר ל-' + ltr('Ring 0') + ', וה-kernel עוד לא יודע עליהם.';
  }

  function doFlush(animate) {
    if (st.closed || st.mode !== 'file') return;
    if (flush('fflush(fp)', animate)) {
      st.msg = ltr('fflush()') + ' רוקן את החוצץ אל ה-kernel, דרך ה-fd שבתוך ה-' + ltr('FILE') + ', במעבר אחד.';
    } else {
      st.last = 'fflush(fp): buffer empty';
      st.msg = 'החוצץ ריק, ולכן אין מה לרוקן.';
    }
  }
  function doClose(animate) {
    if (st.closed) return;
    if (st.mode === 'file') {
      var had = flush('fclose(fp)', animate);
      if (!had) st.last = 'fclose(fp): buffer empty';
      st.msg = ltr('fclose()') + ' מרוקן קודם את מה שנשאר בחוצץ' + (had ? '' : ' (כאן לא נשאר כלום)') + ', ואז סוגר. כל בית שנכתב הגיע עכשיו ל-kernel.';
    } else {
      st.last = 'close(fd)';
      st.msg = 'בלי חוצץ אין מה לרוקן: כל בית כבר הגיע ל-kernel ברגע שנכתב.';
    }
    st.closed = true;
  }

  /* ---------- render ---------- */
  function render(animate) {
    var isFile = st.mode === 'file';
    var target = st.tty ? '/dev/pts/0' : '/home/itzhak/log.txt';
    progTxt.textContent = (isFile ? 'fp = FILE* -> fd' : 'fd') + '  ->  ' + target;
    bufG.style.display = isFile ? '' : 'none';
    noBuf.style.display = isFile ? 'none' : '';
    fill.style.transition = animate ? 'transform 220ms ' + EASE : 'none';
    fill.style.transform = 'scaleX(' + (st.buf / CAP) + ')';
    fillTxt.textContent = fmt(st.buf) + ' / ' + fmt(CAP) + ' B';
    countTxt.textContent = 'Ring 0 writes: ' + st.trips;
    kTxt.textContent = 'received: ' + fmt(st.kernel) + ' B' + (st.closed ? '   (closed)' : '');
    kSub.textContent = st.tty ? 'to the terminal /dev/pts/0' : 'in the Page Cache, for log.txt';

    readout.textContent = (st.last || (isFile ? 'FILE* opened on ' : 'fd opened on ') + target) +
      '\nbuffer: ' + (isFile ? st.buf + ' / ' + CAP + ' B' : 'none') + '\nkernel: ' + st.kernel + ' B,  Ring 0: ' + st.trips;
    note.innerHTML = st.msg || (isFile
      ? 'כתבו כמה תווים ועקבו אחרי השאלה: מתי הנתונים עוברים מהחוצץ של התוכנית אל ה-kernel?'
      : 'במצב ' + ltr('int fd') + ' אין חוצץ במרחב המשתמש: כל כתיבה הולכת ישר ל-kernel.');

    mFile.setAttribute('aria-pressed', String(isFile));
    mFd.setAttribute('aria-pressed', String(!isFile));
    oFile.setAttribute('aria-pressed', String(!st.tty));
    oTty.setAttribute('aria-pressed', String(st.tty));
    [wChar, wNl, wKb].forEach(function (b) { b.disabled = st.closed; });
    bFlush.disabled = st.closed || !isFile;
    bClose.disabled = st.closed;
    bClose.innerHTML = ltr(isFile ? 'fclose()' : 'close(fd)');
  }

  // a click from the keyboard (detail 0) updates without motion
  function on(b, fn) {
    b.addEventListener('click', function (e) {
      var had = document.activeElement;
      var animate = !!e.detail;
      fn(animate);
      render(animate);
      if (had && had.disabled) bReset.focus();
    });
  }
  on(mFile, function () { fresh('file', st.tty); });
  on(mFd, function () { fresh('fd', st.tty); });
  on(oFile, function () { fresh(st.mode, false); });
  on(oTty, function () { fresh(st.mode, true); });
  on(wChar, function (a) { write(1, false, a); });
  on(wNl, function (a) { write(1, true, a); });
  on(wKb, function (a) { write(1024, false, a); });
  on(bFlush, doFlush);
  on(bClose, doClose);
  on(bReset, function () { fresh('file', false); });

  fresh('file', false);
  render(false);
})();
