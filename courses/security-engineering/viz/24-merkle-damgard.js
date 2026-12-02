/* 24 · בניית Merkle-Damgård צעד אחרי צעד, ומה קורה כשמשנים בלוק אחד (c4-crypto-4.pdf, עמ׳ 16) */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="24-merkle-damgard"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var SUB = ['₀', '₁', '₂', '₃', '₄'];
  var BLOCKS = ['m[0]', 'm[1]', 'm[2]', 'm[3] || PB'];
  var STEPS = BLOCKS.length;
  var W = 320, ROW = 64, BOXH = 32, TOP = 12;
  var H = TOP + STEPS * ROW + BOXH + 12;
  function rowY(r) { return TOP + r * ROW; }

  function svg(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (style) e.setAttribute('style', style);
    return e;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(text, cls) {
    var b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    return b;
  }

  var monoText = 'font-family: var(--font-mono); font-size: 13px; fill: var(--ink);';
  var boxBase = 'stroke-width: 1.5; transition: fill .22s var(--ease-out), stroke .22s var(--ease-out);';
  var fade = 'transition: opacity .22s var(--ease-out);';

  // ---- stage ----
  var stage = el('div', 'viz-stage');
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'שרשרת Merkle-Damgård: IV, ארבע הפעלות של פונקציית הדחיסה h וארבעה בלוקים' },
    'max-width: 400px; margin: 0 auto;');
  var defs = svg('defs', {});
  var marker = svg('marker', { id: 'viz24-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5',
    markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
  marker.appendChild(svg('path', { d: 'M0 0 L10 5 L0 10 z' }, 'fill: var(--ink-soft);'));
  defs.appendChild(marker);
  s.appendChild(defs);

  function arrow(x1, y1, x2, y2) {
    var a = svg('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'marker-end': 'url(#viz24-arrow)' },
      'stroke: var(--ink-soft); stroke-width: 1.4;' + fade);
    s.appendChild(a);
    return a;
  }
  function box(x, y, w, label) {
    var g = svg('g', {}, fade);
    var r = svg('rect', { x: x, y: y, width: w, height: BOXH, rx: 8 }, boxBase);
    var t = svg('text', { x: x + w / 2, y: y + BOXH / 2 + 4.5, 'text-anchor': 'middle' }, monoText);
    t.textContent = label;
    g.appendChild(r); g.appendChild(t);
    s.appendChild(g);
    return { g: g, r: r, t: t };
  }

  var vals = [], hs = [], blocks = [], inArrows = [], blkArrows = [], outArrows = [];
  for (var r = 0; r <= STEPS; r++) vals.push(box(8, rowY(r), 100, ''));
  for (var i = 0; i < STEPS; i++) {
    hs.push(box(138, rowY(i), 44, 'h'));
    blocks.push(box(212, rowY(i), 100, BLOCKS[i]));
    inArrows.push(arrow(108, rowY(i) + BOXH / 2, 136, rowY(i) + BOXH / 2));
    blkArrows.push(arrow(212, rowY(i) + BOXH / 2, 184, rowY(i) + BOXH / 2));
    outArrows.push(arrow(150, rowY(i) + BOXH, 78, rowY(i + 1) - 2));
  }
  var hm = svg('text', { x: 120, y: rowY(STEPS) + BOXH / 2 + 4.5 }, monoText + fade);
  hm.textContent = '= H(m)';
  s.appendChild(hm);
  stage.appendChild(s);
  root.appendChild(stage);

  // ---- controls ----
  var readout = el('div', 'viz-readout');
  root.appendChild(readout);

  var controls = el('div', 'viz-controls');
  var stepBtn = button('צעד', 'primary');
  var resetBtn = button('איפוס');
  controls.appendChild(stepBtn); controls.appendChild(resetBtn);
  root.appendChild(controls);

  var changeRow = el('div', 'viz-controls');
  changeRow.setAttribute('role', 'group');
  changeRow.setAttribute('aria-label', 'שינוי בלוק בהודעה');
  changeRow.appendChild(el('span', 'viz-label', 'שנו בלוק:'));
  var toggles = [];
  for (var j = 0; j < STEPS; j++) {
    var b = button('m[' + j + ']');
    b.setAttribute('aria-pressed', 'false');
    b.dir = 'ltr';
    (function (idx, btn) {
      btn.addEventListener('click', function () {
        changed[idx] = !changed[idx];
        render();
      });
    })(j, b);
    toggles.push(b);
    changeRow.appendChild(b);
  }
  root.appendChild(changeRow);

  var note = el('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  // ---- state ----
  var step = 0;
  var changed = [false, false, false, false];

  function firstChanged() {
    for (var k = 0; k < STEPS; k++) if (changed[k]) return k;
    return -1;
  }
  // H_r differs from the original when some block before it changed
  function isPrimed(r) { var f = firstChanged(); return f >= 0 && r > f; }
  function hName(r) { return r === 0 ? 'IV' : 'H' + SUB[r] + (isPrimed(r) ? '′' : ''); }
  function blockName(k) {
    return changed[k] ? BLOCKS[k].replace('m[', 'm′[') : BLOCKS[k];
  }

  function paint(b, state) {
    // state: 'pending' | 'done' | 'hot' | 'changed'
    b.g.style.opacity = state === 'pending' ? '.35' : '1';
    b.r.style.fill = state === 'hot' ? 'var(--hl-soft)' : 'var(--surface-2)';
    b.r.style.stroke = state === 'changed' ? 'var(--err)' : state === 'hot' ? 'var(--hl-deep)' : 'var(--line)';
    b.r.style.strokeDasharray = state === 'pending' ? '4 4' : 'none';
  }

  function render() {
    for (var r = 0; r <= STEPS; r++) {
      var done = r <= step;
      vals[r].t.textContent = done ? hName(r) : '?';
      paint(vals[r], !done ? 'pending' : isPrimed(r) ? 'changed' : (r === step && r > 0) ? 'hot' : 'done');
    }
    for (var k = 0; k < STEPS; k++) {
      var used = k < step;
      hs[k].t.textContent = 'h';
      paint(hs[k], k === step - 1 ? 'hot' : used ? 'done' : 'pending');
      blocks[k].t.textContent = blockName(k);
      paint(blocks[k], changed[k] ? 'changed' : used ? 'done' : 'pending');
      inArrows[k].style.opacity = used ? '1' : '.3';
      blkArrows[k].style.opacity = used ? '1' : '.3';
      outArrows[k].style.opacity = used ? '1' : '.3';
      toggles[k].setAttribute('aria-pressed', changed[k] ? 'true' : 'false');
    }
    hm.style.opacity = step === STEPS ? '1' : '.3';
    stepBtn.disabled = step === STEPS;

    var lines = ['H' + SUB[0] + ' = IV   (fixed)'];
    for (var n = 1; n <= step; n++) {
      lines.push(hName(n) + ' = h(' + (n === 1 ? 'H' + SUB[0] : hName(n - 1)) + ', ' + blockName(n - 1) + ')');
    }
    if (step === STEPS) lines.push('H(m) = ' + hName(STEPS));
    readout.textContent = lines.join('\n');

    var f = firstChanged();
    var text;
    if (step === 0) {
      text = 'השרשרת מתחילה מ-IV קבוע, זהה תמיד. לחצו "צעד" כדי להפעיל את h על הבלוק הראשון.';
    } else if (step < STEPS) {
      text = 'צעד ' + step + ': h מקבלת את משתנה השרשור ' + hName(step - 1) +
        ' ואת הבלוק ' + blockName(step - 1) + ', ומחזירה את ' + hName(step) + '.';
    } else {
      text = 'בבלוק האחרון יש בלוק ריפוד PB: 1000…0 ואחריו אורך ההודעה ב-64 ביט. מה שיוצא, ' + hName(STEPS) + ', הוא הגיבוב H(m).';
    }
    if (f >= 0) {
      text += ' שיניתם את m[' + f + ']: משתנה השרשור שיוצא ממנו וכל מה שאחריו, עד H(m), יוצאים אחרים (מסומנים בגרש). מה שלפניו לא משתנה.';
    }
    note.textContent = text;
  }

  stepBtn.addEventListener('click', function () {
    if (step < STEPS) step++;
    render();
  });
  resetBtn.addEventListener('click', function () {
    step = 0;
    changed = [false, false, false, false];
    render();
  });

  render();
})();
