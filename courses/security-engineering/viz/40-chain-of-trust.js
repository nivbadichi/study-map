/* Chain of trust checked link by link, from the slide's example: the browser trusts CA D,
   D signs C, C signs B, B signs server A (n2-network-2.pdf, p. 5-9). Plus three ways it goes wrong
   that the page teaches: a changed key, a missing root, a foreign root (Superfish).
   Plain JS, colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="40-chain-of-trust"]');
  if (!root) return;

  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ltr(text) { var s = h('span', null, text); s.dir = 'ltr'; return s; }

  /* ---------- the four cases ---------- */
  var CASES = [
    { id: 'slide', label: 'השרשרת שבשקף' },
    { id: 'tamper', label: 'מלורי החליף את המפתח' },
    { id: 'noroot', label: 'D לא בטבלה' },
    { id: 'superfish', label: 'רשות שורש זרה' }
  ];
  var caseRow = h('div', 'viz-controls');
  caseRow.style.marginTop = '0';
  caseRow.setAttribute('role', 'group');
  caseRow.setAttribute('aria-label', 'איזה מקרה לבדוק');
  var caseBtns = CASES.map(function (c) {
    var b = h('button', 'viz-btn', c.label);
    b.type = 'button';
    b.addEventListener('click', function () { load(c.id); });
    caseRow.appendChild(b);
    return b;
  });
  root.appendChild(caseRow);

  /* ---------- the address bar with the lock ---------- */
  var bar = h('div');
  bar.dir = 'ltr';
  bar.style.cssText = 'display:flex;align-items:center;gap:.5rem;margin-top:1rem;padding:.45rem .75rem;border:1.5px solid var(--line);' +
    'border-radius:999px;background:var(--surface-2);font:600 .85rem var(--font-mono);color:var(--ink);max-width:22rem;margin-inline:auto';
  var lock = document.createElementNS(SVGNS, 'svg');
  lock.setAttribute('viewBox', '0 0 16 18');
  lock.setAttribute('width', '16'); lock.setAttribute('height', '18');
  lock.setAttribute('aria-hidden', 'true');
  var shackle = document.createElementNS(SVGNS, 'path');
  shackle.setAttribute('style', 'fill:none;stroke-width:2;stroke-linecap:round');
  var lockBody = document.createElementNS(SVGNS, 'rect');
  lockBody.setAttribute('x', '1'); lockBody.setAttribute('y', '8'); lockBody.setAttribute('width', '14'); lockBody.setAttribute('height', '9'); lockBody.setAttribute('rx', '2');
  lock.appendChild(shackle); lock.appendChild(lockBody);
  var url = h('span', null, 'https://www.A.com');
  var verdict = h('span');
  verdict.dir = 'rtl';
  verdict.style.cssText = 'margin-inline-start:auto;font:600 .8rem var(--font-ui)';
  bar.appendChild(lock); bar.appendChild(url); bar.appendChild(verdict);
  root.appendChild(bar);

  function setLock(state) { // 'wait' | 'ok' | 'bad'
    var col = state === 'ok' ? 'var(--ok)' : state === 'bad' ? 'var(--err)' : 'var(--ink-soft)';
    shackle.setAttribute('d', state === 'ok' ? 'M4 8V5a4 4 0 0 1 8 0v3' : 'M4 8V5a4 4 0 0 1 8 0v0');
    shackle.style.stroke = col;
    lockBody.style.fill = col;
    verdict.textContent = state === 'ok' ? 'מנעול: התעודה התקבלה' : state === 'bad' ? 'התעודה נדחתה' : 'עוד לא נבדק';
    verdict.style.color = state === 'ok' ? 'var(--ok-ink)' : state === 'bad' ? 'var(--err-ink)' : 'var(--ink-soft)';
  }

  /* ---------- the cards ---------- */
  var grid = h('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:.6rem;margin-top:1rem';
  root.appendChild(grid);

  function card(titleText) {
    var c = h('div');
    c.style.cssText = 'border:1.5px solid var(--line);border-radius:12px;padding:.55rem .65rem;background:var(--surface-2);' +
      'font-size:.8rem;line-height:1.45;transition:border-color .2s ease, background-color .2s ease';
    var t = h('div', null, titleText);
    t.style.cssText = 'font:700 .74rem var(--font-display);letter-spacing:.06em;color:var(--ink-soft);margin-bottom:.25rem';
    t.dir = 'ltr';
    c.appendChild(t);
    grid.appendChild(c);
    return c;
  }
  function field(c, name, value, mono) {
    var row = h('div');
    row.dir = 'ltr';
    row.style.cssText = 'text-align:left;overflow-wrap:anywhere';
    var k = h('span', null, name + ' ');
    k.style.color = 'var(--ink-soft)';
    var v = h('span', null, value);
    v.style.cssText = 'font-weight:600;color:var(--ink)' + (mono ? ';font-family:var(--font-mono)' : '');
    row.appendChild(k); row.appendChild(v);
    c.appendChild(row);
    return v;
  }
  function badge(c) {
    var b = h('div');
    b.style.cssText = 'margin-top:.35rem;font-size:.76rem;font-weight:600;min-height:1.1em';
    c.appendChild(b);
    return b;
  }

  /* ---------- controls ---------- */
  var ctl = h('div', 'viz-controls');
  var stepBtn = h('button', 'viz-btn primary', 'בדיקת החוליה הבאה');
  var resetBtn = h('button', 'viz-btn', 'איפוס');
  [stepBtn, resetBtn].forEach(function (b) { b.type = 'button'; ctl.appendChild(b); });
  stepBtn.addEventListener('click', next);
  resetBtn.addEventListener('click', function () { load('slide'); });
  root.appendChild(ctl);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  /* ---------- building one case ---------- */
  var links, pos, mode;

  function certCard(name, signer, keyText, keyBad) {
    var c = card('CERTIFICATE');
    field(c, 'Server Name:', name);
    field(c, 'DNS Name:', 'www.' + name + '.com', true);
    var k = field(c, 'Public Key:', keyText);
    if (keyBad) k.style.color = 'var(--err-ink)';
    field(c, 'Signed by:', signer);
    return { el: c, badge: badge(c) };
  }
  function rootCard(rows) {
    var c = card('BROWSER ROOT CAs');
    var list = h('div');
    list.dir = 'ltr';
    rows.forEach(function (r) {
      var line = h('div', null, r.name);
      line.style.cssText = 'text-align:left;font-weight:600;color:' + (r.foreign ? 'var(--err-ink)' : 'var(--ink)');
      if (r.note) { var s = h('span', null, ' ' + r.note); s.style.cssText = 'font-weight:400;color:var(--ink-soft)'; line.appendChild(s); }
      list.appendChild(line);
    });
    c.appendChild(list);
    return { el: c, badge: badge(c) };
  }

  function load(id) {
    mode = id; pos = 0;
    caseBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(CASES[i].id === id)); });
    grid.textContent = '';
    var A, B, C, R;
    if (id === 'superfish') {
      A = certCard('A', 'Superfish', 'key of the interceptor', true);
      R = rootCard([{ name: 'CA D' }, { name: 'Symantec' }, { name: 'GoDaddy' }, { name: 'Superfish', note: '(preinstalled)', foreign: true }]);
      links = [
        { card: A, ok: true, text: ['הדפדפן בודק את החתימה על התעודה של ', ltr('A'), ' עם המפתח של ', ltr('Superfish'), '. היא בטבלה של המחשב, אז החתימה מתאמתת.'] }
      ];
      R.isRoot = true;
      links.push({ card: R, ok: true, last: true,
        text: ['השרשרת הגיעה לרשות שבטבלה, והדפדפן מציג מנעול תקין. אבל המפתח שייך למיירט: מי שמחזיק את המפתח הפרטי של הרשות, וב-', ltr('Superfish'), ' הוא היה זהה בכל המחשבים.'] });
    } else {
      var tamper = id === 'tamper';
      A = certCard('A', 'B', tamper ? 'key of Malory' : 'key of A', tamper);
      B = certCard('B', 'C', 'key of B');
      C = certCard('C', 'D', 'key of C');
      R = rootCard(id === 'noroot' ? [{ name: 'Symantec' }, { name: 'GoDaddy' }] : [{ name: 'CA D' }, { name: 'Symantec' }, { name: 'GoDaddy' }]);
      links = [
        { card: A, ok: !tamper,
          text: tamper
            ? ['הדפדפן בודק את החתימה של ', ltr('B'), ' על התעודה של ', ltr('A'), '. מלורי החליף בה את המפתח, אז החתימה כבר לא מתאימה לתוכן. החוליה נשברת, וכל השרשרת נופלת.']
            : ['התעודה של ', ltr('A'), ' חתומה בידי ', ltr('B'), '. הדפדפן בודק את החתימה עם המפתח הציבורי של ', ltr('B'), ', שנמצא בתעודה של ', ltr('B'), '.'] },
        { card: B, ok: true, text: ['כדי לסמוך על המפתח של ', ltr('B'), ', בודקים את התעודה של ', ltr('B'), ', החתומה בידי ', ltr('C'), ', עם המפתח של ', ltr('C'), '.'] },
        id === 'noroot'
          ? { card: C, ok: false, badge: 'אין מפתח לבדיקה', also: R,
              text: ['התעודה של ', ltr('C'), ' חתומה בידי ', ltr('D'), ', אבל ', ltr('D'), ' לא נמצאת בטבלת רשויות השורש. אין מפתח לבדוק איתו את החוליה הזו ואין במה לעגן את השרשרת, אז התעודה נדחית.'] }
          : { card: C, ok: true, text: ['התעודה של ', ltr('C'), ' חתומה בידי ', ltr('D'), '. את המפתח של ', ltr('D'), ' מחפשים בטבלה שבדפדפן.'] }
      ];
      if (id !== 'noroot') links.push({ card: R, ok: true, last: true,
        text: [ltr('CA D'), ' נמצאת בטבלה, והמפתח שלה הגיע מראש עם הדפדפן. כל שלוש החתימות נכונות, והאמון זורם עד ', ltr('A'), '.'] });
    }
    stepBtn.disabled = false;
    setLock('wait');
    mark(links[0].card, 'hot');
    note.textContent = id === 'superfish'
      ? 'במחשב הותקנה מראש רשות שורש נוספת (כמו Superfish), והיא חתמה על תעודה ל-www.A.com. מה הדפדפן יגיד?'
      : id === 'tamper'
        ? 'אותה שרשרת, אבל מלורי, שיושב באמצע, החליף את המפתח הציבורי בתעודה של A במפתח שלו.'
        : id === 'noroot'
          ? 'אותה שרשרת, אבל CA D לא נמצאת בטבלת רשויות השורש של הדפדפן.'
          : 'השרת A שלח את התעודה שלו. הדפדפן מכיר רק את רשויות השורש שבטבלה שלו. לחצו כדי לבדוק חוליה אחרי חוליה.';
  }

  function mark(c, state, text) {
    var col = state === 'ok' ? 'var(--ok)' : state === 'bad' ? 'var(--err)' : 'var(--hl-deep)';
    c.el.style.borderColor = col;
    c.el.style.backgroundColor = state === 'hot' ? 'var(--hl-soft)' : 'var(--surface-2)';
    c.badge.textContent = text ? text : state === 'ok' ? (c.isRoot ? 'עוגן אמון' : 'החתימה תקינה') : state === 'bad' ? (c.isRoot ? 'לא בטבלה' : 'החתימה לא מתאימה') : '';
    c.badge.style.color = state === 'ok' ? 'var(--ok-ink)' : 'var(--err-ink)';
    if (state !== 'hot' && !reduce && c.badge.animate) {
      c.badge.animate([{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE });
    }
  }

  function next() {
    if (pos >= links.length) return;
    var L = links[pos];
    L.card.isRoot = L.card.isRoot || !!L.last;
    mark(L.card, L.ok ? 'ok' : 'bad', L.badge);
    if (L.also) { L.also.isRoot = true; mark(L.also, 'bad'); }
    note.textContent = '';
    L.text.forEach(function (p) { note.appendChild(typeof p === 'string' ? document.createTextNode(p) : p); });
    pos++;
    if (!L.ok) { setLock('bad'); stepBtn.disabled = true; resetFocus(); return; }
    if (L.last) { setLock('ok'); stepBtn.disabled = true; resetFocus(); return; }
    mark(links[pos].card, 'hot');
  }
  // the step button turns off at the end; keep keyboard focus on the page's flow
  function resetFocus() { if (document.activeElement === stepBtn) resetBtn.focus(); }

  load('slide');
})();
