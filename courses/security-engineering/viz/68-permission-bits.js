/* 68 · תשע סיביות ההרשאה של inode ביוניקס, וספרה אחת בבסיס 8 לכל ניגש (s2-system-2.pdf, עמ׳ 11–12).
   ברירת המחדל: -rw-r--r-- מהשקף. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="68-permission-bits"]');
  if (!root) return;

  var DEFAULT = [[1, 1, 0], [1, 0, 0], [1, 0, 0]];   /* rw- r-- r-- = 644 */
  var WHO = [
    { id: 'user', name: 'בעלים', en: 'user' },
    { id: 'group', name: 'קבוצה', en: 'group' },
    { id: 'other', name: 'אחרים', en: 'others' }
  ];
  var BIT = [
    { ch: 'r', val: 4, name: 'קריאה' },
    { ch: 'w', val: 2, name: 'כתיבה' },
    { ch: 'x', val: 1, name: 'הרצה' }
  ];

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var bits = DEFAULT.map(function (r) { return r.slice(); });
  var asker = 0;   /* index in WHO, or 3 for root */

  /* ---------- the big string: -rw-r--r-- ---------- */
  var line = h('div', 'viz-readout');
  line.style.fontSize = '1.15rem';
  line.style.textAlign = 'center';
  line.style.marginTop = '0';
  line.setAttribute('aria-live', 'polite');

  /* ---------- the grid of nine toggles ---------- */
  var table = h('table', 'viz-table');
  var thead = h('thead'), hr = h('tr');
  BIT.forEach(function (b) { hr.appendChild(h('th', null, b.ch + ' = ' + b.val)); });
  hr.appendChild(h('th', null, 'ספרה'));
  hr.appendChild(h('th', null, 'מי'));
  thead.appendChild(hr);
  table.appendChild(thead);
  var tbody = h('tbody');
  var btns = [], digitCells = [], rowsEl = [];
  WHO.forEach(function (w, wi) {
    var tr = h('tr');
    btns[wi] = [];
    BIT.forEach(function (b, bi) {
      var td = h('td');
      var btn = h('button', 'viz-btn', b.ch);
      btn.type = 'button';
      btn.style.minWidth = '40px';
      btn.style.paddingInline = '.6rem';
      btn.style.fontFamily = 'var(--font-mono)';
      btn.setAttribute('aria-label', w.name + ': ' + b.name);
      btn.addEventListener('click', function () { bits[wi][bi] ^= 1; render(); });
      td.appendChild(btn);
      tr.appendChild(td);
      btns[wi][bi] = btn;
    });
    var dc = h('td');
    dc.style.fontSize = '1.1rem';
    dc.style.fontWeight = '600';
    tr.appendChild(dc);
    digitCells[wi] = dc;
    var name = h('td', null, w.name);
    name.style.fontFamily = 'var(--font-ui)';
    name.style.textAlign = 'right';
    tr.appendChild(name);
    tbody.appendChild(tr);
    rowsEl[wi] = [dc, name];
  });
  table.appendChild(tbody);
  [].forEach.call(table.querySelectorAll('th, td'), function (cell) { cell.style.padding = '.3rem .35rem'; });
  var tableWrap = h('div', 'viz-stage');
  tableWrap.appendChild(table);

  /* ---------- octal input ---------- */
  var octRow = h('div', 'viz-row');
  octRow.style.marginTop = '.5rem';
  octRow.style.justifyContent = 'center';
  var octLab = h('label', 'viz-label', 'או הקלידו שלוש ספרות בבסיס 8:');
  var oct = h('input');
  oct.type = 'text';
  oct.id = 'viz68-octal';
  octLab.htmlFor = oct.id;
  oct.setAttribute('inputmode', 'numeric');
  oct.setAttribute('maxlength', '3');
  oct.setAttribute('autocomplete', 'off');
  oct.setAttribute('spellcheck', 'false');
  oct.style.width = '5.5rem';
  oct.style.fontSize = '16px';   /* no zoom on focus in iOS Safari */
  oct.style.textAlign = 'center';
  octRow.appendChild(octLab);
  octRow.appendChild(oct);
  oct.addEventListener('input', function () {
    var v = oct.value.replace(/[^0-7]/g, '').slice(0, 3);
    if (v !== oct.value) oct.value = v;
    if (v.length === 3) {
      bits = v.split('').map(function (d) { d = +d; return [(d >> 2) & 1, (d >> 1) & 1, d & 1]; });
      render(true);
    }
  });
  oct.addEventListener('blur', function () { oct.value = bits.map(digit).join(''); });

  /* ---------- who is asking ---------- */
  var askRow = h('div', 'viz-controls');
  askRow.setAttribute('role', 'group');
  askRow.setAttribute('aria-label', 'מי מבקש לגשת לקובץ');
  askRow.appendChild(h('span', 'viz-label', 'מי מבקש?'));
  var askBtns = [];
  WHO.concat([{ name: 'root' }]).forEach(function (w, i) {
    var b = h('button', 'viz-btn', i === 1 ? 'חבר בקבוצה' : w.name);
    b.type = 'button';
    if (i === 3) b.dir = 'ltr';
    b.addEventListener('click', function () { asker = i; render(); });
    askRow.appendChild(b);
    askBtns.push(b);
  });

  var result = h('div', 'viz-readout');
  result.style.direction = 'rtl';
  result.style.textAlign = 'right';
  result.style.fontFamily = 'var(--font-ui)';
  result.style.whiteSpace = 'normal';
  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var controls = h('div', 'viz-controls');
  var reset = h('button', 'viz-btn', 'איפוס ל-644');
  reset.type = 'button';
  reset.addEventListener('click', function () {
    bits = DEFAULT.map(function (r) { return r.slice(); });
    asker = 0;
    render();
  });
  controls.appendChild(reset);

  root.appendChild(line);
  root.appendChild(tableWrap);
  root.appendChild(octRow);
  root.appendChild(askRow);
  root.appendChild(result);
  root.appendChild(note);
  root.appendChild(controls);

  function triad(r) { return r.map(function (b, i) { return b ? BIT[i].ch : '-'; }).join(''); }
  function digit(r) { return r[0] * 4 + r[1] * 2 + r[2]; }

  function render(fromInput) {
    /* the string, with the asker's triad marked */
    line.textContent = '';
    line.appendChild(document.createTextNode('-'));
    WHO.forEach(function (w, wi) {
      var sp = h('span', wi === asker ? 'is-hot' : null, triad(bits[wi]));
      sp.style.borderRadius = '4px';
      sp.style.padding = '0 .1em';
      line.appendChild(sp);
    });
    var octal = bits.map(digit).join('');
    line.appendChild(document.createTextNode('  =  ' + octal));

    WHO.forEach(function (w, wi) {
      BIT.forEach(function (b, bi) { btns[wi][bi].setAttribute('aria-pressed', String(!!bits[wi][bi])); });
      digitCells[wi].textContent = String(digit(bits[wi]));
      rowsEl[wi].forEach(function (td) { td.classList.toggle('is-hot', wi === asker); });
    });
    askBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === asker)); });
    if (!fromInput) oct.value = octal;

    result.textContent = '';
    result.hidden = asker === 3;
    if (asker === 3) {
      note.textContent = 'root (uid=0) עוקף את רוב בדיקות ההרשאה, ולכן הסיביות האלה כמעט לא עוצרות אותו. זו הסיבה שהוא היעד המבוקש ביותר של תוקף.';
      return;
    }
    var r = bits[asker];
    BIT.forEach(function (b, bi) {
      result.appendChild(h('span', r[bi] ? 'is-good' : 'is-bad', b.name + ': ' + (r[bi] ? 'מותר' : 'אסור')));
      if (bi < 2) result.appendChild(document.createTextNode('   ·   '));
    });
    var can = BIT.filter(function (b, bi) { return r[bi]; }).map(function (b) { return b.name; });
    var who = asker === 1 ? 'לחבר בקבוצה' : 'ל' + WHO[asker].name;
    note.textContent = '';
    note.appendChild(document.createTextNode(who + ' קובעת הספרה ' + digit(r) + ' · '));
    var calc = h('bdi', null, triad(r) + ' = ' + r[0] * 4 + '+' + r[1] * 2 + '+' + r[2]);
    calc.dir = 'ltr';
    calc.style.fontFamily = 'var(--font-mono)';
    calc.style.whiteSpace = 'nowrap';
    note.appendChild(calc);
    note.appendChild(document.createTextNode(can.length ? ' · מותר: ' + can.join(', ') + '.' : ' · אסור הכול.'));
  }
  render();
})();
