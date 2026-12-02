/* Chapter 05: which attribute splits the root best? The 14 golf days (lecture-02.pdf p.9) are sorted into
   the branches of the chosen attribute; the numbers are the slide's own (pp.11-15). */
(function () {
  var root = document.querySelector('.viz[data-viz="05-root-split"]');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function html(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  /* the table of lecture-02.pdf p.9: outlook, temperature, humidity, windy, play */
  var DAYS = [
    ['sunny', 'hot', 'high', 'FALSE', 'no'], ['sunny', 'hot', 'high', 'TRUE', 'no'],
    ['overcast', 'hot', 'high', 'FALSE', 'yes'], ['rainy', 'mild', 'high', 'FALSE', 'yes'],
    ['rainy', 'cool', 'normal', 'FALSE', 'yes'], ['rainy', 'cool', 'normal', 'TRUE', 'no'],
    ['overcast', 'cool', 'normal', 'TRUE', 'yes'], ['sunny', 'mild', 'high', 'FALSE', 'no'],
    ['sunny', 'cool', 'normal', 'FALSE', 'yes'], ['rainy', 'mild', 'normal', 'FALSE', 'yes'],
    ['sunny', 'mild', 'normal', 'TRUE', 'yes'], ['overcast', 'mild', 'high', 'TRUE', 'yes'],
    ['overcast', 'hot', 'normal', 'FALSE', 'yes'], ['rainy', 'mild', 'high', 'TRUE', 'no']
  ];
  /* the slide's numbers for each attribute: P(v), Info(play | v), the weighted sum and the gain */
  var ATTRS = [
    { name: 'outlook', col: 0, values: ['sunny', 'overcast', 'rainy'], P: ['0.36', '0.28', '0.36'], info: ['0.97', '0', '0.97'], sum: '0.698', gain: '0.242' },
    { name: 'temperature', col: 1, values: ['hot', 'mild', 'cool'], P: ['0.28', '0.43', '0.28'], info: ['1', '0.92', '0.82'], sum: '0.91', gain: '0.03' },
    { name: 'humidity', col: 2, values: ['high', 'normal'], P: ['0.5', '0.5'], info: ['0.98', '0.58'], sum: '0.78', gain: '0.16' },
    { name: 'windy', col: 3, values: ['FALSE', 'TRUE'], P: ['0.57', '0.43'], info: ['0.815', '1'], sum: '0.89', gain: '0.05' }
  ];
  var HE = { outlook: 'מזג אוויר', temperature: 'טמפרטורה', humidity: 'לחות', windy: 'רוח' };

  var W = 340, HGT = 222, ROOT_Y = 46, BOX_Y = 104, BOX_H = 112;
  var stage = html('div', 'viz-stage', root);
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + HGT, role: 'img', direction: 'ltr',
    'aria-label': '14 ימי הגולף מתחלקים לענפים לפי התכונה שנבחרה; עיגול מלא הוא yes ועיגול חלול הוא no' }, stage);
  var mono = 'font-family:var(--font-mono);';

  /* root node */
  svg('rect', { x: 70, y: 6, width: 200, height: 40, rx: 10, style: 'fill:var(--shell);' }, s);
  var rootLabel = svg('text', { x: 170, y: 22, 'text-anchor': 'middle', style: mono + 'font-size:12.5px;font-weight:700;fill:var(--hl)' }, s);
  svg('text', { x: 170, y: 38, 'text-anchor': 'middle', style: mono + 'font-size:11px;fill:var(--shell-ink)' }, s).textContent = '9 yes / 5 no · Info 0.94';

  var branchLayer = svg('g', {}, s);
  var dotLayer = svg('g', {}, s);

  /* 14 day markers: filled = yes, ring = no (shape and colour both carry the class) */
  var dots = DAYS.map(function (d) {
    var g = svg('g', { style: 'transform:translate(170px,26px)' }, dotLayer);
    if (d[4] === 'yes') svg('circle', { r: 5.5, style: 'fill:var(--ok)' }, g);
    else svg('circle', { r: 4.6, style: 'fill:var(--surface);stroke:var(--err);stroke-width:2' }, g);
    return g;
  });

  var controls = html('div', 'viz-controls', root);
  var btns = ATTRS.map(function (a, i) {
    var b = html('button', 'viz-btn', controls);
    b.type = 'button';
    b.innerHTML = HE[a.name] + ' <span dir="ltr">(' + a.name + ')</span>';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { show(i); });
    return b;
  });
  var reset = html('button', 'viz-btn', controls, 'איפוס');
  reset.type = 'button';
  reset.addEventListener('click', function () { show(0); });

  var tableWrap = html('div', 'viz-stage', root);
  var table = html('table', 'viz-table', tableWrap);
  var thead = html('thead', null, table);
  var hr = html('tr', null, thead);
  ['attribute', 'Info_A', 'Gain'].forEach(function (t) { html('th', null, hr, t).style.color = 'var(--shell-ink)'; });
  var tbody = html('tbody', null, table);
  var rows = ATTRS.map(function (a) {
    var tr = html('tr', null, tbody);
    html('td', null, tr, a.name);
    html('td', null, tr, a.sum);
    html('td', null, tr, a.gain);
    return tr;
  });

  var readout = html('div', 'viz-readout', root);
  var note = html('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  function show(i) {
    var a = ATTRS[i], n = a.values.length;
    btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === i)); });
    rows.forEach(function (r, j) {
      for (var c = 0; c < r.children.length; c++) r.children[c].classList.toggle('is-hot', j === i);
      r.lastChild.classList.toggle('is-good', j === 0);
    });
    rootLabel.textContent = a.name + ' ?';

    while (branchLayer.firstChild) branchLayer.removeChild(branchLayer.firstChild);
    var gap = 8, bw = (W - 12 - gap * (n - 1)) / n;
    var slots = {};
    a.values.forEach(function (v, k) {
      var x = 6 + k * (bw + gap), cx = x + bw / 2;
      var members = DAYS.filter(function (d) { return d[a.col] === v; });
      var yes = members.filter(function (d) { return d[4] === 'yes'; }).length;
      var pure = yes === 0 || yes === members.length;
      svg('line', { x1: 170, y1: ROOT_Y, x2: cx, y2: BOX_Y, style: 'stroke:var(--ink-soft);stroke-width:1.3' }, branchLayer);
      svg('rect', { x: x, y: BOX_Y, width: bw, height: BOX_H, rx: 10,
        style: 'fill:var(--surface-2);stroke:' + (pure ? 'var(--ok)' : 'var(--line)') + ';stroke-width:' + (pure ? 2 : 1.2) }, branchLayer);
      svg('text', { x: cx, y: BOX_Y + 16, 'text-anchor': 'middle', style: mono + 'font-size:12.5px;font-weight:700;fill:var(--ink)' }, branchLayer).textContent = v;
      var small = mono + 'font-size:11px;fill:var(--ink-soft)';
      svg('text', { x: cx, y: BOX_Y + 72, 'text-anchor': 'middle', style: small }, branchLayer).textContent =
        yes + ' yes / ' + (members.length - yes) + ' no';
      svg('text', { x: cx, y: BOX_Y + 87, 'text-anchor': 'middle', style: small }, branchLayer).textContent = 'P = ' + a.P[k];
      svg('text', { x: cx, y: BOX_Y + 103, 'text-anchor': 'middle', style: mono + 'font-size:11.5px;font-weight:700;fill:' + (pure ? 'var(--ok)' : 'var(--ink)') }, branchLayer).textContent =
        'Info = ' + a.info[k];
      slots[v] = { cx: cx, used: 0 };
    });

    /* yes days first, then no days, four to a row, centred in the box */
    var order = DAYS.map(function (d, j) { return j; }).sort(function (p, q) {
      return (DAYS[p][4] === 'yes' ? 0 : 1) - (DAYS[q][4] === 'yes' ? 0 : 1) || p - q;
    });
    order.forEach(function (j) {
      var v = DAYS[j][a.col], slot = slots[v], k = slot.used++;
      var col = k % 4, rowN = Math.floor(k / 4);
      var x = slot.cx - 21 + col * 14, y = BOX_Y + 32 + rowN * 13;
      dots[j].style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });

    var terms = a.P.map(function (p, k) { return (k ? '  + ' : '  = ') + p + '·' + a.info[k]; }).join('\n');
    readout.textContent = 'Info_' + a.name + '(play)\n' + terms + '\n  = ' + a.sum + '\n' +
      'Gain = 0.94 − ' + a.sum + ' = ' + a.gain;

    var msgs = [
      'הענף overcast טהור (4 מתוך 4 yes, אנטרופיה 0), ולכן לא נשארת בו אי-ודאות. זה מה שנותן ל-outlook את הרווח הגדול ביותר, והוא נבחר לשורש.',
      'כל ענף נשאר מעורב, ו-hot הוא חצי-חצי כמו מטבע הוגן. כמעט לא ירדה אי-ודאות: רווח 0.03, הקטן מכולם.',
      'normal כמעט טהור (6 yes ו-no אחד), אבל high מעורב מאוד. רווח 0.16: טוב, אבל פחות מ-outlook.',
      'TRUE הוא חצי-חצי (אנטרופיה 1), ולכן אחרי השאלה על רוח נשארת כמעט כל האי-ודאות. רווח 0.05.'
    ];
    note.textContent = msgs[i];
  }

  /* place everything without motion first, then let later choices move the days */
  dots.forEach(function (g) { g.style.transition = 'none'; });
  show(0);
  void s.getBoundingClientRect();
  dots.forEach(function (g) { g.style.transition = 'transform .28s var(--ease-out)'; });
})();
