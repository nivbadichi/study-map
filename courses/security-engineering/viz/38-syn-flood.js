/* SYN flooding: half-open connections fill a limited table until a real user is refused
   (n1-network.pdf, p. 52). Boxes only; the number of places is the drawing's, not a real limit.
   Plain JS, colours only through CSS tokens. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="38-syn-flood"]');
  if (!root) return;

  var SLOTS = 6;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- the server's table of half-open connections ---------- */
  var head = h('div', 'viz-row');
  head.style.justifyContent = 'space-between';
  var title = h('span', 'viz-label', 'זיכרון השרת לחיבורים חצי פתוחים');
  var count = h('span', 'viz-label');
  count.style.fontFamily = 'var(--font-mono)';
  count.dir = 'ltr';
  head.appendChild(title); head.appendChild(count);
  root.appendChild(head);

  var grid = h('div');
  grid.setAttribute('role', 'list');
  grid.setAttribute('aria-label', 'המקומות בזיכרון השרת');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(' + SLOTS + ',minmax(0,1fr));gap:.4rem;margin-top:.5rem';
  var cells = [];
  for (var i = 0; i < SLOTS; i++) {
    var c = h('div');
    c.setAttribute('role', 'listitem');
    c.style.cssText = 'min-height:58px;border:1.5px dashed var(--line);border-radius:10px;display:flex;flex-direction:column;' +
      'align-items:center;justify-content:center;gap:2px;padding:.3rem .1rem;text-align:center;line-height:1.15;' +
      'transition:border-color .2s ease, background-color .2s ease';
    grid.appendChild(c);
    cells.push(c);
  }
  root.appendChild(grid);

  /* ---------- the real user's status ---------- */
  var userLine = h('div', 'viz-row');
  userLine.style.marginTop = '.8rem';
  var userLbl = h('span', 'viz-label', 'המשתמשת האמיתית:');
  var userState = h('strong');
  userState.style.cssText = 'font-size:.92rem;transition:color .2s ease';
  userLine.appendChild(userLbl); userLine.appendChild(userState);
  root.appendChild(userLine);

  /* ---------- what was sent ---------- */
  var readout = h('div', 'viz-readout');
  readout.style.fontSize = '.8rem';
  readout.setAttribute('aria-label', 'ההודעות האחרונות');
  root.appendChild(readout);

  /* ---------- controls ---------- */
  var ctl = h('div', 'viz-controls');
  var synBtn = h('button', 'viz-btn primary', 'התוקף שולח SYN');
  var userBtn = h('button', 'viz-btn', 'משתמשת אמיתית מתחברת');
  var fifoBtn = h('button', 'viz-btn', 'הגנה: זריקה לפי סדר הגעה (FIFO)');
  var resetBtn = h('button', 'viz-btn', 'איפוס');
  [synBtn, userBtn, fifoBtn, resetBtn].forEach(function (b) { b.type = 'button'; ctl.appendChild(b); });
  synBtn.addEventListener('click', attackerSyn);
  userBtn.addEventListener('click', userConnects);
  fifoBtn.addEventListener('click', function () {
    fifo = !fifo;
    fifoBtn.setAttribute('aria-pressed', String(fifo));
    note.textContent = fifo
      ? 'ההגנה פועלת: כשהזיכרון מלא, השרת זורק את החיבור החצי פתוח הישן ביותר ומפנה מקום לחדש.'
      : 'ההגנה כבויה: כשהזיכרון מלא, השרת פשוט לא מקבל חיבורים חדשים.';
  });
  resetBtn.addEventListener('click', reset);
  root.appendChild(ctl);

  var note = h('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  /* ---------- state ---------- */
  var queue, fifo = false, sent, run = 0;

  function paint(fresh) {
    for (var i = 0; i < SLOTS; i++) {
      var c = cells[i], item = queue[i];
      c.textContent = '';
      if (!item) {
        c.style.borderStyle = 'dashed';
        c.style.borderColor = 'var(--line)';
        c.style.backgroundColor = 'transparent';
        var free = h('span', null, 'פנוי');
        free.style.cssText = 'font-size:.72rem;color:var(--ink-soft)';
        c.appendChild(free);
        c.setAttribute('aria-label', 'פנוי');
        continue;
      }
      var mine = item === 'user';
      c.style.borderStyle = 'solid';
      c.style.borderColor = mine ? 'var(--ok)' : 'var(--err)';
      c.style.backgroundColor = mine ? 'var(--ok-bg)' : 'var(--err-bg)';
      var who = h('span', null, mine ? 'משתמשת' : 'תוקף');
      who.style.cssText = 'font-size:.74rem;font-weight:700;color:' + (mine ? 'var(--ok-ink)' : 'var(--err-ink)');
      var syn = h('span', null, 'SYN');
      syn.style.cssText = 'font:600 .72rem var(--font-mono);color:var(--ink)';
      c.appendChild(who); c.appendChild(syn); c.appendChild(clock());
      c.setAttribute('aria-label', (mine ? 'משתמשת' : 'תוקף') + ': SYN, ממתין ל-ACK');
      if (fresh === i && !reduce && c.animate) {
        c.animate([{ opacity: 0, transform: 'scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
      }
    }
    count.textContent = queue.length + ' / ' + SLOTS;
  }
  // the slide's clock: the server waits for an ACK that may never come
  function clock() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16'); svg.setAttribute('width', '14'); svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    var ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', '8'); ring.setAttribute('cy', '8'); ring.setAttribute('r', '6.5');
    ring.setAttribute('style', 'fill:none;stroke:var(--ink-soft);stroke-width:1.5');
    var hands = document.createElementNS(ns, 'path');
    hands.setAttribute('d', 'M8 4.5V8l2.5 1.5');
    hands.setAttribute('style', 'fill:none;stroke:var(--ink-soft);stroke-width:1.5;stroke-linecap:round');
    svg.appendChild(ring); svg.appendChild(hands);
    return svg;
  }
  function setUser(text, tone) {
    userState.textContent = text;
    userState.style.color = tone === 'ok' ? 'var(--ok-ink)' : tone === 'bad' ? 'var(--err-ink)' : 'var(--ink)';
  }
  // the state changes at once; a short fade on the oldest place only shows which entry was dropped
  function showDrop(fresh) {
    var c = cells[0];
    if (reduce || !c.animate) { paint(fresh); return; }
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-out' }).onfinish = function () { paint(fresh); };
  }

  function attackerSyn() {
    sent++;
    if (queue.length < SLOTS) {
      queue.push('attacker');
      paint(queue.length - 1);
      readout.textContent = 'A -> S   SYN          #' + sent + '\nS -> A   SYN-ACK\nA        (silent, no ACK)';
      note.textContent = queue.length < SLOTS
        ? 'השרת ענה SYN-ACK ושמר מקום לחיבור. התוקף שותק ולא שולח ACK, ולכן המקום נשאר תפוס.'
        : 'הזיכרון לחיבורים חצי פתוחים מלא. מעכשיו השרת לא מקבל חיבורים חדשים, גם לא של משתמשים אמיתיים.';
      return;
    }
    if (fifo) {
      queue.shift();
      queue.push('attacker');
      showDrop(queue.length - 1);
      readout.textContent = 'A -> S   SYN          #' + sent + '\nS        drops oldest half-open\nS -> A   SYN-ACK';
      note.textContent = 'הזיכרון מלא, אז השרת זרק את החיבור החצי פתוח הישן ביותר והכניס את החדש.';
    } else {
      readout.textContent = 'A -> S   SYN          #' + sent + '\nS        table full: refused';
      note.textContent = 'הזיכרון כבר מלא, אז גם ה-SYN הזה לא מתקבל. לתוקף זה לא משנה: המטרה שלו כבר הושגה.';
    }
  }

  function userConnects() {
    var id = run; // reset() bumps run, which cancels the pending answer
    if (queue.length >= SLOTS && !fifo) {
      readout.textContent = 'U -> S   SYN\nS        table full: refused';
      setUser('נדחתה', 'bad');
      note.textContent = 'כל המקומות תפוסים בחיבורים חצי פתוחים של התוקף, ולכן השרת לא מקבל את החיבור שלה. זו מניעת שירות.';
      return;
    }
    var dropped = queue.length >= SLOTS;
    if (dropped) queue.shift();
    queue.push('user');
    if (dropped) showDrop(queue.length - 1); else paint(queue.length - 1);
    setUser('שלחה SYN, מחכה לתשובה', null);
    readout.textContent = (dropped ? 'S        drops oldest half-open\n' : '') + 'U -> S   SYN\nS -> U   SYN-ACK\nU -> S   ACK   (connection open)';
    note.textContent = dropped
      ? 'השרת זרק את החיבור החצי פתוח הישן ביותר, והמשתמשת נכנסה והשלימה את לחיצת היד. השקף מסייג שהפתרון הזה עובד "לא תמיד" (not always).'
      : 'יש מקום פנוי: השרת עונה SYN-ACK, המשתמשת מחזירה ACK, והחיבור נפתח. המקום שלה בזיכרון החצי פתוח מתפנה.';
    setTimeout(function () {
      if (id !== run) return;
      // she answers with ACK: the connection is open and no longer half-open
      queue = queue.filter(function (q) { return q !== 'user'; });
      paint(-1);
      setUser('מחוברת', 'ok');
    }, reduce ? 0 : 450);
  }

  function reset() {
    run++;
    queue = []; sent = 0;
    fifo = false;
    fifoBtn.setAttribute('aria-pressed', 'false');
    paint(-1);
    setUser('עוד לא ניסתה', null);
    readout.textContent = '—';
    note.textContent = 'השרת שומר מקום לכל חיבור שנפתח ולא הושלם. שלחו SYN מהתוקף כמה פעמים, ואז נסו לחבר משתמשת אמיתית.';
  }

  reset();
})();
