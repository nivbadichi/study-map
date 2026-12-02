/* The first register of A5/1 as drawn in the lecture (c1-crypto-1.pdf p.29, 31):
   19 cells (0…18); cells 18, 17, 16, 13 go into XOR and the result comes back into cell 0;
   the top bit (cell 18) is the output. The seed is the starting value of the cells. */
(function () {
  'use strict';
  var NAME = '07-lfsr-a5';
  var N = 19;
  var TAPS = [18, 17, 16, 13];
  var DEF_SEED = '1001011100101101011';   /* an example seed (the slide gives none) */
  var NS = 'http://www.w3.org/2000/svg';
  var CW = 16, CH = 22, X0 = 24, CY = 48;
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function sv(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (style) e.setAttribute('style', style);
    return e;
  }
  var W = 358;
  function mx(x) { return W - x; }      /* drawn like the slide: cell 0 on the right, 18 on the left */
  function cx(i) { return mx(X0 + i * CW + CW / 2); }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function build(root) {
    var st, timer = 0;
    function fresh(seed) {
      st = { s: seed.split('').reverse().map(Number), out: [], steps: 0, used: null, fb: null, burst: false };
    }
    fresh(DEF_SEED);

    /* drawing */
    var stage = el('div', 'viz-stage');
    var svg = sv('svg', { viewBox: '0 0 ' + W + ' 98', role: 'img', 'aria-label': 'אוגר של 19 תאים; התאים 13, 16, 17 ו-18 מחוברים ל-XOR שחוזר לתא 0, והביט מתא 18 יוצא לפלט' });
    svg.style.maxWidth = '640px';
    svg.style.margin = '0 auto';
    var line = 'stroke:var(--ink-soft);stroke-width:1.4;fill:none';
    var tapLine = 'stroke:var(--accent);stroke-width:1.8;fill:none';
    /* feedback bus: taps up to the bus, through XOR, down and into cell 0 */
    var busY = 20, xorX = mx(212);
    TAPS.forEach(function (t) { svg.appendChild(sv('line', { x1: cx(t), y1: CY, x2: cx(t), y2: busY }, tapLine)); });
    svg.appendChild(sv('line', { x1: cx(18), y1: busY, x2: xorX - 8, y2: busY }, tapLine));
    svg.appendChild(sv('circle', { cx: xorX, cy: busY, r: 8 }, 'fill:var(--surface);stroke:var(--accent);stroke-width:1.8'));
    svg.appendChild(sv('line', { x1: xorX - 8, y1: busY, x2: xorX + 8, y2: busY }, tapLine));
    svg.appendChild(sv('line', { x1: xorX, y1: busY - 8, x2: xorX, y2: busY + 8 }, tapLine));
    svg.appendChild(sv('polyline', { points: (xorX + 8) + ',' + busY + ' ' + mx(10) + ',' + busY + ' ' + mx(10) + ',' + (CY + CH / 2) + ' ' + mx(X0 - 5) + ',' + (CY + CH / 2) }, line));
    svg.appendChild(sv('polygon', { points: mx(X0 - 1) + ',' + (CY + CH / 2) + ' ' + mx(X0 - 7) + ',' + (CY + CH / 2 - 4) + ' ' + mx(X0 - 7) + ',' + (CY + CH / 2 + 4) }, 'fill:var(--ink-soft)'));
    var fbText = sv('text', { x: mx(10 + (212 - 18) / 2), y: busY - 5, 'text-anchor': 'middle', 'font-size': 10 }, 'fill:var(--ink-soft);font-family:var(--font-mono)');
    svg.appendChild(fbText);
    /* output arrow */
    var outX = X0 + N * CW;
    svg.appendChild(sv('line', { x1: mx(outX), y1: CY + CH / 2, x2: mx(outX + 18), y2: CY + CH / 2 }, line));
    svg.appendChild(sv('polygon', { points: mx(outX + 24) + ',' + (CY + CH / 2) + ' ' + mx(outX + 17) + ',' + (CY + CH / 2 - 4) + ' ' + mx(outX + 17) + ',' + (CY + CH / 2 + 4) }, 'fill:var(--ink-soft)'));
    var outBit = sv('text', { x: mx(outX + 12), y: CY - 4, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, 'fill:var(--ink);font-family:var(--font-mono)');
    svg.appendChild(outBit);
    svg.appendChild(sv('text', { x: mx(outX + 12), y: CY + CH + 13, 'text-anchor': 'middle', 'font-size': 9 }, 'fill:var(--ink-soft);font-family:var(--font-mono)')).textContent = 'out';
    /* cells */
    var rects = [];
    for (var i = 0; i < N; i++) {
      var tap = TAPS.indexOf(i) >= 0;
      var r = sv('rect', { x: mx(X0 + (i + 1) * CW), y: CY, width: CW, height: CH });
      r.dataset.base = tap ? 'fill:var(--tint);stroke:var(--accent);stroke-width:1.6' : 'fill:var(--surface-2);stroke:var(--line);stroke-width:1';
      r.setAttribute('style', r.dataset.base);
      rects.push(r);
      svg.appendChild(r);
      if (i === 0 || tap) {
        svg.appendChild(sv('text', { x: cx(i), y: CY + CH + 13, 'text-anchor': 'middle', 'font-size': 9 }, 'fill:var(--ink-soft);font-family:var(--font-mono)')).textContent = String(i);
      }
    }
    var bitsG = sv('g', {});
    var bitTexts = [];
    for (i = 0; i < N; i++) {
      var t = sv('text', { x: cx(i), y: CY + CH / 2 + 5, 'text-anchor': 'middle', 'font-size': 14 }, 'fill:var(--ink);font-family:var(--font-mono)');
      bitTexts.push(t);
      bitsG.appendChild(t);
    }
    svg.appendChild(bitsG);
    stage.appendChild(svg);

    /* seed field */
    var seedRow = el('label', 'viz-row');
    seedRow.style.gap = '.4rem';
    seedRow.style.marginTop = '.8rem';
    seedRow.appendChild(el('span', 'viz-label', 'זרע (משמאל לימין: תאים 18 עד 0):'));
    var seedIn = el('input');
    seedIn.type = 'text'; seedIn.value = DEF_SEED; seedIn.maxLength = N; seedIn.spellcheck = false;
    seedIn.setAttribute('inputmode', 'numeric'); seedIn.setAttribute('autocomplete', 'off');
    seedIn.style.fontSize = '16px';
    seedIn.style.width = '23ch';
    seedRow.appendChild(seedIn);

    var readout = el('div', 'viz-readout');
    var note = el('p', 'viz-note');
    note.setAttribute('aria-live', 'polite');
    var ctr = el('div', 'viz-controls');
    function btn(text, cls) { var b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; ctr.appendChild(b); return b; }
    var stepBtn = btn('צעד', 'primary');
    var byteBtn = btn('8 צעדים');
    var playBtn = btn('הרצה');
    var resetBtn = btn('איפוס');

    root.appendChild(stage);
    root.appendChild(seedRow);
    root.appendChild(readout);
    root.appendChild(note);
    root.appendChild(ctr);

    function allZero() { return st.s.every(function (b) { return b === 0; }); }

    function step() {
      var used = TAPS.map(function (t) { return st.s[t]; });
      var fb = used.reduce(function (a, b) { return a ^ b; }, 0);
      st.out.push(st.s[N - 1]);
      for (var j = N - 1; j > 0; j--) st.s[j] = st.s[j - 1];
      st.s[0] = fb;
      st.used = used; st.fb = fb; st.steps++;
    }

    function slide() {
      if (reduced() || !bitsG.animate) return;
      bitsG.animate([{ transform: 'translateX(' + CW + 'px)' }, { transform: 'translateX(0)' }], { duration: 200, easing: EASE });
    }

    function render(message) {
      for (var j = 0; j < N; j++) {
        bitTexts[j].textContent = String(st.s[j]);
        rects[j].setAttribute('style', rects[j].dataset.base + (j === 0 && st.steps ? ';fill:var(--hl-soft)' : ''));
      }
      outBit.textContent = st.out.length ? String(st.out[st.out.length - 1]) : '';
      fbText.textContent = st.fb == null ? 'XOR' : 'XOR = ' + st.fb;

      var lines = ['fb = s18⊕s17⊕s16⊕s13'];
      if (st.used) lines.push('   = ' + st.used.join('⊕') + ' = ' + st.fb);
      /* at most the last 24 output bits, in bytes counted from the first output bit */
      var from = Math.max(0, st.out.length - 17);
      from -= from % 8;
      var groups = [];
      for (var g = from; g < st.out.length; g += 8) groups.push(st.out.slice(g, g + 8).join(''));
      lines.push('out (' + st.out.length + '):');
      lines.push((from > 0 ? '… ' : '') + (groups.join(' ') || '—'));
      readout.textContent = lines.join('\n');

      if (message) { note.textContent = message; return; }
      if (allZero()) {
        note.textContent = 'כל התאים 0: ה-XOR תמיד 0, והאוגר יוציא רק אפסים לתמיד. זרע של אפסים בלבד לא מצפין כלום.';
      } else if (!st.steps) {
        note.textContent = 'לחצו על "צעד": הביט מתא 18 יוצא לפלט, כל הביטים זזים תא אחד שמאלה, וה-XOR של התאים המסומנים (13, 16, 17, 18) נכנס לתא 0.';
      } else if (st.burst) {
        note.textContent = 'שמונה צעדים נתנו שמונה ביטים, בית אחד של פלט. כך CSS לוקח 8 ביטים מכל אוגר בכל פעם.';
      } else {
        note.textContent = 'צעד ' + st.steps + ': יצא הביט ' + st.out[st.out.length - 1] + ', ולתא 0 נכנס ' + st.fb +
          ', ה-XOR של ארבעת התאים המסומנים לפני הצעד.';
      }
    }

    function stopPlay() {
      clearInterval(timer); timer = 0;
      playBtn.textContent = 'הרצה';
    }

    stepBtn.addEventListener('click', function () { st.burst = false; step(); render(); slide(); });
    byteBtn.addEventListener('click', function () {
      stopPlay();
      for (var j = 0; j < 8; j++) step();
      st.burst = true; render();
    });
    playBtn.addEventListener('click', function () {
      if (timer) { stopPlay(); render(); return; }
      playBtn.textContent = 'עצירה';
      timer = setInterval(function () {
        if (!root.isConnected) { stopPlay(); return; }
        st.burst = false; step(); render(); slide();
      }, 450);
    });
    resetBtn.addEventListener('click', function () {
      var had = st.steps > 0;
      stopPlay();
      seedIn.value = DEF_SEED;
      stepBtn.disabled = byteBtn.disabled = playBtn.disabled = false;
      fresh(DEF_SEED);
      render(had ? 'האוגר חזר לאותו זרע. מכאן ייצא בדיוק אותו פלט כמו קודם: המחולל דטרמיניסטי.' : null);
    });
    seedIn.addEventListener('input', function () {
      var v = seedIn.value.replace(/[^01]/g, '').slice(0, N);
      if (v !== seedIn.value) seedIn.value = v;
      stopPlay();
      if (v.length !== N) {
        stepBtn.disabled = byteBtn.disabled = playBtn.disabled = true;
        note.textContent = 'הזרע צריך 19 ביטים, אחד לכל תא (כרגע ' + v.length + ').';
        return;
      }
      stepBtn.disabled = byteBtn.disabled = playBtn.disabled = false;
      fresh(v);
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
  if (document.readyState === 'complete') start();
  else {
    document.addEventListener('DOMContentLoaded', start);
    window.addEventListener('load', start);
  }
})();
