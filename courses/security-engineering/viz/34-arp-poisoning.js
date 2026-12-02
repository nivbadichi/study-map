/* ARP poisoning on a switched LAN, built on the lecture's capture (n1-network.pdf, p. 10, 16, 18-20):
   "Who has 10.27.152.1? Tell 10.27.152.168" / "10.27.152.1 is at 00:04:75:f6:ab:8e".
   Shown as boxes and a moving frame only. Plain JS, colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="34-arp-poisoning"]');
  if (!root) return;

  var VICTIM_IP = '10.27.152.168';
  var ROUTER_IP = '10.27.152.1';
  var ROUTER_MAC = '00:04:75:f6:ab:8e';
  var MAL_MAC = 'MAC(Malory)';
  var P = { victim: [48, 52], sw: [160, 52], router: [272, 52], malory: [160, 118] };
  var MOVE = 240;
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

  /* ---------- mode: the normal LAN, or Malory on the same LAN ---------- */
  var modeRow = h('div', 'viz-controls');
  modeRow.style.marginTop = '0';
  modeRow.setAttribute('role', 'group');
  modeRow.setAttribute('aria-label', 'מי מחובר לרשת');
  var modeNormal = h('button', 'viz-btn', 'רשת רגילה');
  var modeMal = h('button', 'viz-btn');
  modeMal.textContent = 'מלורי ברשת';
  [modeNormal, modeMal].forEach(function (b) { b.type = 'button'; modeRow.appendChild(b); });
  modeNormal.addEventListener('click', function () { setMode(false); });
  modeMal.addEventListener('click', function () { setMode(true); });
  root.appendChild(modeRow);

  /* ---------- the LAN: victim, switch, router, Malory ---------- */
  var stage = h('div', 'viz-stage');
  stage.style.marginTop = '1rem';
  var svg = svgEl('svg', { viewBox: '0 0 320 170', role: 'img', 'aria-label': 'רשת מקומית עם מתג: מחשב הקורבן, הנתב ומלורי, ומסגרת שעוברת ביניהם' },
    'max-width:520px;margin:0 auto;direction:ltr');
  stage.appendChild(svg);
  function wire(a, b) { return svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, 'stroke:var(--line);stroke-width:2'); }
  svg.appendChild(wire(P.victim, P.sw));
  svg.appendChild(wire(P.sw, P.router));
  var malWire = wire(P.sw, P.malory);
  svg.appendChild(malWire);

  // victim laptop
  svg.appendChild(svgEl('rect', { x: P.victim[0] - 16, y: 40, width: 32, height: 20, rx: 3 }, 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5'));
  svg.appendChild(svgEl('rect', { x: P.victim[0] - 21, y: 60, width: 42, height: 4, rx: 2 }, 'fill:var(--ink-soft)'));
  // switch
  svg.appendChild(svgEl('rect', { x: P.sw[0] - 26, y: 42, width: 52, height: 20, rx: 4 }, 'fill:var(--surface-2);stroke:var(--ink);stroke-width:1.5'));
  for (var i = 0; i < 4; i++) svg.appendChild(svgEl('rect', { x: P.sw[0] - 18 + i * 10, y: 49, width: 6, height: 6, rx: 1 }, 'fill:var(--ink-soft)'));
  // router
  svg.appendChild(svgEl('rect', { x: P.router[0] - 20, y: 44, width: 40, height: 18, rx: 4 }, 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1.5'));
  svg.appendChild(svgEl('line', { x1: P.router[0] - 10, y1: 44, x2: P.router[0] - 14, y2: 32 }, 'stroke:var(--ink-soft);stroke-width:1.5'));
  svg.appendChild(svgEl('line', { x1: P.router[0] + 10, y1: 44, x2: P.router[0] + 14, y2: 32 }, 'stroke:var(--ink-soft);stroke-width:1.5'));
  // Malory
  var malG = svgEl('g', {}, 'transition:opacity .2s ease-out');
  malG.appendChild(svgEl('circle', { cx: P.malory[0], cy: P.malory[1] - 8, r: 7 }, 'fill:var(--err)'));
  malG.appendChild(svgEl('path', { d: 'M' + (P.malory[0] - 13) + ' ' + (P.malory[1] + 12) + ' q13 -20 26 0 z' }, 'fill:var(--err)'));
  svg.appendChild(malG);

  function label(x, y, text, mono, parent) {
    var t = svgEl('text', { x: x, y: y, 'text-anchor': 'middle' },
      mono ? 'font:600 10px var(--font-mono);fill:var(--ink-soft)' : 'font:600 12px var(--font-ui);fill:var(--ink);direction:rtl');
    t.textContent = text;
    (parent || svg).appendChild(t);
    return t;
  }
  label(P.victim[0], 84, 'הקורבן');
  label(P.victim[0], 98, VICTIM_IP, true);
  label(P.sw[0], 32, 'מתג (Switch)');
  label(P.router[0], 84, 'הנתב');
  label(P.router[0], 98, ROUTER_IP, true);
  label(P.malory[0], 146, 'מלורי', false, malG);
  label(P.malory[0], 160, MAL_MAC, true, malG);

  // frames on the wire (three, for the broadcast)
  function makeFrame() {
    var g = svgEl('g', {}, 'opacity:0;transition:transform ' + MOVE + 'ms var(--ease-io), opacity .15s ease-out');
    var body = svgEl('rect', { x: -10, y: -7, width: 20, height: 14, rx: 3 }, 'fill:var(--hl);stroke:var(--ink);stroke-width:1.5');
    g.appendChild(body);
    svg.appendChild(g);
    return { g: g, body: body };
  }
  var frames = [makeFrame(), makeFrame(), makeFrame()];
  root.appendChild(stage);

  /* ---------- what is on the wire ---------- */
  var readout = h('div', 'viz-readout');
  readout.style.fontSize = '.7rem';
  readout.setAttribute('aria-label', 'מה עובר על הקו');
  root.appendChild(readout);

  /* ---------- the victim's ARP cache ---------- */
  var cap = h('p', 'viz-label', 'זיכרון ה-ARP של הקורבן');
  cap.style.margin = '.9rem 0 0';
  root.appendChild(cap);
  var tWrap = h('div', 'viz-stage');
  var table = h('table', 'viz-table');
  table.setAttribute('aria-label', 'זיכרון ה-ARP של הקורבן');
  var tbody = h('tbody'), trh = h('tr');
  ['IP', 'MAC'].forEach(function (t) { var th = h('th', null, t); th.scope = 'col'; trh.appendChild(th); });
  tbody.appendChild(trh);
  var tr = h('tr'), ipCell = h('td', null, ROUTER_IP), macCell = h('td');
  tr.appendChild(ipCell); tr.appendChild(macCell); tbody.appendChild(tr);
  table.appendChild(tbody);
  tWrap.appendChild(table);
  root.appendChild(tWrap);

  /* ---------- step controls ---------- */
  var ctl = h('div', 'viz-controls');
  var stepBtn = h('button', 'viz-btn primary', 'הצעד הבא');
  stepBtn.type = 'button';
  stepBtn.addEventListener('click', function () { next(); });
  var resetBtn = h('button', 'viz-btn', 'איפוס');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', function () { setMode(false); });
  var counter = h('span', 'viz-label');
  counter.setAttribute('aria-hidden', 'true');
  ctl.appendChild(stepBtn); ctl.appendChild(resetBtn); ctl.appendChild(counter);
  root.appendChild(ctl);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  /* ---------- state and motion ---------- */
  var withMalory = false, step = 0, run = 0;
  var LAST = 3;

  function at(f, p, instant) {
    if (instant) {
      f.g.style.transition = 'none';
      f.g.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      f.g.getBoundingClientRect();
      f.g.style.transition = '';
    } else {
      f.g.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    }
  }
  // move a frame along a path of points, one segment at a time
  function travel(f, path, colour, id, done) {
    f.body.style.fill = colour;
    at(f, path[0], true);
    f.g.style.opacity = '1';
    var k = 1;
    function hop() {
      if (id !== run) return;
      if (k >= path.length) { if (done) done(); return; }
      at(f, path[k++]);
      setTimeout(hop, MOVE + 40);
    }
    setTimeout(hop, 30);
  }
  function hideFrames() { frames.forEach(function (f) { f.g.style.opacity = '0'; }); }
  function setNote(parts) {
    note.textContent = '';
    parts.forEach(function (p) { note.appendChild(typeof p === 'string' ? document.createTextNode(p) : p); });
  }
  function cache(mac, bad) {
    macCell.textContent = mac || '';
    macCell.classList.toggle('is-bad', !!bad);
    macCell.classList.toggle('is-good', !!mac && !bad);
    [ipCell, macCell].forEach(function (c) { c.classList.toggle('is-hot', !!mac); });
  }
  function paintCounter() {
    counter.textContent = 'צעד ' + step + ' מתוך ' + LAST;
    // the step button turns off at the end; move keyboard focus to reset instead of losing it
    if (step >= LAST && document.activeElement === stepBtn) resetBtn.focus();
    stepBtn.disabled = step >= LAST;
  }

  function setMode(mal) {
    run++;
    withMalory = mal;
    step = 0;
    modeNormal.setAttribute('aria-pressed', String(!mal));
    modeMal.setAttribute('aria-pressed', String(mal));
    malG.style.opacity = mal ? '1' : '0';
    malWire.style.opacity = mal ? '1' : '0';
    hideFrames();
    cache(null);
    macCell.classList.remove('is-hot'); ipCell.classList.remove('is-hot');
    readout.textContent = '—';
    setNote(mal
      ? ['אותה רשת, אבל ', 'מלורי מחובר לאותו מתג. הקורבן רוצה לשלוח חבילת IP החוצה דרך הנתב, וזיכרון ה-ARP שלו ריק.']
      : ['הקורבן רוצה לשלוח חבילת IP החוצה דרך הנתב. לשם כך הוא צריך את כתובת ה-MAC של הנתב, וזיכרון ה-ARP שלו ריק.']);
    paintCounter();
  }

  function next() {
    if (step >= LAST) return;
    step++;
    var id = ++run;
    hideFrames();
    paintCounter();
    if (step === 1) {
      readout.textContent = 'ARP request (broadcast)\nWho has ' + ROUTER_IP + '?\nTell ' + VICTIM_IP;
      travel(frames[0], [P.victim, P.sw, P.router], 'var(--hl)', id);
      if (withMalory) travel(frames[1], [P.victim, P.sw, P.malory], 'var(--hl)', id);
      setNote(withMalory
        ? ['הבקשה משודרת לכולם, ולכן גם ', 'מלורי שומע אותה.']
        : ['הקורבן משדר לכולם: מי זה ', ltr(ROUTER_IP), '? כל מי שמחובר לרשת שומע את הבקשה.']);
    } else if (step === 2) {
      if (!withMalory) {
        readout.textContent = 'ARP reply\n' + ROUTER_IP + ' is at ' + ROUTER_MAC;
        travel(frames[0], [P.router, P.sw, P.victim], 'var(--teal)', id, function () {
          cache(ROUTER_MAC, false);
          setNote(['הנתב עונה, והקורבן שומר את התשובה בזיכרון ה-ARP שלו.']);
        });
        setNote(['הנתב עונה עם כתובת ה-MAC שלו.']);
      } else {
        readout.textContent = 'ARP reply (router)\n' + ROUTER_IP + ' is at ' + ROUTER_MAC +
          '\nARP reply (Malory)\n' + ROUTER_IP + ' is at ' + MAL_MAC;
        travel(frames[0], [P.router, P.sw, P.victim], 'var(--teal)', id);
        travel(frames[1], [P.malory, P.sw, P.victim], 'var(--err)', id, function () {
          cache(MAL_MAC, true);
          setNote(['אין שום אימות, אז הקורבן לא יכול לדעת מי מהשניים הוא הנתב האמיתי. בהרעלת ARP נשמרת בזיכרון התשובה של ',
            'מלורי, עם כתובת ה-MAC שלו.']);
        });
        setNote(['הנתב עונה, ומלורי עונה גם הוא: "', ltr(ROUTER_IP), ' זה אני".']);
      }
    } else if (step === 3) {
      var dst = withMalory ? MAL_MAC : ROUTER_MAC;
      readout.textContent = 'Ethernet frame\ndst MAC ' + dst + '\nIP packet, out via ' + ROUTER_IP;
      if (!withMalory) {
        travel(frames[0], [P.victim, P.sw, P.router], 'var(--hl)', id, function () {
          setNote(['הקורבן ממען את המסגרת ל-MAC שבזיכרון, והמתג מעביר אותה ליציאה של הנתב. הכול כרגיל.']);
        });
        setNote(['הקורבן שולח חבילה החוצה, ממוענת ל-MAC שבזיכרון.']);
      } else {
        travel(frames[0], [P.victim, P.sw, P.malory, P.sw, P.router], 'var(--hl)', id, function () {
          readout.textContent = 'Frame forwarded by Malory\ndst MAC ' + ROUTER_MAC + '\nIP packet, out via ' + ROUTER_IP;
          setNote(['מלורי מעביר את החבילה לנתב האמיתי, והקורבן לא מרגיש כלום. מעכשיו הוא אדם שבתווך: יכול גם לשנות, להזריק או לזרוק חבילות.']);
        });
        setNote(['הקורבן ממען את המסגרת ל-MAC של ', 'מלורי. המתג לא נשאל כלום: הוא פשוט מעביר את המסגרת ליציאה שלו, ולכן זה עובד גם ברשת עם מתג.']);
      }
    }
  }

  setMode(false);
})();
