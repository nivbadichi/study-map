/* 72 · a caged process: a PID namespace changes what top sees, a memory cgroup limits what stress may take.
   Numbers from s2-system-2.pdf pp. 49 and 52: 339 / 2 tasks, KiB Mem 24423136, limit 64*1024*1024,
   stress 60000000 runs, 70000000 gets signal 9. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="72-cage"]');
  if (!root) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var HOST_TASKS = 339, NS_TASKS = 2, MEM_KIB = '24423136';
  var LIMIT = 64 * 1024 * 1024;               // 67108864 bytes
  var MIN = 10000000, MAX = 100000000, STEP = 10000000;
  var LECTURE = { ns: true, cg: true, req: 60000000 };
  var state = { ns: LECTURE.ns, cg: LECTURE.cg, req: LECTURE.req, last: 'start' };

  function s(tag, attrs, style, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (style) n.setAttribute('style', style);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ---------- the drawing ---------- */
  var stage = h('div', 'viz-stage', root);
  var svg = s('svg', { viewBox: '0 0 360 236', role: 'img', 'aria-label': 'תהליכי המחשב וזיכרון התהליך הכלוא' },
    'direction:ltr;font-family:var(--font-ui)', stage);

  var MONO = 'font-family:var(--font-mono);font-size:12px;fill:var(--ink)';
  var SOFT = 'font-size:12px;fill:var(--ink-soft)';

  // part 1: what top sees
  var tasksText = s('text', { x: 20, y: 16 }, MONO, svg);
  s('text', { x: 340, y: 16 }, SOFT + ';direction:rtl', svg).textContent = 'מה top רואה';
  var dots = [];
  var COLS = 34;
  for (var i = 0; i < HOST_TASKS; i++) {
    var cx = 22 + (i % COLS) * 9.6, cy = 32 + Math.floor(i / COLS) * 10;
    var mine = i >= HOST_TASKS - NS_TASKS;   // the shell and top, the two the namespace keeps
    dots.push(s('circle', { cx: cx.toFixed(1), cy: cy, r: mine ? 3.6 : 3.1 },
      'fill:' + (mine ? 'var(--accent)' : 'var(--ink-soft)') + ';transition:opacity .22s var(--ease-out)', svg));
  }
  var last = dots[HOST_TASKS - NS_TASKS];
  var cage = s('rect', { x: Number(last.getAttribute('cx')) - 6.5, y: 115, width: 23, height: 14, rx: 5 },
    'fill:none;stroke:var(--hl-deep);stroke-width:2;stroke-dasharray:4 3;transition:opacity .22s var(--ease-out)', svg);

  // part 2: memory
  var memText = s('text', { x: 20, y: 152 }, MONO, svg);
  s('text', { x: 340, y: 152 }, SOFT + ';direction:rtl', svg).textContent = 'כמה stress תופס';
  var BX = 20, BW = 320, BY = 176, BH = 18;
  s('rect', { x: BX, y: BY, width: BW, height: BH, rx: 5 }, 'fill:var(--surface-2);stroke:var(--line)', svg);
  var fill = s('rect', { x: BX, y: BY, width: BW, height: BH, rx: 5 },
    'transform-box:fill-box;transform-origin:left center;transition:transform .25s var(--ease-out),fill .2s ease', svg);
  var limX = BX + BW * LIMIT / MAX;
  var limGroup = s('g', {}, 'transition:opacity .22s var(--ease-out)', svg);
  s('line', { x1: limX, x2: limX, y1: BY - 8, y2: BY + BH + 6 }, 'stroke:var(--ink);stroke-width:2;stroke-dasharray:3 3', limGroup);
  s('text', { x: limX, y: BY - 11, 'text-anchor': 'middle' }, 'font-family:var(--font-mono);font-size:11px;fill:var(--ink)', limGroup)
    .textContent = '64MB';
  var noLimit = s('text', { x: 340, y: BY - 6 }, 'direction:rtl;font-size:11px;fill:var(--ink-soft);transition:opacity .22s var(--ease-out)', svg);
  noLimit.textContent = 'אין גבול';
  s('text', { x: BX, y: 212 }, 'font-family:var(--font-mono);font-size:10px;fill:var(--ink-soft)', svg).textContent = '0';
  s('text', { x: BX + BW, y: 212, 'text-anchor': 'end' }, 'font-family:var(--font-mono);font-size:10px;fill:var(--ink-soft)', svg)
    .textContent = '100,000,000 B';
  var verdict = s('text', { x: 180, y: 230, 'text-anchor': 'middle' }, 'direction:rtl;font-size:13px;font-weight:600', svg);

  /* ---------- the controls ---------- */
  var controls = h('div', 'viz-controls', root);
  var nsBtn = h('button', 'viz-btn', controls, 'מרחב שמות חדש (PID)');
  var cgBtn = h('button', 'viz-btn', controls, 'קבוצת בקרה: 64MB');
  var resetBtn = h('button', 'viz-btn', controls, 'איפוס');
  [nsBtn, cgBtn, resetBtn].forEach(function (b) { b.type = 'button'; });

  var row = h('div', 'viz-row', root);
  row.style.marginTop = '.75rem';
  var label = h('label', 'viz-label', row);
  label.htmlFor = 'viz72-req';
  var range = h('input', 'viz-range', row);
  range.type = 'range'; range.id = 'viz72-req';
  range.min = MIN; range.max = MAX; range.step = STEP;
  range.setAttribute('dir', 'ltr');

  var readout = h('div', 'viz-readout', root);
  var note = h('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  /* ---------- drawing the state ---------- */
  function render() {
    var over = state.cg && state.req > LIMIT;
    nsBtn.setAttribute('aria-pressed', String(state.ns));
    cgBtn.setAttribute('aria-pressed', String(state.cg));
    range.value = state.req;
    range.setAttribute('aria-valuetext', fmt(state.req) + ' בתים');
    label.innerHTML = 'כמה זיכרון <span dir="ltr">stress</span> מבקש: <span dir="ltr">' + fmt(state.req) + '</span> בתים';

    var tasks = state.ns ? NS_TASKS : HOST_TASKS;
    tasksText.textContent = 'Tasks: ' + tasks + ' total';
    for (var i = 0; i < HOST_TASKS - NS_TASKS; i++) dots[i].style.opacity = state.ns ? '0.12' : '1';
    cage.style.opacity = state.ns ? '1' : '0';
    memText.textContent = 'KiB Mem: ' + MEM_KIB + ' total';

    fill.style.transform = 'scaleX(' + (state.req / MAX).toFixed(4) + ')';
    fill.style.fill = over ? 'var(--err)' : 'var(--ok)';
    limGroup.style.opacity = state.cg ? '1' : '0';
    noLimit.style.opacity = state.cg ? '0' : '1';
    verdict.textContent = over ? 'stress נהרג (signal 9)' : 'stress רץ';
    verdict.style.fill = over ? 'var(--err)' : 'var(--ok)';

    readout.textContent =
      'top: Tasks ' + tasks + ' total\n' +
      'top: KiB Mem ' + MEM_KIB + ' total\n' +
      (state.cg ? 'limit: ' + LIMIT + ' B (64MB)\n' : 'limit: none (no cgroup)\n') +
      'stress ' + state.req + ' B: ' + (over ? 'signal 9' : 'runs');

    note.innerHTML = message(over);
  }

  function message(over) {
    var req = '<span dir="ltr">' + fmt(state.req) + '</span>';
    var lim = '<span dir="ltr">67,108,864</span>';
    if (state.last === 'start') {
      return 'ההדגמות מהשקפים: מרחב שמות חדש וגבול של <span dir="ltr">64MB</span>. הזיזו את <span dir="ltr">stress</span> ל-<span dir="ltr">70,000,000</span> בתים וראו מה קורה.';
    }
    if (state.last === 'ns') {
      return state.ns
        ? 'מרחב שמות חדש: <span dir="ltr">top</span> רואה רק 2 תהליכים במקום 339, אבל הזיכרון הכולל לא השתנה. מרחב שמות משנה מה רואים, לא כמה צורכים.'
        : 'בלי מרחב שמות <span dir="ltr">top</span> רואה את כל 339 התהליכים של המחשב.';
    }
    if (!state.cg) {
      return 'בלי קבוצת בקרה אין גבול: גם ' + req + ' בתים נכנסים, והתהליך יכול לתפוס עד כל הזיכרון של המחשב, גם בתוך מרחב שמות.';
    }
    return over
      ? 'הבקשה, ' + req + ' בתים, גדולה מהגבול של ' + lim + ' בתים. הליבה הורגת את התהליך באות 9, וביומן כתוב <span dir="ltr" style="white-space:nowrap">out of memory</span>.'
      : 'הבקשה, ' + req + ' בתים, קטנה מהגבול של ' + lim + ' בתים, ולכן <span dir="ltr">stress</span> רץ.';
  }

  nsBtn.addEventListener('click', function () { state.ns = !state.ns; state.last = 'ns'; render(); });
  cgBtn.addEventListener('click', function () { state.cg = !state.cg; state.last = 'cg'; render(); });
  range.addEventListener('input', function () { state.req = Number(range.value); state.last = 'req'; render(); });
  resetBtn.addEventListener('click', function () {
    state.ns = LECTURE.ns; state.cg = LECTURE.cg; state.req = LECTURE.req; state.last = 'start'; render();
  });

  render();
})();
