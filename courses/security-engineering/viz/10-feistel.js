/* Feistel rounds forward and back, on the page's small example (block 6):
   halves of 4 bits, f(x) = x AND 0011 (not invertible), L0 = 1010, R0 = 0110.
   Encrypt:  L_i = R_{i-1},  R_i = f(R_{i-1}) ⊕ L_{i-1}        (c2-crypto-2.pdf p.11)
   Decrypt:  R_{i-1} = L_i,  L_{i-1} = f(L_i) ⊕ R_i             (c2-crypto-2.pdf p.12–13)
   With more than one round, the same f is used in every round. */
(function () {
  'use strict';
  var NAME = '10-feistel';
  var DEF_L = 10, DEF_R = 6, DEF_D = 1;     /* 1010, 0110, one round */
  var NS = 'http://www.w3.org/2000/svg';
  var SUB = '₀₁₂₃';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';

  function f(x) { return x & 3; }
  function b4(x) { return ('000' + x.toString(2)).slice(-4); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function sv(tag, attrs, style, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (style) e.setAttribute('style', style);
    if (text != null) e.textContent = text;
    return e;
  }
  /* a sentence made of Hebrew strings and LTR pieces ({l: '...'}) */
  function say(node, parts) {
    node.textContent = '';
    parts.forEach(function (p) {
      if (typeof p === 'string') node.appendChild(document.createTextNode(p));
      else { var s = el('span', null, p.l); s.dir = 'ltr'; s.style.whiteSpace = 'nowrap'; node.appendChild(s); }
    });
  }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function build(root) {
    var st;
    function fresh(L, R, d) {
      st = { d: d, enc: [{ L: L, R: R }], dec: {}, decDone: 0 };
    }
    fresh(DEF_L, DEF_R, DEF_D);
    function encDone() { return st.enc.length - 1; }

    /* ---- inputs: the bits of L0 and R0, and the number of rounds ---- */
    var inRow = el('div', 'viz-row');
    var bitBtns = { L: [], R: [] };
    ['L', 'R'].forEach(function (half) {
      var g = el('div', 'viz-row');
      g.style.gap = '.3rem';
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', 'הביטים של ' + half + '0');
      var lab = el('span', 'viz-label', half + SUB[0]);
      lab.dir = 'ltr';
      g.appendChild(lab);
      var box = el('span');
      box.dir = 'ltr';
      box.style.display = 'inline-flex';
      box.style.gap = '.25rem';
      for (var i = 0; i < 4; i++) {
        var b = el('button', 'viz-btn');
        b.type = 'button';
        b.style.cssText += ';min-width:2.2rem;padding:0 .3rem;font-family:var(--font-mono)';
        (function (bit) {
          b.addEventListener('click', function () {
            var L = st.enc[0].L, R = st.enc[0].R, mask = 8 >> bit;
            if (half === 'L') L ^= mask; else R ^= mask;
            fresh(L, R, st.d);
            render();
          });
        })(i);
        bitBtns[half].push(b);
        box.appendChild(b);
      }
      g.appendChild(box);
      inRow.appendChild(g);
    });
    var dRow = el('div', 'viz-row');
    dRow.style.gap = '.3rem';
    dRow.setAttribute('role', 'group');
    dRow.setAttribute('aria-label', 'מספר הסבבים');
    dRow.appendChild(el('span', 'viz-label', 'סבבים:'));
    var dBtns = [1, 2, 3].map(function (n) {
      var b = el('button', 'viz-btn', String(n));
      b.type = 'button';
      b.style.minWidth = '2.6rem';
      b.addEventListener('click', function () { fresh(st.enc[0].L, st.enc[0].R, n); render(); });
      dRow.appendChild(b);
      return b;
    });
    inRow.appendChild(dRow);

    /* ---- the drawing of one round ---- */
    var stage = el('div', 'viz-stage');
    stage.style.marginTop = '.8rem';
    var svg = sv('svg', { viewBox: '0 0 300 198', role: 'img' });
    svg.style.maxWidth = '420px';
    svg.style.margin = '0 auto';
    var wire = 'stroke:var(--ink-soft);stroke-width:1.6;fill:none';
    var fwire = 'stroke:var(--accent);stroke-width:1.9;fill:none';
    var head = 'fill:var(--ink-soft)';
    var fhead = 'fill:var(--accent)';
    /* wiring for encryption; decryption is its mirror image (slide p.13) */
    var wires = sv('g', {});
    [
      ['line', { x1: 75, y1: 50, x2: 75, y2: 63 }, wire],
      ['polygon', { points: '75,65 71,58 79,58' }, head],
      ['line', { x1: 225, y1: 50, x2: 225, y2: 105 }, wire],
      ['line', { x1: 225, y1: 74, x2: 180, y2: 74 }, fwire],
      ['polygon', { points: '177,74 184,70 184,78' }, fhead],
      ['line', { x1: 124, y1: 74, x2: 88, y2: 74 }, fwire],
      ['polygon', { points: '85,74 92,70 92,78' }, fhead],
      ['line', { x1: 75, y1: 83, x2: 75, y2: 105 }, wire],
      ['polyline', { points: '75,105 225,138 225,146' }, wire],
      ['polygon', { points: '225,149 221,142 229,142' }, head],
      ['polyline', { points: '225,105 75,138 75,146' }, wire],
      ['polygon', { points: '75,149 71,142 79,142' }, head],
      ['circle', { cx: 75, cy: 74, r: 9 }, 'fill:var(--surface);stroke:var(--accent);stroke-width:1.9'],
      ['line', { x1: 66, y1: 74, x2: 84, y2: 74 }, fwire],
      ['line', { x1: 75, y1: 65, x2: 75, y2: 83 }, fwire]
    ].forEach(function (p) { wires.appendChild(sv(p[0], p[1], p[2])); });
    svg.appendChild(wires);
    svg.appendChild(sv('rect', { x: 124, y: 62, width: 52, height: 24, rx: 5 }, 'fill:var(--tint);stroke:var(--accent);stroke-width:1.6'));
    svg.appendChild(sv('text', { x: 150, y: 79, 'text-anchor': 'middle', 'font-size': 15, 'font-style': 'italic' }, 'fill:var(--ink);font-family:var(--font-mono)', 'f'));
    var fVal = sv('text', { y: 67, 'text-anchor': 'middle', 'font-size': 10 }, 'fill:var(--accent-ink);font-family:var(--font-mono);font-weight:600');
    svg.appendChild(fVal);

    function box(parent, x, y) {
      var r = sv('rect', { x: x, y: y, width: 84, height: 28, rx: 6 });
      var t = sv('text', { x: x + 42, y: y + 19.5, 'text-anchor': 'middle', 'font-size': 16 }, 'fill:var(--ink);font-family:var(--font-mono)');
      parent.appendChild(r); parent.appendChild(t);
      return { r: r, t: t };
    }
    var topL = box(svg, 33, 22), topR = box(svg, 183, 22);
    var botG = sv('g', {});
    var botL = box(botG, 33, 150), botR = box(botG, 183, 150);
    svg.appendChild(botG);
    var labTL = sv('text', { x: 75, y: 15, 'text-anchor': 'middle', 'font-size': 11 }, 'fill:var(--ink-soft);font-family:var(--font-mono)');
    var labTR = sv('text', { x: 225, y: 15, 'text-anchor': 'middle', 'font-size': 11 }, 'fill:var(--ink-soft);font-family:var(--font-mono)');
    var labBL = sv('text', { x: 75, y: 194, 'text-anchor': 'middle', 'font-size': 11 }, 'fill:var(--ink-soft);font-family:var(--font-mono)');
    var labBR = sv('text', { x: 225, y: 194, 'text-anchor': 'middle', 'font-size': 11 }, 'fill:var(--ink-soft);font-family:var(--font-mono)');
    [labTL, labTR, labBL, labBR].forEach(function (t) { svg.appendChild(t); });
    stage.appendChild(svg);

    var table = el('div', 'viz-stage');
    var note = el('p', 'viz-note');
    note.setAttribute('aria-live', 'polite');
    var ctr = el('div', 'viz-controls');
    var stepBtn = el('button', 'viz-btn primary'); stepBtn.type = 'button';
    var resetBtn = el('button', 'viz-btn', 'איפוס לדוגמה'); resetBtn.type = 'button';
    ctr.appendChild(stepBtn); ctr.appendChild(resetBtn);

    root.appendChild(inRow);
    root.appendChild(stage);
    root.appendChild(table);
    root.appendChild(note);
    root.appendChild(ctr);

    var plain = 'fill:var(--surface-2);stroke:var(--line);stroke-width:1.2';
    var fresh_ = 'fill:var(--hl-soft);stroke:var(--hl-deep);stroke-width:1.4';
    var good = 'fill:var(--surface-2);stroke:var(--ok);stroke-width:1.8';

    function drawRound() {
      var e = encDone(), dec = st.decDone > 0;
      var i, top, bot, fv, back;
      if (dec) {
        i = st.d - st.decDone + 1;                 /* the step goes from index i to i-1 */
        top = st.dec[i]; bot = st.dec[i - 1]; fv = f(top.L);
        wires.setAttribute('transform', 'translate(300 0) scale(-1 1)');
        fVal.setAttribute('x', 196);
        labTL.textContent = 'L' + SUB[i]; labTR.textContent = 'R' + SUB[i];
        labBL.textContent = 'L' + SUB[i - 1]; labBR.textContent = 'R' + SUB[i - 1];
        back = st.enc[i - 1];
      } else {
        i = Math.max(1, e);
        top = st.enc[i - 1]; bot = e ? st.enc[i] : null; fv = f(top.R);
        wires.removeAttribute('transform');
        fVal.setAttribute('x', 104);
        labTL.textContent = 'L' + SUB[i - 1]; labTR.textContent = 'R' + SUB[i - 1];
        labBL.textContent = 'L' + SUB[i]; labBR.textContent = 'R' + SUB[i];
      }
      topL.t.textContent = b4(top.L); topR.t.textContent = b4(top.R);
      topL.r.setAttribute('style', plain); topR.r.setAttribute('style', plain);
      fVal.textContent = bot ? b4(fv) : '';
      botL.t.textContent = bot ? b4(bot.L) : '····';
      botR.t.textContent = bot ? b4(bot.R) : '····';
      var match = back && bot && back.L === bot.L && back.R === bot.R;
      botL.r.setAttribute('style', bot ? (match ? good : fresh_) : plain);
      botR.r.setAttribute('style', bot ? (match ? good : fresh_) : plain);
      svg.setAttribute('aria-label', dec
        ? 'סבב פענוח: L' + i + ' נכנס ל-f, התוצאה עוברת XOR עם R' + i + ' ונותנת L' + (i - 1) + ', ו-L' + i + ' עובר להיות R' + (i - 1)
        : 'סבב הצפנה: R' + (i - 1) + ' נכנס ל-f, התוצאה עוברת XOR עם L' + (i - 1) + ' ונותנת R' + i + ', ו-R' + (i - 1) + ' עובר להיות L' + i);
    }

    function drawTable() {
      table.textContent = '';
      var t = el('table', 'viz-table');
      t.style.width = 'auto';
      var tb = el('tbody');
      var h1 = el('tr');
      h1.appendChild(el('th'));
      var a = el('th', null, 'הצפנה ↓'); a.colSpan = 2; a.scope = 'colgroup'; h1.appendChild(a);
      var b = el('th', null, 'פענוח ↑'); b.colSpan = 2; b.scope = 'colgroup'; h1.appendChild(b);
      tb.appendChild(h1);
      var h2 = el('tr');
      ['i', 'L', 'R', 'L', 'R'].forEach(function (s) { var th = el('th', null, s); th.scope = 'col'; h2.appendChild(th); });
      tb.appendChild(h2);
      var e = encDone();
      var lastDec = st.decDone ? st.d - st.decDone : -1;
      for (var i = 0; i <= st.d; i++) {
        var tr = el('tr');
        var th = el('th', null, String(i)); th.scope = 'row'; tr.appendChild(th);
        var en = i <= e ? st.enc[i] : null;
        var de = st.dec[i] || null;
        var hotEnc = !st.decDone && e > 0 && i === e;
        [en && b4(en.L), en && b4(en.R)].forEach(function (v) {
          var td = el('td', hotEnc ? 'is-hot' : null, v || '·'); tr.appendChild(td);
        });
        [de && b4(de.L), de && b4(de.R)].forEach(function (v) {
          var cls = [];
          if (de && en && de.L === en.L && de.R === en.R && i < st.d) cls.push('is-good');
          if (i === lastDec) cls.push('is-hot');
          var td = el('td', cls.join(' ') || null, v || '·'); tr.appendChild(td);
        });
        tb.appendChild(tr);
      }
      t.appendChild(tb);
      table.appendChild(t);
    }

    function drawText() {
      var e = encDone(), d = st.d;
      if (st.decDone >= d) {
        stepBtn.textContent = 'הושלם';
        stepBtn.disabled = true;
      } else if (e < d) {
        stepBtn.textContent = 'סבב הצפנה ' + (e + 1);
        stepBtn.disabled = false;
      } else {
        stepBtn.textContent = 'סבב פענוח ' + (st.decDone + 1);
        stepBtn.disabled = false;
      }
      var s0 = st.enc[0];
      if (!e) {
        say(note, ['לחצו על "סבב הצפנה 1": ', { l: 'R₀' }, ' עובר כמו שהוא להיות ', { l: 'L₁' }, ', ובמקביל ',
          { l: 'f(R₀)' }, ' עובר XOR עם ', { l: 'L₀' }, ' ונותן את ', { l: 'R₁' }, '.']);
        return;
      }
      if (!st.decDone) {
        var p = st.enc[e - 1], c = st.enc[e], twin = p.R ^ 8;
        say(note, ['סבב ' + e + ': ', { l: 'L' + SUB[e] + ' = R' + SUB[e - 1] + ' = ' + b4(c.L) }, ', ו-',
          { l: 'R' + SUB[e] + ' = ' + b4(f(p.R)) + ' ⊕ ' + b4(p.L) + ' = ' + b4(c.R) }, '. שימו לב: ',
          { l: 'f(' + b4(p.R) + ') = f(' + b4(twin) + ') = ' + b4(f(p.R)) }, ', אז את f אי אפשר להפוך.' +
          (e === d ? ' ובכל זאת, לחצו על "סבב פענוח 1".' : '')]);
        return;
      }
      var i = d - st.decDone + 1, top = st.dec[i], bot = st.dec[i - 1];
      if (st.decDone < d) {
        say(note, ['פענוח: ', { l: 'R' + SUB[i - 1] + ' = L' + SUB[i] + ' = ' + b4(bot.R) }, ', ו-',
          { l: 'L' + SUB[i - 1] + ' = f(L' + SUB[i] + ') ⊕ R' + SUB[i] + ' = ' + b4(f(top.L)) + ' ⊕ ' + b4(top.R) + ' = ' + b4(bot.L) },
          '. אותה f, מחושבת שוב קדימה. אלה בדיוק הערכים של שורה ' + (i - 1) + ' בהצפנה.']);
      } else {
        say(note, ['הפענוח חוזר בדיוק ל-', { l: '(L₀, R₀) = (' + b4(s0.L) + ', ' + b4(s0.R) + ')' },
          (d > 1 ? ', דרך אותם ערכי ביניים בסדר הפוך' : ''), ', בלי להפוך את f אף פעם. לכן f יכולה להיות כל פונקציה.']);
      }
    }

    function render() {
      ['L', 'R'].forEach(function (half) {
        var v = st.enc[0][half];
        bitBtns[half].forEach(function (b, i) {
          var bit = (v >> (3 - i)) & 1;
          b.textContent = String(bit);
          b.setAttribute('aria-label', half + '0, ביט ' + (i + 1) + ': ' + bit + '. הקשה הופכת אותו ומתחילה מחדש');
        });
      });
      dBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i + 1 === st.d ? 'true' : 'false'); });
      drawRound();
      drawTable();
      drawText();
    }

    function reveal() {
      if (reduced() || !botG.animate) return;
      botG.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 220, easing: EASE });
    }

    stepBtn.addEventListener('click', function () {
      var e = encDone();
      if (e < st.d) {
        var p = st.enc[e];
        st.enc.push({ L: p.R, R: f(p.R) ^ p.L });
        if (e + 1 === st.d) st.dec[st.d] = st.enc[st.d];
      } else if (st.decDone < st.d) {
        var i = st.d - st.decDone, c = st.dec[i];
        st.dec[i - 1] = { L: f(c.L) ^ c.R, R: c.L };
        st.decDone++;
      }
      render();
      reveal();
      if (stepBtn.disabled) resetBtn.focus();
    });
    resetBtn.addEventListener('click', function () { fresh(DEF_L, DEF_R, DEF_D); render(); });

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
