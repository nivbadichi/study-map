/* 77 · the race between the virus and the anti-virus (malware.pdf pp. 33-41).
   Four new copies of a virus meet the anti-virus, which holds a signature taken from copy 1.
   The code line is the lecture's own: n = n + 1, n = n - (-1), n = n + k - (k-1).
   An encrypted body is drawn as coloured blocks (a different key per copy), never as bytes. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="77-arms-race"]');
  if (!root) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COPIES = [2, 3, 4, 5];
  var KEYCOLS = ['var(--rose)', 'var(--teal)', 'var(--mustard)', 'var(--plum)', 'var(--sage)'];
  var KEYS = { 1: [3, 0, 2, 4], 2: [1, 4, 2, 0], 3: [4, 3, 0, 1], 4: [2, 1, 3, 0], 5: [0, 2, 4, 3] };   // one key per copy
  // the lecture's order of moves: [virus, scanner]
  var RACE = [['plain', 'file'], ['poly', 'file'], ['poly', 'mem'], ['meta', 'mem'], ['meta', 'behav']];
  var VIRUS = [['plain', 'אותו קוד'], ['poly', 'פולימורפי (מוצפן)'], ['meta', 'מטמורפי']];
  var SCAN = [['file', 'חתימה על הקובץ'], ['mem', 'חתימה בזיכרון'], ['behav', 'חתימה על התנהגות']];
  var ROWS = [['file', 'בדיסק'], ['mem', 'בזיכרון'], ['behav', 'התנהגות']];
  var st = { v: 'plain', s: 'file', round: 0 };

  function h(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  /* what copy k looks like in each place; the comparable form is the key string */
  function codeLine(k) {
    if (k === 1) return 'n = n + 1';
    if (k === 2) return 'n = n - (-1)';
    return 'n = n + ' + k + ' - (' + (k - 1) + ')';
  }
  function form(v, k, where) {
    if (where === 'behav') return { key: 'same-behaviour', kind: 'behav' };
    if (v === 'plain') return { key: 'n = n + 1', kind: 'code', text: 'n = n + 1' };
    if (v === 'poly') {
      if (where === 'file') return { key: 'enc-' + k, kind: 'enc', k: k };
      return { key: 'n = n + 1', kind: 'code', text: 'n = n + 1' };   // unpacked in memory
    }
    return { key: codeLine(k), kind: 'code', text: codeLine(k) };     // metamorphic: rewritten everywhere
  }

  function paint(cell, f) {
    cell.textContent = '';
    if (f.kind === 'code') {
      var c = h('span', null, cell, f.text);
      c.setAttribute('dir', 'ltr');
      c.style.fontFamily = 'var(--font-mono)';
      return;
    }
    var wrap = h('span', null, cell);
    wrap.setAttribute('dir', 'ltr');
    wrap.style.cssText = 'display:inline-flex;gap:3px;align-items:center;vertical-align:middle';
    if (f.kind === 'enc') {
      var p = h('span', null, wrap, 'packer');
      p.style.cssText = 'font-family:var(--font-mono);font-size:.72rem;border:1.5px solid var(--ink-soft);border-radius:4px;padding:0 4px;margin-inline-end:3px';
      KEYS[f.k].forEach(function (c) { block(wrap, KEYCOLS[c]); });
    } else {
      // the same sequence of system calls in every copy
      ['var(--dusty-blue)', 'var(--sage)', 'var(--clay)'].forEach(function (c) { block(wrap, c); });
      var t = h('span', null, wrap, 'syscalls');
      t.style.cssText = 'font-family:var(--font-mono);font-size:.72rem;color:var(--ink-soft);margin-inline-start:3px';
    }
  }
  function block(parent, colour) {
    var b = h('span', null, parent);
    b.setAttribute('aria-hidden', 'true');
    b.style.cssText = 'display:inline-block;width:12px;height:12px;border-radius:3px;background:' + colour;
  }

  /* ---------- the layout ---------- */
  function group(labelText, items, onPick) {
    var wrap = h('div', null, root);
    wrap.style.marginBottom = '.6rem';
    var lab = h('div', 'viz-label', wrap, labelText);
    lab.style.marginBottom = '.3rem';
    var row = h('div', 'viz-controls', wrap);
    row.style.marginTop = '0';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', labelText);
    var btns = {};
    items.forEach(function (it) {
      var b = h('button', 'viz-btn', row, it[1]);
      b.type = 'button';
      b.addEventListener('click', function () { onPick(it[0]); });
      btns[it[0]] = b;
    });
    return btns;
  }
  var vBtns = group('הווירוס', VIRUS, function (v) { st.v = v; st.round = roundOf(); render(true); });
  var sBtns = group('האנטי-וירוס', SCAN, function (x) { st.s = x; st.round = roundOf(); render(true); });

  var sig = h('div', 'viz-readout', root);
  sig.style.whiteSpace = 'normal';
  sig.style.marginTop = '.25rem';

  var grid = h('div', null, root);
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(max(11rem,40%),1fr));gap:.5rem;margin-top:.75rem';
  var cards = COPIES.map(function (k) {
    var card = h('div', null, grid);
    card.style.cssText = 'border:1.5px solid var(--line);border-radius:var(--radius-sm);padding:.5rem .6rem;background:var(--surface-2);transition:border-color .2s ease';
    var head = h('div', null, card);
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:.4rem;margin-bottom:.35rem';
    var title = h('strong', null, head, 'עותק ' + k);
    title.style.cssText = 'font-family:var(--font-display);font-size:.88rem';
    var badge = h('span', null, head);
    badge.style.cssText = 'font-size:.8rem;font-weight:700';
    var rows = {};
    ROWS.forEach(function (r) {
      var line = h('div', null, card);
      line.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.4rem;font-size:.8rem;padding:.15rem .3rem;border-radius:6px;transition:background-color .2s var(--ease-out)';
      var name = h('span', null, line, r[1]);
      name.style.color = 'var(--ink-soft)';
      rows[r[0]] = { line: line, cell: h('span', null, line) };
    });
    return { k: k, card: card, badge: badge, rows: rows };
  });

  var controls = h('div', 'viz-controls', root);
  var nextBtn = h('button', 'viz-btn primary', controls, 'המהלך הבא במרוץ');
  var resetBtn = h('button', 'viz-btn', controls, 'איפוס');
  nextBtn.type = 'button'; resetBtn.type = 'button';

  var note = h('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  function roundOf() {
    for (var i = 0; i < RACE.length; i++) if (RACE[i][0] === st.v && RACE[i][1] === st.s) return i;
    return -1;
  }

  /* ---------- drawing the state ---------- */
  function render(pulse) {
    VIRUS.forEach(function (it) { vBtns[it[0]].setAttribute('aria-pressed', String(st.v === it[0])); });
    SCAN.forEach(function (it) { sBtns[it[0]].setAttribute('aria-pressed', String(st.s === it[0])); });

    var signature = form(st.v, 1, st.s);
    sig.textContent = '';
    var lead = h('div', null, sig, 'החתימה שבידי האנטי-וירוס, מעותק 1 שכבר נתפס:');
    lead.style.cssText = 'font-family:var(--font-ui);font-size:.85rem;color:var(--ink-soft);margin-bottom:.2rem';
    var holder = h('div', null, sig);
    paint(holder, signature);
    sig.style.direction = 'rtl';
    sig.style.textAlign = 'right';

    var caught = 0;
    cards.forEach(function (c) {
      ROWS.forEach(function (r) {
        paint(c.rows[r[0]].cell, form(st.v, c.k, r[0]));
        c.rows[r[0]].line.classList.toggle('is-hot', r[0] === st.s);
      });
      var hit = form(st.v, c.k, st.s).key === signature.key;
      if (hit) caught++;
      c.badge.textContent = hit ? 'נתפס' : 'חמק';
      c.badge.className = hit ? 'is-good' : 'is-bad';
      c.card.style.borderColor = hit ? 'var(--ok)' : 'var(--err)';
      if (pulse && !reduce && c.badge.animate) {
        c.badge.animate([{ opacity: 0.3, transform: 'scale(0.94)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 200, easing: 'cubic-bezier(.23, 1, .32, 1)' });
      }
    });

    nextBtn.disabled = st.round === RACE.length - 1;
    nextBtn.textContent = st.round === -1 ? 'חזרה למרוץ' : 'המהלך הבא במרוץ';
    note.innerHTML = message(caught);
  }

  function message(caught) {
    var tally = ' (' + caught + ' מתוך 4 נתפסו)';
    var key = st.v + '/' + st.s;
    switch (key) {
      case 'plain/file': return 'סיבוב 1: כל עותק נראה אותו דבר, אז חתימה סטטית על הקובץ תופסת את כולם' + tally + '.';
      case 'poly/file': return 'הווירוס מוצפן במפתח אחר בכל עותק, ולכן בדיסק אין צורה משותפת. רק ה-<span dir="ltr">packer</span> גלוי, אבל הוא קטן ונראה כמו קוד פענוח רגיל, וחתימה עליו תביא התראות שווא' + tally + '.';
      case 'poly/mem': return 'כדי לרוץ, ה-<span dir="ltr">packer</span> מפענח את הווירוס בזיכרון, ושם כל העותקים שוב זהים. החתימה בזיכרון תופסת' + tally + '.';
      case 'meta/mem': return 'מנוע מטמורפי כותב את הקוד מחדש בכל עותק, כך שגם בזיכרון כל עותק שונה. חתימה על הצורה לא מוצאת דבר משותף' + tally + '.';
      case 'meta/behav': return 'הקוד שונה, אבל התוצאה, רצף קריאות המערכת, זהה. חתימה דינמית על ההתנהגות תופסת' + tally + '. כדי להסלים הווירוס יצטרך משהו חדש: הפרק הבא.';
      case 'plain/mem': return 'גם בזיכרון הווירוס הרגיל נראה אותו דבר, אז החתימה תופסת' + tally + '. במרוץ לא היה צורך בזה עדיין.';
      case 'plain/behav': return 'חתימה על התנהגות תופסת גם וירוס רגיל' + tally + ', כי ההתנהגות זהה בכל עותק.';
      case 'poly/behav': return 'ההצפנה משנה את הקובץ, לא את מה שהווירוס עושה, ולכן חתימה על ההתנהגות תופסת' + tally + '.';
      default: return 'קוד מטמורפי שונה גם בדיסק, ולכן חתימה על הקובץ לא תופסת' + tally + '.';
    }
  }

  nextBtn.addEventListener('click', function () {
    var r = st.round === -1 ? 0 : st.round + 1;
    st.round = r; st.v = RACE[r][0]; st.s = RACE[r][1];
    render(true);
  });
  resetBtn.addEventListener('click', function () { st.round = 0; st.v = 'plain'; st.s = 'file'; render(true); });

  render(false);
})();
