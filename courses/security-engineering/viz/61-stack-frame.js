/* 61 · המחסנית בזמן ריצת main(argc, argv) עם int x, y (s1-secure-coding.pdf, עמ׳ 23–26).
   מריצים את תשע הפקודות אחת אחת ורואים את ESP ואת EBP זזים ואת המסגרת נבנית ומשתחררת. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="61-stack-frame"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function s(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    for (var p in style || {}) e.style[p] = style[p];
    return e;
  }

  /* the lecture's code, slide p.23 */
  var CODE = [
    ['0040D340', 'push ebp'],
    ['0040D341', 'mov ebp,esp'],
    ['0040D343', 'sub esp,8'],
    ['0040D346', 'mov dword ptr [ebp-8],0CCCCCCCCh'],
    ['0040D34D', 'mov dword ptr [ebp-4],0CCCCCCCCh'],
    ['0040D354', 'mov eax,dword ptr [ebp+8]'],
    ['0040D357', 'mov esp,ebp'],
    ['0040D359', 'pop ebp'],
    ['0040D35A', 'ret']
  ];
  /* the six words of slide p.26, low addresses on top */
  var ADDR = ['0012FF78', '0012FF7C', '0012FF80', '0012FF84', '0012FF88', '0012FF8C'];
  var OFF = ['[EBP-8]', '[EBP-4]', 'EBP', '[EBP+4]', '[EBP+8]', '[EBP+0Ch]'];

  /* cell kinds: '' empty, 'on' in use, 'free' released, 'alloc' reserved but not written */
  function c(t, k) { return { t: t, k: k }; }
  var E = c('', '');
  var RA = c('Return Addr.', 'on'), A1 = c('Arg. 1 (argc)', 'on'), A2 = c('Arg. 2 (argv)', 'on');
  var PE = c('Previous EBP', 'on');

  var STATES = [
    { esp: 3, ebp: -1, eax: '?', cells: [E, E, E, RA, A1, A2], hot: [],
      note: 'CALL כבר דחפה את כתובת החזרה, ו-ESP מצביע עליה. מעליה, בכתובות הגבוהות, הארגומנטים שהקוראת השאירה.' },
    { esp: 2, ebp: -1, eax: '?', cells: [E, E, PE, RA, A1, A2], hot: [2],
      note: 'push ebp: ESP יורד ב-4, וה-EBP של הקוראת נשמר בכתובת 0012FF80.' },
    { esp: 2, ebp: 2, eax: '?', cells: [E, E, PE, RA, A1, A2], hot: [],
      note: 'mov ebp,esp: EBP מקבל את ESP. מעכשיו זו נקודת הייחוס: ארגומנטים מעליו (EBP+8), משתנים מקומיים מתחתיו.' },
    { esp: 0, ebp: 2, eax: '?', cells: [c('Var. 2 (y)', 'alloc'), c('Var. 1 (x)', 'alloc'), PE, RA, A1, A2], hot: [0, 1],
      note: 'sub esp,8: שני int של 4 בתים מוקצים בפקודה אחת. ESP יורד ב-8.' },
    { esp: 0, ebp: 2, eax: '?', cells: [c('y = CCCCCCCC', 'on'), c('Var. 1 (x)', 'alloc'), PE, RA, A1, A2], hot: [0],
      note: 'הערך 0CCCCCCCCh נכתב ל-[EBP-8], המשתנה השני (y). הגישה למשתנים היא EBP פחות משהו.' },
    { esp: 0, ebp: 2, eax: '?', cells: [c('y = CCCCCCCC', 'on'), c('x = CCCCCCCC', 'on'), PE, RA, A1, A2], hot: [1],
      note: 'ועכשיו [EBP-4], המשתנה הראשון (x).' },
    { esp: 0, ebp: 2, eax: 'argc', cells: [c('y = CCCCCCCC', 'on'), c('x = CCCCCCCC', 'on'), PE, RA, A1, A2], hot: [4],
      note: 'return argc: הארגומנט הראשון, ב-[EBP+8], מועתק ל-EAX, הרגיסטר של ערך ההחזרה.' },
    { esp: 2, ebp: 2, eax: 'argc', cells: [c('y = CCCCCCCC', 'free'), c('x = CCCCCCCC', 'free'), PE, RA, A1, A2], hot: [],
      note: 'mov esp,ebp: ESP חוזר ל-EBP, וכל המשתנים המקומיים משתחררים בבת אחת. הערכים עוד שם, אבל כבר מחוץ למחסנית.' },
    { esp: 3, ebp: -1, eax: 'argc', cells: [c('y = CCCCCCCC', 'free'), c('x = CCCCCCCC', 'free'), c('Previous EBP', 'free'), RA, A1, A2], hot: [],
      note: 'pop ebp: הקוראת מקבלת בחזרה את ה-EBP שלה, ו-ESP עולה ב-4, אל כתובת החזרה.' },
    { esp: 4, ebp: -1, eax: 'argc', cells: [c('y = CCCCCCCC', 'free'), c('x = CCCCCCCC', 'free'), c('Previous EBP', 'free'), c('Return Addr.', 'free'), A1, A2], hot: [],
      note: 'ret: המעבד לוקח את הערך שבראש המחסנית, כתובת החזרה, וממשיך לרוץ שם. ב-EAX מחכה argc לקוראת.' }
  ];

  /* ---------- the drawing ---------- */
  var ROW = 38, TOP = 10, CX = 92, CW = 142, CH = 32;
  var svg = s('svg', { viewBox: '0 0 360 ' + (TOP * 2 + ROW * 6), role: 'img',
    'aria-label': 'המחסנית: שש מילים מ-0012FF78 עד 0012FF8C, עם המצביעים ESP ו-EBP' },
    { direction: 'ltr', fontFamily: 'var(--font-mono)', maxWidth: '480px', margin: '0 auto' });
  var cellEls = [];
  ADDR.forEach(function (a, i) {
    var y = TOP + i * ROW;
    svg.appendChild(s('text', { x: 84, y: y + 20, 'text-anchor': 'end', 'font-size': 12 }, { fill: 'var(--ink-soft)' })).textContent = a;
    var r = s('rect', { x: CX, y: y, width: CW, height: CH, rx: 6 },
      { fill: 'var(--surface)', stroke: 'var(--line)', strokeWidth: '1.5', transition: 'fill .22s ' + EASE + ', opacity .22s ' + EASE });
    var t = s('text', { x: CX + CW / 2, y: y + 15, 'text-anchor': 'middle', 'font-size': 12.5 }, { fill: 'var(--ink)' });
    var o = s('text', { x: CX + CW / 2, y: y + 27, 'text-anchor': 'middle', 'font-size': 10.5 }, { fill: 'var(--ink-soft)' });
    o.textContent = OFF[i];
    svg.appendChild(r); svg.appendChild(t); svg.appendChild(o);
    cellEls.push({ r: r, t: t, o: o });
  });
  function tag(label, x, fill, ink) {
    var g = s('g', {}, {});
    if (x > CX + CW + 12) g.appendChild(s('line', { x1: CX + CW + 4, y1: 16, x2: x - 6, y2: 16 }, { stroke: fill, strokeWidth: '2', strokeDasharray: '3 3' }));
    g.appendChild(s('path', { d: 'M' + (x - 8) + ' 16 L' + x + ' 10 L' + x + ' 22 Z' }, { fill: fill }));
    g.appendChild(s('rect', { x: x, y: 5, width: 50, height: 22, rx: 6 }, { fill: fill }));
    var t = s('text', { x: x + 25, y: 20.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600 }, { fill: ink });
    t.textContent = label;
    g.appendChild(t);
    svg.appendChild(g);
    return g;
  }
  var ebpTag = tag('EBP', 304, 'var(--hl-deep)', 'var(--hl-ink)');
  var espTag = tag('ESP', 246, 'var(--accent)', 'var(--on-accent)');

  var stage = h('div', 'viz-stage');
  stage.appendChild(svg);

  var readout = h('div', 'viz-readout');
  readout.setAttribute('aria-live', 'polite');

  var table = h('table', 'viz-table');
  var tb = h('tbody');
  var rows = CODE.map(function (line) {
    var tr = h('tr');
    tr.appendChild(h('td', null, line[0]));
    var td = h('td');
    line[1].split(',').forEach(function (part, i, all) {
      var sp = h('span', null, part + (i < all.length - 1 ? ',' : ''));
      sp.style.whiteSpace = 'nowrap';
      td.appendChild(sp);
      if (i < all.length - 1) td.appendChild(document.createElement('wbr'));
    });
    td.style.textAlign = 'left';
    tr.appendChild(td);
    tb.appendChild(tr);
    return tr;
  });
  table.appendChild(tb);
  table.style.fontSize = '.8rem';
  [].forEach.call(table.querySelectorAll('td'), function (cell) { cell.style.padding = '.3rem .4rem'; });
  var tableWrap = h('div', 'viz-stage');
  tableWrap.dir = 'ltr';
  tableWrap.appendChild(table);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var controls = h('div', 'viz-controls');
  var next = h('button', 'viz-btn primary', 'צעד הבא');
  var back = h('button', 'viz-btn', 'צעד אחורה');
  var reset = h('button', 'viz-btn', 'איפוס');
  [next, back, reset].forEach(function (b) { b.type = 'button'; controls.appendChild(b); });

  root.appendChild(stage);
  root.appendChild(readout);
  root.appendChild(tableWrap);
  root.appendChild(note);
  root.appendChild(controls);

  var step = 0;

  function place(g, idx) {
    if (idx < 0) { g.style.opacity = '0'; return; }
    g.style.opacity = '1';
    g.style.transform = 'translateY(' + (TOP + idx * ROW) + 'px)';
  }

  function render() {
    var st = STATES[step];
    st.cells.forEach(function (cell, i) {
      var el = cellEls[i];
      var hot = st.hot.indexOf(i) >= 0;
      el.t.textContent = cell.t;
      el.r.style.fill = hot ? 'var(--hl-soft)' : (cell.k === 'on' || cell.k === 'alloc') ? 'var(--surface-2)' : 'var(--surface)';
      el.r.style.strokeDasharray = cell.k === 'alloc' || cell.k === 'free' ? '4 3' : '';
      el.r.style.stroke = cell.k === '' || cell.k === 'free' ? 'var(--line)' : 'var(--ink-soft)';
      el.t.style.opacity = cell.k === 'free' ? '0.45' : '1';
      el.o.style.opacity = st.ebp === 2 ? '1' : '0';
      el.t.setAttribute('y', TOP + i * ROW + (st.ebp === 2 ? 14 : 20));
    });
    place(espTag, st.esp);
    place(ebpTag, st.ebp);

    var ebpText = st.ebp < 0 ? "caller's" : ADDR[st.ebp];
    var eip = step < CODE.length ? CODE[step][0] : 'Return Addr.';
    readout.textContent = 'ESP = ' + ADDR[st.esp] + '\nEBP = ' + ebpText + '\nEAX = ' + st.eax + '\nEIP = ' + eip;
    rows.forEach(function (tr, i) { tr.classList.toggle('is-hot', i === step); });
    note.textContent = '';
    note.appendChild(h('strong', null, 'צעד ' + step + ' מתוך ' + CODE.length));
    note.appendChild(document.createTextNode(' · '));
    var m = /^([A-Za-z][^:]*): (.*)$/.exec(st.note);
    if (m) {
      var code = h('bdi', null, m[1]);
      code.dir = 'ltr';
      code.style.fontFamily = 'var(--font-mono)';
      note.appendChild(code);
      note.appendChild(document.createTextNode(': ' + m[2]));
    } else {
      note.appendChild(document.createTextNode(st.note));
    }
    next.disabled = step === CODE.length;
    back.disabled = step === 0;
  }

  next.addEventListener('click', function () {
    if (step < CODE.length) { step++; render(); }
    if (next.disabled) reset.focus();
  });
  back.addEventListener('click', function () {
    if (step > 0) { step--; render(); }
    if (back.disabled) next.focus();
  });
  reset.addEventListener('click', function () { step = 0; render(); });

  render();
  /* motion only after the first paint: no movement on page load */
  requestAnimationFrame(function () {
    [espTag, ebpTag].forEach(function (g) {
      g.style.transition = 'transform .24s ' + EASE + ', opacity .2s ' + EASE;
    });
  });
})();
