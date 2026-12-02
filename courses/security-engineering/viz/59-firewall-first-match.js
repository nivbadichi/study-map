/* 59 · Firewall white-listing policy: check a packet against the rules from the top; the first match decides.
   Built on n3-network-3.pdf p. 39 (anti-spoofing, legitimate connection, default cleanup rule).
   Plain script, no library; colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="59-firewall-first-match"]');
  if (!root) return;

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  var RULES = [
    { id: 1, src: '10.*.*.*', dst: 'any', svc: 'any', act: 'deny', name: 'נגד זיוף' },
    { id: 2, src: 'any', dst: 'our-web-site', svc: '80', act: 'allow', name: 'חיבור לגיטימי' },
    { id: 3, src: 'any', dst: 'any', svc: 'any', act: 'deny', name: 'ניקוי' }
  ];
  var SOURCES = ['203.0.113.7', '10.1.2.3'];
  var SERVICES = ['80', '22'];
  var DST = 'our-web-site';
  function iso(t) { return '⁦' + t + '⁩'; }   // keep LTR values whole inside a Hebrew sentence
  var FIELDS = [['src', 'המקור'], ['dst', 'היעד'], ['svc', 'השירות']];

  function fieldMatch(rule, key, val) {
    var r = rule[key];
    if (r === 'any') return true;
    if (r.slice(-4) === '.*.*') return val.indexOf(r.split('.')[0] + '.') === 0;
    return r === val;
  }

  // ---------- build ----------
  function group(title, values, onPick) {
    var g = el('div', { class: 'viz-controls', role: 'group', 'aria-label': title });
    g.style.marginTop = '.5rem';
    g.appendChild(el('span', { class: 'viz-label' }, title + ':'));
    var btns = values.map(function (v) {
      var b = el('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' });
      b.appendChild(el('span', { dir: 'ltr' }, v));
      b.addEventListener('click', function () { onPick(v); });
      g.appendChild(b);
      return b;
    });
    return { node: g, set: function (v) { btns.forEach(function (b, i) { b.setAttribute('aria-pressed', values[i] === v ? 'true' : 'false'); }); } };
  }
  var srcGroup = group('מקור החבילה', SOURCES, function (v) { pkt.src = v; restart(); });
  var svcGroup = group('שירות (פורט)', SERVICES, function (v) { pkt.svc = v; restart(); });
  srcGroup.node.style.marginTop = '0';

  var stage = el('div', { class: 'viz-stage' });
  var table = el('table', { class: 'viz-table' });
  table.style.width = '100%';
  var thead = el('thead');
  var hr = el('tr');
  ['#', 'מקור', 'יעד', 'שירות', 'פעולה'].forEach(function (h) {
    var th = el('th', { scope: 'col' }, h);
    th.style.color = 'var(--shell-ink)';
    th.style.fontFamily = 'var(--font-ui)';
    th.style.padding = '.3rem .35rem';
    hr.appendChild(th);
  });
  table.style.fontSize = '.78rem';
  table.style.direction = 'rtl';
  thead.appendChild(hr);
  table.appendChild(thead);
  var tbody = el('tbody');
  table.appendChild(tbody);
  stage.appendChild(table);
  stage.style.marginTop = '.75rem';

  var controls = el('div', { class: 'viz-controls' });
  var stepBtn = el('button', { type: 'button', class: 'viz-btn primary' }, 'בדוק את הכלל הבא');
  var allBtn = el('button', { type: 'button', class: 'viz-btn' }, 'עד ההחלטה');
  var swapBtn = el('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' }, 'להחליף בין כלל 1 לכלל 2');
  var reset = el('button', { type: 'button', class: 'viz-btn' }, 'איפוס');
  [stepBtn, allBtn, swapBtn, reset].forEach(function (b) { controls.appendChild(b); });

  var readout = el('div', { class: 'viz-readout' });
  var note = el('p', { class: 'viz-note', 'aria-live': 'polite' });

  root.appendChild(srcGroup.node);
  root.appendChild(svcGroup.node);
  root.appendChild(stage);
  root.appendChild(controls);
  root.appendChild(readout);
  root.appendChild(note);

  // ---------- state ----------
  var pkt, order, cursor, verdict, rowEls;
  function buildRows() {
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    rowEls = order.map(function (r) {
      var tr = el('tr');
      var cells = {};
      tr.appendChild(el('td', { title: 'כלל ' + r.name }, String(r.id)));
      ['src', 'dst', 'svc', 'act'].forEach(function (k) { cells[k] = el('td', { dir: 'ltr' }, r[k]); tr.appendChild(cells[k]); });
      Array.prototype.forEach.call(tr.children, function (td) { td.style.padding = '.35rem .35rem'; });
      tbody.appendChild(tr);
      return { tr: tr, cells: cells };
    });
  }
  function paintRows() {
    rowEls.forEach(function (row, i) {
      var checked = i <= cursor;
      row.tr.classList.toggle('is-hot', i === cursor);
      row.tr.style.opacity = cursor >= 0 && i > cursor && verdict ? '.45' : '1';
      FIELDS.forEach(function (f) {
        var c = row.cells[f[0]];
        var ok = fieldMatch(order[i], f[0], pkt[f[0]]);
        c.className = checked ? (ok ? 'is-good' : 'is-bad') : '';
      });
      var act = row.cells.act;
      act.className = verdict && verdict.index === i ? (order[i].act === 'allow' ? 'is-good' : 'is-bad') : '';
      act.style.fontWeight = verdict && verdict.index === i ? '700' : '';
    });
  }
  function describe() {
    readout.textContent = 'from: ' + pkt.src + '\n' +
      'to:   ' + DST + ' : ' + pkt.svc + '\n' +
      'verdict: ' + (verdict ? order[verdict.index].act + ' (rule ' + order[verdict.index].id + ')' : '—');
    stepBtn.disabled = !!verdict;
    allBtn.disabled = !!verdict;
  }
  function restart(msg) {
    cursor = -1;
    verdict = null;
    srcGroup.set(pkt.src);
    svcGroup.set(pkt.svc);
    paintRows();
    describe();
    note.textContent = msg || 'הכללים נבדקים מלמעלה למטה. לחצו "בדוק את הכלל הבא" כדי לבדוק אותם אחד אחד.';
  }
  function checkNext() {
    if (verdict || cursor >= order.length - 1) return;
    cursor++;
    var r = order[cursor];
    var miss = FIELDS.filter(function (f) { return !fieldMatch(r, f[0], pkt[f[0]]); });
    if (miss.length === 0) {
      verdict = { index: cursor };
      note.textContent = 'כלל ' + r.id + ' (' + r.name + ') מתאים בכל שלושת התנאים: ' + iso(r.act) +
        '. כאן עוצרים, והכללים שמתחתיו לא נבדקים בכלל.';
    } else {
      var f = miss[0];
      note.textContent = 'כלל ' + r.id + ': ' + f[1] + ' ' + iso(pkt[f[0]]) + ' לא מתאים ל-' + iso(r[f[0]]) + ', אז ממשיכים לכלל הבא.';
    }
    paintRows();
    describe();
  }
  function moveFocusIfStuck() {
    if (document.activeElement === stepBtn || document.activeElement === allBtn) reset.focus();
  }
  stepBtn.addEventListener('click', function () { checkNext(); if (verdict) moveFocusIfStuck(); });
  allBtn.addEventListener('click', function () { while (!verdict) checkNext(); moveFocusIfStuck(); });
  swapBtn.addEventListener('click', function () {
    var swapped = swapBtn.getAttribute('aria-pressed') !== 'true';
    swapBtn.setAttribute('aria-pressed', swapped ? 'true' : 'false');
    order = swapped ? [RULES[1], RULES[0], RULES[2]] : RULES.slice();
    buildRows();
    restart(swapped
      ? 'עכשיו הכלל נגד זיוף כבר לא ראשון. בדקו שוב חבילה מ-' + iso('10.1.2.3') + ' לפורט 80.'
      : 'הסדר חזר להיות כמו בשקף: הכלל נגד זיוף ראשון.');
  });
  function init() {
    pkt = { src: SOURCES[0], dst: DST, svc: SERVICES[0] };   // the legitimate connection the policy is written for
    order = RULES.slice();
    swapBtn.setAttribute('aria-pressed', 'false');
    buildRows();
    restart();
  }
  reset.addEventListener('click', init);
  init();
})();
