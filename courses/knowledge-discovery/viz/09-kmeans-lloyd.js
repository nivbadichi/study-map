/* Chapter 09: Lloyd's algorithm (K-means, K = 2) step by step on the points of the slide's execution
   example (lecture-03.pdf p.20). The slide has no numbers: the coordinates below were read off its drawing,
   so they are close to the slide, not exact. Each press does one half of the loop: assign (a) or move (b). */
(function () {
  var root = document.querySelector('.viz[data-viz="09-kmeans-lloyd"]');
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
  function f2(v) { return v.toFixed(2); }

  var PTS = [[0.90, 1.43], [1.21, 1.49], [1.27, 1.44], [0.56, 1.26], [0.65, 1.21], [1.09, 1.26], [1.21, 1.21],
    [1.06, 1.13], [0.89, 0.92], [1.51, 0.93], [1.60, 0.89], [1.78, 0.96], [1.93, 1.25], [2.00, 1.32],
    [2.36, 1.33], [2.47, 1.31], [2.16, 0.87], [2.25, 0.78], [1.90, 0.72], [2.09, 0.61]];
  var START = [[1.18, 1.03], [1.18, 1.52]];   /* Step 1 of the slide: both centres close together in the middle */
  var FILL = ['var(--clay)', 'var(--dusty-blue)'];

  var W = 340, HGT = 214, L = 34, R = 332, T = 10, B = 186;
  var X0 = 0.45, X1 = 2.6, Y0 = 0.5, Y1 = 1.62;
  function X(v) { return L + (v - X0) / (X1 - X0) * (R - L); }
  function Y(v) { return B - (v - Y0) / (Y1 - Y0) * (B - T); }

  var stage = html('div', 'viz-stage', root);
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + HGT, role: 'img', direction: 'ltr',
    'aria-label': 'עשרים נקודות ושני מרכזי אשכולות; כל נקודה מסומנת במספר האשכול שלה, 1 או 2' }, stage);
  var mono = 'font-family:var(--font-mono);font-size:11px;fill:var(--ink-soft)';
  svg('rect', { x: L, y: T, width: R - L, height: B - T, style: 'fill:none;stroke:var(--line);stroke-width:1' }, s);
  [1, 2].forEach(function (v) {
    svg('line', { x1: X(v), x2: X(v), y1: B, y2: B + 4, style: 'stroke:var(--ink-soft)' }, s);
    svg('text', { x: X(v), y: B + 15, 'text-anchor': 'middle', style: mono }, s).textContent = v.toFixed(2);
  });
  svg('line', { x1: L - 4, x2: L, y1: Y(1), y2: Y(1), style: 'stroke:var(--ink-soft)' }, s);
  svg('text', { x: L - 6, y: Y(1) + 3.5, 'text-anchor': 'end', style: mono }, s).textContent = '1.00';
  svg('text', { x: R, y: B + 15, 'text-anchor': 'end', style: mono }, s).textContent = 'x';
  svg('text', { x: L - 6, y: T + 8, 'text-anchor': 'end', style: mono }, s).textContent = 'y';

  var lineLayer = svg('g', {}, s);
  var lines = PTS.map(function (p) {
    return svg('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(p[0]), y2: Y(p[1]), style: 'stroke:var(--ink-soft);stroke-width:.8;opacity:0' }, lineLayer);
  });
  var dots = PTS.map(function (p) {
    var g = svg('g', { transform: 'translate(' + X(p[0]) + ' ' + Y(p[1]) + ')' }, s);
    var c = svg('circle', { r: 6.5, style: 'fill:var(--surface-2);stroke:var(--ink-soft);stroke-width:1;transition:fill .2s ease' }, g);
    var t = svg('text', { y: 3.3, 'text-anchor': 'middle', style: 'font-family:var(--font-mono);font-size:9.5px;font-weight:700;fill:var(--on-accent)' }, g);
    return { c: c, t: t };
  });
  var centres = [0, 1].map(function (k) {
    var g = svg('g', {}, s);
    svg('rect', { x: -7, y: -7, width: 14, height: 14, transform: 'rotate(45)', style: 'fill:' + FILL[k] + ';stroke:var(--ink);stroke-width:2' }, g);
    var lab = svg('text', { x: 11, y: -8, style: 'font-family:var(--font-mono);font-size:11.5px;font-weight:700;fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:3px' }, g);
    lab.textContent = 'Center ' + (k + 1);
    return g;
  });

  var controls = html('div', 'viz-controls', root);
  var stepBtn = html('button', 'viz-btn primary', controls, 'צעד הבא');
  stepBtn.type = 'button';
  var reset = html('button', 'viz-btn', controls, 'איפוס');
  reset.type = 'button';
  var readout = html('div', 'viz-readout', root);
  var note = html('p', 'viz-note', root);
  note.setAttribute('aria-live', 'polite');

  var C, assign, phase, slideStep, done;

  function nearest(p) {
    var d0 = Math.hypot(p[0] - C[0][0], p[1] - C[0][1]), d1 = Math.hypot(p[0] - C[1][0], p[1] - C[1][1]);
    return d0 <= d1 ? 0 : 1;
  }
  function sed() {
    /* d(V,X) = sum of squared distances to the nearest centre, divided by n */
    var sum = 0;
    PTS.forEach(function (p) {
      var k = nearest(p);
      sum += Math.pow(p[0] - C[k][0], 2) + Math.pow(p[1] - C[k][1], 2);
    });
    return sum / PTS.length;
  }
  function placeCentres(animate) {
    centres.forEach(function (g, k) {
      g.style.transition = animate ? 'transform .28s var(--ease-out)' : 'none';
      g.style.transform = 'translate(' + X(C[k][0]) + 'px,' + Y(C[k][1]) + 'px)';
    });
  }
  function paint() {
    PTS.forEach(function (p, i) {
      var k = assign ? assign[i] : -1;
      dots[i].c.style.fill = k < 0 ? 'var(--surface-2)' : FILL[k];
      dots[i].c.style.stroke = k < 0 ? 'var(--ink-soft)' : 'var(--ink)';
      dots[i].t.textContent = k < 0 ? '' : String(k + 1);
      var showLine = phase === 'assigned' && k >= 0;
      lines[i].setAttribute('x2', showLine ? X(C[k][0]) : X(p[0]));
      lines[i].setAttribute('y2', showLine ? Y(C[k][1]) : Y(p[1]));
      lines[i].style.opacity = showLine ? '.6' : '0';
    });
    var sizes = assign ? [0, 1].map(function (k) { return assign.filter(function (a) { return a === k; }).length; }) : null;
    readout.textContent =
      'step ' + slideStep + (phase === 'assigned' ? ' (a: assign)' : phase === 'moved' ? ' (b: move)' : ' (start)') + '\n' +
      'C1 = (' + f2(C[0][0]) + ', ' + f2(C[0][1]) + ')\n' +
      'C2 = (' + f2(C[1][0]) + ', ' + f2(C[1][1]) + ')\n' +
      (sizes ? 'sizes: ' + sizes[0] + ' | ' + sizes[1] + '\n' : '') +
      'SED = Σd(v,X)²/n = ' + sed().toFixed(3);
  }

  function start() {
    C = START.map(function (c) { return c.slice(); });
    assign = null; phase = 'start'; slideStep = 1; done = false;
    stepBtn.disabled = false;
    stepBtn.textContent = 'צעד הבא';
    placeCentres(false);
    paint();
    note.textContent = 'צעד 1: בוחרים באופן שרירותי שני מרכזים. כאן, כמו בשקף, שניהם באמצע וקרובים זה לזה. לחצו "צעד הבא" כדי לשייך כל נקודה למרכז הקרוב.';
  }

  function step() {
    if (done) return;
    if (phase === 'start' || phase === 'moved') {
      var next = PTS.map(nearest);
      var changed = assign ? next.filter(function (k, i) { return k !== assign[i]; }).length : null;
      assign = next;
      phase = 'assigned';
      if (changed === 0) {
        done = true;
        stepBtn.disabled = true;
        paint();
        note.textContent = 'צעד ' + slideStep + ': השיוך לא השתנה, אז גם המרכזים לא יזוזו. האלגוריתם עוצר, כמו בצעד 6 בשקף: אשכול 1 משמאל, אשכול 2 מימין.';
        return;
      }
      paint();
      note.textContent = changed == null
        ? 'כל נקודה הולכת למרכז הקרוב אליה (הקווים הדקים). המרכזים קרובים זה לזה, ולכן החלוקה עדיין לא הגיונית: כמעט הכול באשכול 1.'
        : 'שיוך מחדש למרכזים החדשים: ' + changed + (changed === 1 ? ' נקודה עברה' : ' נקודות עברו') + ' אשכול.';
    } else {
      C = [0, 1].map(function (k) {
        var m = PTS.filter(function (p, i) { return assign[i] === k; });
        return [m.reduce(function (a, p) { return a + p[0]; }, 0) / m.length, m.reduce(function (a, p) { return a + p[1]; }, 0) / m.length];
      });
      phase = 'moved';
      slideStep++;
      placeCentres(true);
      paint();
      note.textContent = 'כל מרכז זז למרכז הכובד (centroid) של הנקודות שלו. ה-SED, הממוצע של ריבועי המרחקים למרכז הקרוב, ירד. בלחיצה הבאה בודקים שוב מי הכי קרוב.';
    }
  }

  stepBtn.addEventListener('click', step);
  reset.addEventListener('click', start);
  start();
})();
