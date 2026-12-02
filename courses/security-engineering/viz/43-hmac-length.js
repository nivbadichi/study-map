/* Chapter 43: Lucky 13. How the length L of SQN || HDR || PAYLOAD sets the number of SHA-1 compression calls,
   and the slide's three cases (n2-network-2.pdf, pp. 29-33): HMAC-SHA-1 (20-byte tag), AES-CBC, a 64-byte record. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="43-hmac-length"]');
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

  // the slide's three cases: padding the server strips (bytes), what the end of Pt looks like
  var CASES = [
    { pad: 2, end: '01 01', name: 'מקרה 1: 01 01' },
    { pad: 1, end: '00', name: 'מקרה 2: 00' },
    { pad: 0, end: '??', name: 'מקרה 3: ריפוד פגום' }
  ];
  var TAG = 20, HDR = 13, REC = 64, MIN_L = 13, MAX_L = 130, START = 0;
  function lenOf(c) { return HDR + REC - CASES[c].pad - TAG; }   // 55, 56, 57
  function calls(L) { return L <= 55 ? 4 : (L <= 119 ? 5 : 6); } // the table on p. 29
  function blocks(L) { return Math.ceil((L + 9) / 64); }

  var state = { L: lenOf(START), c: START };

  // ---- frame
  var stage = h('div', { class: 'viz-stage' }, root);
  var svg = s('svg', { viewBox: '0 0 360 206', role: 'img', style: 'max-width:32rem;margin:0 auto;direction:ltr',
    'aria-label': 'הרשומה אחרי פענוח, הקלט ל-HMAC בבלוקים של 64 בתים, ומספר הפעלות פונקציית הדחיסה' }, stage);
  var readout = h('div', { class: 'viz-readout', 'aria-live': 'polite' }, root);
  var note = h('p', { class: 'viz-note' }, root);

  var row = h('div', { class: 'viz-row', style: 'margin-top:1rem' }, root);
  h('label', { class: 'viz-label', for: 'viz43-L' }, row, 'האורך L בבתים');
  var range = h('input', { id: 'viz43-L', class: 'viz-range', type: 'range', dir: 'ltr', min: MIN_L, max: MAX_L, step: 1, value: state.L }, row);
  var controls = h('div', { class: 'viz-controls', role: 'group', 'aria-label': 'שלושת המקרים מהשקף' }, root);
  var caseBtns = CASES.map(function (c, i) {
    var b = h('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false' }, controls, c.name);
    b.addEventListener('click', function () { state.c = i; state.L = lenOf(i); render(); });
    return b;
  });
  var reset = h('button', { type: 'button', class: 'viz-btn' }, controls, 'איפוס');

  // ---- geometry: x from 20 to 340
  var X0 = 20, X1 = 340;
  var mono = 'font-family:var(--font-mono);';
  var ui = 'font-family:var(--font-ui);';
  var grow = 'transform-box:fill-box;transform-origin:left center;transition:transform .18s var(--ease-out)';

  // A. the 64-byte record after decryption: R1 R2 Ct-1 Ct
  var A = s('g', { style: 'transition:opacity .2s var(--ease-out)' }, svg);
  s('text', { x: X1, y: 13, direction: 'rtl', 'text-anchor': 'start', style: ui + 'font-size:12.5px;fill:var(--ink-soft)' }, A, 'הרשומה אחרי פענוח: 64 בתים');
  var bpx = (X1 - X0) / REC; // 5 px per byte
  ['R1', 'R2', 'Ct-1', 'Ct'].forEach(function (t, i) {
    s('text', { x: X0 + (i + 0.5) * 16 * bpx, y: 30, 'text-anchor': 'middle', style: mono + 'font-size:11.5px;fill:var(--ink-soft)' }, A, t);
  });
  s('rect', { x: X0, y: 35, width: X1 - X0, height: 20, rx: 3, style: 'fill:var(--surface-2);stroke:var(--line)' }, A);
  var tagRect = s('rect', { x: X1 - (TAG + 2) * bpx, y: 35, width: TAG * bpx, height: 20, style: 'fill:var(--plum);opacity:.85;transition:transform .18s var(--ease-out)' }, A);
  var padRect = s('rect', { x: X1 - 2 * bpx, y: 35, width: 2 * bpx, height: 20, style: 'fill:var(--mustard);' + grow.replace('left center', 'right center') }, A);
  for (var b = 1; b < 4; b++) s('line', { x1: X0 + b * 16 * bpx, y1: 35, x2: X0 + b * 16 * bpx, y2: 55, style: 'stroke:var(--line);stroke-width:1.5' }, A);
  var tagLabel = s('text', { y: 49.5, 'text-anchor': 'middle', style: mono + 'font-size:11px;font-weight:700;fill:var(--on-accent);transition:transform .18s var(--ease-out)' }, A, 'tag 20');
  var padLabel = s('text', { x: X1, y: 70, 'text-anchor': 'end', style: mono + 'font-size:11.5px;fill:var(--ink)' }, A, '');
  var keepLabel = s('text', { x: X0 + 4, y: 70, 'text-anchor': 'start', style: mono + 'font-size:11.5px;fill:var(--ink-soft)' }, A, '');

  // B. what HMAC hashes: SQN||HDR (13) + the rest = L, then the hash's own 9 bytes, cut into 64-byte blocks
  s('text', { x: X1, y: 96, direction: 'rtl', 'text-anchor': 'start', style: ui + 'font-size:12.5px;fill:var(--ink-soft)' }, svg, 'מה ש-HMAC מגבב: L בתים, ועוד 9, בבלוקים של 64');
  var hpx = (X1 - X0) / 192;
  var frames = [0, 1, 2].map(function (k) {
    return s('rect', { x: X0 + k * 64 * hpx + 1, y: 104, width: 64 * hpx - 2, height: 24, rx: 4,
      style: 'fill:var(--surface-2);stroke:var(--line);stroke-width:1.5;transition:fill .2s var(--ease-out),stroke .2s var(--ease-out)' }, svg);
  });
  s('rect', { x: X0 + 1, y: 108, width: HDR * hpx, height: 16, style: 'fill:var(--teal)' }, svg);
  var bodyRect = s('rect', { x: X0 + 1 + HDR * hpx, y: 108, width: (MAX_L - HDR) * hpx, height: 16, style: 'fill:var(--accent);' + grow }, svg);
  var nineRect = s('rect', { x: X0 + 1, y: 108, width: 9 * hpx, height: 16, style: 'fill:var(--mustard);transition:transform .18s var(--ease-out)' }, svg);
  [0, 64, 128, 192].forEach(function (v) {
    s('text', { x: X0 + v * hpx, y: 141, 'text-anchor': v === 0 ? 'start' : (v === 192 ? 'end' : 'middle'), style: mono + 'font-size:11px;fill:var(--ink-soft)' }, svg, String(v));
  });
  // legend
  var lg = [['var(--teal)', 'SQN||HDR 13'], ['var(--accent)', 'payload'], ['var(--mustard)', '+9']];
  var lx = X0;
  lg.forEach(function (it) {
    s('rect', { x: lx, y: 148, width: 9, height: 9, rx: 2, style: 'fill:' + it[0] }, svg);
    s('text', { x: lx + 13, y: 156, style: mono + 'font-size:11px;fill:var(--ink-soft)' }, svg, it[1]);
    lx += 24 + it[1].length * 6.6;
  });

  // C. compression calls as pips
  s('text', { x: X1, y: 190, direction: 'rtl', 'text-anchor': 'start', style: ui + 'font-size:12.5px;fill:var(--ink-soft)' }, svg, 'הפעלות של פונקציית הדחיסה');
  var pips = [];
  for (var p = 0; p < 6; p++) {
    pips.push(s('circle', { cx: X0 + 8 + p * 22, cy: 186, r: 7,
      style: 'stroke:var(--ink-soft);stroke-width:1.5;transform-box:fill-box;transform-origin:center;transition:fill .18s var(--ease-out),transform .18s var(--ease-out)' }, svg));
  }
  var callsText = s('text', { x: X0 + 8 + 6 * 22 + 4, y: 190, style: mono + 'font-size:13px;font-weight:700;fill:var(--ink)' }, svg, '');

  function render() {
    var L = state.L, k = blocks(L), n = calls(L);
    // which case (if any) this L is
    var c = -1;
    for (var i = 0; i < CASES.length; i++) if (lenOf(i) === L) c = i;
    state.c = c;
    caseBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === c ? 'true' : 'false'); });
    range.value = L;
    range.setAttribute('aria-valuetext', 'L = ' + L + ', ' + n + ' הפעלות');

    // A
    A.style.opacity = c < 0 ? '.35' : '1';
    var pad = c < 0 ? 2 : CASES[c].pad;
    padRect.style.transform = 'scaleX(' + (pad / 2) + ')';
    var shift = (2 - pad) * bpx; // the tag sits right before the padding
    tagRect.style.transform = 'translateX(' + shift + 'px)';
    tagLabel.setAttribute('x', X1 - 2 * bpx - TAG * bpx / 2);
    tagLabel.style.transform = 'translateX(' + shift + 'px)';
    padLabel.textContent = c < 0 ? '' : (c === 2 ? 'pad → 0' : 'pad ' + CASES[c].end);
    keepLabel.textContent = c < 0 ? 'בחרו מקרה' : (REC - pad - TAG) + ' + 13 = ' + L;

    // B
    bodyRect.style.transform = 'scaleX(' + ((L - HDR) / (MAX_L - HDR)) + ')';
    nineRect.style.transform = 'translateX(' + (L * hpx) + 'px)';
    frames.forEach(function (f, j) {
      var used = j < k;
      f.style.fill = used ? 'var(--hl-soft)' : 'var(--surface-2)';
      f.style.stroke = used ? 'var(--hl-deep)' : 'var(--line)';
    });

    // C
    pips.forEach(function (pp, j) {
      var on = j < n;
      pp.style.fill = on ? (j >= 4 ? 'var(--err)' : 'var(--ink)') : 'transparent';
      pp.style.transform = on ? 'scale(1)' : 'scale(.85)';
      pp.style.opacity = on ? '1' : '.5';
    });
    callsText.textContent = String(n);

    // readout and the one sentence
    var line = c >= 0 ? 'L = 13 + 64 − ' + pad + ' − 20 = ' + L : 'L = ' + L;
    readout.textContent = line + '\nL + 9 = ' + (L + 9) + '  →  ' + k + ' × 64\nSHA-1 compression calls: ' + n;
    var t;
    if (c === 0) t = 'מקרה 1: סוף Pt הוא 01 01. השרת מסיר ריפוד של 2 בתים ותג של 20, נשארים 55 בתים, והכול נכנס לבלוק אחד: רק 4 הפעלות. זה המקרה המהיר, שהתוקף מזהה לפי הזמן.';
    else if (c === 1) t = 'מקרה 2: סוף Pt הוא 00. השרת מסיר בית ריפוד אחד ותג של 20, ו-L = 56. בית אחד יותר מ-55, והקלט גולש לבלוק שני: 5 הפעלות.';
    else if (c === 2) t = 'מקרה 3: ריפוד פגום. לפי התיקון של TLS 1.2 מניחים ריפוד באורך אפס ומחשבים MAC על כל השאר, ו-L = 57: 5 הפעלות, אותו זמן כמו מקרה 2. לכן רק מקרה 1 בולט.';
    else if (L <= 55) t = 'עד 55 בתים, L ועוד 9 נכנסים לבלוק אחד של 64: 4 הפעלות.';
    else if (L <= 119) t = 'מ-56 עד 119 בתים צריך שני בלוקים: 5 הפעלות. הקפיצה מ-55 ל-56 היא הפעלה שלמה אחת.';
    else t = 'מ-120 בתים צריך בלוק שלישי: 6 הפעלות.';
    say(note, t);
  }

  range.addEventListener('input', function () { state.L = parseInt(range.value, 10); render(); });
  reset.addEventListener('click', function () { state.L = lenOf(START); render(); });

  render();
})();
