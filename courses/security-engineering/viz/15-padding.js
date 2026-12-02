/* 15-padding: the padding rule from the CBC slide (c2-crypto-2.pdf, p. 48).
   Blocks of 16 bytes. If n > 0 bytes are missing, add n bytes of value n; if none are missing,
   add a whole dummy block. Default: 61 bytes = m[0..2] full + m[3] with 13 bytes, like the
   slide's m[3] || pad and the page's 13-byte example. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="15-padding"]');
  if (!root) return;

  var B = 16, MIN = 1, MAX = 64, LECTURE = 61;
  var len = LECTURE;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function s(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function hex(v) { return (v < 16 ? '0' : '') + v.toString(16).toUpperCase(); }

  // ---- controls: slider with − / + for exact steps on touch
  var row = el('div', 'viz-row');
  var lab = el('label', 'viz-label', 'אורך ההודעה בבתים');
  lab.htmlFor = 'viz15-len';
  var minus = el('button', 'viz-btn', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'בית אחד פחות');
  var range = el('input', 'viz-range');
  range.type = 'range'; range.id = 'viz15-len'; range.min = MIN; range.max = MAX; range.step = 1;
  range.style.flex = '1 1 auto';
  range.style.minWidth = '0';
  var plus = el('button', 'viz-btn', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'בית אחד יותר');
  var val = el('strong', null); val.setAttribute('dir', 'ltr'); val.style.minWidth = '2ch';
  // label on its own line; − slider + and the value share one row that fits a phone
  lab.style.display = 'block';
  lab.style.marginBottom = '.35rem';
  row.style.flexWrap = 'nowrap';
  row.style.gap = '.5rem';
  row.appendChild(minus); row.appendChild(range); row.appendChild(plus); row.appendChild(val);

  var blocksWrap = el('div', 'viz-row');
  blocksWrap.setAttribute('dir', 'ltr');
  blocksWrap.style.marginTop = '1rem';
  blocksWrap.style.justifyContent = 'center';
  blocksWrap.setAttribute('role', 'img');

  // legend: the two cell kinds, drawn with the same fills as the blocks
  var legend = el('p', 'viz-label');
  legend.style.margin = '.5rem 0 0';
  legend.style.textAlign = 'center';
  function swatch(fill, stroke) {
    var sv = s('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' });
    sv.style.verticalAlign = '-1px';
    sv.style.marginInlineEnd = '.3rem';
    sv.appendChild(s('rect', { x: .5, y: .5, width: 11, height: 11, rx: 2, fill: fill, stroke: stroke }));
    return sv;
  }
  legend.appendChild(swatch('var(--tint-2)', 'var(--line)'));
  legend.appendChild(document.createTextNode('בתים של ההודעה'));
  legend.appendChild(document.createTextNode('  ·  '));
  legend.appendChild(swatch('var(--hl)', 'var(--hl-deep)'));
  var legendPad = el('span');
  legend.appendChild(legendPad);

  var readout = el('div', 'viz-readout');
  var note = el('p', 'viz-note');
  note.setAttribute('role', 'status');

  var controls = el('div', 'viz-controls');
  var reset = el('button', 'viz-btn', 'חזרה לדוגמה (13 בתים בבלוק האחרון)');
  reset.type = 'button';
  controls.appendChild(reset);

  root.appendChild(lab);
  root.appendChild(row);
  root.appendChild(blocksWrap);
  root.appendChild(legend);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(controls);

  function set(v) { len = Math.max(MIN, Math.min(MAX, v)); render(); }
  range.addEventListener('input', function () { set(+range.value); });
  minus.addEventListener('click', function () { set(len - 1); });
  plus.addEventListener('click', function () { set(len + 1); });
  reset.addEventListener('click', function () { set(LECTURE); });

  // one block = 4 x 4 bytes, read left to right, top to bottom
  var CELL = 26, GAP = 2, TOP = 22, W = 4 * CELL + 3 * GAP;
  function block(label, kinds, pads) {
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + (TOP + W), width: W, height: TOP + W, 'aria-hidden': 'true' });
    svg.appendChild(s('text', { x: W / 2, y: 14, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--ink-soft)' }, label));
    for (var i = 0; i < B; i++) {
      var x = (i % 4) * (CELL + GAP), y = TOP + Math.floor(i / 4) * (CELL + GAP);
      var k = kinds[i];
      svg.appendChild(s('rect', {
        x: x, y: y, width: CELL, height: CELL, rx: 4,
        fill: k === 'msg' ? 'var(--tint-2)' : (k === 'pad' ? 'var(--hl)' : 'var(--hl-soft)'),
        stroke: k === 'msg' ? 'var(--line)' : 'var(--hl-deep)'
      }));
      if (k === 'pad') {
        svg.appendChild(s('text', {
          x: x + CELL / 2, y: y + CELL / 2 + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: 'var(--hl-ink)'
        }, hex(pads)));
      }
    }
    return svg;
  }

  function render() {
    range.value = len;
    val.textContent = String(len);
    var had = document.activeElement;
    minus.disabled = len <= MIN;
    plus.disabled = len >= MAX;
    if ((had === minus || had === plus) && had.disabled) range.focus();

    var full = Math.floor(len / B), rest = len % B, missing = rest ? B - rest : 0;
    var nBlocks = full + 1; // the full blocks, then either the partial last block or a dummy block
    blocksWrap.textContent = '';
    for (var b = 0; b < nBlocks; b++) {
      var kinds = [], label;
      for (var i = 0; i < B; i++) {
        var byte = b * B + i;
        if (byte < len) kinds.push('msg');
        else kinds.push(rest ? 'pad' : 'dummy');
      }
      if (b < full) label = 'm[' + b + ']';
      else if (rest) label = 'm[' + b + '] ∥ pad';
      else label = 'בלוק דמה';
      blocksWrap.appendChild(block(label, kinds, missing));
    }

    if (rest) {
      var pads = [];
      for (var p = 0; p < missing; p++) pads.push(hex(missing));
      readout.textContent =
        len + ' = ' + full + ' × 16 + ' + rest + '\n' +
        'n = 16 − ' + rest + ' = ' + missing + '   pad = ' + pads.join(' ');
      note.innerHTML =
        'בבלוק האחרון יש <span dir="ltr">' + rest + '</span> בתים, ולכן חסרים <span dir="ltr">' + missing + '</span>. ' +
        'מוסיפים <span dir="ltr">' + missing + '</span> ' + (missing === 1 ? 'בית שערכו' : 'בתים שערך כל אחד מהם') + ' <span dir="ltr">' + missing + '</span>' +
        ' (בהקסדצימלי <span dir="ltr">' + hex(missing) + '</span>). המפענח קורא את הבית האחרון ויודע כמה בתים להסיר.';
      blocksWrap.setAttribute('aria-label', nBlocks + ' בלוקים; בבלוק האחרון ' + rest + ' בתים של ההודעה ו-' + missing + ' בתי ריפוד');
    } else {
      readout.textContent = len + ' = ' + full + ' × 16 + 0\n' + 'n = 0';
      note.innerHTML =
        'ההודעה מתחלקת בדיוק ב-16, כך שלא חסר אף בית. לפי הכלל מוסיפים <strong>בלוק דמה שלם</strong>, ' +
        'כדי שבסוף ההודעה יהיה תמיד ריפוד שהמפענח יכול להסיר.';
      blocksWrap.setAttribute('aria-label', full + ' בלוקים מלאים של ההודעה ועוד בלוק דמה שלם');
    }
    legendPad.textContent = rest ? 'ריפוד' : 'ריפוד (בלוק הדמה)';
  }

  render();
})();
