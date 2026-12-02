/* Chapter 48: which of the slide's two cookies (n4-network-4.pdf, p. 38) the browser attaches to a request.
   LSID: Domain=docs.foo.com; Path=/accounts; Secure.   HSID: Domain=.foo.com; Path=/; HttpOnly. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="48-cookie-scope"]');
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

  var COOKIES = [
    { name: 'LSID', domain: 'docs.foo.com', path: '/accounts', secure: true, httpOnly: false },
    { name: 'HSID', domain: '.foo.com', path: '/', secure: false, httpOnly: true }
  ];
  var CHOICES = {
    scheme: ['https', 'http'],
    host: ['docs.foo.com', 'www.foo.com', 'malicious.com'],
    path: ['/accounts', '/']
  };
  var START = { scheme: 'https', host: 'docs.foo.com', path: '/accounts' };
  var state = { scheme: START.scheme, host: START.host, path: START.path };

  function domainOk(c, host) {
    if (c.domain.charAt(0) === '.') return host === c.domain.slice(1) || host.slice(-c.domain.length) === c.domain;
    return host === c.domain;
  }
  function pathOk(c, path) { return c.path === '/' || path === c.path; }
  function secureOk(c, scheme) { return !c.secure || scheme === 'https'; }

  // ---- frame
  var stage = h('div', { class: 'viz-stage' }, root);
  var svg = s('svg', { viewBox: '0 0 360 162', role: 'img', style: 'max-width:32rem;margin:0 auto;direction:ltr',
    'aria-label': 'העוגיות בדפדפן, ואילו מהן יוצאות עם הבקשה' }, stage);

  var tableWrap = h('div', { class: 'viz-stage' }, root);
  var table = h('table', { class: 'viz-table' }, tableWrap);
  var tbody = h('tbody', {}, table);
  var hr = h('tr', {}, tbody);
  h('td', {}, hr, '');
  COOKIES.forEach(function (c) { h('th', { scope: 'col' }, hr, c.name); });
  var ROWS = ['Domain', 'Path', 'Secure', 'נשלחת?'];
  var cells = {};
  ROWS.forEach(function (r) {
    var tr = h('tr', {}, tbody);
    h('th', { scope: 'row', dir: r === 'נשלחת?' ? 'rtl' : 'ltr' }, tr, r);
    cells[r] = COOKIES.map(function () { return h('td', {}, tr); });
  });
  var note = h('p', { class: 'viz-note', 'aria-live': 'polite' }, root);

  var groups = {};
  [['scheme', 'פרוטוקול'], ['host', 'שרת'], ['path', 'נתיב']].forEach(function (g) {
    var row = h('div', { class: 'viz-controls', role: 'group', 'aria-label': g[1] }, root);
    h('span', { class: 'viz-label', style: 'min-width:4.5em' }, row, g[1]);
    groups[g[0]] = CHOICES[g[0]].map(function (v) {
      var b = h('button', { type: 'button', class: 'viz-btn', dir: 'ltr', 'aria-pressed': 'false' }, row, v);
      b.addEventListener('click', function () { state[g[0]] = v; render(); });
      return b;
    });
  });
  var last = h('div', { class: 'viz-controls' }, root);
  var reset = h('button', { type: 'button', class: 'viz-btn' }, last, 'איפוס');

  // ---- the picture: the browser's cookie jar (right) and the outgoing request (left)
  var ui = 'font-family:var(--font-ui);';
  var mono = 'font-family:var(--font-mono);';
  s('text', { x: 350, y: 14, direction: 'rtl', 'text-anchor': 'start', style: ui + 'font-size:12.5px;fill:var(--ink-soft)' }, svg, 'העוגיות בדפדפן');
  s('text', { x: 150, y: 14, direction: 'rtl', 'text-anchor': 'start', style: ui + 'font-size:12.5px;fill:var(--ink-soft)' }, svg, 'הבקשה שיוצאת');
  s('rect', { x: 220, y: 22, width: 134, height: 134, rx: 12, style: 'fill:var(--surface-2);stroke:var(--line);stroke-width:1.5' }, svg);
  s('rect', { x: 6, y: 22, width: 144, height: 134, rx: 12, style: 'fill:var(--surface);stroke:var(--ink-soft);stroke-width:1.5' }, svg);
  var schemeLine = s('text', { x: 6, y: 14, style: mono + 'font-size:12px;font-weight:700' }, svg, '');
  var reqLine = s('text', { x: 16, y: 41, style: mono + 'font-size:12px;font-weight:600;fill:var(--ink)' }, svg, '');
  var hostLine = s('text', { x: 16, y: 56, style: mono + 'font-size:11px;fill:var(--ink-soft)' }, svg, '');
  var empty = s('text', { x: 78, y: 112, 'text-anchor': 'middle', direction: 'rtl', style: ui + 'font-size:12.5px;fill:var(--ink-soft);transition:opacity .2s var(--ease-out)' }, svg, 'בלי עוגיות');
  // arrow from the jar to the request
  s('path', { d: 'M214 89 H160', style: 'fill:none;stroke:var(--line);stroke-width:2;stroke-dasharray:4 4' }, svg);
  s('path', { d: 'M156 89 l8 -5 v10 z', style: 'fill:var(--line)' }, svg);

  var tokens = COOKIES.map(function (c, i) {
    var y = 66 + i * 44;
    var g = s('g', { style: 'transition:transform .26s var(--ease-io)' }, svg);
    s('rect', { x: 232, y: y, width: 110, height: 34, rx: 17, style: 'fill:var(--mustard)' }, g);
    s('text', { x: 287, y: y + 15, 'text-anchor': 'middle', style: mono + 'font-size:12px;font-weight:700;fill:var(--on-accent)' }, g, c.name);
    s('text', { x: 287, y: y + 27, 'text-anchor': 'middle', style: mono + 'font-size:9.5px;fill:var(--on-accent)' }, g, c.secure ? 'Secure' : (c.httpOnly ? 'HttpOnly' : ''));
    return g;
  });

  function mark(td, ok, text) {
    td.textContent = text + (ok == null ? '' : (ok ? ' ✓' : ' ✗'));
    td.className = ok == null ? '' : (ok ? 'is-good' : 'is-bad');
  }

  function render() {
    Object.keys(groups).forEach(function (k) {
      groups[k].forEach(function (b, i) { b.setAttribute('aria-pressed', CHOICES[k][i] === state[k] ? 'true' : 'false'); });
    });
    reqLine.textContent = 'GET ' + state.path;
    hostLine.textContent = 'Host: ' + state.host;
    schemeLine.textContent = state.scheme + '://';
    schemeLine.style.fill = state.scheme === 'https' ? 'var(--ok)' : 'var(--err)';

    var sentAny = false, why = [];
    COOKIES.forEach(function (c, i) {
      var d = domainOk(c, state.host), p = pathOk(c, state.path), sc = secureOk(c, state.scheme);
      var sent = d && p && sc;
      sentAny = sentAny || sent;
      mark(cells.Domain[i], d, c.domain);
      mark(cells.Path[i], p, c.path);
      mark(cells.Secure[i], c.secure ? sc : null, c.secure ? 'Secure' : '—');
      cells['נשלחת?'][i].textContent = sent ? 'כן' : 'לא';
      cells['נשלחת?'][i].className = sent ? 'is-hot' : 'is-bad';
      tokens[i].style.transform = sent ? 'translateX(-212px)' : 'translateX(0)';
      if (!sent) {
        var r = !d ? 'היא שייכת רק ל-' + (c.domain.charAt(0) === '.' ? 'foo.com ולשרתים שתחתיו' : c.domain)
          : !p ? 'היא תקפה רק בנתיב ' + c.path
          : 'יש לה Secure, והבקשה לא ב-https';
        why.push(c.name + ' לא נשלחת: ' + r + '.');
      }
    });
    empty.style.opacity = sentAny ? '0' : '1';

    var t = why.length ? why.join(' ') : 'שתי העוגיות נשלחות: הבקשה מתאימה לדומיין ולנתיב של כל אחת, והיא ב-https כמו ש-Secure של LSID דורש.';
    var hs = domainOk(COOKIES[1], state.host);
    if (hs) t += ' HttpOnly לא עוצר את השליחה של HSID; הוא רק מונע מסקריפט בדף לקרוא אותה.';
    say(note, t);
  }

  reset.addEventListener('click', function () {
    state.scheme = START.scheme; state.host = START.host; state.path = START.path;
    render();
  });

  render();
})();
