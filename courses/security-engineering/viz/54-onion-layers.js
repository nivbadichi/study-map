/* 54 · Onion routing: Alice wraps the message in k3, k2, k1; each node peels exactly one layer.
   Built on n3-network-3.pdf pp. 7-9 (three keys, the random path, the nested packet IP 1 [ IP 2 [ IP 3 [ IP 4 payload ] ] ]).
   Plain script, no library; colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="54-onion-layers"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function paint(n, styles) { Object.keys(styles).forEach(function (k) { n.style[k] = styles[k]; }); return n; }

  var FADE = 'opacity .22s var(--ease-out)';
  var MONO = 'var(--font-mono)';
  var UI = 'var(--font-ui)';

  // ---------- the drawing ----------
  var s = svg('svg', { viewBox: '0 0 360 262', role: 'img', 'aria-label': 'אליס, שלושה צמתי Tor ושרת, ומתחת החבילה בשכבות ההצפנה שלה' });
  s.setAttribute('direction', 'ltr');

  var NODES = [
    { x: 30, name: 'אליס', keys: 'k1 k2 k3' },
    { x: 105, name: 'צומת 1', keys: 'k1' },
    { x: 180, name: 'צומת 2', keys: 'k2' },
    { x: 255, name: 'צומת 3', keys: 'k3' },
    { x: 330, name: 'שרת', keys: '' }
  ];
  var Y = 46;
  var links = [];
  for (var i = 0; i < 4; i++) {
    var clear = i === 3;   // the last link, node 3 -> server, is in the clear (red on the slide)
    var ln = svg('line', { x1: NODES[i].x + 19, y1: Y, x2: NODES[i + 1].x - 19, y2: Y, 'stroke-width': 3, 'stroke-linecap': 'round' });
    paint(ln, { stroke: clear ? 'var(--err)' : 'var(--ok)', opacity: '.3', transition: FADE });
    if (clear) ln.setAttribute('stroke-dasharray', '5 4');
    s.appendChild(ln);
    links.push(ln);
  }
  var circles = NODES.map(function (nd) {
    var c = svg('circle', { cx: nd.x, cy: Y, r: 18, 'stroke-width': 2 });
    paint(c, { fill: 'var(--surface-2)', stroke: 'var(--line)', transition: 'fill .22s var(--ease-out), stroke .22s var(--ease-out)' });
    s.appendChild(c);
    s.appendChild(paint(svg('text', { x: nd.x, y: Y + 37, 'text-anchor': 'middle', 'font-size': 14 }, nd.name), { fill: 'var(--ink)', fontFamily: UI, fontWeight: '600' }));
    if (nd.keys) s.appendChild(paint(svg('text', { x: nd.x, y: Y + 54, 'text-anchor': 'middle', 'font-size': 12 }, nd.keys), { fill: 'var(--ink-soft)', fontFamily: MONO }));
    return c;
  });
  // the packet marker that travels along the path
  var marker = svg('g');
  marker.appendChild(paint(svg('rect', { x: -9, y: Y - 34, width: 18, height: 12, rx: 3 }), { fill: 'var(--hl)', stroke: 'var(--hl-deep)' }));
  marker.appendChild(paint(svg('path', { d: 'M -4 ' + (Y - 21) + ' L 0 ' + (Y - 16) + ' L 4 ' + (Y - 21) + ' Z' }), { fill: 'var(--hl-deep)' }));
  paint(marker, { transition: 'transform .26s var(--ease-io)' });
  s.appendChild(marker);

  // the nested packet, as on the slide: IP 1 outside, then a box per layer
  s.appendChild(paint(svg('line', { x1: 8, y1: 112, x2: 352, y2: 112 }), { stroke: 'var(--line)' }));
  function label(x, text) {
    var g = svg('g');
    var hl = paint(svg('rect', { x: x - 22, y: 170, width: 44, height: 24, rx: 4 }), { fill: 'var(--hl-soft)', opacity: '0', transition: FADE });
    g.appendChild(hl);
    g.appendChild(paint(svg('text', { x: x, y: 187, 'text-anchor': 'middle', 'font-size': 15 }, text), { fill: 'var(--ink)', fontFamily: MONO, fontWeight: '600' }));
    paint(g, { transition: FADE });
    return { g: g, hl: hl };
  }
  function layer(x, y, w, h, color, key, keyX, keyY) {
    var g = svg('g');
    g.appendChild(paint(svg('rect', { x: x, y: y, width: w, height: h, rx: 8, 'stroke-width': 2 }), { fill: color, fillOpacity: '.14', stroke: color }));
    g.appendChild(paint(svg('text', { x: keyX, y: keyY, 'text-anchor': 'end', 'font-size': 12.5 }, key), { fill: 'var(--ink-soft)', fontFamily: MONO, fontWeight: '600' }));
    paint(g, { transition: FADE });
    return g;
  }
  var ip1 = label(28, 'IP 1');
  var k1 = layer(52, 124, 300, 112, 'var(--dusty-blue)', 'k1', 345, 138);
  var ip2 = label(78, 'IP 2');
  var k2 = layer(104, 144, 240, 76, 'var(--mustard)', 'k2', 338, 157);
  var ip3 = label(130, 'IP 3');
  // the core: dashed while it is in the clear, wrapped by k3 once Alice encrypts it
  var core = paint(svg('rect', { x: 156, y: 160, width: 180, height: 44, rx: 6, 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }), { fill: 'none', stroke: 'var(--ink-soft)' });
  var k3 = layer(156, 160, 180, 44, 'var(--rose)', 'k3', 330, 173);
  var coreHl = paint(svg('rect', { x: 172, y: 170, width: 136, height: 24, rx: 4 }), { fill: 'var(--hl-soft)', opacity: '0', transition: FADE });
  var coreText = paint(svg('text', { x: 240, y: 187, 'text-anchor': 'middle', 'font-size': 15 }, 'IP 4 · payload'), { fill: 'var(--ink)', fontFamily: MONO, fontWeight: '600' });
  [k1, ip1.g, ip2.g, k2, ip3.g, core, k3, coreHl, coreText].forEach(function (n) { s.appendChild(n); });
  s.appendChild(paint(svg('text', { x: 180, y: 254, 'text-anchor': 'middle', 'font-size': 12 }, 'ירוק: קישור מוצפן · אדום: בגלוי'), { fill: 'var(--ink-soft)', fontFamily: UI }));

  var stage = el('div', { class: 'viz-stage' });
  s.style.maxWidth = '520px';   // phone first; on a wide screen the drawing stays at reading size
  s.style.margin = '0 auto';
  stage.appendChild(s);

  // ---------- the steps ----------
  // holder: index in NODES; layers: which of k1..k3 are still closed; ips: which address labels are still on the packet
  var STEPS = [
    { holder: 0, k: [0, 0, 0], ip: [0, 0, 0], mark: null, hop: -1,
      who: 'at: Alice (k1 k2 k3)', pkt: 'IP 4 · payload (plain)',
      note: 'ההודעה לשרת (IP 4) עוד גלויה אצל אליס, שמחזיקה את שלושת המפתחות k1, k2, k3.' },
    { holder: 0, k: [0, 0, 1], ip: [0, 0, 0], mark: null, hop: -1,
      who: 'at: Alice, adds k3', pkt: 'k3[ IP 4 · payload ]',
      note: 'אליס מצפינה קודם ב-k3, השכבה הפנימית. רק צומת 3 יוכל לפתוח אותה.' },
    { holder: 0, k: [0, 1, 1], ip: [0, 0, 1], mark: null, hop: -1,
      who: 'at: Alice, adds k2', pkt: 'k2[ IP 3 · k3[ … ] ]',
      note: 'מעליה שכבה ב-k2, ובתוכה הכתובת IP 3. צומת 2 ילמד ממנה רק לאן להעביר.' },
    { holder: 0, k: [1, 1, 1], ip: [1, 1, 1], mark: null, hop: -1,
      who: 'at: Alice, adds k1', pkt: 'IP 1 · k1[ IP 2 · k2[ … ] ]',
      note: 'השכבה החיצונית ב-k1, עם IP 2 בפנים ו-IP 1 בחוץ. זו החבילה שבשקף, והיא יוצאת לצומת 1.' },
    { holder: 1, k: [0, 1, 1], ip: [0, 1, 1], mark: 'ip2', hop: 0,
      who: 'at: node 1 (k1), from Alice', pkt: 'next: IP 2 · payload sealed',
      note: 'צומת 1 מקלף את k1 ומגלה רק את IP 2. הוא יודע שהחבילה באה מאליס, אבל לא לאן היא הולכת בסוף.' },
    { holder: 2, k: [0, 0, 1], ip: [0, 0, 1], mark: 'ip3', hop: 1,
      who: 'at: node 2 (k2), from node 1', pkt: 'next: IP 3 · payload sealed',
      note: 'צומת 2 מקלף את k2 ומגלה את IP 3. הוא לא מכיר לא את אליס ולא את השרת.' },
    { holder: 3, k: [0, 0, 0], ip: [0, 0, 0], mark: 'core', hop: 2,
      who: 'at: node 3 (k3), from node 2', pkt: 'next: IP 4 · payload open',
      note: 'צומת 3 מקלף את k3. עכשיו IP 4 והתוכן גלויים, והם יוצאים לשרת בקישור האדום, בלי הצפנה של Tor.' },
    { holder: 4, k: [0, 0, 0], ip: [0, 0, 0], mark: 'core', hop: 3,
      who: 'at: server, from node 3', pkt: 'payload received',
      note: 'השרת מקבל את התוכן מצומת 3. אף משתתף בדרך לא ראה גם את אליס וגם את השרת.' }
  ];

  var readout = el('div', { class: 'viz-readout', 'aria-live': 'off' });
  var note = el('p', { class: 'viz-note', 'aria-live': 'polite' });
  var controls = el('div', { class: 'viz-controls' });
  var back = el('button', { type: 'button', class: 'viz-btn' }, 'הקודם');
  var next = el('button', { type: 'button', class: 'viz-btn primary' }, 'הצעד הבא');
  var reset = el('button', { type: 'button', class: 'viz-btn' }, 'איפוס');
  controls.appendChild(next);
  controls.appendChild(back);
  controls.appendChild(reset);

  root.appendChild(stage);
  root.appendChild(controls);
  root.appendChild(readout);
  root.appendChild(note);

  var step = 0;
  function show(n) {
    n = Math.max(0, Math.min(STEPS.length - 1, n));
    var st = STEPS[n];
    step = n;
    circles.forEach(function (c, i) {
      var on = i === st.holder;
      c.style.fill = on ? 'var(--hl)' : 'var(--surface-2)';
      c.style.stroke = on ? 'var(--hl-deep)' : 'var(--line)';
    });
    links.forEach(function (ln, i) { ln.style.opacity = i === st.hop ? '1' : (i < st.hop ? '.65' : '.3'); });
    marker.style.transform = 'translateX(' + NODES[st.holder].x + 'px)';
    k1.style.opacity = st.k[0] ? '1' : '0';
    k2.style.opacity = st.k[1] ? '1' : '0';
    k3.style.opacity = st.k[2] ? '1' : '0';
    ip1.g.style.opacity = st.ip[0] ? '1' : '0';
    ip2.g.style.opacity = st.ip[1] ? '1' : '0';
    ip3.g.style.opacity = st.ip[2] ? '1' : '0';
    ip2.hl.style.opacity = st.mark === 'ip2' ? '1' : '0';
    ip3.hl.style.opacity = st.mark === 'ip3' ? '1' : '0';
    coreHl.style.opacity = st.mark === 'core' ? '1' : '0';
    core.style.opacity = st.k[2] ? '0' : '1';
    readout.textContent = 'step ' + n + '/' + (STEPS.length - 1) + '\n' + st.who + '\n' + st.pkt;
    note.textContent = st.note;
    back.disabled = n === 0;
    var atEnd = n === STEPS.length - 1;
    if (atEnd && document.activeElement === next) reset.focus();
    next.disabled = atEnd;
  }
  next.addEventListener('click', function () { show(step + 1); });
  back.addEventListener('click', function () {
    if (step === 1) next.focus();
    show(step - 1);
  });
  reset.addEventListener('click', function () { show(0); });
  show(0);
})();
