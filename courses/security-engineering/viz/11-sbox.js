/* 11-sbox: read DES S5 like the slide does. Six input bits; the two outer bits pick the row,
   the four middle bits pick the column, the cell is the 4-bit output.
   Table and the highlighted example (outer 01, middle 1101 -> 1001) from c2-crypto-2.pdf, p. 18. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="11-sbox"]');
  if (!root) return;

  // S5 exactly as printed on the slide (rows 00..11, columns 0000..1111)
  var S5 = [
    [2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9],
    [14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6],
    [4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14],
    [11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3]
  ];
  var LECTURE = [0, 1, 1, 0, 1, 1]; // x1..x6: outer 0_1, middle 1101
  var bits = LECTURE.slice();

  function bin(v, w) { var s = v.toString(2); while (s.length < w) s = '0' + s; return s; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---- input bits: [x1] [x2 x3 x4 x5] [x6], left to right like the bit string
  var bitRow = el('div', 'viz-row');
  bitRow.setAttribute('dir', 'ltr');
  bitRow.style.justifyContent = 'center';
  bitRow.style.gap = '.5rem';
  var bitBtns = [];
  function group(label, from, to) {
    var g = el('div');
    g.style.textAlign = 'center';
    var btns = el('div', 'viz-row');
    btns.style.gap = '.3rem';
    btns.style.justifyContent = 'center';
    for (var i = from; i <= to; i++) {
      var b = el('button', 'viz-btn');
      b.type = 'button';
      b.style.width = '36px';
      b.style.padding = '.42rem 0';
      b.style.fontFamily = 'var(--font-mono)';
      b.setAttribute('data-i', i);
      b.addEventListener('click', onBit);
      bitBtns[i] = b;
      btns.appendChild(b);
    }
    g.appendChild(btns);
    var cap = el('div', 'viz-label', label);
    cap.setAttribute('dir', 'rtl');
    cap.style.marginTop = '.25rem';
    g.appendChild(cap);
    return g;
  }
  bitRow.appendChild(group('חיצוני', 0, 0));
  bitRow.appendChild(group('ארבעת האמצעיים', 1, 4));
  bitRow.appendChild(group('חיצוני', 5, 5));

  var intro = el('p', 'viz-label', 'לחצו על ביט כדי להפוך אותו בין 0 ל-1. הקלט ל-S5 הוא 6 ביטים:');
  intro.style.margin = '0 0 .6rem';

  // ---- the S5 table, in the site's own sideways-scrolling table box (16 columns are wider than a phone);
  // the header row sits in tbody so it keeps the light viz-table look
  var stage = el('div', 'table-wrap');
  stage.setAttribute('dir', 'ltr');
  var table = el('table', 'viz-table');
  table.style.margin = '0';
  table.setAttribute('aria-label', 'טבלת S5');
  var tbody = el('tbody');
  var hr = el('tr');
  var corner = el('th', null, 'S5');
  hr.appendChild(corner);
  var colHeads = [];
  for (var c = 0; c < 16; c++) { var th = el('th', null, bin(c, 4)); th.scope = 'col'; colHeads.push(th); hr.appendChild(th); }
  tbody.appendChild(hr);
  var rowHeads = [], cells = [];
  for (var r = 0; r < 4; r++) {
    var tr = el('tr');
    var rh = el('th', null, bin(r, 2)); rh.scope = 'row';
    rowHeads.push(rh); tr.appendChild(rh);
    cells.push([]);
    for (var cc = 0; cc < 16; cc++) { var td = el('td', null, bin(S5[r][cc], 4)); cells[r].push(td); tr.appendChild(td); }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  stage.appendChild(table);

  var readout = el('div', 'viz-readout');
  var note = el('p', 'viz-note');
  note.setAttribute('role', 'status');

  var controls = el('div', 'viz-controls');
  var reset = el('button', 'viz-btn', 'חזרה לדוגמה מהשקף');
  reset.type = 'button';
  reset.addEventListener('click', function () { bits = LECTURE.slice(); render(); });
  controls.appendChild(reset);

  root.appendChild(intro);
  root.appendChild(bitRow);
  root.appendChild(stage);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(controls);

  var hot = [];
  function onBit(e) {
    var i = +e.currentTarget.getAttribute('data-i');
    bits[i] = bits[i] ? 0 : 1;
    render();
  }

  function keepInView(cell) {
    // scroll the table sideways (inside the stage only) so the chosen column stays visible
    var left = cell.offsetLeft, right = left + cell.offsetWidth;
    if (left < stage.scrollLeft || right > stage.scrollLeft + stage.clientWidth) {
      stage.scrollLeft = Math.max(0, left - (stage.clientWidth - cell.offsetWidth) / 2);
    }
  }

  function render() {
    for (var i = 0; i < 6; i++) {
      bitBtns[i].textContent = String(bits[i]);
      bitBtns[i].setAttribute('aria-pressed', bits[i] ? 'true' : 'false');
      bitBtns[i].setAttribute('aria-label', 'ביט x' + (i + 1) + ', עכשיו ' + bits[i]);
    }
    var row = bits[0] * 2 + bits[5];
    var col = bits[1] * 8 + bits[2] * 4 + bits[3] * 2 + bits[4];
    var out = S5[row][col];
    hot.forEach(function (n) { n.classList.remove('is-hot'); });
    hot = [rowHeads[row], colHeads[col], cells[row][col]];
    hot.forEach(function (n) { n.classList.add('is-hot'); });
    keepInView(cells[row][col]);

    var input = bits.join('');
    var outer = '' + bits[0] + bits[5];
    var middle = bits.slice(1, 5).join('');
    readout.textContent =
      'x1 | x2x3x4x5 | x6 = ' + bits[0] + ' | ' + middle + ' | ' + bits[5] + '\n' +
      'S5[' + outer + '][' + middle + '] = ' + bin(out, 4);

    var lecture = input === LECTURE.join('');
    note.innerHTML =
      'הביטים שבקצוות, <span dir="ltr">' + bits[0] + '</span> ו-<span dir="ltr">' + bits[5] + '</span>, בוחרים את שורה <span dir="ltr">' + outer +
      '</span>; ארבעת האמצעיים בוחרים את עמודה <span dir="ltr">' + middle + '</span>. בתא שבמפגש: <strong dir="ltr">' + bin(out, 4) + '</strong>' +
      (lecture ? ', בדיוק התא שמודגש בשקף.' : '. מ-6 ביטים יצאו 4.');
  }

  render();
  // the page frame (side menu) is built after this script runs and narrows the table box;
  // whenever the box changes size, bring the chosen cell back into view (instantly, no motion)
  if (window.ResizeObserver) {
    new ResizeObserver(function () { keepInView(hot[2]); }).observe(stage);
  }
})();
