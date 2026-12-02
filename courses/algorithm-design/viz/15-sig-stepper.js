/* Chapter 15: SIG(M,k) run row by row on the lecture's matrix and its two hash functions
   (finding-similar-items-1.pdf, pp. 24-30): h1(x) = x + 1 mod 5, h2(x) = 3x + 1 mod 5. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="15-sig-stepper"]');
  if (!root) return;

  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var M = [[1, 0, 0, 1], [0, 0, 1, 0], [0, 1, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]];
  var HV = [[1, 1], [2, 4], [3, 2], [4, 0], [0, 3]];       /* h1(r), h2(r) for r = 0..4 */
  var N = M.length, COLS = 4, K = 2;
  var step = -1;                                            /* -1 = after initialisation; r = row r done */

  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') e.className = props[k];
      else if (k === 'text') e.textContent = props[k];
      else if (k === 'html') e.innerHTML = props[k];
      else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function v(x) { return x === Infinity ? '∞' : String(x); }
  function S(c) { return 'S<sub>' + (c + 1) + '</sub>'; }
  function Hn(i) { return 'h<sub>' + (i + 1) + '</sub>'; }

  /* the signature after rows 0..upto */
  function sigUpTo(upto) {
    var sig = [], i, c, r;
    for (i = 0; i < K; i++) { sig.push([]); for (c = 0; c < COLS; c++) sig[i].push(Infinity); }
    for (r = 0; r <= upto; r++)
      for (c = 0; c < COLS; c++)
        if (M[r][c]) for (i = 0; i < K; i++) sig[i][c] = Math.min(sig[i][c], HV[r][i]);
    return sig;
  }

  /* ---------- table of the input: rows, columns S1..S4, h1, h2 ---------- */
  var tIn = h('table', { class: 'viz-table' });
  var head = '<tr><th>row</th>';
  for (var c0 = 0; c0 < COLS; c0++) head += '<th>' + S(c0) + '</th>';
  head += '<th>' + Hn(0) + '</th><th>' + Hn(1) + '</th></tr>';
  tIn.appendChild(h('thead', { html: head }));
  var inBody = h('tbody');
  var inCells = [];
  for (var r0 = 0; r0 < N; r0++) {
    var tr = h('tr'), row = [];
    var cells = [r0].concat(M[r0]).concat(HV[r0]);
    cells.forEach(function (x) { var td = h('td', { text: String(x) }); tr.appendChild(td); row.push(td); });
    inBody.appendChild(tr);
    inCells.push(row);
  }
  tIn.appendChild(inBody);

  /* ---------- the signature matrix SIG ---------- */
  var tSig = h('table', { class: 'viz-table' });
  var head2 = '<tr><th>SIG</th>';
  for (var c1 = 0; c1 < COLS; c1++) head2 += '<th>' + S(c1) + '</th>';
  tSig.appendChild(h('thead', { html: head2 + '</tr>' }));
  var sigBody = h('tbody');
  var sigCells = [];
  for (var i0 = 0; i0 < K; i0++) {
    var tr2 = h('tr', null, [h('th', { html: Hn(i0) })]), row2 = [];
    for (var c2 = 0; c2 < COLS; c2++) {
      var td = h('td'), span = h('span');
      span.style.display = 'inline-block';
      td.appendChild(span);
      tr2.appendChild(td);
      row2.push(span);
    }
    sigBody.appendChild(tr2);
    sigCells.push(row2);
  }
  tSig.appendChild(sigBody);

  function captioned(title, table) {
    var box = h('div', null, [h('div', { class: 'viz-label', html: title }), table]);
    box.style.textAlign = 'center';
    return box;
  }
  var tables = h('div', { class: 'viz-row' }, [
    captioned('המטריצה וערכי הגיבוב', tIn),
    captioned('מטריצת החתימות', tSig)
  ]);
  tables.style.justifyContent = 'center';
  tables.style.alignItems = 'flex-start';
  var stage = h('div', { class: 'viz-stage' }, [tables]);

  var readout = h('div', { class: 'viz-readout' });
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' });
  var btnNext = h('button', { type: 'button', class: 'viz-btn primary', text: 'השורה הבאה' });
  var btnBack = h('button', { type: 'button', class: 'viz-btn', text: 'צעד אחורה' });
  var btnReset = h('button', { type: 'button', class: 'viz-btn', text: 'איפוס' });

  root.appendChild(stage);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(h('div', { class: 'viz-controls' }, [btnNext, btnBack, btnReset]));

  function describe(r, before, after) {
    var ones = [];
    for (var c = 0; c < COLS; c++) if (M[r][c]) ones.push(c);
    var txt = '<strong>שורה ' + r + ':</strong> <span dir="ltr">' + Hn(0) + '(' + r + ') = ' + HV[r][0] + ', ' +
      Hn(1) + '(' + r + ') = ' + HV[r][1] + '</span>. יש 1 ב-' +
      ones.map(function (c) { return '<span dir="ltr">' + S(c) + '</span>'; }).join(', ') + '. ';
    var parts = ones.map(function (c) {
      var ch = [];
      for (var i = 0; i < K; i++) if (after[i][c] !== before[i][c]) ch.push(i);
      var name = '<span dir="ltr">' + S(c) + '</span>';
      if (!ch.length) return name + ' לא משתנה: הערכים שלה כבר קטנים או שווים';
      if (ch.length === K) return name + (before[0][c] === Infinity ? ' מקבלת ' : ' יורדת ל-') +
        '<span dir="ltr">' + after[0][c] + ', ' + after[1][c] + '</span>';
      var i1 = ch[0];
      return name + ' משתנה רק בשורת <span dir="ltr">' + Hn(i1) + '</span>, מ-' + v(before[i1][c]) + ' ל-' + after[i1][c];
    });
    return txt + parts.join('; ') + '. בעמודות עם 0 בשורה הזאת לא נוגעים.';
  }

  function render(animate) {
    var sig = sigUpTo(step), prev = sigUpTo(step - 1);
    animate = animate && !REDUCED;
    for (var r = 0; r < N; r++)
      inCells[r].forEach(function (td, j) {
        td.className = r === step ? (j >= 1 && j <= COLS && M[r][j - 1] ? 'is-hot is-good' : 'is-hot') : '';
      });
    for (var i = 0; i < K; i++)
      for (var c = 0; c < COLS; c++) {
        var span = sigCells[i][c], changed = step >= 0 && sig[i][c] !== prev[i][c];
        span.textContent = v(sig[i][c]);
        span.parentNode.className = changed ? 'is-hot' : '';
        if (changed && animate && span.animate)
          span.animate([{ transform: 'translateY(-6px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
            { duration: 220, easing: EASE });
      }

    if (step < 0) {
      readout.textContent = 'SIG(i,c) ← ∞   for every i, c';
      note.innerHTML = '<strong>אתחול:</strong> כל התאים <span dir="ltr">∞</span>, כי עוד לא ראינו אף 1. לחצו "השורה הבאה" כדי לעבור על שורה 0.';
    } else {
      readout.textContent = 'r = ' + step + '    h1r = ' + HV[step][0] + '    h2r = ' + HV[step][1] + '\n' +
        'if M[r,c] ≠ 0:\n' +
        'SIG(i,c) ← min{SIG(i,c), h_ir}';
      note.innerHTML = describe(step, prev, sig) + (step === N - 1
        ? ' <strong>זו מטריצת החתימות הסופית, כמו בשקף.</strong>' : '');
    }
    btnNext.disabled = step >= N - 1;
    btnBack.disabled = step < 0;
  }

  btnNext.addEventListener('click', function (e) {
    if (step >= N - 1) return;
    step++;
    render(e.detail > 0);   /* motion only for a pointer press, never for the keyboard */
    if (btnNext.disabled) btnBack.focus();
  });
  btnBack.addEventListener('click', function () {
    if (step < 0) return;
    step--;
    render(false);
    if (btnBack.disabled) btnNext.focus();
  });
  btnReset.addEventListener('click', function () { step = -1; render(false); });

  render(false);
})();
