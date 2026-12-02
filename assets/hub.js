/* =====================================================================
   Study Hub — the engine. One script for every page, no dependencies.

   Each page says what it is on <body data-page="…">:
     home       the course picker        (reads window.STUDY_HUB from courses.js)
     map        a course's map           (reads window.COURSE from course.js)
     lesson     one module               (+ data-module="<id>")
     glossary   the course glossary      (reads window.COURSE_GLOSSARY from glossary.js)
     resources  the course materials

   Course data is loaded with <script> tags (not fetch), so every feature
   also works when a page is opened by double-clicking the file.

   Saved in the browser (localStorage), per course id:
     studyhub:<id>:done      finished module ids
     studyhub:<id>:total     module count (lets the home page show progress)
     studyhub:<id>:known     glossary slugs marked "I knew it" in flashcards
     studyhub:<id>:exam:<m>  best practice-exam score
     studyhub:<id>:gmode     glossary view: list | cards
     studyhub:last           the last lesson opened, for "continue"
   ===================================================================== */
(function () {
  'use strict';

  var HERE = document.currentScript && document.currentScript.src;
  var ROOT = HERE ? HERE.replace(/assets\/hub\.js(\?.*)?$/, '') : '';
  var body = document.body;
  var PAGE = body.getAttribute('data-page') || '';
  var COURSE = window.COURSE || null;
  var GLOSSARY = Array.isArray(window.COURSE_GLOSSARY) ? window.COURSE_GLOSSARY : [];
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // Put all of a flex row's content into one span, so text mixed with inline spans
  // (English terms, code) wraps as one line of text instead of many items that cannot wrap.
  function wrapInner(node) {
    if (!node || node.querySelector(':scope > .flex-text')) return;
    var t = document.createElement('span');
    t.className = 'flex-text';
    while (node.firstChild) t.appendChild(node.firstChild);
    node.appendChild(t);
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function store(key, val) {
    try {
      if (arguments.length > 1) { localStorage.setItem(key, JSON.stringify(val)); return val; }
      var raw = localStorage.getItem(key);
      return raw == null ? null : JSON.parse(raw);
    } catch (e) { return null; }
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function minutesLabel(m) { return m ? m + " דק'" : ''; }
  function hoursLabel(mins) { return mins >= 90 ? 'כ-' + Math.round(mins / 60) + ' שעות' : mins ? 'כ-' + mins + ' דקות' : ''; }
  function plural(n, one, many) { return n === 1 ? one : n + ' ' + many; }
  function typing(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }

  /* ---------- drawn icons (24×24 strokes, take the text colour) ---------- */
  var ICONS = {
    map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
    book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6',
    folder: 'M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z',
    home: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
    search: 'M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM15.5 15.5 20 20',
    clipboard: 'M9 3.5h6v3H9zM7.5 5H5v16h14V5h-2.5M8.5 11h7M8.5 15h5',
    cards: 'M4 8h11v12H4zM8 4.5h12v12',
    check: 'M5 12.5 10 17 19 7',
    next: 'M19 12H5M11 6l-6 6 6 6',
    prev: 'M5 12h14M13 6l6 6-6 6',
    play: 'M8 5.5v13l10.5-6.5z',
    shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3',
    flip: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
    menu: 'M4 7h16M4 12h16M4 17h16',
    target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0zM12.5 12a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
    alert: 'M12 4 2.8 20h18.4zM12 10v4M12 17.2v.1',
    note: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h4',
    question: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.1',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4',
    flame: 'M12 3c1 3.5 5 5.6 5 10.2a5 5 0 0 1-10 0c0-2.3 1.2-3.8 2.5-4.8.2 1.7 1 2.7 2.1 3.2C11 9 11.2 6 12 3z',
    x: 'M6 6l12 12M18 6 6 18'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
  }
  function ring(size, cls) {
    var r = size / 2 - 5;
    return '<div class="progress-ring' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><svg viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle class="ring-bg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '"></circle>' +
      '<circle class="ring-fg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" data-r="' + r + '"></circle></svg><div class="ring-num"></div></div>';
  }
  function setRing(node, frac, label) {
    var fg = $('.ring-fg', node), num = $('.ring-num', node);
    if (!fg) return;
    var c = 2 * Math.PI * parseFloat(fg.getAttribute('data-r'));
    fg.style.strokeDasharray = c.toFixed(1);
    if (!fg.style.strokeDashoffset) fg.style.strokeDashoffset = c.toFixed(1);   // first paint starts empty, then fills
    requestAnimationFrame(function () { requestAnimationFrame(function () { fg.style.strokeDashoffset = (c * (1 - Math.max(0, Math.min(1, frac)))).toFixed(1); }); });
    if (num && label != null) num.textContent = label;
  }

  /* ---------- toast: one short message at the bottom ---------- */
  var toastEl = null, toastTimer = null;

  /* ---------- the days you studied (any course; kept on this computer) ---------- */
  function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function studyDays() { var a = store('studyhub:days'); return Array.isArray(a) ? a : []; }
  function logStudyDay() {
    var a = studyDays(), k = dayKey(new Date());
    if (a.indexOf(k) === -1) { a.push(k); store('studyhub:days', a.slice(-120)); }
  }
  function streak() {
    var a = studyDays(), d = new Date(), n = 0;
    if (a.indexOf(dayKey(d)) === -1) d.setDate(d.getDate() - 1); /* today not yet: count up to yesterday */
    while (a.indexOf(dayKey(d)) !== -1) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  /* this week, Sunday to Saturday, one cell per day */
  function weekStrip() {
    var a = studyDays(), now = new Date(), start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    var names = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'], cells = '', lit = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var on = a.indexOf(dayKey(d)) !== -1, today = dayKey(d) === dayKey(now), future = d > now && !today;
      if (on) lit++;
      cells += '<li class="wk-day' + (on ? ' on' : '') + (today ? ' today' : '') + (future ? ' future' : '') + '" style="--i:' + i + '">' +
               '<span class="wk-dot">' + (on ? icon('check') : '') + '</span><span class="wk-name">' + names[i] + '</span></li>';
    }
    var s = streak();
    var line = s > 1 ? s + ' ימים ברצף' : lit ? plural(lit, 'יום לימוד אחד', 'ימי לימוד') + ' השבוע' : 'עוד לא למדת השבוע';
    return '<div class="week"><p class="wk-head">' + icon('flame') + '<b>' + line + '</b></p><ol class="wk-days" aria-label="ימי השבוע שבהם למדת">' + cells + '</ol></div>';
  }
  /* one segment per chapter, in its unit colour */
  function segments(list, doneIds) {
    return '<div class="segbar" aria-hidden="true">' + list.map(function (m) {
      return '<span class="sg ' + unitClass(m.unitIndex) + (doneIds.indexOf(m.id) !== -1 ? ' on' : '') + '" data-module="' + esc(m.id) + '"></span>';
    }).join('') + '</div>';
  }
  function countSegments(total, count) {
    var s = '';
    for (var i = 0; i < total; i++) s += '<span class="sg' + (i < count ? ' on' : '') + '"></span>';
    return '<div class="segbar" aria-hidden="true">' + s + '</div>';
  }

  function toast(html, ico, ms) {
    if (!toastEl) {
      toastEl = el('div', 'toast out'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      body.appendChild(toastEl);
    }
    clearTimeout(toastTimer);
    toastEl.innerHTML = (ico ? icon(ico) : '') + '<span>' + html + '</span>';
    toastEl.offsetWidth;   // restart the slide-in
    toastEl.classList.remove('out');
    toastTimer = setTimeout(function () { toastEl.classList.add('out'); }, ms || 2800);
  }

  /* ---------- course model ---------- */
  var MODULES = [];       // flat list in order: { id, title, short, desc, minutes, sources, unitIndex, unit, n }
  var UPCOMING = [];      // chapters marked soon: true (lectures not given yet): shown, never counted
  var COURSE_BASE = '';   // absolute URL of the course folder
  if (COURSE) {
    var cs = $('script[src$="course.js"]');
    COURSE_BASE = cs ? cs.src.replace(/course\.js(\?.*)?$/, '') : '';
    (COURSE.units || []).forEach(function (u, ui) {
      (u.modules || []).forEach(function (m) {
        if (m.soon) { UPCOMING.push({ title: m.title, short: m.short || m.title, desc: m.desc || '', when: m.when || '', unitIndex: ui }); return; }
        MODULES.push({
          id: m.id, title: m.title, short: m.short || m.title, desc: m.desc || '',
          minutes: m.minutes || 0, sources: m.sources || [], unitIndex: ui, unit: u, n: MODULES.length + 1
        });
      });
    });
  }
  function unitClass(ui) { return 'unit-' + ((ui % 8) + 1); }
  function moduleHref(id) { return COURSE_BASE + 'topics/' + id + '.html'; }
  function findModule(id) { for (var i = 0; i < MODULES.length; i++) if (MODULES[i].id === id) return MODULES[i]; return null; }

  var KEY = COURSE ? 'studyhub:' + COURSE.id + ':' : null;
  var PROGRESS_KEY = KEY ? KEY + 'done' : null;
  function readDone() { var a = PROGRESS_KEY && store(PROGRESS_KEY); return Array.isArray(a) ? a.filter(function (x) { return !!findModule(x); }) : []; }
  function isDone(id) { return readDone().indexOf(id) !== -1; }
  function setDone(id, on) {
    var a = readDone(), i = a.indexOf(id);
    if (on && i === -1) a.push(id);
    if (!on && i !== -1) a.splice(i, 1);
    store(PROGRESS_KEY, a);
  }
  function doneCount() { return readDone().length; }
  /* what to study next: the last lesson opened if it is not finished, else the first unfinished one */
  function nextModule() {
    var done = readDone(), last = store('studyhub:last');
    if (last && COURSE && last.course === COURSE.id && done.indexOf(last.module) === -1 && findModule(last.module)) return findModule(last.module);
    for (var i = 0; i < MODULES.length; i++) if (done.indexOf(MODULES[i].id) === -1) return MODULES[i];
    return null;
  }
  if (COURSE) store(KEY + 'total', MODULES.length);

  /* =====================================================================
     SIDEBAR (every course page)
     ===================================================================== */
  function buildSidebar(current) {
    var html = '';
    html += '<div class="sidebar-head"><a class="brand" href="' + COURSE_BASE + 'index.html">' + esc(COURSE.title) + '</a>' +
            '<span class="subtitle">' + esc(COURSE.subtitle || '') + '</span></div>';
    html += '<div class="sidebar-progress"><div class="lbl"><span>ההתקדמות שלך</span><b data-prog-count></b></div>' +
            '<div class="track"><div class="fill"></div></div></div>';
    html += '<button type="button" class="nav-search" data-open-search>' + icon('search') + '<span>חיפוש בקורס</span><kbd>Ctrl K</kbd></button>';
    html += '<a class="nav-special' + (PAGE === 'map' ? ' active' : '') + '" href="' + COURSE_BASE + 'index.html">' + icon('map') + 'מפת הקורס</a>';
    html += '<div class="nav-divider"></div>';
    (COURSE.units || []).forEach(function (u, ui) {
      html += '<nav class="nav-group ' + unitClass(ui) + '" aria-label="' + esc(u.title) + '" data-unit="' + ui + '"><p class="nav-heading">' + esc(u.title) + '<span class="nh-count"></span></p>';
      (u.modules || []).forEach(function (m) {
        if (m.soon) {
          html += '<span class="nav-link soon" aria-disabled="true"><span class="check"></span> ' + esc(m.short || m.title) + '<span class="soon-tag">בקרוב</span></span>';
          return;
        }
        html += '<a class="nav-link' + (m.id === current ? ' active' : '') + '" data-module="' + esc(m.id) + '" href="' + moduleHref(m.id) + '"' +
                (m.id === current ? ' aria-current="page"' : '') + '><span class="check"></span> ' + esc(m.short || m.title) + '</a>';
      });
      html += '</nav>';
    });
    html += '<div class="nav-divider"></div>';
    html += '<a class="nav-special' + (PAGE === 'glossary' ? ' active' : '') + '" href="' + COURSE_BASE + 'glossary.html">' + icon('book') + 'מילון וכרטיסיות</a>';
    html += '<a class="nav-special' + (PAGE === 'resources' ? ' active' : '') + '" href="' + COURSE_BASE + 'resources.html">' + icon('folder') + 'חומרי הקורס</a>';
    html += '<a class="nav-special" href="' + ROOT + 'index.html">' + icon('home') + 'כל הקורסים</a>';

    var aside = el('aside', 'sidebar', html);
    aside.id = 'sidebar';
    body.insertBefore(aside, body.firstChild);

    var toggle = el('button', 'nav-toggle', icon('menu'));
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'פתיחת התפריט');
    toggle.setAttribute('aria-controls', 'sidebar');
    toggle.setAttribute('aria-expanded', 'false');
    body.insertBefore(toggle, body.firstChild);
    var backdrop = el('div', 'sidebar-backdrop');
    body.appendChild(backdrop);

    function close() { body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded', 'false'); }
    toggle.addEventListener('click', function () {
      var open = !body.classList.contains('nav-open');
      body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    $all('a', aside).forEach(function (a) { a.addEventListener('click', close); });

    var active = $('.nav-link.active', aside);
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }

  /* repaint everything that shows progress — safe to call any time */
  function paintProgress() {
    if (!COURSE) return;
    var done = readDone(), total = MODULES.length, count = done.length;
    var frac = total ? count / total : 0;
    $all('.nav-link[data-module]').forEach(function (a) { a.classList.toggle('done', done.indexOf(a.getAttribute('data-module')) !== -1); });
    $all('.nav-group[data-unit]').forEach(function (g) {
      var ui = +g.getAttribute('data-unit');
      var um = MODULES.filter(function (m) { return m.unitIndex === ui; });
      var ud = um.filter(function (m) { return done.indexOf(m.id) !== -1; }).length;
      var c = $('.nh-count', g); if (c) c.textContent = ud + '/' + um.length;
    });
    $all('[data-prog-count]').forEach(function (n) { n.textContent = count + '/' + total; });
    $all('.sidebar-progress .fill').forEach(function (f) { f.style.transform = 'scaleX(' + frac + ')'; });
    $all('.map-progress .progress-ring').forEach(function (r) { setRing(r, frac, Math.round(frac * 100) + '%'); });
    $all('.segbar .sg[data-module]').forEach(function (s) { s.classList.toggle('on', done.indexOf(s.getAttribute('data-module')) !== -1); });
    $all('[data-prog-pct]').forEach(function (n) { n.textContent = Math.round(frac * 100) + '%'; });
    $all('.station[data-module]').forEach(function (s) {
      var on = done.indexOf(s.getAttribute('data-module')) !== -1;
      s.classList.toggle('done', on);
      var node = $('.st-node', s); if (node) node.classList.toggle('is-done', on);
    });
    var id = body.getAttribute('data-module');
    $all('.mark-done').forEach(function (b) {
      var on = !!id && done.indexOf(id) !== -1;
      b.classList.toggle('is-done', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('.lbl', b).textContent = on ? 'הפרק הושלם' : 'סמנו כהושלם';
    });
  }

  /* finishing a chapter is rare, so it gets a real celebration: confetti from the button */
  function burst(btn) {
    if (REDUCED) return;
    var r = btn.getBoundingClientRect();
    var b = el('div', 'confetti');
    b.style.left = (r.left + r.width / 2) + 'px';
    b.style.top = (r.top + r.height / 2) + 'px';
    var cols = ['var(--hl)', 'var(--dusty-blue)', 'var(--clay)', 'var(--sage)', 'var(--mustard)', 'var(--plum)', 'var(--rose)'];
    for (var i = 0; i < 34; i++) {
      var p = el('i');
      var ang = (i / 34) * Math.PI * 2 + Math.random() * .4;
      var dist = 70 + Math.random() * 110;
      p.style.setProperty('--x', Math.round(Math.cos(ang) * dist) + 'px');
      p.style.setProperty('--y', Math.round(Math.sin(ang) * dist * .75 - 60) + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540 - 270) + 'deg');
      p.style.setProperty('--d', Math.round(700 + Math.random() * 500) + 'ms');
      p.style.background = cols[i % cols.length];
      if (i % 4 === 0) p.style.borderRadius = '50%';
      b.appendChild(p);
    }
    body.appendChild(b);
    setTimeout(function () { b.remove(); }, 1400);
  }

  function markDoneButton() {
    var b = el('button', 'mark-done', '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg></span><span class="lbl">סמנו כהושלם</span>');
    b.type = 'button';
    b.addEventListener('click', function () {
      var id = body.getAttribute('data-module');
      var on = !isDone(id);
      setDone(id, on);
      paintProgress();
      if (on) {
        logStudyDay();
        burst(b);
        var c = doneCount(), t = MODULES.length;
        if (c === t) toast('סיימת את כל ' + t + ' הפרקים בקורס. עכשיו מבחני התרגול.', 'trophy', 4200);
        else toast('הפרק הושלם · ' + c + ' מתוך ' + t + ' בקורס', 'check');
      }
    });
    return b;
  }

  /* =====================================================================
     LESSON PAGE — header, bottom bar, previous / next
     ===================================================================== */
  function buildLesson() {
    var id = body.getAttribute('data-module');
    var m = findModule(id);
    var main = $('main.content') || $('main');
    if (!main) return;
    if (!m) {
      main.insertBefore(el('div', 'callout callout-warn', '<p>העמוד הזה (<code>' + esc(id) + '</code>) לא רשום ב-course.js של הקורס.</p>'), main.firstChild);
      return;
    }
    body.classList.add(unitClass(m.unitIndex));
    document.title = m.title + ' | ' + COURSE.title;
    var lastOpened = { course: COURSE.id, courseTitle: COURSE.title, module: m.id, title: m.title, path: 'courses/' + COURSE.id + '/topics/' + m.id + '.html', t: Date.now() };
    store('studyhub:last', lastOpened);
    store('studyhub:' + COURSE.id + ':last', lastOpened);   // each course card on the home page continues its own course

    var nQuiz = $all('.quiz', main).length;
    var head = el('header', 'module-header');
    var chips = m.sources.map(function (s) { return '<span class="chip">' + icon('file') + '<span dir="ltr">' + esc(s) + '</span></span>'; }).join('');
    logStudyDay();
    head.innerHTML =
      '<span class="mh-num" aria-hidden="true">' + pad2(m.n) + '</span>' +
      '<nav class="crumbs" aria-label="מיקום"><a href="' + COURSE_BASE + 'index.html">מפת הקורס</a>' + icon('next') +
      '<span>יחידה ' + (m.unitIndex + 1) + ': ' + esc(m.unit.title) + '</span>' + icon('next') +
      '<span>פרק ' + m.n + ' מתוך ' + MODULES.length + '</span></nav>' +
      '<h1>' + esc(m.title) + '</h1>' +
      '<div class="meta-row">' + (m.minutes ? '<span>' + icon('clock') + 'זמן משוער ' + minutesLabel(m.minutes) + '</span>' : '') +
      (nQuiz ? '<span>' + icon('question') + plural(nQuiz, 'שאלת תרגול אחת', 'שאלות תרגול') + '</span>' : '') + '</div>' +
      (chips ? '<div class="chips">' + chips + '</div>' : '');
    var actions = el('div', 'actions');
    actions.appendChild(markDoneButton());
    if (nQuiz) actions.appendChild(el('span', 'quiz-tally'));
    head.appendChild(actions);
    main.insertBefore(head, main.firstChild);

    var bottom = el('div', 'mark-done-bottom', '<p class="mdb-text">סיימתם את הפרק? סמנו אותו כהושלם, והוא יסומן במפה ובתפריט.</p>');
    bottom.appendChild(markDoneButton());
    main.appendChild(bottom);

    var i = MODULES.indexOf(m), prev = MODULES[i - 1], next = MODULES[i + 1];
    var pager = el('nav', 'pager');
    pager.setAttribute('aria-label', 'מעבר בין פרקים');
    pager.innerHTML =
      (prev ? '<a class="prev" href="' + moduleHref(prev.id) + '"><small>' + icon('prev') + 'הפרק הקודם</small><b>' + esc(prev.short) + '</b></a>'
            : '<a class="prev" href="' + COURSE_BASE + 'index.html"><small>' + icon('prev') + 'חזרה</small><b>מפת הקורס</b></a>') +
      (next ? '<a class="next" href="' + moduleHref(next.id) + '"><small>הפרק הבא' + icon('next') + '</small><b>' + esc(next.short) + '</b></a>'
            : '<a class="next" href="' + COURSE_BASE + 'index.html"><small>סוף הקורס' + icon('next') + '</small><b>חזרה למפת הקורס</b></a>');
    main.appendChild(pager);

    initReadProgress();
    initHighlights(main);
  }

  /* section titles get a highlighter stroke the first time you reach them */
  function initHighlights(main) {
    var heads = $all('.lesson-block > h2', main);
    heads.forEach(function (h) { if (!$('.hl-text', h)) h.innerHTML = '<span class="hl-text">' + h.innerHTML + '</span>'; });
    if (REDUCED || !('IntersectionObserver' in window)) { heads.forEach(function (h) { h.classList.add('lit'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lit'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -25% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  }

  /* clickable cards light up softly under the mouse */
  function initSpotlight() {
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.course-card, .st-card, .pager a');
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  function initReadProgress() {
    var bar = el('div', 'read-progress'); bar.setAttribute('aria-hidden', 'true');
    body.appendChild(bar);
    var ticking = false;
    function paint() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  }

  /* =====================================================================
     COURSE MAP — hero, then a path of stations per unit
     ===================================================================== */
  function buildMap() {
    var main = $('main.content');
    body.classList.add('unit-1');
    var total = MODULES.length;
    var mins = MODULES.reduce(function (s, m) { return s + (m.minutes || 0); }, 0);
    var units = (COURSE.units || []).length;
    var done = readDone(), nxt = nextModule();
    document.title = 'מפת הקורס | ' + COURSE.title;

    var status, cta;
    if (!total) { status = ''; cta = ''; }
    else if (!done.length) {
      status = 'עוד לא התחלת. הכול מסודר לפי סדר ההוראה, פרק אחרי פרק.';
      cta = '<a class="continue-btn" href="' + moduleHref(MODULES[0].id) + '">' + icon('play') + '<span>להתחיל: ' + esc(MODULES[0].short) + '</span></a>';
    } else if (nxt) {
      status = 'הבא בתור: ' + esc(nxt.title) + '.';
      cta = '<a class="continue-btn" href="' + moduleHref(nxt.id) + '">' + icon('play') + '<span>להמשיך: ' + esc(nxt.short) + '</span></a>';
    } else {
      status = 'סיימת את כל הפרקים. זה הזמן לחזור על המילון ועל מבחני התרגול.';
      cta = '<a class="continue-btn" href="' + COURSE_BASE + 'glossary.html">' + icon('cards') + '<span>חזרה עם כרטיסיות</span></a>';
    }

    var h = '';
    h += '<section class="map-hero"><div class="mh-main">';
    h += '<h1>' + esc(COURSE.title) + '</h1>';
    /* the English course name is kept for search only: the site shows Hebrew */
    h += '<ul class="facts">' +
         '<li>' + icon('map') + plural(units, 'יחידה אחת', 'יחידות') + '</li>' +
         '<li>' + icon('book') + plural(total, 'פרק אחד', 'פרקים') + '</li>' +
         (mins ? '<li>' + icon('clock') + hoursLabel(mins) + '</li>' : '') +
         (UPCOMING.length ? '<li>' + icon('clock') + 'עוד ' + plural(UPCOMING.length, 'נושא אחד', 'נושאים') + ' בהמשך הסמסטר</li>' : '') +
         (COURSE.lecturer ? '<li>' + icon('note') + esc(COURSE.lecturer) + '</li>' : '') + '</ul>';
    if (COURSE.intro) h += '<div class="lede">' + COURSE.intro + '</div>';
    h += '</div><aside class="mh-side">' + weekStrip() + '</aside>';
    if (total) {
      h += '<div class="map-progress"><div class="mp-top"><b class="mp-pct" data-prog-pct></b><span><span data-prog-count></span> פרקים הושלמו</span></div>' +
           segments(MODULES, done) +
           '<div class="mp-bottom"><p>' + status + '</p>' + cta + '</div></div>';
    }
    h += '</section>';

    if (COURSE.banner) {
      h += '<section class="banner" aria-label="' + esc(COURSE.banner.title || '') + '">' + icon('clipboard') + '<div>' +
           (COURSE.banner.title ? '<h3>' + esc(COURSE.banner.title) + '</h3>' : '') + (COURSE.banner.html || '') + '</div></section>';
    }

    if (!total) {
      h += '<div class="home-empty"><div class="he-mark">' + icon('map') + '</div><h2>עוד אין פרקים בקורס</h2><p>הוסיפו יחידות ופרקים בקובץ course.js של הקורס.</p></div>';
    } else {
      (COURSE.units || []).forEach(function (u, ui) {
        var um = MODULES.filter(function (m) { return m.unitIndex === ui; });
        var us = UPCOMING.filter(function (m) { return m.unitIndex === ui; });
        if (!um.length && !us.length) return;
        var umins = um.reduce(function (s, m) { return s + (m.minutes || 0); }, 0);
        h += '<section class="path ' + unitClass(ui) + (um.length ? '' : ' path-soon') + '" aria-label="יחידה ' + (ui + 1) + ': ' + esc(u.title) + '">';
        var ud = um.filter(function (m) { return done.indexOf(m.id) !== -1; }).length;
        h += '<header class="path-unit"><span class="pu-num" aria-hidden="true">' + (ui + 1) + '</span><div class="pu-text"><h2>' + esc(u.title) + '</h2><span class="pu-meta">יחידה ' + (ui + 1) + ' · ' +
             (um.length ? plural(um.length, 'פרק אחד', 'פרקים') + (umins ? ' · ' + minutesLabel(umins) : '') : 'בהמשך הסמסטר') +
             (um.length && us.length ? ' · עוד ' + us.length + ' בקרוב' : '') + '</span></div>' +
             (um.length ? '<span class="pu-done">' + ud + '/' + um.length + '</span>' : '<span class="pu-done">בקרוב</span>') + '</header><ol class="stations">';
        um.forEach(function (m) {
          var isD = done.indexOf(m.id) !== -1, isN = nxt && nxt.id === m.id;
          h += '<li class="station' + (isD ? ' done' : '') + (isN ? ' next' : '') + '" data-module="' + esc(m.id) + '">' +
               '<span class="st-node' + (isD ? ' is-done' : '') + '" aria-hidden="true">' + pad2(m.n) + '</span>' +
               '<a class="st-card" href="' + moduleHref(m.id) + '"><span class="st-title">' + esc(m.title) + '</span>' +
               (m.desc ? '<span class="st-desc">' + esc(m.desc) + '</span>' : '') +
               '<span class="st-meta">' + (m.minutes ? '<span>' + icon('clock') + minutesLabel(m.minutes) + '</span>' : '') +
               (isD ? '<span class="st-tag">הושלם</span>' : isN ? '<span class="st-tag">הבא בתור</span>' : '') + '</span></a></li>';
        });
        us.forEach(function (m) {   // lectures not given yet: on the path, not clickable, not counted
          h += '<li class="station soon"><span class="st-node" aria-hidden="true">' + icon('clock') + '</span>' +
               '<div class="st-card is-soon"><span class="st-title">' + esc(m.title) + '</span>' +
               (m.desc ? '<span class="st-desc">' + esc(m.desc) + '</span>' : '') +
               '<span class="st-meta">' + (m.when ? '<span>' + esc(m.when) + '</span>' : '') + '<span class="st-tag">בקרוב</span></span></div></li>';
        });
        h += '</ol></section>';
      });
    }

    h += '<p class="quick-links"><a class="nav-special inline" href="glossary.html">' + icon('cards') + 'מילון וכרטיסיות</a>' +
         '<a class="nav-special inline" href="resources.html">' + icon('folder') + 'חומרי הקורס</a>' +
         '<a class="nav-special inline" href="' + ROOT + 'index.html">' + icon('home') + 'כל הקורסים</a></p>';
    h += '<footer class="page-footer">נבנה מתוך חומרי הקורס בלבד</footer>';
    main.innerHTML = h;
  }

  /* =====================================================================
     GLOSSARY PAGE — a searchable list, and flashcards from the same terms
     ===================================================================== */
  function buildGlossary() {
    var main = $('main.content');
    body.classList.add('unit-1');
    document.title = 'מילון מונחים | ' + COURSE.title;
    var terms = GLOSSARY.slice().sort(function (a, b) { return String(a.term).localeCompare(String(b.term)); });
    var cats = [];
    terms.forEach(function (t) { if (t.category && cats.indexOf(t.category) === -1) cats.push(t.category); });
    function known() { var k = store(KEY + 'known'); return Array.isArray(k) ? k : []; }
    function setKnown(slug, on) {
      var k = known(), i = k.indexOf(slug);
      if (on && i === -1) k.push(slug);
      if (!on && i !== -1) k.splice(i, 1);
      store(KEY + 'known', k);
    }

    var h = '<header class="page-intro"><h1>' + icon('book') + 'מילון מונחים</h1><p>כל המונחים של הקורס במקום אחד. בתוך פרק, מעבר עם העכבר על מונח מסומן מציג את ההגדרה. במצב כרטיסיות אפשר לבחון את עצמכם.</p></header>';
    h += '<div class="glossary-toolbar"><div class="gt-row"><div class="search-wrap">' + icon('search') + '<label class="visually-hidden" for="glossary-search">חיפוש מונח</label>' +
         '<input id="glossary-search" class="glossary-search" type="search" placeholder="חיפוש מונח, בעברית או באנגלית…" autocomplete="off"></div>' +
         '<div class="seg" role="group" aria-label="תצוגה"><button type="button" data-mode="list" aria-pressed="true">' + icon('menu') + 'רשימה</button>' +
         '<button type="button" data-mode="cards" aria-pressed="false">' + icon('cards') + 'כרטיסיות</button></div></div>';
    if (cats.length > 1) {
      h += '<div class="glossary-filters" role="group" aria-label="סינון לפי נושא"><button type="button" class="filter-chip active" data-cat="">הכול</button>' +
           cats.map(function (c) { return '<button type="button" class="filter-chip" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    }
    h += '</div><p class="glossary-count" aria-live="polite"></p><div class="glossary-list">';
    terms.forEach(function (t) {
      var m = t.module && findModule(t.module);
      h += '<article class="term-card" id="' + esc(t.slug) + '" data-slug="' + esc(t.slug) + '" data-category="' + esc(t.category || '') + '">' +
           '<span class="tc-term">' + esc(t.term) + '</span>' + (t.category ? '<span class="tc-cat">' + esc(t.category) + '</span>' : '') +
           '<p class="tc-def">' + esc(t.he) + '</p>' +
           (m ? '<p class="tc-mod"><a href="' + moduleHref(m.id) + '">בפרק: ' + esc(m.short) + ' ↗</a></p>' : '') + '</article>';
    });
    h += '<p class="empty-note"' + (terms.length ? ' hidden' : '') + '>' + (terms.length ? 'לא נמצא מונח מתאים. נסו מילה אחרת.' : 'עוד אין מונחים במילון של הקורס.') + '</p></div>';
    h += '<div class="flash" hidden></div>';
    main.innerHTML = h;

    var input = $('.glossary-search'), cat = '', cards = $all('.term-card'), count = $('.glossary-count'), empty = $('.empty-note');
    var list = $('.glossary-list'), flash = $('.flash');
    var mode = store(KEY + 'gmode') === 'cards' && terms.length ? 'cards' : 'list';

    function visibleTerms() {
      var q = (input.value || '').trim().toLowerCase();
      return terms.filter(function (t) {
        var text = (t.term + ' ' + t.he + ' ' + (t.category || '')).toLowerCase();
        return (!cat || t.category === cat) && (!q || text.indexOf(q) !== -1);
      });
    }
    function paintKnown() {
      var k = known();
      cards.forEach(function (c) {
        var on = k.indexOf(c.getAttribute('data-slug')) !== -1, badge = $('.tc-known', c);
        if (on && !badge) c.appendChild(el('span', 'tc-known', icon('check') + 'ידוע'));
        if (!on && badge) badge.remove();
      });
    }
    function apply() {
      var vis = visibleTerms(), slugs = vis.map(function (t) { return t.slug; });
      cards.forEach(function (c) { c.hidden = slugs.indexOf(c.getAttribute('data-slug')) === -1; });
      var k = known(), nk = vis.filter(function (t) { return k.indexOf(t.slug) !== -1; }).length;
      count.textContent = 'מוצגים ' + vis.length + ' מתוך ' + cards.length + ' מונחים' + (nk ? ' · ' + nk + ' מהם סימנתם כידועים' : '');
      if (cards.length) empty.hidden = vis.length !== 0;
      if (mode === 'cards') startDeck(vis);
    }

    /* flashcards */
    var deck = [], at = 0, yes = 0, misses = [];
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function startDeck(src, mixed) {
      deck = mixed ? shuffle(src) : src.slice(); at = 0; yes = 0; misses = [];
      renderCard();
    }
    function renderCard() {
      if (!deck.length) { flash.innerHTML = '<div class="fc-done"><h2>אין כרטיסים</h2><p>אין מונחים שמתאימים לחיפוש או לסינון.</p></div>'; return; }
      if (at >= deck.length) return renderDone();
      var t = deck[at], m = t.module && findModule(t.module);
      var k = known().filter(function (s) { return deck.some(function (d) { return d.slug === s; }); }).length;
      flash.innerHTML =
        '<div class="fc-top"><span>כרטיס ' + (at + 1) + ' מתוך ' + deck.length + '</span><div class="track" title="מונחים שסימנתם כידועים"><div class="fill"></div></div><span>' + k + ' ידועים</span></div>' +
        '<div class="fc-stage"><div class="fc-card" role="button" tabindex="0" aria-label="הפיכת הכרטיס">' +
          '<div class="fc-face fc-front">' + (t.category ? '<span class="fc-cat">' + esc(t.category) + '</span>' : '') +
            '<span class="fc-term">' + esc(t.term) + '</span><span class="fc-hint">' + icon('flip') + 'מה זה אומר? לחיצה או רווח כדי להפוך</span></div>' +
          '<div class="fc-face fc-back"><span class="fc-term" style="font-size:1rem">' + esc(t.term) + '</span><p class="fc-def">' + esc(t.he) + '</p>' +
            (m ? '<span class="fc-hint">' + icon('book') + 'בפרק: ' + esc(m.short) + '</span>' : '') + '</div>' +
        '</div></div>' +
        '<div class="fc-actions"><button type="button" class="fc-no">' + icon('x') + 'עוד לא</button><button type="button" class="fc-yes">' + icon('check') + 'ידעתי</button></div>' +
        '<div class="fc-foot"><span class="keys"><span><kbd>רווח</kbd> הפיכה</span><span><kbd>1</kbd> עוד לא</span><span><kbd>2</kbd> ידעתי</span></span>' +
        '<button type="button" class="btn ghost fc-shuffle">' + icon('shuffle') + 'ערבוב</button></div>';
      requestAnimationFrame(function () { var f = $('.fc-top .fill', flash); if (f) f.style.transform = 'scaleX(' + (deck.length ? k / deck.length : 0) + ')'; });
      var card = $('.fc-card', flash);
      card.addEventListener('click', flip);
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); flip(); } });
      $('.fc-no', flash).addEventListener('click', function () { answer(false); });
      $('.fc-yes', flash).addEventListener('click', function () { answer(true); });
      $('.fc-shuffle', flash).addEventListener('click', function () { startDeck(visibleTerms(), true); });
    }
    function flip() { var c = $('.fc-card', flash); if (c) c.classList.toggle('flipped'); }
    function answer(ok) {
      var t = deck[at];
      setKnown(t.slug, ok);
      if (ok) yes++; else misses.push(t);
      at++;
      renderCard();
      paintKnown();
    }
    function renderDone() {
      var all = yes === deck.length;
      flash.innerHTML = '<div class="fc-done">' + icon(all ? 'trophy' : 'cards', '') +
        '<h2>' + (all ? 'ידעת את כולם' : 'סיימת את החפיסה') + '</h2>' +
        '<p>ידעת ' + yes + ' מתוך ' + deck.length + ' מונחים.' + (misses.length ? ' כדאי לעבור שוב על ' + plural(misses.length, 'המונח שלא ידעת', 'המונחים שלא ידעת') + '.' : '') + '</p>' +
        '<div class="row">' + (misses.length ? '<button type="button" class="btn fc-again-miss">' + icon('flip') + 'שוב רק את מה שלא ידעתי</button>' : '') +
        '<button type="button" class="btn ghost fc-again">' + icon('shuffle') + 'חפיסה מעורבבת</button></div></div>';
      var am = $('.fc-again-miss', flash); if (am) am.addEventListener('click', function () { startDeck(misses, true); });
      $('.fc-again', flash).addEventListener('click', function () { startDeck(visibleTerms(), true); });
      if (all && deck.length > 2) toast('ידעת את כל ' + deck.length + ' המונחים', 'trophy');
    }
    document.addEventListener('keydown', function (e) {
      if (mode !== 'cards' || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!$('.fc-card', flash)) return;
      if (e.key === ' ') { if (e.target.closest && e.target.closest('button, a')) return; e.preventDefault(); flip(); }
      else if (e.key === '1') answer(false);
      else if (e.key === '2') answer(true);
    });

    function setMode(next) {
      mode = next; store(KEY + 'gmode', mode);
      $all('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false'); });
      list.hidden = mode === 'cards'; flash.hidden = mode !== 'cards';
      apply();
    }
    $all('.seg button').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
    input.addEventListener('input', apply);
    $all('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $all('.filter-chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        cat = chip.getAttribute('data-cat');
        apply();
      });
    });
    paintKnown();
    setMode(location.hash ? 'list' : mode);
    if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
  }

  /* =====================================================================
     COURSE MATERIALS PAGE
     ===================================================================== */
  function buildResources() {
    var main = $('main.content');
    body.classList.add('unit-1');
    document.title = 'חומרי הקורס | ' + COURSE.title;
    var groups = COURSE.resources || [];
    var h = '<header class="page-intro"><h1>' + icon('folder') + 'חומרי הקורס</h1><p>כל הקבצים שהאתר מבוסס עליהם: מצגות, תרגולים, פתרונות ומבחנים. פתיחה בלשונית חדשה או הורדה.</p></header>';
    if (!groups.length) h += '<div class="home-empty"><div class="he-mark">' + icon('folder') + '</div><h2>עוד אין חומרים</h2><p>שימו את הקבצים בתיקיית sources של הקורס ורשמו אותם ב-course.js.</p></div>';
    groups.forEach(function (g) {
      var items = g.items || [];
      h += '<section class="lesson-block"><h2>' + esc(g.group) + '</h2><div class="res-count">' + (items.length === 1 ? 'קובץ אחד' : items.length + ' קבצים') + '</div><div class="res-grid">';
      items.forEach(function (it) {
        var href = COURSE_BASE + 'sources/' + encodeURIComponent(it.file).replace(/%2F/g, '/');
        h += '<div class="res-card"><div class="res-title">' + icon('file') + '<span>' + esc(it.title || it.file) + '</span></div>' +
             '<div class="res-meta"><code dir="ltr">' + esc(it.file) + '</code>' + (it.pages ? "<span>" + it.pages + " עמ'</span>" : '') + (it.note ? '<span>' + esc(it.note) + '</span>' : '') + '</div>' +
             '<div class="res-actions"><a href="' + href + '" target="_blank" rel="noopener">' + icon('external') + 'פתיחה</a><a href="' + href + '" download>' + icon('download') + 'הורדה</a></div></div>';
      });
      h += '</div></section>';
    });
    main.innerHTML = h;
  }

  /* =====================================================================
     LESSON COMPONENTS
     ===================================================================== */
  /* label row on each callout, icon on each source line */
  function initCallouts() {
    var kinds = { 'callout-key': ['bulb', 'רעיון מרכזי'], 'callout-warn': ['alert', 'שימו לב'], 'callout-note': ['note', 'הערה'], 'callout-exam': ['target', 'חשוב למבחן'] };
    $all('.callout').forEach(function (c) {
      if ($('.callout-label', c)) return;
      for (var k in kinds) if (c.classList.contains(k)) {
        c.insertBefore(el('p', 'callout-label', icon(kinds[k][0]) + kinds[k][1]), c.firstChild);
        break;
      }
    });
    $all('.source-tag').forEach(function (s) { wrapInner(s); if (!$('.ic', s)) s.insertAdjacentHTML('afterbegin', icon('file')); });
  }

  function initReveals() {
    $all('.reveal').forEach(function (box) {
      var btn = $('.reveal-btn', box), bodyEl = $('.reveal-body', box);
      if (!btn || !bodyEl) return;
      var showText = btn.textContent.trim() || 'הצגת הפתרון';
      var hideText = btn.getAttribute('data-hide') || 'הסתרת הפתרון';
      btn.setAttribute('aria-expanded', bodyEl.hasAttribute('hidden') ? 'false' : 'true');
      btn.addEventListener('click', function () {
        var open = bodyEl.hasAttribute('hidden');
        if (open) bodyEl.removeAttribute('hidden'); else bodyEl.setAttribute('hidden', '');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.textContent = open ? hideText : showText;
      });
    });
  }

  function initQuizzes() {
    var quizzes = $all('.quiz'), right = 0, answeredN = 0;
    function tally() {
      var txt = answeredN
        ? 'תרגול: <b>' + right + '</b> נכונות מתוך <b>' + answeredN + '</b> שעניתם' + (answeredN < quizzes.length ? ' (נשארו ' + (quizzes.length - answeredN) + ')' : '')
        : '';
      $all('.quiz-tally').forEach(function (n) { n.innerHTML = txt; });
      var bt = $('.mdb-text');
      if (bt && answeredN === quizzes.length && quizzes.length) bt.textContent = 'ענית נכון על ' + right + ' מתוך ' + quizzes.length + ' שאלות בפרק. ' + (right === quizzes.length ? 'מצוין. ' : 'כדאי לקרוא שוב את ההסברים בשאלות שפספסתם. ') + 'סמנו את הפרק כהושלם:';
    }
    quizzes.forEach(function (quiz, qi) {
      var opts = $all('.quiz-opts button', quiz);
      var q = $('.quiz-q', quiz);
      if (q) wrapInner(q);
      opts.forEach(wrapInner);
      if (q && quizzes.length > 1 && !$('.q-badge', q)) q.insertAdjacentHTML('afterbegin', '<span class="q-badge">' + (qi + 1) + '/' + quizzes.length + '</span>');
      var fb = $('.quiz-feedback', quiz);
      if (!fb) { fb = el('p', 'quiz-feedback'); fb.hidden = true; quiz.appendChild(fb); }
      fb.setAttribute('aria-live', 'polite');
      opts.forEach(function (btn) {
        btn.type = 'button';
        btn.addEventListener('click', function () {
          if (quiz.classList.contains('answered')) return;
          quiz.classList.add('answered');
          var ok = btn.getAttribute('data-correct') === 'true';
          answeredN++; if (ok) right++;
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.getAttribute('data-correct') === 'true' && o !== btn) o.classList.add('reveal-correct');
          });
          btn.classList.add(ok ? 'correct' : 'incorrect');
          var why = btn.getAttribute('data-feedback');
          fb.innerHTML = (ok ? '<strong>נכון!</strong> ' : '<strong>לא מדויק.</strong> ') + (why ? esc(why) : (ok ? 'כל הכבוד.' : 'התשובה הנכונה מסומנת בירוק.'));
          fb.className = 'quiz-feedback ' + (ok ? 'ok-box' : 'bad-box');
          fb.hidden = false;
          tally();
        });
      });
    });
    tally();
  }

  /* practice exam: <div class="exam"> holding <ol class="exam-q-list"> of <li class="exam-q"> */
  function initExams() {
    $all('.exam').forEach(function (exam) {
      var qs = $all('.exam-q', exam);
      if (!qs.length) return;
      var key = KEY ? KEY + 'exam:' + (body.getAttribute('data-module') || 'exam') : null;
      var submitted = false;
      qs.forEach(function (q, i) { if (!q.id) q.id = 'q-' + (i + 1); });

      function bar(where) {
        var b = el('div', 'exam-toolbar' + (where ? ' ' + where : ''));
        b.innerHTML = (where ? '' : '<div class="exam-pips" aria-label="מעבר לשאלה">' + qs.map(function (q, i) { return '<button type="button" data-q="' + q.id + '" title="שאלה ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>') +
                      '<span class="exam-count"></span><button type="button" class="btn exam-submit">' + icon('check') + 'הגשת המבחן</button>' +
                      '<button type="button" class="btn ghost exam-retake" hidden>' + icon('flip') + 'מבחן מחדש</button>';
        return b;
      }
      var top = bar(''), bottom = bar('bottom');
      var result = el('div', 'exam-result'); result.hidden = true; result.setAttribute('aria-live', 'polite');
      exam.insertBefore(result, exam.firstChild);
      exam.insertBefore(top, exam.firstChild);
      exam.appendChild(bottom);
      var best = key && store(key);
      $all('.exam-pips button', top).forEach(function (p) {
        p.addEventListener('click', function () { var t = document.getElementById(p.getAttribute('data-q')); if (t) t.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); });
      });

      function answered() { return qs.filter(function (q) { return !!$('.exam-opts button.selected', q); }).length; }
      function paintCount() {
        var t = 'ענית על ' + answered() + '/' + qs.length + (best != null ? ' · השיא שלך: ' + best + '%' : '');
        $all('.exam-count', exam).forEach(function (c) { c.textContent = t; });
        if (!submitted) qs.forEach(function (q, i) { var p = $all('.exam-pips button', top)[i]; p.className = $('.exam-opts button.selected', q) ? 'on' : ''; });
      }
      qs.forEach(function (q) {
        var opts = $all('.exam-opts button', q);
        opts.forEach(function (btn) {
          btn.type = 'button';
          btn.addEventListener('click', function () {
            if (submitted) return;
            opts.forEach(function (o) { o.classList.remove('selected'); });
            btn.classList.add('selected');
            paintCount();
          });
        });
      });
      function grade() {
        var missing = qs.length - answered();
        if (missing && !window.confirm('נשארו ' + missing + ' שאלות בלי תשובה. להגיש בכל זאת?')) return;
        submitted = true;
        var right = 0, pips = $all('.exam-pips button', top);
        qs.forEach(function (q, i) {
          var opts = $all('.exam-opts button', q), pick = $('.exam-opts button.selected', q);
          var ok = !!pick && pick.getAttribute('data-correct') === 'true';
          if (ok) right++;
          pips[i].className = ok ? 'right' : 'wrong';
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.getAttribute('data-correct') === 'true') o.classList.add(o === pick ? 'correct' : 'reveal-correct');
          });
          if (pick && !ok) pick.classList.add('incorrect');
          var fb = $('.exam-q-feedback', q) || q.appendChild(el('p', 'exam-q-feedback'));
          var why = pick ? pick.getAttribute('data-feedback') : null;
          var correctBtn = opts.filter(function (o) { return o.getAttribute('data-correct') === 'true'; })[0];
          if (!why && correctBtn) why = correctBtn.getAttribute('data-feedback');
          fb.className = 'exam-q-feedback ' + (ok ? 'ok-box' : 'bad-box');
          fb.innerHTML = (ok ? '<strong>נכון.</strong> ' : (pick ? '<strong>לא נכון.</strong> ' : '<strong>לא נענתה.</strong> ')) + esc(why || '');
          fb.hidden = false;
        });
        var pct = Math.round(right / qs.length * 100);
        var record = key && (best == null || pct > best);
        if (record) { best = pct; store(key, pct); }
        result.className = 'exam-result ' + (pct >= 60 ? 'ok-box' : 'bad-box');
        result.innerHTML = ring(64) + '<div>הציון שלך: <strong>' + pct + '</strong> (' + right + ' מתוך ' + qs.length + ' נכונות). ' +
          (pct >= 60 ? 'עברת. עברו על ההסברים גם בשאלות שצדקתם בהן.' : 'עוד לא. קראו את ההסברים מתחת לכל שאלה ונסו שוב.') + '</div>';
        result.hidden = false;
        setRing(result, pct / 100, pct + '%');
        $all('.exam-submit', exam).forEach(function (b) { b.hidden = true; });
        $all('.exam-retake', exam).forEach(function (b) { b.hidden = false; });
        paintCount();
        if (record && pct >= 60) toast('שיא חדש במבחן הזה: ' + pct + '%', 'trophy');
        result.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      }
      function reset() {
        submitted = false;
        qs.forEach(function (q) {
          $all('.exam-opts button', q).forEach(function (o) { o.disabled = false; o.classList.remove('selected', 'correct', 'incorrect', 'reveal-correct'); });
          var fb = $('.exam-q-feedback', q); if (fb) fb.hidden = true;
        });
        result.hidden = true;
        $all('.exam-submit', exam).forEach(function (b) { b.hidden = false; });
        $all('.exam-retake', exam).forEach(function (b) { b.hidden = true; });
        paintCount();
        top.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      }
      $all('.exam-submit', exam).forEach(function (b) { b.addEventListener('click', grade); });
      $all('.exam-retake', exam).forEach(function (b) { b.addEventListener('click', reset); });
      paintCount();
    });
  }

  /* wide tables scroll sideways on a phone instead of stretching the page */
  function initTables() {
    $all('main table').forEach(function (t) {
      if (t.parentNode.classList.contains('table-wrap')) return;
      var w = el('div', 'table-wrap');
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
    });
  }

  /* glossary words: <span class="term" data-term="slug">…</span> */
  function initTerms() {
    var terms = $all('.term[data-term]');
    if (!terms.length || !GLOSSARY.length) return;
    var bySlug = {};
    GLOSSARY.forEach(function (g) { if (g && g.slug) bySlug[String(g.slug).toLowerCase()] = g; });
    var tip = el('div', 'term-tip'); tip.setAttribute('role', 'tooltip'); tip.id = 'term-tip';
    body.appendChild(tip);
    var hideTimer = null;
    function show(node, g) {
      clearTimeout(hideTimer);
      tip.innerHTML = '<span class="tip-term">' + esc(g.term) + '</span>' + (g.category ? '<span class="tip-cat">' + esc(g.category) + '</span>' : '') +
        '<div>' + esc(g.he) + '</div><a href="' + COURSE_BASE + 'glossary.html#' + encodeURIComponent(g.slug) + '">במילון ↗</a>';
      tip.style.left = '-9999px';
      tip.classList.add('show');
      var r = node.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var top = window.scrollY + r.top - th - 8;
      if (r.top - th - 8 < 4) top = window.scrollY + r.bottom + 8;
      var left = window.scrollX + r.left + r.width / 2 - tw / 2;
      left = Math.max(window.scrollX + 8, Math.min(left, window.scrollX + document.documentElement.clientWidth - tw - 8));
      tip.style.top = top + 'px'; tip.style.left = left + 'px';
    }
    function hide() { tip.classList.remove('show'); }
    function later() { hideTimer = setTimeout(hide, 140); }
    tip.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    tip.addEventListener('mouseleave', later);
    window.addEventListener('scroll', hide, { passive: true });
    terms.forEach(function (node) {
      var g = bySlug[String(node.getAttribute('data-term')).toLowerCase()];
      if (!g) return;
      node.tabIndex = 0;
      node.setAttribute('aria-describedby', 'term-tip');
      node.addEventListener('mouseenter', function () { show(node, g); });
      node.addEventListener('mouseleave', later);
      node.addEventListener('focus', function () { show(node, g); });
      node.addEventListener('blur', later);
      node.addEventListener('click', function () { show(node, g); });
    });
  }

  /* YouTube: <figure class="video-embed" data-youtube="ID"> — poster first, video on click */
  function initVideos() {
    var isFile = location.protocol === 'file:';
    $all('.video-embed[data-youtube]').forEach(function (fig) {
      var id = fig.getAttribute('data-youtube');
      if (!/^[A-Za-z0-9_-]{6,}$/.test(id)) return;
      var frame = $('.video-frame', fig);
      if (!frame) { frame = el('div', 'video-frame'); fig.insertBefore(frame, fig.firstChild); }
      var title = fig.getAttribute('data-title') || 'סרטון';
      var btn = el('button', 'video-facade', '<span class="video-play" aria-hidden="true"></span>');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'ניגון: ' + title);
      btn.style.backgroundImage = "url('https://i.ytimg.com/vi/" + id + "/hqdefault.jpg')";
      frame.appendChild(btn);
      var watch = 'https://www.youtube.com/watch?v=' + id;
      var ext = el('a', 'video-ext', icon('external') + 'פתיחה ב-YouTube');
      ext.href = watch; ext.target = '_blank'; ext.rel = 'noopener';
      fig.appendChild(ext);
      btn.addEventListener('click', function () {
        if (isFile) { window.open(watch, '_blank', 'noopener'); return; }
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
        f.title = title;
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        f.allowFullscreen = true;
        frame.replaceChild(f, btn);
      });
    });
  }

  /* in-page contents on wide screens: lists the lesson's <h2> headings */
  function initTracker() {
    var heads = $all('main.content .lesson-block > h2');
    if (heads.length < 3) return;
    var nav = el('nav', 'section-tracker');
    nav.setAttribute('aria-label', 'בפרק הזה');
    var ul = el('ul');
    heads.forEach(function (h, i) {
      if (!h.id) h.id = 'sec-' + (i + 1);
      var li = el('li'), a = el('a');
      a.href = '#' + h.id; a.textContent = h.textContent.trim(); a.setAttribute('data-target', h.id);
      li.appendChild(a); ul.appendChild(li);
    });
    nav.appendChild(el('p', 'st-title', 'בפרק הזה'));
    nav.appendChild(ul);
    body.appendChild(nav);
    body.classList.add('has-tracker');
    var links = $all('a', nav), ticking = false;
    function spy() {
      ticking = false;
      var cur = heads[0].id;
      for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top <= 140) cur = heads[i].id; else break; }
      links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-target') === cur); });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }

  /* =====================================================================
     SEARCH — Ctrl+K or "/" anywhere: chapters, terms and pages of this
     course; on the home page, the courses. No open animation on purpose.
     ===================================================================== */
  function norm(s) { return String(s || '').toLowerCase().replace(/[֑-ׇ]/g, '').replace(/["'״׳]/g, ''); }
  function mark(text, q) {
    var raw = String(text || ''), n = norm(raw), i = q ? n.indexOf(q) : -1;
    // the niqqud-free index only matches the raw text when the text has no niqqud, which is the normal case
    if (i === -1 || n.length !== raw.length) return esc(raw);
    return esc(raw.slice(0, i)) + '<mark>' + esc(raw.slice(i, i + q.length)) + '</mark>' + esc(raw.slice(i + q.length));
  }
  function searchItems() {
    var items = [];
    if (COURSE) {
      items.push({ g: 'עמודים', ic: 'map', title: 'מפת הקורס', sub: COURSE.title, href: COURSE_BASE + 'index.html' });
      items.push({ g: 'עמודים', ic: 'cards', title: 'מילון וכרטיסיות', sub: GLOSSARY.length + ' מונחים', href: COURSE_BASE + 'glossary.html' });
      items.push({ g: 'עמודים', ic: 'folder', title: 'חומרי הקורס', sub: 'מצגות, תרגולים ומבחנים', href: COURSE_BASE + 'resources.html' });
      items.push({ g: 'עמודים', ic: 'home', title: 'כל הקורסים', sub: 'דף הבית', href: ROOT + 'index.html' });
      var done = readDone();
      MODULES.forEach(function (m) {
        items.push({ g: 'פרקים', ic: done.indexOf(m.id) !== -1 ? 'check' : 'book', title: m.title, sub: 'יחידה ' + (m.unitIndex + 1) + ' · ' + (m.desc || m.unit.title), href: moduleHref(m.id), extra: m.short });
      });
      GLOSSARY.forEach(function (t) {
        items.push({ g: 'מונחים', ic: 'note', title: t.term, ltr: true, sub: t.he, href: COURSE_BASE + 'glossary.html#' + encodeURIComponent(t.slug) });
      });
    } else {
      (window.STUDY_HUB && window.STUDY_HUB.semesters || []).forEach(function (s) {
        (s.courses || []).forEach(function (c) {
          if (c.soon) return;
          items.push({ g: 'קורסים', ic: 'book', title: c.title, sub: (c.titleEn ? c.titleEn + ' · ' : '') + s.title, href: ROOT + 'courses/' + c.slug + '/index.html' });
        });
      });
    }
    return items;
  }
  function initSearch() {
    var items = null, shown = [], sel = 0, opener = null;
    var box = el('div', 'cmdk');
    box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'חיפוש');
    box.innerHTML = '<div class="cmdk-panel"><div class="cmdk-input-row">' + icon('search') +
      '<input type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" placeholder="' + (COURSE ? 'חיפוש פרק, מונח או עמוד…' : 'חיפוש קורס…') + '" autocomplete="off" spellcheck="false">' +
      '<kbd>Esc</kbd></div><ul class="cmdk-list" id="cmdk-list" role="listbox"></ul>' +
      '<div class="cmdk-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> מעבר</span><span><kbd>Enter</kbd> פתיחה</span><span><kbd>Ctrl K</kbd> פתיחה מכל עמוד</span></div></div>';
    body.appendChild(box);
    var input = $('input', box), listEl = $('.cmdk-list', box);

    function render() {
      var q = norm(input.value.trim());
      if (!q) shown = items.filter(function (it) { return it.g !== 'מונחים'; }).slice(0, 14);
      else {
        shown = items.map(function (it) {
          var t = norm(it.title), x = norm(it.extra), s = norm(it.sub);
          var score = t.indexOf(q) === 0 ? 3 : t.indexOf(q) !== -1 || x.indexOf(q) !== -1 ? 2 : s.indexOf(q) !== -1 ? 1 : 0;
          return { it: it, score: score };
        }).filter(function (r) { return r.score; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 30).map(function (r) { return r.it; });
      }
      sel = 0;
      if (!shown.length) { listEl.innerHTML = '<li class="cmdk-empty">לא נמצא דבר בשם הזה. נסו מילה אחרת, בעברית או באנגלית.</li>'; return; }
      var h = '', g = null;
      shown.forEach(function (it, i) {
        if (it.g !== g) { g = it.g; h += '<li class="cmdk-group" role="presentation">' + esc(g) + '</li>'; }
        h += '<li class="cmdk-item" role="option" id="cmdk-' + i + '" data-i="' + i + '" aria-selected="' + (i === 0) + '">' + icon(it.ic) +
             '<span class="ci-text"><span class="ci-title"' + (it.ltr ? ' dir="ltr" style="text-align:right"' : '') + '>' + mark(it.title, q) + '</span>' +
             (it.sub ? '<span class="ci-sub">' + mark(it.sub, q) + '</span>' : '') + '</span></li>';
      });
      listEl.innerHTML = h;
      input.setAttribute('aria-activedescendant', 'cmdk-0');
    }
    function move(d) {
      if (!shown.length) return;
      sel = (sel + d + shown.length) % shown.length;
      $all('.cmdk-item', listEl).forEach(function (n) { n.setAttribute('aria-selected', String(+n.getAttribute('data-i') === sel)); });
      var cur = $('#cmdk-' + sel, listEl);
      if (cur) { cur.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', cur.id); }
    }
    function go(i) { var it = shown[i]; if (it) { close(); location.href = it.href; } }
    function open() {
      if (!box.hidden) return;
      items = searchItems();
      opener = document.activeElement;
      box.hidden = false; input.value = ''; render(); input.focus();
      body.style.overflow = 'hidden';
    }
    function close() {
      if (box.hidden) return;
      box.hidden = true; body.style.overflow = '';
      if (opener && opener.focus) opener.focus();
    }
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') e.preventDefault();
    });
    listEl.addEventListener('click', function (e) { var n = e.target.closest('.cmdk-item'); if (n) go(+n.getAttribute('data-i')); });
    listEl.addEventListener('mousemove', function (e) {
      var n = e.target.closest('.cmdk-item'); if (!n) return;
      var i = +n.getAttribute('data-i'); if (i !== sel) { sel = i; move(0); }
    });
    box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); if (box.hidden) open(); else close(); }
      else if (e.key === '/' && !typing(e) && box.hidden) { e.preventDefault(); open(); }
    });
    $all('[data-open-search]').forEach(function (b) { b.addEventListener('click', open); });
  }

  /* =====================================================================
     HOME — course picker
     ===================================================================== */
  function buildHome() {
    var hub = window.STUDY_HUB || {};
    var main = $('main.semesters');
    var sems = (hub.semesters || []).filter(function (s) { return (s.courses || []).length; });
    var hr = new Date().getHours();
    var hello = hr >= 5 && hr < 12 ? 'בוקר טוב' : hr >= 12 && hr < 17 ? 'צהריים טובים' : hr >= 17 && hr < 22 ? 'ערב טוב' : 'לילה טוב';
    if (hub.school) $('.home-hero .school').textContent = hub.school;
    var greet = $('.home-hero .hh-greet'); if (greet) greet.textContent = hello;   // for any visitor, no name
    var wk = $('.home-week'); if (wk) wk.innerHTML = weekStrip();
    var lastAny = store('studyhub:last');

    if (!sems.length) {
      main.innerHTML = '<div class="home-empty"><div class="he-mark">' + icon('book') + '</div><h2>הקורס הראשון יופיע כאן</h2>' +
        '<p>כל קורס מקבל אתר לימוד משלו, בנוי מחומרי הקורס עצמם.</p><ul>' +
        ['מפת לימוד', 'פרקים עם שאלות', 'מילון וכרטיסיות', 'מבחני תרגול', 'חיפוש בכל הקורס'].map(function (x) { return '<li class="chip">' + x + '</li>'; }).join('') + '</ul></div>';
      return;
    }
    var colors = ['dusty-blue', 'sage', 'clay', 'mustard', 'plum', 'teal', 'rose', 'slate'];
    var k = 0, h = '';
    sems.forEach(function (s) {
      h += '<section><div class="sem-title"><h2>' + esc(s.title) + '</h2></div><div class="course-grid">';
      s.courses.forEach(function (c) {
        var color = c.color || colors[k++ % colors.length];
        c.color = color;
        var href = ROOT + 'courses/' + c.slug + '/index.html';
        // this course's own progress: the total comes from the course page once opened, else from courses.js
        var done = store('studyhub:' + c.slug + ':done'), total = store('studyhub:' + c.slug + ':total') || c.chapters || 0;
        var count = Array.isArray(done) ? Math.min(done.length, total || done.length) : 0;
        var pct = total ? Math.round(count / total * 100) : 0;
        var last = store('studyhub:' + c.slug + ':last') || (lastAny && lastAny.course === c.slug ? lastAny : null);
        var chips = (c.chips || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('');
        var live = !c.soon;
        h += '<article class="course-card' + (c.soon ? ' soon' : '') + '" style="--accent:var(--' + esc(color) + ')">' +
             '<div class="cc-cover"><span class="cc-mark" aria-hidden="true">' + esc(c.mark || String(c.title || '?').charAt(0)) + '</span>' +
             (live && total ? '<span class="cc-pct" aria-hidden="true">' + pct + '%</span>' : '') + '</div>' +
             '<div class="cc-body"><h3>' + (live ? '<a class="cc-link" href="' + href + '">' + esc(c.title) + '</a>' : esc(c.title)) + '</h3>' +
             (c.desc ? '<p>' + esc(c.desc) + '</p>' : '') +
             (live && total ? '<div class="cc-progress"><div class="cp-row"><span><b>' + count + '</b> מתוך ' + total + ' פרקים הושלמו</span><span>' + pct + '%</span></div>' + countSegments(total, count) + '</div>' : '') +
             (chips ? '<div class="chips">' + chips + '</div>' : '') +
             '<div class="cc-foot">' + (live && last && last.path
               ? '<a class="cc-continue" href="' + ROOT + esc(last.path) + '"><span class="rc-play">' + icon('play') + '</span><span><small>להמשיך מאיפה שעצרת</small><b>' + esc(last.title) + '</b></span></a>'
               : '<div class="enter">' + (c.soon ? 'בקרוב' : 'כניסה לקורס' + icon('next')) + '</div>') +
             '</div></div></article>';
      });
      h += '</div></section>';
    });
    main.innerHTML = h;
  }

  /* =====================================================================
     THEME + HOME BUTTON (every page)
     ===================================================================== */
  function initTheme() {
    var btn = el('button', 'float-btn theme-toggle');
    btn.type = 'button';
    function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
    function paint() {
      btn.innerHTML = icon(isDark() ? 'sun' : 'moon');
      var label = isDark() ? 'מעבר למצב בהיר' : 'מעבר למצב כהה';
      btn.setAttribute('aria-label', label); btn.title = label;
    }
    btn.addEventListener('click', function () {
      if (isDark()) document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', 'dark');
      store('hub-theme', isDark() ? 'dark' : 'light');
      paint();
    });
    paint();
    body.appendChild(btn);
  }
  function initHomeButton() {
    var a = el('a', 'float-btn hub-home', icon('home'));
    a.href = ROOT + 'index.html';
    a.title = 'כל הקורסים';
    a.setAttribute('aria-label', 'כל הקורסים');
    body.appendChild(a);
  }

  /* =====================================================================
     BOOT
     ===================================================================== */
  function boot() {
    initSpotlight();
    if (!document.querySelector('link[rel="icon"]')) {   // one tab icon for every page, without editing each page
      var fav = document.createElement('link'); fav.rel = 'icon'; fav.type = 'image/svg+xml'; fav.href = ROOT + 'assets/icon.svg';
      document.head.appendChild(fav);
    }
    if (PAGE === 'home') { buildHome(); initTheme(); return; }   // no search on the home page (owner's call, 2026-12-02)
    if (!COURSE) {
      var m = $('main') || body;
      m.insertBefore(el('div', 'callout callout-warn', '<p>לא נמצא הקובץ course.js של הקורס, ולכן העמוד לא נבנה.</p>'), m.firstChild);
      return;
    }
    body.classList.add('course');
    buildSidebar(PAGE === 'lesson' ? body.getAttribute('data-module') : null);
    if (PAGE === 'lesson') buildLesson();
    if (PAGE === 'map') buildMap();
    if (PAGE === 'glossary') buildGlossary();
    if (PAGE === 'resources') buildResources();
    initTables();
    initCallouts();
    initReveals();
    initQuizzes();
    initExams();
    initTerms();
    initVideos();
    if (PAGE === 'lesson') initTracker();
    paintProgress();
    initTheme();
    initHomeButton();
    initSearch();
    window.addEventListener('storage', function (e) { if (e.key === PROGRESS_KEY) paintProgress(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
