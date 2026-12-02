/* Chapter 41: the TLS 1.2 full handshake (n2-network-2.pdf, p. 13), one flight per press.
   Optional messages (red on the slide) appear only when the client also presents a certificate. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="41-tls12-handshake"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, attrs, parent, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  // a Hebrew sentence with its English terms and numbers kept left-to-right
  function say(el, text) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var T = '[A-Za-z0-9](?:[A-Za-z0-9.:/_|+=#-]*[A-Za-z0-9/_|+=#])?';
    var re = new RegExp(T + '(?:\\s*[=→×+−]\\s*' + T + '|\\s' + T + ')*', 'g'), last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var sp = document.createElement('span');
      sp.dir = 'ltr';
      sp.textContent = m[0];
      el.appendChild(sp);
      last = re.lastIndex;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  }

  // the slide's four flights, then application data; opt = only with a client certificate; lock = sent after ChangeCipherSpec
  var FLIGHTS = [
    { from: 'c', msgs: [{ t: 'ClientHello' }] },
    { from: 's', msgs: [{ t: 'ServerHello' }, { t: 'Certificate', hot: 1 }, { t: 'ServerKeyExchange', hot: 1 },
      { t: '[CertificateRequest]', opt: 1 }, { t: 'ServerHelloDone' }] },
    { from: 'c', msgs: [{ t: '[Certificate]', opt: 1 }, { t: 'ClientKeyExchange', hot: 1 }, { t: '[CertificateVerify]', opt: 1 },
      { t: 'ChangeCipherSpec', hot: 1 }, { t: 'Finished', lock: 1 }] },
    { from: 's', msgs: [{ t: 'ChangeCipherSpec', hot: 1 }, { t: 'Finished', lock: 1 }] },
    { from: 'both', msgs: [{ t: 'Application Data', lock: 1 }] }
  ];
  var NOTES = [
    'לפני לחיצת היד: עוד לא עבר אף בית של נתוני האפליקציה. לחצו "הסבב הבא".',
    'סבב 1: הלקוח פותח ב-ClientHello.',
    'סבב 2: השרת עונה ומציג את התעודה שלו (Certificate), שהדפדפן בודק דרך שרשרת האמון, ושולח ServerKeyExchange: חומר להסכמה על מפתח מושב.',
    'סבב 3: הלקוח שולח ClientKeyExchange, וכך לשני הצדדים יש חומר למפתח משותף. הוא מסיים ב-ChangeCipherSpec, ו-Finished שאחריו כבר נשלח מוצפן.',
    'סבב 4: השרת מסיים גם הוא ב-ChangeCipherSpec ו-Finished.',
    'רק אחרי ארבעת הסבבים עוברים נתוני האפליקציה, מוצפנים, למשל בקשות HTTP.'
  ];
  var NOTE_OPT = {
    2: ' השרת גם מבקש תעודה מהלקוח (CertificateRequest).',
    3: ' כאן נוספות גם התעודה של הלקוח ו-CertificateVerify.'
  };

  var state = { step: 0, clientCert: false };

  // ---- build the frame
  var stage = h('div', { class: 'viz-stage' }, root);
  var svg = s('svg', { role: 'img', 'aria-label': 'לחיצת היד של TLS 1.2 בין לקוח לשרת', style: 'max-width:30rem;margin:0 auto;direction:ltr' }, stage);
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' }, root);
  var controls = h('div', { class: 'viz-controls' }, root);
  var next = h('button', { type: 'button', class: 'viz-btn primary' }, controls, 'הסבב הבא');
  var back = h('button', { type: 'button', class: 'viz-btn' }, controls, 'צעד אחורה');
  var toggle = h('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' }, controls, 'גם הלקוח מציג תעודה');
  var reset = h('button', { type: 'button', class: 'viz-btn' }, controls, 'איפוס');
  var counter = h('span', { class: 'viz-label' }, controls);

  var W = 360, X_C = 34, X_S = 326, MID = 180, LINE = 21, FS = 15, CH = FS * 0.6;
  var groups = [];

  function lock(parent, x, y) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ')', 'aria-hidden': 'true' }, parent);
    s('path', { d: 'M1.5 0 V-2.5 a3 3 0 0 1 6 0 V0', style: 'fill:none;stroke:var(--ok);stroke-width:1.5' }, g);
    s('rect', { x: 0, y: 0, width: 9, height: 6.5, rx: 1.5, style: 'fill:var(--ok)' }, g);
  }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    groups = [];
    var y = 20;
    // the two parties
    [[X_C, 'Client', 'לקוח'], [X_S, 'Server', 'שרת']].forEach(function (p) {
      s('text', { x: p[0], y: y, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:13px;font-weight:600;fill:var(--ink)' }, svg, p[1]);
      s('text', { x: p[0], y: y + 15, 'text-anchor': 'middle', style: 'font-family:var(--font-ui);font-size:12px;fill:var(--ink-soft)' }, svg, p[2]);
    });
    var top = y + 24;
    var lifelines = s('g', {}, svg);
    y = top + 12;

    FLIGHTS.forEach(function (f, i) {
      var msgs = f.msgs.filter(function (m) { return !m.opt || state.clientCert; });
      var g = s('g', {}, svg);
      var h0 = y - 4;
      var hl = s('rect', { x: 46, y: h0, width: W - 92, height: msgs.length * LINE + 26, rx: 8, style: 'fill:var(--hl-soft);opacity:0;transition:opacity .2s var(--ease-out)' }, g);
      var body = s('g', { style: 'transition:opacity .22s var(--ease-out),transform .22s var(--ease-out)' }, g);
      msgs.forEach(function (m) {
        y += LINE;
        var col = m.opt ? 'var(--err)' : 'var(--ink)';
        s('text', { x: MID, y: y - 4, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:' + FS + 'px;fill:' + col + (m.hot ? ';font-weight:600' : '') }, body, m.t);
        if (m.lock) lock(body, MID + (m.t.length * CH) / 2 + 7, y - 11);
      });
      // the arrow of this flight
      y += 10;
      var x1 = f.from === 's' ? X_S - 8 : X_C + 8, x2 = f.from === 's' ? X_C + 8 : X_S - 8;
      var stroke = f.from === 'both' ? 'var(--accent)' : 'var(--ink-soft)';
      var arrow = s('path', { d: 'M' + x1 + ' ' + y + ' H' + x2, pathLength: 1,
        style: 'fill:none;stroke:' + stroke + ';stroke-width:1.6;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .28s var(--ease-out)' }, body);
      var dir = x2 > x1 ? -1 : 1;
      var head = s('path', { d: 'M' + x2 + ' ' + y + ' l' + (dir * 7) + ' -4 v8 z', style: 'fill:' + stroke + ';opacity:0;transition:opacity .12s ease .2s' }, body);
      var tail = null;
      if (f.from === 'both') tail = s('path', { d: 'M' + x1 + ' ' + y + ' l' + (-dir * 7) + ' -4 v8 z', style: 'fill:' + stroke + ';opacity:0;transition:opacity .12s ease .2s' }, body);
      if (i < 4) {
        var bx = f.from === 's' ? X_S - 22 : X_C + 22;
        s('text', { x: bx, y: y - 5, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:11.5px;fill:var(--ink-soft)' }, body, '(' + (i + 1) + ')');
      }
      y += 14;
      groups.push({ g: body, hl: hl, arrow: arrow, heads: tail ? [head, tail] : [head], shift: f.from === 's' ? 6 : (f.from === 'c' ? -6 : 0) });
    });

    var bottom = y;
    s('line', { x1: X_C, y1: top, x2: X_C, y2: bottom, style: 'stroke:var(--line);stroke-width:2' }, lifelines);
    s('line', { x1: X_S, y1: top, x2: X_S, y2: bottom, style: 'stroke:var(--line);stroke-width:2' }, lifelines);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (bottom + 6));
    show(false);
  }

  function setShown(gr, on, animate) {
    var parts = [gr.g, gr.arrow].concat(gr.heads);
    if (!animate) parts.forEach(function (p) { p.style.transitionDuration = '0s'; p.style.transitionDelay = '0s'; });
    gr.g.style.opacity = on ? '1' : '0';
    gr.g.style.transform = on ? 'translateX(0)' : 'translateX(' + gr.shift + 'px)';
    gr.arrow.style.strokeDashoffset = on ? '0' : '1';
    gr.heads.forEach(function (hd) { hd.style.opacity = on ? '1' : '0'; });
    if (!animate) {
      void gr.g.getBoundingClientRect();
      parts.forEach(function (p) { p.style.transitionDuration = ''; p.style.transitionDelay = ''; });
    }
  }

  // animateIndex: the one flight that just arrived (only on a press of "next")
  function show(animateIndex) {
    groups.forEach(function (gr, i) {
      var on = i < state.step;
      setShown(gr, on, animateIndex === i);
      gr.hl.style.opacity = (i === state.step - 1) ? '1' : '0';
    });
    var text = NOTES[state.step] + (state.clientCert && NOTE_OPT[state.step] ? NOTE_OPT[state.step] : '');
    say(note, text);
    counter.textContent = state.step <= 4 ? 'סבב ' + state.step + ' מתוך 4' : 'נתוני האפליקציה';
    next.disabled = state.step >= FLIGHTS.length;
    back.disabled = state.step === 0;
    toggle.setAttribute('aria-pressed', state.clientCert ? 'true' : 'false');
  }

  next.addEventListener('click', function () {
    if (state.step >= FLIGHTS.length) return;
    state.step++;
    show(state.step - 1);
  });
  back.addEventListener('click', function () {
    if (state.step === 0) return;
    state.step--;
    show(false);
  });
  toggle.addEventListener('click', function () {
    state.clientCert = !state.clientCert;
    draw();
  });
  reset.addEventListener('click', function () {
    state.step = 0;
    state.clientCert = false;
    draw();
  });

  draw();
})();
