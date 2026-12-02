/* Vigenère, step by step, on the lecture's example (c1-crypto-1.pdf p.12):
   key CRYPTO over WHATANICEDAYTODAY, numbering A=1 … Z=26, + mod 26.
   The ciphertext is laid out in rows whose width is a multiple of the key length,
   so every key position is a real column; picking a key letter lights its column. */
(function () {
  'use strict';
  var NAME = '04-vigenere';
  var DEF_KEY = 'CRYPTO';
  var DEF_MSG = 'WHATANICEDAYTODAY';
  var MAX_KEY = 8, MAX_MSG = 24;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function ltr(text) { var s = el('span', null, text); s.dir = 'ltr'; s.style.whiteSpace = 'nowrap'; return s; }
  function val(ch) { return ch.charCodeAt(0) - 64; }            /* A=1 … Z=26 */
  function chr(n) { return String.fromCharCode(64 + n); }
  function enc(m, k) { return chr(((val(m) + val(k) - 1) % 26) + 1); }
  function clean(s, max) { return s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, max); }

  function build(root) {
    var st = { key: DEF_KEY, msg: DEF_MSG, pos: 0, col: -1 };

    /* inputs */
    var inRow = el('div', 'viz-row');
    function field(label, value, max) {
      var wrap = el('label', 'viz-row');
      wrap.style.gap = '.4rem';
      wrap.appendChild(el('span', 'viz-label', label));
      var i = el('input');
      i.type = 'text'; i.value = value; i.maxLength = max; i.spellcheck = false;
      i.autocapitalize = 'characters'; i.setAttribute('autocomplete', 'off'); i.setAttribute('autocorrect', 'off');
      i.style.fontSize = '16px';
      i.style.width = (max + 2) + 'ch';
      wrap.appendChild(i);
      inRow.appendChild(wrap);
      return i;
    }
    var keyIn = field('מפתח', st.key, MAX_KEY);
    var msgIn = field('הודעה', st.msg, MAX_MSG);

    var grid = el('div', 'viz-stage');
    grid.style.marginTop = '.6rem';
    var readout = el('div', 'viz-readout');
    var note = el('p', 'viz-note');
    note.setAttribute('aria-live', 'polite');

    var colRow = el('div', 'viz-row');
    colRow.style.marginTop = '.8rem';
    colRow.style.gap = '.4rem';

    var ctr = el('div', 'viz-controls');
    var stepBtn = el('button', 'viz-btn primary', 'האות הבאה'); stepBtn.type = 'button';
    var allBtn = el('button', 'viz-btn', 'הצפנת הכול'); allBtn.type = 'button';
    var resetBtn = el('button', 'viz-btn', 'איפוס לדוגמה מהשקף'); resetBtn.type = 'button';
    ctr.appendChild(stepBtn); ctr.appendChild(allBtn); ctr.appendChild(resetBtn);

    root.appendChild(inRow);
    root.appendChild(grid);
    root.appendChild(readout);
    root.appendChild(colRow);
    root.appendChild(note);
    root.appendChild(ctr);

    function keyAt(i) { return st.key[i % st.key.length]; }
    function shown(i) { return i < st.pos || (st.col >= 0 && i % st.key.length === st.col); }

    function rowWidth() {
      var n = st.key.length;
      return n * Math.max(1, Math.floor(MAX_KEY / n));
    }

    function renderGrid() {
      grid.textContent = '';
      var w = rowWidth();
      for (var start = 0; start < st.msg.length; start += w) {
        var t = el('table', 'viz-table');
        t.style.width = 'auto';
        t.style.minWidth = Math.min(100, w * 12.5) + '%';
        var tb = el('tbody');
        [['k', function (i) { return keyAt(i); }],
         ['m', function (i) { return st.msg[i]; }],
         ['c', function (i) { return shown(i) ? enc(st.msg[i], keyAt(i)) : '·'; }]].forEach(function (r) {
          var tr = el('tr');
          var th = el('th', null, r[0]); th.scope = 'row';
          tr.appendChild(th);
          for (var i = start; i < Math.min(start + w, st.msg.length); i++) {
            var td = el('td', null, r[1](i));
            var hot = st.col >= 0 ? (i % st.key.length === st.col) : (i === st.pos - 1);
            if (hot) td.className = 'is-hot';
            tr.appendChild(td);
          }
          /* keep the last, shorter row aligned with the full ones above it */
          for (var pad = st.msg.length; pad < start + w; pad++) {
            var empty = el('td', null, 'X');
            empty.style.visibility = 'hidden';
            empty.setAttribute('aria-hidden', 'true');
            tr.appendChild(empty);
          }
          tb.appendChild(tr);
        });
        t.appendChild(tb);
        grid.appendChild(t);
      }
    }

    function renderCols() {
      colRow.textContent = '';
      colRow.appendChild(el('span', 'viz-label', 'סימון עמודה לפי אות המפתח:'));
      for (var j = 0; j < st.key.length; j++) {
        var b = el('button', 'viz-btn', st.key[j]);
        b.type = 'button';
        b.style.minWidth = '2.6rem';
        b.style.paddingInline = '.5rem';
        b.style.fontFamily = 'var(--font-mono)';
        b.setAttribute('aria-pressed', st.col === j ? 'true' : 'false');
        b.setAttribute('aria-label', 'סימון כל האותיות שהוצפנו עם אות המפתח ' + st.key[j] + ', מקום ' + (j + 1) + ' במפתח');
        (function (jj) {
          b.addEventListener('click', function () {
            st.col = st.col === jj ? -1 : jj;
            render();
            var again = colRow.querySelectorAll('button')[jj];
            if (again) again.focus();
          });
        })(j);
        colRow.appendChild(b);
      }
    }

    function shiftOf(k) { return val(k) % 26; }

    function renderText() {
      var n = st.msg.length;
      note.textContent = '';
      if (st.col >= 0) {
        var k = st.key[st.col], pairs = [];
        for (var i = st.col; i < n; i += st.key.length) pairs.push(st.msg[i] + '→' + enc(st.msg[i], k));
        readout.textContent = 'k = ' + k + ' (' + val(k) + '):   ' + pairs.join('   ');
        note.appendChild(document.createTextNode('כל האותיות המסומנות הוצפנו עם אותה אות מפתח, '));
        note.appendChild(ltr(k));
        note.appendChild(document.createTextNode(', כלומר באותה הזזה של ' + shiftOf(k) + ' מקומות. העמודה הזאת היא צופן קיסר אחד, ולכן אפשר לשבור אותה לבד.'));
        return;
      }
      if (st.pos === 0) {
        readout.textContent = 'c = m + k  (mod 26),   A=1 … Z=26';
        note.textContent = 'לחצו על "האות הבאה": כל אות בהודעה מתחברת עם אות המפתח שמעליה. המפתח חוזר על עצמו לאורך כל ההודעה.';
        return;
      }
      var p = st.pos - 1, m = st.msg[p], kk = keyAt(p), sum = val(m) + val(kk), c = enc(m, kk);
      readout.textContent = m + '(' + val(m) + ') + ' + kk + '(' + val(kk) + ') = ' + sum +
        (sum > 26 ? ' ≡ ' + (sum - 26) : '') + '  →  ' + c;
      if (st.pos < n) {
        note.appendChild(document.createTextNode('אות ' + st.pos + ' מתוך ' + n + ': '));
        note.appendChild(ltr(m));
        note.appendChild(document.createTextNode(' חוברה עם אות המפתח '));
        note.appendChild(ltr(kk));
        note.appendChild(document.createTextNode(' ויצאה '));
        note.appendChild(ltr(c));
        note.appendChild(document.createTextNode('.' + (sum > 26 ? ' הסכום עבר את 26, אז חוזרים להתחלת האלפבית.' : '')));
        return;
      }
      /* whole message done: show one plaintext letter that became several ciphertext letters */
      var best = null;
      for (var a = 0; a < n && !best; a++) {
        var outs = [];
        for (var b = 0; b < n; b++) {
          if (st.msg[b] === st.msg[a]) {
            var cc = enc(st.msg[b], keyAt(b));
            if (outs.indexOf(cc) < 0) outs.push(cc);
          }
        }
        if (outs.length > 1) best = { m: st.msg[a], outs: outs };
      }
      if (best) {
        note.appendChild(document.createTextNode('ההודעה כולה מוצפנת. אותה אות, '));
        note.appendChild(ltr(best.m));
        note.appendChild(document.createTextNode(', יצאה כמה אותיות שונות ('));
        note.appendChild(ltr(best.outs.join(', ')));
        note.appendChild(document.createTextNode('), לפי אות המפתח שמעליה. עכשיו בחרו אות מפתח כדי לראות את העמודה שלה.'));
      } else {
        note.textContent = 'ההודעה כולה מוצפנת. עכשיו בחרו אות מפתח כדי לראות את כל האותיות שהוצפנו איתה.';
      }
    }

    function render() {
      stepBtn.disabled = st.pos >= st.msg.length;
      allBtn.disabled = st.pos >= st.msg.length;
      renderGrid();
      renderCols();
      renderText();
    }

    function onInput() {
      var k = clean(keyIn.value, MAX_KEY), m = clean(msgIn.value, MAX_MSG);
      if (keyIn.value !== k) keyIn.value = k;
      if (msgIn.value !== m) msgIn.value = m;
      if (!k || !m) return;          /* keep the last good state while the field is empty */
      st.key = k; st.msg = m; st.pos = 0; st.col = -1;
      render();
    }
    keyIn.addEventListener('input', onInput);
    msgIn.addEventListener('input', onInput);
    keyIn.addEventListener('blur', function () { if (!keyIn.value) keyIn.value = st.key; });
    msgIn.addEventListener('blur', function () { if (!msgIn.value) msgIn.value = st.msg; });

    stepBtn.addEventListener('click', function () {
      st.col = -1;
      if (st.pos < st.msg.length) st.pos++;
      render();
      if (stepBtn.disabled) resetBtn.focus();   /* the pressed button just became disabled */
    });
    allBtn.addEventListener('click', function () {
      st.col = -1; st.pos = st.msg.length; render(); resetBtn.focus();
    });
    resetBtn.addEventListener('click', function () {
      st = { key: DEF_KEY, msg: DEF_MSG, pos: 0, col: -1 };
      keyIn.value = DEF_KEY; msgIn.value = DEF_MSG;
      render();
    });

    render();
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    document.querySelectorAll('.viz[data-viz="' + NAME + '"]').forEach(build);
  }
  /* build after the page engine has run, so it leaves these tables alone */
  if (document.readyState === 'complete') start();
  else {
    document.addEventListener('DOMContentLoaded', start);
    window.addEventListener('load', start);
  }
})();
