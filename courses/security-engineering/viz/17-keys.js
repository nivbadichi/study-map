/* 17-keys: key distribution with symmetric keys only (c3-crypto-3.pdf, p. 2).
   n users on a ring; every pair needs its own shared secret key, drawn as a line.
   n(n-1)/2 lines, against n keypairs when every user has one asymmetric keypair.
   The slide draws 2, 5 and 10 users; the default is 5. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="17-keys"]');
  if (!root) return;

  var MIN = 2, MAX = 20, LECTURE = 5;
  var n = LECTURE;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function s(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  // ---- controls
  var row = el('div', 'viz-row');
  var lab = el('label', 'viz-label', 'מספר משתמשים');
  lab.htmlFor = 'viz17-n';
  var minus = el('button', 'viz-btn', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'משתמש אחד פחות');
  var range = el('input', 'viz-range');
  range.type = 'range'; range.id = 'viz17-n'; range.min = MIN; range.max = MAX; range.step = 1;
  range.style.flex = '1 1 auto';
  range.style.minWidth = '0';
  var plus = el('button', 'viz-btn', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'משתמש אחד יותר');
  var val = el('strong'); val.setAttribute('dir', 'ltr'); val.style.minWidth = '2ch';
  // label on its own line; − slider + and the value share one row that fits a phone
  lab.style.display = 'block';
  lab.style.marginBottom = '.35rem';
  row.style.flexWrap = 'nowrap';
  row.style.gap = '.5rem';
  row.appendChild(minus); row.appendChild(range); row.appendChild(plus); row.appendChild(val);

  // ---- the network
  var W = 600, H = 300, CX = 300, CY = 150, R = 122;
  var stage = el('div', 'viz-stage');
  stage.style.marginTop = '.75rem';
  var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
  var gLines = s('g', {}), gNew = s('g', {}), gNodes = s('g', {});
  svg.appendChild(gLines); svg.appendChild(gNew); svg.appendChild(gNodes);
  stage.appendChild(svg);

  var readout = el('div', 'viz-readout');
  var note = el('p', 'viz-note');
  note.setAttribute('role', 'status');

  var controls = el('div', 'viz-controls');
  var reset = el('button', 'viz-btn', 'חזרה ל-5 משתמשים');
  reset.type = 'button';
  controls.appendChild(reset);

  root.appendChild(lab);
  root.appendChild(row);
  root.appendChild(stage);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(controls);

  // motion only for pointer actions (the site's rule: nothing animates on keyboard actions)
  var pointerOnRange = false;
  range.addEventListener('pointerdown', function () { pointerOnRange = true; });
  window.addEventListener('pointerup', function () { pointerOnRange = false; });
  window.addEventListener('pointercancel', function () { pointerOnRange = false; });

  function set(v, animate) {
    v = Math.max(MIN, Math.min(MAX, v));
    var grew = v === n + 1;
    n = v;
    render(animate && grew);
  }
  range.addEventListener('input', function () { set(+range.value, pointerOnRange); });
  minus.addEventListener('click', function (e) { set(n - 1, false); });
  plus.addEventListener('click', function (e) { set(n + 1, e.detail > 0); });
  reset.addEventListener('click', function () { set(LECTURE, false); });

  function pos(i) {
    var a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
  }

  function render(animate) {
    range.value = n;
    val.textContent = String(n);
    var had = document.activeElement;
    minus.disabled = n <= MIN;
    plus.disabled = n >= MAX;
    if ((had === minus || had === plus) && had.disabled) range.focus();

    gLines.textContent = ''; gNew.textContent = ''; gNodes.textContent = '';
    var pts = [];
    for (var i = 0; i < n; i++) pts.push(pos(i));
    var last = n - 1, drawn = [];
    for (var a = 0; a < n; a++) {
      for (var b = a + 1; b < n; b++) {
        var isNew = b === last;
        var line = s('line', {
          x1: pts[a][0].toFixed(1), y1: pts[a][1].toFixed(1), x2: pts[b][0].toFixed(1), y2: pts[b][1].toFixed(1),
          stroke: isNew ? 'var(--hl-deep)' : 'var(--ink-soft)',
          'stroke-opacity': isNew ? 1 : 0.35,
          'stroke-width': isNew ? 2.5 : 1.25,
          'stroke-linecap': 'round'
        });
        (isNew ? gNew : gLines).appendChild(line);
        if (isNew) drawn.push(line);
      }
    }
    var nodeR = n > 12 ? 9 : 12;
    for (var k = 0; k < n; k++) {
      gNodes.appendChild(s('circle', {
        cx: pts[k][0].toFixed(1), cy: pts[k][1].toFixed(1), r: nodeR,
        fill: k === last ? 'var(--hl)' : 'var(--surface)',
        stroke: k === last ? 'var(--hl-deep)' : 'var(--ink-soft)',
        'stroke-width': 2
      }));
    }

    // the newest user's keys draw in from the new node: shows which keys joining cost
    if (animate && !(reduce && reduce.matches) && drawn[0] && drawn[0].animate) {
      drawn.forEach(function (ln) {
        var dx = ln.x2.baseVal.value - ln.x1.baseVal.value, dy = ln.y2.baseVal.value - ln.y1.baseVal.value;
        var L = Math.sqrt(dx * dx + dy * dy);
        ln.setAttribute('stroke-dasharray', L.toFixed(1));
        ln.animate([{ strokeDashoffset: -L }, { strokeDashoffset: 0 }],
          { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'both' });
      });
    }

    var keys = n * (n - 1) / 2;
    svg.setAttribute('aria-label', n + ' משתמשים ו-' + keys + ' קווים, קו לכל מפתח סודי משותף');
    readout.textContent =
      'n·(n−1)/2 = ' + n + '·' + (n - 1) + '/2 = ' + keys + '\n' +
      'n = ' + n;
    note.innerHTML =
      'בהצפנה סימטרית <span dir="ltr">' + n + '</span> משתמשים צריכים <strong dir="ltr">' + keys + '</strong> מפתחות סודיים, קו לכל זוג (השורה הראשונה). ' +
      'המשתמש המסומן, שהצטרף אחרון, הביא איתו <span dir="ltr">' + (n - 1) + '</span> ' + (n - 1 === 1 ? 'מפתח חדש' : 'מפתחות חדשים') + ', אחד מול כל מי שכבר היה. ' +
      'כשלכל משתמש יש זוג מפתחות אסימטרי, צריך רק <span dir="ltr">' + n + '</span> זוגות (השורה השנייה).';
  }

  render(false);
})();
