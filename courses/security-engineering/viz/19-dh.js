/* 19-dh: Diffie-Hellman step by step with the slide's numbers (c3-crypto-3.pdf, pp. 18-19):
   p = 11, alpha = 2, Alice a = 3, Bob b = 5 -> both reach K = 10. The secrets can be changed
   within {2, ..., p-2}; the public parameters stay the lecture's. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="19-dh"]');
  if (!root) return;

  var P = 11, G = 2, LO = 2, HI = P - 2, A0 = 3, B0 = 5, LAST = 5;
  var a = A0, b = B0, step = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function modpow(base, exp) { var r = 1; for (var i = 0; i < exp; i++) r = (r * base) % P; return r; }
  function sup(x, e) { return x + '<sup>' + e + '</sup>'; }
  function ltr(h) { return '<span dir="ltr">' + h + '</span>'; }
  function rtl(h) { return '<span dir="rtl">' + h + '</span>'; }
  function nw(h) { return '<span dir="ltr" style="white-space:nowrap">' + h + '</span>'; }
  // the key cell: the full power as on the slide (1000, 32768) when it is short enough to read, then K
  function keyCell(base, e) {
    var raw = Math.pow(base, e), r = modpow(base, e);
    return nw(sup(base, e) + (raw < 1e6 ? ' = ' + raw : '')) + '<br><strong>' + nw('K ≡ ' + r) + '</strong>';
  }

  // ---- secrets
  function slider(id, label) {
    var row = el('div', 'viz-row');
    var lab = el('label', 'viz-label', label); lab.htmlFor = id;
    var r = el('input', 'viz-range');
    r.type = 'range'; r.id = id; r.min = LO; r.max = HI; r.step = 1;
    r.style.flex = '1 1 8rem';
    var v = el('strong'); v.setAttribute('dir', 'ltr'); v.style.minWidth = '1ch';
    row.appendChild(lab); row.appendChild(r); row.appendChild(v);
    return { row: row, range: r, val: v };
  }
  var sa = slider('viz19-a', 'הסוד של אליס, a');
  var sb = slider('viz19-b', 'הסוד של בוב, b');
  var pub = el('p', 'viz-label');
  pub.innerHTML = 'פרמטרים ציבוריים, כמו בשקף: ' + ltr('p = 11, α = 2') + '. הסודות נבחרים מתוך ' + ltr('{2, …, 9}') + '.';
  pub.style.margin = '0 0 .4rem';

  // ---- the exchange: Alice | open channel (Eve hears it) | Bob
  // inside the site's table box (the engine would wrap a bare table anyway); header row in tbody keeps the light look
  var stage = el('div', 'table-wrap');
  stage.setAttribute('dir', 'ltr');
  var table = el('table', 'viz-table');
  table.style.width = '100%';
  table.style.margin = '0';
  var tbody = el('tbody'), hr = el('tr');
  ['אליס', 'איב בערוץ', 'בוב'].forEach(function (t) { var th = el('th', null, t); th.scope = 'col'; hr.appendChild(th); });
  tbody.appendChild(hr);
  var rows = [];
  for (var i = 0; i <= LAST; i++) {
    var tr = el('tr'), cells = [];
    for (var c = 0; c < 3; c++) { var td = el('td'); cells.push(td); tr.appendChild(td); }
    rows.push(cells); tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  stage.appendChild(table);

  var readout = el('div', 'viz-readout');
  var note = el('p', 'viz-note');
  note.setAttribute('role', 'status');

  var controls = el('div', 'viz-controls');
  var next = el('button', 'viz-btn primary', 'צעד הבא'); next.type = 'button';
  var prev = el('button', 'viz-btn', 'צעד קודם'); prev.type = 'button';
  var reset = el('button', 'viz-btn', 'חזרה לדוגמה מהשקף'); reset.type = 'button';
  controls.appendChild(next); controls.appendChild(prev); controls.appendChild(reset);

  root.appendChild(pub);
  root.appendChild(sa.row);
  root.appendChild(sb.row);
  root.appendChild(stage);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(controls);

  sa.range.addEventListener('input', function () { a = +sa.range.value; render(); });
  sb.range.addEventListener('input', function () { b = +sb.range.value; render(); });
  next.addEventListener('click', function () { if (step < LAST) { step++; render(); } });
  prev.addEventListener('click', function () { if (step > 0) { step--; render(); } });
  reset.addEventListener('click', function () { a = A0; b = B0; step = 0; render(); });

  function render() {
    sa.range.value = a; sa.val.textContent = String(a);
    sb.range.value = b; sb.val.textContent = String(b);
    var A = modpow(G, a), B = modpow(G, b), KA = modpow(B, a);

    // what each row shows once it is reached
    var content = [
      ['p, α', nw('p = 11') + '<br>' + nw('α = 2'), 'p, α'],
      [nw('a = ' + a) + '<br>' + rtl('(סוד)'), '', ''],
      [nw(sup('2', a) + ' ≡ ' + A), nw(A + ' →'), rtl('קיבל ' + ltr(A))],
      ['', '', nw('b = ' + b) + '<br>' + rtl('(סוד)')],
      [rtl('קיבלה ' + ltr(B)), nw('← ' + B), nw(sup('2', b) + ' ≡ ' + B)],
      [keyCell(B, a), nw('?'), keyCell(A, b)]
    ];
    for (var r = 0; r <= LAST; r++) {
      for (var c = 0; c < 3; c++) {
        var td = rows[r][c];
        // future rows keep their size but stay invisible, so the table never jumps as it fills
        td.innerHTML = content[r][c] ? '<span' + (r <= step ? '' : ' style="visibility:hidden"') + '>' + content[r][c] + '</span>' : '';
        td.setAttribute('aria-hidden', r <= step ? 'false' : 'true');
        td.classList.toggle('is-hot', r === step && content[r][c] !== '');
      }
    }
    // keep keyboard focus on a live button when one end of the walk is reached
    var had = document.activeElement;
    next.disabled = step >= LAST;
    prev.disabled = step <= 0;
    if (had === next && next.disabled) prev.focus();
    if (had === prev && prev.disabled) next.focus();

    readout.textContent =
      (step + 1) + ' / ' + (LAST + 1) +
      (step === LAST ? '\nK ≡ α^(a·b) = 2^' + (a * b) + ' ≡ ' + KA : '');

    var notes = [
      'הפרמטרים ' + ltr('p = 11') + ' ו-' + ltr('α = 2') + ' גלויים לכולם, גם לאיב. לחצו "צעד הבא".',
      'אליס בוחרת סוד ' + ltr('a = ' + a) + '. הוא לא יוצא ממנה אף פעם.',
      'אליס שולחת ' + ltr(sup('2', a) + ' mod 11 = ' + A) + '. איב רואה את ' + ltr(A) + ', אבל לא את ' + ltr('a') + '.',
      'בוב בוחר סוד ' + ltr('b = ' + b) + ', גם הוא לא נשלח.',
      'בוב שולח ' + ltr(sup('2', b) + ' mod 11 = ' + B) + '. גם את זה איב רואה.',
      'כל צד מעלה את המספר שקיבל בחזקת הסוד שלו, ושניהם מגיעים ל-' + ltr('K = ' + KA) + '. ' +
        'לאיב יש רק ' + ltr(A) + ' ו-' + ltr(B) + '; כדי להגיע ל-' + ltr('K') + ' היא צריכה למצוא את ' + ltr('a') + ' או את ' + ltr('b') +
        ', כלומר לפתור לוגריתם בדיד. עם ' + ltr('p = 11') + ' זה קל, ולכן במציאות ' + ltr('p') + ' ענק.'
    ];
    note.innerHTML = notes[step];
  }

  render();
})();
