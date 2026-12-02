/* 51 · CSP: the lecture's four example policies, and what each one lets the page load.
   Built on n4-network-4.pdf pp. 66-70. Plain script, no library; colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="51-csp-policy"]');
  if (!root) return;

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  function iso(t) { return '⁦' + t + '⁩'; }   // keep LTR values whole inside a Hebrew sentence
  var BANK = 'onlinebanking.jumbobank.com';
  // the four policies from the slides; "self" is the site that sends the header
  var POLICIES = [
    { lines: ["default-src 'self'"], dirs: { 'default-src': ["'self'"] },
      note: 'רק מהאתר עצמו. גם סקריפט מוטמע נחסם: הוא לא קובץ ממקור מותר.' },
    { lines: ["default-src 'self' *.trusted.com"], dirs: { 'default-src': ["'self'", '*.trusted.com'] },
      note: 'הכוכבית ב-' + iso('*.trusted.com') + ' פותחת את כל תת-הדומיינים של trusted.com. כל השאר עדיין חסום.' },
    { lines: ["default-src 'self';", 'img-src *;', 'media-src media1.com media2.com;', 'script-src userscripts.example.com'],
      dirs: { 'default-src': ["'self'"], 'img-src': ['*'], 'media-src': ['media1.com', 'media2.com'], 'script-src': ['userscripts.example.com'] },
      note: iso('script‑src') + ' מחליפה את ' + iso('default‑src') + ' לסקריפטים, ולכן סקריפט מהאתר עצמו נחסם. ו-' + iso('media1.com') + ' לבד לא כולל את ' + iso('cdn.media1.com') + '.' },
    { lines: ['default-src https://' + BANK], dirs: { 'default-src': ['https://' + BANK] }, selfHost: BANK,
      note: 'האתר הוא הבנק עצמו. הכול נטען רק ממנו וב-HTTPS; כל מקור אחר נחסם, גם תמונות ומדיה.' }
  ];
  // what the page tries to load; host 'SELF' is the site itself
  var REQS = [
    { kind: 'script', label: 'סקריפט מוטמע', host: null, inline: true },
    { kind: 'script', label: 'קובץ סקריפט', host: 'SELF' },
    { kind: 'script', label: 'קובץ סקריפט', host: 'userscripts.example.com' },
    { kind: 'img', label: 'תמונה', host: 'SELF' },
    { kind: 'img', label: 'תמונה', host: 'photos.trusted.com' },
    { kind: 'media', label: 'וידאו', host: 'media1.com' },
    { kind: 'media', label: 'וידאו', host: 'cdn.media1.com' }
  ];

  function sourceMatches(src, req, pol) {
    if (req.inline) return false;                       // no policy here allows inline code
    var h = req.host;
    if (src === "'self'") return h === 'SELF';
    if (src === '*') return true;
    if (src.indexOf('*.') === 0) return h !== 'SELF' && h.slice(-(src.length - 1)) === src.slice(1);
    var bare = src.replace(/^https:\/\//, '');
    if (h === 'SELF') return !!pol.selfHost && pol.selfHost === bare;
    return h === bare;                                   // a bare name does not cover its subdomains
  }
  function decide(req, pol) {
    var name = req.kind + '-src';
    var used = pol.dirs[name] ? name : 'default-src';
    var ok = pol.dirs[used].some(function (s) { return sourceMatches(s, req, pol); });
    return { ok: ok, used: used };
  }

  // ---------- build ----------
  var controls = el('div', { class: 'viz-controls', role: 'group', 'aria-label': 'בחירת מדיניות' });
  controls.appendChild(el('span', { class: 'viz-label' }, 'מדיניות:'));
  var polBtns = POLICIES.map(function (p, i) {
    var b = el('button', { type: 'button', class: 'viz-btn', 'aria-pressed': 'false', 'aria-label': 'מדיניות ' + (i + 1) }, String(i + 1));
    b.addEventListener('click', function () { select(i); });
    controls.appendChild(b);
    return b;
  });
  var reset = el('button', { type: 'button', class: 'viz-btn' }, 'איפוס');
  reset.addEventListener('click', function () { prev = null; select(0); });
  var resetRow = el('div', { class: 'viz-controls' });
  resetRow.appendChild(reset);
  controls.style.marginTop = '0';

  var header = el('div', { class: 'viz-readout', 'aria-label': 'הכותרת שהאתר שולח' });

  var stage = el('div', { class: 'viz-stage' });
  var table = el('table', { class: 'viz-table' });
  table.style.direction = 'rtl';
  table.style.width = '100%';
  var thead = el('thead');
  var hr = el('tr');
  ['מה הדף מנסה לטעון, ומאיפה', 'תוצאה'].forEach(function (h) {
    var th = el('th', { scope: 'col' }, h);
    th.style.color = 'var(--shell-ink)';
    th.style.fontFamily = 'var(--font-ui)';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);
  var tbody = el('tbody');
  var rows = REQS.map(function (r) {
    var tr = el('tr');
    var what = el('td');
    what.style.fontFamily = 'var(--font-ui)';
    what.style.textAlign = 'right';
    what.appendChild(el('div', null, r.label));
    var from;
    if (r.inline) from = el('div', null, 'בתוך הדף עצמו');
    else if (r.host === 'SELF') from = el('div', null, 'מהאתר עצמו');
    else {
      // a long host may break only after a dot (userscripts. / example.com), never mid-word
      from = el('span', { dir: 'ltr' });
      r.host.split('.').forEach(function (part, k, all) {
        from.appendChild(document.createTextNode(part + (k < all.length - 1 ? '.' : '')));
        if (k === 0 && all.length > 2) from.appendChild(document.createElement('wbr'));
      });
      from.style.display = 'block';
      from.style.direction = 'ltr';
      from.style.fontFamily = 'var(--font-mono)';
      from.style.textAlign = 'right';
    }
    from.style.fontSize = '.72rem';
    from.style.color = 'var(--ink-soft)';
    what.appendChild(from);
    var res = el('td');
    res.style.whiteSpace = 'nowrap';
    res.style.verticalAlign = 'middle';
    var verdict = el('div');
    verdict.style.fontFamily = 'var(--font-ui)';
    verdict.style.fontWeight = '600';
    var by = el('div', { dir: 'ltr' });
    by.style.fontSize = '.74rem';
    by.style.color = 'var(--ink-soft)';
    res.appendChild(verdict);
    res.appendChild(by);
    tr.appendChild(what);
    tr.appendChild(res);
    tbody.appendChild(tr);
    return { tr: tr, verdict: verdict, by: by, last: null };
  });
  table.appendChild(tbody);
  stage.appendChild(table);

  var note = el('p', { class: 'viz-note', 'aria-live': 'polite' });
  var legend = el('p', { class: 'viz-label' }, 'שורה מסומנת: התוצאה שלה השתנתה לעומת המדיניות הקודמת שבחרתם.');
  legend.style.margin = '.4rem 0 0';

  root.appendChild(controls);
  root.appendChild(header);
  root.appendChild(stage);
  root.appendChild(legend);
  root.appendChild(note);
  root.appendChild(resetRow);

  // ---------- state ----------
  var prev = null;
  function select(i) {
    var pol = POLICIES[i];
    polBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    header.textContent = 'Content-Security-Policy:\n  ' + pol.lines.join('\n  ');
    REQS.forEach(function (r, k) {
      var d = decide(r, pol);
      var row = rows[k];
      row.verdict.textContent = d.ok ? 'נטען' : 'נחסם';
      row.verdict.className = d.ok ? 'is-good' : 'is-bad';
      row.by.textContent = d.used;
      var changed = prev !== null && row.last !== null && row.last !== d.ok;
      row.tr.classList.toggle('is-hot', changed);
      row.last = d.ok;
    });
    note.textContent = 'מדיניות ' + (i + 1) + ': ' + pol.note;
    prev = i;
  }
  select(0);
})();
