/* One Time Pad, bit by bit, on the lecture's example (c1-crypto-1.pdf p.18–19):
   msg 0010111, key 1011010, CT 1001101. Three views: encrypt (c = m ⊕ k), decrypt (k ⊕ c),
   and "a known pair gives the key" (m ⊕ c = k). Tap a bit to flip it. */
(function () {
  'use strict';
  var NAME = '05-otp-xor';
  var DEF_M = [0, 0, 1, 0, 1, 1, 1];
  var DEF_K = [1, 0, 1, 1, 0, 1, 0];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function ltr(text) { var s = el('span', null, text); s.dir = 'ltr'; s.style.whiteSpace = 'nowrap'; return s; }
  function xor(a, b) { return a.map(function (x, i) { return x ^ b[i]; }); }
  function str(a) { return a.join(''); }

  var MODES = [
    { id: 'enc', label: 'הצפנה' },
    { id: 'dec', label: 'פענוח' },
    { id: 'key', label: 'גילוי המפתח' }
  ];

  function build(root) {
    var st, flash = -1, last = null;
    function fresh() { st = { m: DEF_M.slice(), k: DEF_K.slice(), k2: DEF_K.slice(), mode: 'enc' }; }
    fresh();

    var seg = el('div', 'viz-row');
    seg.style.gap = '.4rem';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'מה מחשבים');
    var segBtns = MODES.map(function (md) {
      var b = el('button', 'viz-btn', md.label);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (st.mode === md.id) return;
        st.mode = md.id;
        if (md.id === 'dec') st.k2 = st.k.slice();   /* decrypt with the same key first */
        flash = -1; last = null;
        render();
      });
      seg.appendChild(b);
      return b;
    });

    var stage = el('div', 'viz-stage');
    stage.style.marginTop = '.8rem';
    var readout = el('div', 'viz-readout');
    var note = el('p', 'viz-note');
    note.setAttribute('aria-live', 'polite');
    var ctr = el('div', 'viz-controls');
    var resetBtn = el('button', 'viz-btn', 'איפוס לדוגמה מהשקף');
    resetBtn.type = 'button';
    ctr.appendChild(resetBtn);

    root.appendChild(seg);
    root.appendChild(stage);
    root.appendChild(readout);
    root.appendChild(note);
    root.appendChild(ctr);

    var flashTimer = 0;
    function bitButton(arr, i, rowName, rowKey) {
      var td = el('td');
      td.style.padding = '0';
      var b = el('button', 'viz-btn', String(arr[i]));
      b.type = 'button';
      b.style.cssText += ';width:100%;min-width:1.6rem;padding:0;border:0;border-radius:0;background:transparent;font-family:var(--font-mono);font-size:inherit;font-weight:700;text-decoration:underline dotted;text-underline-offset:3px';
      b.setAttribute('aria-label', rowName + ', ביט ' + (i + 1) + ': ' + arr[i] + '. הקשה הופכת אותו');
      b.dataset.row = rowKey; b.dataset.i = i;
      b.addEventListener('click', function () {
        arr[i] ^= 1;
        flash = i; last = rowKey;
        render();
        var again = stage.querySelector('button[data-row="' + rowKey + '"][data-i="' + i + '"]');
        if (again) again.focus();
        clearTimeout(flashTimer);
        flashTimer = setTimeout(function () {
          flash = -1;
          stage.querySelectorAll('td.is-hot').forEach(function (c) { c.classList.remove('is-hot'); });
        }, 900);
      });
      td.appendChild(b);
      return td;
    }
    function textRow(arr, cls, hot) {
      return arr.map(function (v, i) {
        var td = el('td', null, String(v));
        td.style.height = '40px';
        var c = cls ? cls(i) : '';
        if (hot && i === flash) c = (c ? c + ' ' : '') + 'is-hot';
        if (c) td.className = c;
        return td;
      });
    }

    function row(tb, label, cells) {
      var tr = el('tr');
      var th = el('th', null, label); th.scope = 'row';
      th.style.whiteSpace = 'nowrap';
      tr.appendChild(th);
      cells.forEach(function (c) { tr.appendChild(c); });
      tb.appendChild(tr);
    }

    function render() {
      segBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', MODES[i].id === st.mode ? 'true' : 'false'); });
      var c = xor(st.m, st.k);
      stage.textContent = '';
      var t = el('table', 'viz-table');
      var tb = el('tbody');
      var i;
      note.textContent = '';

      if (st.mode === 'enc') {
        row(tb, 'm', st.m.map(function (_, j) { return bitButton(st.m, j, 'הודעה', 'm'); }));
        row(tb, 'k', st.k.map(function (_, j) { return bitButton(st.k, j, 'מפתח', 'k'); }));
        row(tb, 'c', textRow(c, null, true));
        readout.textContent = 'c = m ⊕ k = ' + str(c);
        if (flash >= 0) {
          note.textContent = 'הפכתם ביט ' + (last === 'm' ? 'בהודעה' : 'במפתח') + ' בעמודה ' + (flash + 1) +
            ', ורק הביט שמתחתיו בטקסט המוצפן השתנה. כל עמודה מחושבת לבד.';
        } else {
          note.textContent = 'בכל עמודה: שני ביטים שווים נותנים 0, שני ביטים שונים נותנים 1. הקישו על ביט בהודעה או במפתח כדי להפוך אותו.';
        }
      } else if (st.mode === 'dec') {
        var back = xor(c, st.k2), wrong = 0;
        for (i = 0; i < back.length; i++) if (back[i] !== st.m[i]) wrong++;
        row(tb, 'c', textRow(c));
        row(tb, 'k', st.k2.map(function (_, j) { return bitButton(st.k2, j, 'מפתח הפענוח', 'k2'); }));
        row(tb, 'k⊕c', textRow(back, function (j) { return back[j] === st.m[j] ? 'is-good' : 'is-bad'; }, true));
        row(tb, 'm', textRow(st.m));
        readout.textContent = 'k ⊕ c = ' + str(back) + (wrong ? '   ≠ m' : '   = m');
        if (!wrong) {
          note.appendChild(document.createTextNode('פענוח עם אותו מפתח: '));
          note.appendChild(ltr('k ⊕ (k ⊕ m) = m'));
          note.appendChild(document.createTextNode('. המפתח מבטל את עצמו ויוצאת בדיוק ההודעה. נסו להפוך ביט במפתח.'));
        } else {
          note.textContent = 'מפתח הפענוח שונה מהמפתח המקורי ' + (wrong === 1 ? 'בביט אחד' : 'ב-' + wrong + ' ביטים') +
            ', ובדיוק ' + (wrong === 1 ? 'הביט הזה יצא הפוך' : 'הביטים האלה יצאו הפוכים') + ' בהודעה. רק המפתח הנכון מחזיר אותה.';
        }
      } else {
        var kk = xor(st.m, c);
        row(tb, 'm', st.m.map(function (_, j) { return bitButton(st.m, j, 'הודעה ידועה', 'm'); }));
        row(tb, 'c', textRow(c, null, true));
        row(tb, 'm⊕c', textRow(kk, function () { return 'is-good'; }, true));
        readout.textContent = 'm ⊕ c = ' + str(kk) + '   = k';
        note.textContent = 'מי שמכיר הודעה ואת ההצפנה שלה מקבל את כל המפתח בפעולה אחת. גם אם תשנו את ההודעה, יוצא תמיד אותו מפתח, ולכן משתמשים בו פעם אחת בלבד.';
      }
      t.appendChild(tb);
      stage.appendChild(t);
    }

    resetBtn.addEventListener('click', function () {
      fresh(); flash = -1; last = null; clearTimeout(flashTimer); render();
    });

    render();
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    document.querySelectorAll('.viz[data-viz="' + NAME + '"]').forEach(build);
  }
  /* build after the page engine has run, so it leaves this table alone */
  if (document.readyState === 'complete') start();
  else {
    document.addEventListener('DOMContentLoaded', start);
    window.addEventListener('load', start);
  }
})();
