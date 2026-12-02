/* NAT translation table that fills as the lecture's hosts send packets out (n1-network.pdf, p. 39-45).
   Plain JS, no library. Colours only through the site's CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="37-nat-table"]');
  if (!root) return;

  var PUBLIC_IP = '132.66.200.74';
  var SERVER_IP = '164.67.228.152';
  // the slide's table, row by row (row 5 is empty on the slide)
  var DEVICES = [
    { row: 1, ip: '10.192.3.1', orig: 4545, trans: 1077 },
    { row: 2, ip: '10.192.3.3', orig: 7283, trans: 8687 },
    { row: 3, ip: '10.192.3.5', orig: 1178, trans: 1325 },
    { row: 4, ip: '10.192.3.8', orig: 2746, trans: 7527 }
  ];
  var X = { host: 46, nat: 160, net: 274 };
  var MOVE = 260, PAUSE = 140;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, style) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (style) n.setAttribute('style', style);
    return n;
  }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ltr(text) { var s = h('span', null, text); s.dir = 'ltr'; return s; }

  /* ---------- the lane: inside host, NAT box, internet ---------- */
  var stage = h('div', 'viz-stage');
  var svg = svgEl('svg', { viewBox: '0 0 320 100', role: 'img', 'aria-label': 'מחשב פנימי, קופסת NAT והאינטרנט, וחבילה שעוברת ביניהם' },
    'max-width:520px;margin:0 auto;direction:ltr');
  stage.appendChild(svg);
  svg.appendChild(svgEl('line', { x1: X.host, y1: 34, x2: X.net, y2: 34 }, 'stroke:var(--line);stroke-width:2'));
  // laptop
  svg.appendChild(svgEl('rect', { x: X.host - 16, y: 22, width: 32, height: 20, rx: 3 }, 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5'));
  svg.appendChild(svgEl('rect', { x: X.host - 21, y: 42, width: 42, height: 4, rx: 2 }, 'fill:var(--ink-soft)'));
  // NAT box
  var natBox = svgEl('rect', { x: X.nat - 26, y: 18, width: 52, height: 32, rx: 6 }, 'fill:var(--surface-2);stroke:var(--ink);stroke-width:1.5;transition:stroke .2s ease');
  svg.appendChild(natBox);
  var natTxt = svgEl('text', { x: X.nat, y: 38, 'text-anchor': 'middle' }, 'font:700 11px var(--font-mono);fill:var(--ink)');
  natTxt.textContent = 'NAT';
  svg.appendChild(natTxt);
  // internet globe
  svg.appendChild(svgEl('circle', { cx: X.net, cy: 34, r: 16 }, 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5'));
  svg.appendChild(svgEl('ellipse', { cx: X.net, cy: 34, rx: 7, ry: 16 }, 'fill:none;stroke:var(--ink-soft);stroke-width:1'));
  svg.appendChild(svgEl('line', { x1: X.net - 16, y1: 34, x2: X.net + 16, y2: 34 }, 'stroke:var(--ink-soft);stroke-width:1'));

  function label(x, y, text, mono) {
    var t = svgEl('text', { x: x, y: y, 'text-anchor': 'middle' },
      mono ? 'font:600 10.5px var(--font-mono);fill:var(--ink-soft)' : 'font:600 12px var(--font-ui);fill:var(--ink);direction:rtl');
    t.textContent = text;
    svg.appendChild(t);
    return t;
  }
  label(X.host, 66, 'מחשב פנימי');
  var hostIp = label(X.host, 82, '10.192.3.x', true);
  label(X.nat, 66, 'קופסת NAT');
  label(X.nat, 82, PUBLIC_IP, true);
  var netName = label(X.net, 66, 'אינטרנט');
  var netIp = label(X.net, 82, SERVER_IP, true);

  // the packet
  var pkt = svgEl('g', {}, 'opacity:0;transition:transform ' + MOVE + 'ms var(--ease-io), opacity .15s ease-out');
  var pktBody = svgEl('rect', { x: -12, y: 26, width: 24, height: 16, rx: 3 }, 'fill:var(--hl);stroke:var(--ink);stroke-width:1.5');
  pkt.appendChild(pktBody);
  pkt.appendChild(svgEl('line', { x1: -6, y1: 31, x2: 6, y2: 31 }, 'stroke:var(--ink);stroke-width:1.2'));
  pkt.appendChild(svgEl('line', { x1: -6, y1: 36, x2: 3, y2: 36 }, 'stroke:var(--ink);stroke-width:1.2'));
  svg.appendChild(pkt);
  root.appendChild(stage);

  /* ---------- the packet header, as on the slide ---------- */
  var readout = h('div', 'viz-readout');
  readout.style.fontSize = '.8rem';
  readout.setAttribute('aria-label', 'כותרת החבילה');
  root.appendChild(readout);

  /* ---------- the translation table ---------- */
  var tWrap = h('div', 'viz-stage');
  var table = h('table', 'viz-table');
  table.setAttribute('aria-label', 'טבלת התרגום של קופסת ה-NAT');
  var tbody = h('tbody'), trh = h('tr');
  // header row kept in tbody so the lesson-table header colours do not apply inside the viz
  ['#', 'כתובת פרטית', 'פורט מקורי', 'פורט מתורגם'].forEach(function (t) { var th = h('th', null, t); th.scope = 'col'; trh.appendChild(th); });
  tbody.appendChild(trh);
  var rows = [];
  for (var r = 1; r <= 5; r++) {
    var tr = h('tr');
    var cells = [h('td', null, String(r)), h('td'), h('td'), h('td')];
    cells.forEach(function (c) { tr.appendChild(c); });
    tbody.appendChild(tr);
    rows.push({ tr: tr, cells: cells });
  }
  table.appendChild(tbody);
  tWrap.appendChild(table);
  root.appendChild(tWrap);

  /* ---------- controls ---------- */
  var ask = h('p', 'viz-label', 'מי שולח חבילה החוצה? (המכשירים מהטבלה שבשקף)');
  ask.style.margin = '1rem 0 0';
  root.appendChild(ask);
  var devRow = h('div', 'viz-controls');
  devRow.style.marginTop = '.5rem';
  var devBtns = DEVICES.map(function (d) {
    var b = h('button', 'viz-btn');
    b.type = 'button';
    b.appendChild(ltr(d.ip));
    b.setAttribute('aria-label', 'המחשב ' + d.ip + ' שולח חבילה החוצה');
    b.addEventListener('click', function () { sendOut(d); });
    devRow.appendChild(b);
    return b;
  });
  root.appendChild(devRow);

  var ctl = h('div', 'viz-controls');
  var replyBtn = h('button', 'viz-btn primary', 'התשובה חוזרת');
  replyBtn.type = 'button';
  replyBtn.addEventListener('click', function () { reply(); });
  var maloryBtn = h('button', 'viz-btn');
  maloryBtn.type = 'button';
  maloryBtn.appendChild(ltr('Malory'));
  maloryBtn.appendChild(document.createTextNode(' שולחת חבילה שלא ביקשו'));
  maloryBtn.addEventListener('click', function () { malory(); });
  var resetBtn = h('button', 'viz-btn', 'איפוס');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', function () { reset(); });
  ctl.appendChild(replyBtn); ctl.appendChild(maloryBtn); ctl.appendChild(resetBtn);
  root.appendChild(ctl);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  /* ---------- state ---------- */
  var filled, last, run = 0;

  function place(x, instant) {
    if (instant) {
      pkt.style.transition = 'none';
      pkt.style.transform = 'translate(' + x + 'px,0)';
      pkt.getBoundingClientRect();
      pkt.style.transition = '';
    } else {
      pkt.style.transform = 'translate(' + x + 'px,0)';
    }
  }
  function later(id, ms, fn) { setTimeout(function () { if (id === run) fn(); }, ms); }
  function header(src, dst) { readout.textContent = 'SOURCE      ' + src + '\nDESTINATION ' + dst; }
  function hot(rowIdx) {
    rows.forEach(function (r, i) { r.cells.forEach(function (c) { c.classList.toggle('is-hot', i === rowIdx); c.classList.remove('is-bad'); }); });
  }
  function setNote(parts) {
    note.textContent = '';
    parts.forEach(function (p) { note.appendChild(typeof p === 'string' ? document.createTextNode(p) : p); });
  }
  function natAlarm(on) { natBox.style.stroke = on ? 'var(--err)' : 'var(--ink)'; }
  function pktColour(v) { pktBody.style.fill = v; }

  function sendOut(d) {
    var id = ++run;
    natAlarm(false);
    netName.textContent = 'אינטרנט'; netIp.textContent = SERVER_IP;
    hostIp.textContent = d.ip;
    pktColour('var(--hl)');
    place(X.host, true);
    pkt.style.opacity = '1';
    header(d.ip + ':' + d.orig, SERVER_IP);
    hot(-1);
    setNote(['המחשב ', ltr(d.ip), ' שולח חבילה מהפורט ', ltr(String(d.orig)), '. בתוך הרשת כתובת המקור היא עדיין הכתובת הפרטית שלו.']);
    later(id, 30, function () { place(X.nat); });
    later(id, 30 + MOVE + PAUSE, function () {
      var row = rows[d.row - 1];
      var isNew = !filled[d.row];
      filled[d.row] = true;
      row.cells[1].textContent = d.ip; row.cells[2].textContent = String(d.orig); row.cells[3].textContent = String(d.trans);
      hot(d.row - 1);
      header(PUBLIC_IP + ':' + d.trans, SERVER_IP);
      last = d;
      replyBtn.disabled = false;
      var parts = ['הקופסה החליפה את המקור ל-', ltr(PUBLIC_IP), ' ואת הפורט ל-', ltr(String(d.trans)),
        isNew ? ', ורשמה את ההחלפה בשורה ' + d.row + '. בחוץ אף אחד לא רואה את ' : '. השורה ' + d.row + ' כבר קיימת, אז הקופסה משתמשת בה שוב. בחוץ אף אחד לא רואה את ',
        ltr(d.ip), '.'];
      if (DEVICES.every(function (x) { return filled[x.row]; })) parts.push(' עכשיו הטבלה זהה לזו שבשקף.');
      setNote(parts);
      place(X.net);
    });
  }

  function reply() {
    if (!last) return;
    var d = last, id = ++run;
    natAlarm(false);
    netName.textContent = 'אינטרנט'; netIp.textContent = SERVER_IP;
    hostIp.textContent = d.ip;
    pktColour('var(--teal)');
    place(X.net, true);
    pkt.style.opacity = '1';
    hot(-1);
    header(SERVER_IP, PUBLIC_IP + ':' + d.trans);
    setNote(['תשובה מגיעה לכתובת הציבורית, לפורט ', ltr(String(d.trans)), '. מבחוץ זה כל מה שידוע.']);
    later(id, 30, function () { place(X.nat); });
    later(id, 30 + MOVE + PAUSE, function () {
      hot(d.row - 1);
      header(SERVER_IP, d.ip + ':' + d.orig);
      setNote(['הקופסה מחפשת את ', ltr(String(d.trans)), ' בעמודת הפורט המתורגם, מוצאת את שורה ' + d.row + ', ומעבירה את התשובה ל-', ltr(d.ip), ', פורט ', ltr(String(d.orig)), '.']);
      place(X.host);
    });
  }

  function malory() {
    var id = ++run;
    natAlarm(false);
    netName.textContent = 'Malory'; netIp.textContent = '';
    hostIp.textContent = '10.192.3.x';
    pktColour('var(--err)');
    place(X.net, true);
    pkt.style.opacity = '1';
    hot(-1);
    header('Malory', PUBLIC_IP + ':?');
    setNote([ltr('Malory'), ' שולחת חבילה לכתובת הציבורית, בלי שאף מחשב בפנים פתח איתה שיחה.']);
    later(id, 30, function () { place(X.nat); });
    later(id, 30 + MOVE + PAUSE, function () {
      natAlarm(true);
      setNote(['לפורט הזה אין שורה בטבלה, ולכן לחבילה אין מכשיר יעד והיא נעצרת בקופסה. ', ltr('Malory'), ' גם לא יודעת אילו מחשבים יש בפנים.']);
    });
  }

  function reset() {
    run++;
    filled = {}; last = null;
    rows.forEach(function (r, i) {
      r.cells[1].textContent = i === 4 ? '(ריקה)' : '';
      r.cells[2].textContent = ''; r.cells[3].textContent = '';
    });
    hot(-1);
    natAlarm(false);
    netName.textContent = 'אינטרנט'; netIp.textContent = SERVER_IP;
    hostIp.textContent = '10.192.3.x';
    pkt.style.opacity = '0';
    place(X.host, true);
    replyBtn.disabled = true;
    header('-', SERVER_IP);
    setNote(['הטבלה ריקה. בחרו מחשב ששולח חבילה החוצה, וראו איך הקופסה ממלאת שורה ומחליפה את כתובת המקור.']);
  }

  reset();
})();
