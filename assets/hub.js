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
   ===================================================================== */
(function () {
  'use strict';

  var HERE = document.currentScript && document.currentScript.src;
  var ROOT = HERE ? HERE.replace(/assets\/hub\.js(\?.*)?$/, '') : '';
  var body = document.body;
  var PAGE = body.getAttribute('data-page') || '';
  var COURSE = window.COURSE || null;
  var GLOSSARY = Array.isArray(window.COURSE_GLOSSARY) ? window.COURSE_GLOSSARY : [];

  /* ---------- small helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  /* ---------- course model ---------- */
  var MODULES = [];       // flat list in order: { id, title, short, desc, minutes, sources, unitIndex, unit, n }
  var COURSE_BASE = '';   // absolute URL of the course folder
  if (COURSE) {
    var cs = $('script[src$="course.js"]');
    COURSE_BASE = cs ? cs.src.replace(/course\.js(\?.*)?$/, '') : '';
    (COURSE.units || []).forEach(function (u, ui) {
      (u.modules || []).forEach(function (m) {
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

  var PROGRESS_KEY = COURSE ? 'studyhub:' + COURSE.id + ':done' : null;
  function readDone() { var a = PROGRESS_KEY && store(PROGRESS_KEY); return Array.isArray(a) ? a : []; }
  function isDone(id) { return readDone().indexOf(id) !== -1; }
  function setDone(id, on) {
    var a = readDone(), i = a.indexOf(id);
    if (on && i === -1) a.push(id);
    if (!on && i !== -1) a.splice(i, 1);
    // keep only ids that still exist, so the count never exceeds the total
    a = a.filter(function (x) { return !!findModule(x); });
    store(PROGRESS_KEY, a);
  }
  function doneCount() { return readDone().filter(function (x) { return !!findModule(x); }).length; }
  if (COURSE) store('studyhub:' + COURSE.id + ':total', MODULES.length);   // lets the home page show progress

  /* =====================================================================
     SIDEBAR (every course page)
     ===================================================================== */
  function buildSidebar(current) {
    var html = '';
    html += '<div class="sidebar-head"><a class="brand" href="' + COURSE_BASE + 'index.html">' + esc(COURSE.title) + '</a>' +
            '<span class="subtitle">' + esc(COURSE.subtitle || '') + '</span></div>';
    html += '<div class="sidebar-progress"><div class="lbl"><span>התקדמות</span><span data-prog-count></span></div>' +
            '<div class="track"><div class="fill"></div></div></div>';
    html += '<a class="nav-special' + (PAGE === 'map' ? ' active' : '') + '" href="' + COURSE_BASE + 'index.html">🗺️ מפת הקורס</a>';
    html += '<div class="nav-divider"></div>';
    (COURSE.units || []).forEach(function (u, ui) {
      html += '<nav class="nav-group ' + unitClass(ui) + '" aria-label="' + esc(u.title) + '"><p class="nav-heading">' + esc(u.title) + '</p>';
      (u.modules || []).forEach(function (m) {
        html += '<a class="nav-link' + (m.id === current ? ' active' : '') + '" data-module="' + esc(m.id) + '" href="' + moduleHref(m.id) + '"' +
                (m.id === current ? ' aria-current="page"' : '') + '><span class="check"></span> ' + esc(m.short || m.title) + '</a>';
      });
      html += '</nav>';
    });
    html += '<div class="nav-divider"></div>';
    html += '<a class="nav-special' + (PAGE === 'glossary' ? ' active' : '') + '" href="' + COURSE_BASE + 'glossary.html">📖 מילון מונחים</a>';
    html += '<a class="nav-special' + (PAGE === 'resources' ? ' active' : '') + '" href="' + COURSE_BASE + 'resources.html">📁 חומרי הקורס</a>';
    html += '<a class="nav-special" href="' + ROOT + 'index.html">🏠 Study Hub</a>';

    var aside = el('aside', 'sidebar', html);
    aside.id = 'sidebar';
    body.insertBefore(aside, body.firstChild);

    var toggle = el('button', 'nav-toggle', '☰');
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
    var done = readDone(), total = MODULES.length, count = doneCount();
    var pct = total ? Math.round(count / total * 100) : 0;
    $all('.nav-link[data-module]').forEach(function (a) { a.classList.toggle('done', done.indexOf(a.getAttribute('data-module')) !== -1); });
    $all('[data-prog-count]').forEach(function (n) { n.textContent = count + '/' + total; });
    $all('.sidebar-progress .fill, .map-progress .fill').forEach(function (f) { f.style.width = pct + '%'; });
    var ring = $('.ring-fg');
    if (ring) {
      var c = 2 * Math.PI * 34;
      ring.style.strokeDasharray = c.toFixed(1);
      ring.style.strokeDashoffset = (c * (1 - (total ? count / total : 0))).toFixed(1);
    }
    $all('.module-card[data-module]').forEach(function (card) {
      var chk = $('.mc-check', card);
      if (chk) chk.classList.toggle('on', done.indexOf(card.getAttribute('data-module')) !== -1);
    });
    var id = body.getAttribute('data-module');
    $all('.mark-done').forEach(function (b) {
      var on = !!id && done.indexOf(id) !== -1;
      b.classList.toggle('is-done', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('.lbl', b).textContent = on ? 'הושלם' : 'סמנו כהושלם';
    });
  }

  function markDoneButton() {
    var b = el('button', 'mark-done', '<span class="ico" aria-hidden="true"></span><span class="lbl">סמנו כהושלם</span>');
    b.type = 'button';
    b.addEventListener('click', function () {
      var id = body.getAttribute('data-module');
      setDone(id, !isDone(id));
      paintProgress();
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

    var head = el('header', 'module-header');
    var chips = m.sources.map(function (s) { return '<span class="chip">מקור: <span dir="ltr">' + esc(s) + '</span></span>'; }).join('');
    head.innerHTML =
      '<span class="unit-chip">יחידה ' + (m.unitIndex + 1) + ' · ' + esc(m.unit.title) + '</span>' +
      '<h1>' + esc(m.title) + '</h1>' +
      (m.minutes ? '<p class="est-time">⏱ זמן משוער: ' + minutesLabel(m.minutes) + '</p>' : '') +
      (chips ? '<div class="chips">' + chips + '</div>' : '');
    var actions = el('div', 'actions');
    actions.appendChild(markDoneButton());
    head.appendChild(actions);
    main.insertBefore(head, main.firstChild);

    var bottom = el('div', 'mark-done-bottom', '<p>סיימתם את הפרק? סמנו אותו כהושלם:</p>');
    bottom.appendChild(markDoneButton());
    main.appendChild(bottom);

    var i = MODULES.indexOf(m), prev = MODULES[i - 1], next = MODULES[i + 1];
    var pager = el('nav', 'pager');
    pager.setAttribute('aria-label', 'מעבר בין פרקים');
    pager.innerHTML =
      (prev ? '<a class="prev" href="' + moduleHref(prev.id) + '">→ ' + esc(prev.short) + '</a>'
            : '<a class="prev" href="' + COURSE_BASE + 'index.html">→ מפת הקורס</a>') +
      (next ? '<a class="next" href="' + moduleHref(next.id) + '">' + esc(next.short) + ' ←</a>'
            : '<a class="next" href="' + COURSE_BASE + 'index.html">חזרה למפת הקורס ←</a>');
    main.appendChild(pager);
  }

  /* =====================================================================
     COURSE MAP
     ===================================================================== */
  function buildMap() {
    var main = $('main.content');
    body.classList.add('unit-1');
    var total = MODULES.length;
    var mins = MODULES.reduce(function (s, m) { return s + (m.minutes || 0); }, 0);
    var units = (COURSE.units || []).length;
    document.title = 'מפת הקורס | ' + COURSE.title;

    var h = '';
    h += '<section class="map-hero">';
    h += '<span class="unit-chip">' + units + ' יחידות · ' + total + ' מודולים' + (COURSE.lecturer ? ' · ' + esc(COURSE.lecturer) : '') + '</span>';
    h += '<h1>' + esc(COURSE.title) + '</h1>';
    if (COURSE.intro) h += '<div class="lede">' + COURSE.intro + '</div>';
    h += '<div class="map-progress"><div class="progress-ring" aria-hidden="true"><svg viewBox="0 0 76 76">' +
         '<circle class="ring-bg" cx="38" cy="38" r="34"></circle><circle class="ring-fg" cx="38" cy="38" r="34"></circle></svg>' +
         '<div class="ring-num" data-prog-count></div></div>' +
         '<div class="meta"><div class="count">התקדמות — <span data-prog-count></span> מודולים הושלמו</div>' +
         '<div class="track"><div class="fill"></div></div>' +
         '<p>סימון פרק כ״הושלם״ בכל עמוד מעדכן את הטבעת והפס.' + (mins >= 90 ? ' סה״כ כ-' + Math.round(mins / 60) + ' שעות לימוד.' : mins ? " סה״כ כ-" + mins + " דקות לימוד." : '') + '</p></div></div>';
    h += '</section>';

    if (COURSE.banner) {
      h += '<section class="banner" aria-label="' + esc(COURSE.banner.title || '') + '"><span class="ico" aria-hidden="true">' + (COURSE.banner.icon || '📋') + '</span><div>' +
           (COURSE.banner.title ? '<h3>' + esc(COURSE.banner.title) + '</h3>' : '') + (COURSE.banner.html || '') + '</div></section>';
    }

    if (!total) {
      h += '<div class="home-empty"><h2>עוד אין פרקים בקורס</h2><p>הוסיפו יחידות ופרקים בקובץ course.js של הקורס.</p></div>';
    } else {
      h += '<div class="roadmap">';
      (COURSE.units || []).forEach(function (u, ui) {
        var um = MODULES.filter(function (m) { return m.unitIndex === ui; });
        var umins = um.reduce(function (s, m) { return s + (m.minutes || 0); }, 0);
        h += '<section class="unit-col ' + unitClass(ui) + '" aria-label="יחידה ' + (ui + 1) + ' — ' + esc(u.title) + '">';
        h += '<div class="col-head"><h2>יחידה ' + (ui + 1) + ' — ' + esc(u.title) + '</h2><span class="col-meta">' +
             (um.length === 1 ? 'פרק אחד' : um.length + ' פרקים') + (umins ? " · ~" + umins + " דק'" : '') + '</span></div>';
        um.forEach(function (m) {
          h += '<a class="module-card" data-module="' + esc(m.id) + '" href="' + moduleHref(m.id) + '">' +
               '<div class="mc-top"><span class="mc-num">' + pad2(m.n) + '</span><span class="mc-title">' + esc(m.title) + '</span></div>' +
               (m.desc ? '<p class="mc-desc">' + esc(m.desc) + '</p>' : '') +
               '<div class="mc-meta">' + (m.minutes ? '<span>⏱ ' + minutesLabel(m.minutes) + '</span>' : '') + '<span class="mc-check" aria-hidden="true"></span></div></a>';
        });
        h += '</section>';
      });
      h += '</div>';
    }

    h += '<p class="quick-links"><a class="nav-special inline" href="glossary.html">📖 מילון המונחים</a>' +
         '<a class="nav-special inline" href="resources.html">📁 חומרי הקורס</a>' +
         '<a class="nav-special inline" href="' + ROOT + 'index.html">🏠 חזרה ל-Study Hub</a></p>';
    h += '<footer class="page-footer">נבנה מתוך חומרי הקורס בלבד</footer>';
    main.innerHTML = h;
  }

  /* =====================================================================
     GLOSSARY PAGE
     ===================================================================== */
  function buildGlossary() {
    var main = $('main.content');
    body.classList.add('unit-1');
    document.title = 'מילון מונחים | ' + COURSE.title;
    var terms = GLOSSARY.slice().sort(function (a, b) { return String(a.term).localeCompare(String(b.term)); });
    var cats = [];
    terms.forEach(function (t) { if (t.category && cats.indexOf(t.category) === -1) cats.push(t.category); });

    var h = '<header class="page-intro"><h1>📖 מילון מונחים</h1><p>כל המונחים של הקורס במקום אחד. מעבר עם העכבר על מונח מסומן בתוך פרק מציג את ההגדרה שלו.</p></header>';
    h += '<div class="glossary-toolbar"><label class="visually-hidden" for="glossary-search">חיפוש מונח</label>' +
         '<input id="glossary-search" class="glossary-search" type="search" placeholder="חיפוש מונח, בעברית או באנגלית…" autocomplete="off">';
    if (cats.length > 1) {
      h += '<div class="glossary-filters" role="group" aria-label="סינון לפי נושא"><button type="button" class="filter-chip active" data-cat="">הכול</button>' +
           cats.map(function (c) { return '<button type="button" class="filter-chip" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    }
    h += '</div><p class="glossary-count" aria-live="polite"></p><div class="glossary-list">';
    terms.forEach(function (t) {
      var m = t.module && findModule(t.module);
      h += '<article class="term-card" id="' + esc(t.slug) + '" data-category="' + esc(t.category || '') + '">' +
           '<span class="tc-term">' + esc(t.term) + '</span>' + (t.category ? '<span class="tc-cat">' + esc(t.category) + '</span>' : '') +
           '<p class="tc-def">' + esc(t.he) + '</p>' +
           (m ? '<p class="tc-mod"><a href="' + moduleHref(m.id) + '">בפרק: ' + esc(m.short) + ' ↗</a></p>' : '') + '</article>';
    });
    h += '<p class="empty-note"' + (terms.length ? ' hidden' : '') + '>' + (terms.length ? 'לא נמצא מונח מתאים. נסו מילה אחרת.' : 'עוד אין מונחים במילון של הקורס.') + '</p></div>';
    main.innerHTML = h;

    var input = $('.glossary-search'), cat = '', cards = $all('.term-card'), count = $('.glossary-count'), empty = $('.empty-note');
    function apply() {
      var q = (input.value || '').trim().toLowerCase(), shown = 0;
      cards.forEach(function (c) {
        var ok = (!cat || c.getAttribute('data-category') === cat) && (!q || c.textContent.toLowerCase().indexOf(q) !== -1);
        c.hidden = !ok;
        if (ok) shown++;
      });
      count.textContent = 'מוצגים ' + shown + ' מתוך ' + cards.length + ' מונחים';
      if (cards.length) empty.hidden = shown !== 0;
    }
    input.addEventListener('input', apply);
    $all('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $all('.filter-chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        cat = chip.getAttribute('data-cat');
        apply();
      });
    });
    apply();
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
    var h = '<header class="page-intro"><h1>📁 חומרי הקורס</h1><p>כל הקבצים שהאתר מבוסס עליהם: מצגות, תרגולים, פתרונות ומבחנים. פתיחה בלשונית חדשה או הורדה.</p></header>';
    if (!groups.length) h += '<div class="home-empty"><h2>עוד אין חומרים</h2><p>שימו את הקבצים בתיקיית sources של הקורס ורשמו אותם ב-course.js.</p></div>';
    groups.forEach(function (g) {
      var items = g.items || [];
      h += '<section class="lesson-block"><h2>' + esc(g.group) + '</h2><div class="res-count">' + (items.length === 1 ? 'קובץ אחד' : items.length + ' קבצים') + '</div><div class="res-grid">';
      items.forEach(function (it) {
        var href = COURSE_BASE + 'sources/' + encodeURIComponent(it.file).replace(/%2F/g, '/');
        h += '<div class="res-card"><div class="res-title">' + esc(it.title || it.file) + '</div>' +
             '<div class="res-meta"><code dir="ltr">' + esc(it.file) + '</code>' + (it.pages ? "<span>" + it.pages + " עמ'</span>" : '') + (it.note ? '<span>' + esc(it.note) + '</span>' : '') + '</div>' +
             '<div class="res-actions"><a href="' + href + '" target="_blank" rel="noopener">פתיחה</a><a href="' + href + '" download>הורדה ⬇</a></div></div>';
      });
      h += '</div></section>';
    });
    main.innerHTML = h;
  }

  /* =====================================================================
     LESSON COMPONENTS
     ===================================================================== */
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
    $all('.quiz').forEach(function (quiz) {
      var opts = $all('.quiz-opts button', quiz);
      var fb = $('.quiz-feedback', quiz);
      if (!fb) { fb = el('p', 'quiz-feedback'); fb.hidden = true; quiz.appendChild(fb); }
      fb.setAttribute('aria-live', 'polite');
      opts.forEach(function (btn) {
        btn.type = 'button';
        btn.addEventListener('click', function () {
          if (quiz.classList.contains('answered')) return;
          quiz.classList.add('answered');
          var right = btn.getAttribute('data-correct') === 'true';
          opts.forEach(function (o) {
            o.disabled = true;
            if (o.getAttribute('data-correct') === 'true' && o !== btn) o.classList.add('reveal-correct');
          });
          btn.classList.add(right ? 'correct' : 'incorrect');
          var why = btn.getAttribute('data-feedback');
          fb.innerHTML = (right ? '<strong>נכון!</strong> ' : '<strong>לא מדויק.</strong> ') + (why ? esc(why) : (right ? 'כל הכבוד.' : 'התשובה הנכונה מסומנת בירוק.'));
          fb.className = 'quiz-feedback ' + (right ? 'ok-box' : 'bad-box');
          fb.hidden = false;
        });
      });
    });
  }

  /* practice exam: <div class="exam"> holding <ol class="exam-q-list"> of <li class="exam-q"> */
  function initExams() {
    $all('.exam').forEach(function (exam) {
      var qs = $all('.exam-q', exam);
      if (!qs.length) return;
      var key = PROGRESS_KEY ? 'studyhub:' + COURSE.id + ':exam:' + (body.getAttribute('data-module') || 'exam') : null;
      var submitted = false;

      function bar(where) {
        var b = el('div', 'exam-toolbar' + (where ? ' ' + where : ''));
        b.innerHTML = '<span class="exam-count"></span><button type="button" class="btn exam-submit">הגשת המבחן</button>' +
                      '<button type="button" class="btn ghost exam-retake" hidden>מבחן מחדש</button>';
        return b;
      }
      var top = bar(''), bottom = bar('bottom');
      var result = el('div', 'exam-result'); result.hidden = true; result.setAttribute('aria-live', 'polite');
      exam.insertBefore(result, exam.firstChild);
      exam.insertBefore(top, exam.firstChild);
      exam.appendChild(bottom);
      var best = key && store(key);

      function answered() { return qs.filter(function (q) { return !!$('.exam-opts button.selected', q); }).length; }
      function paintCount() {
        var t = 'ענית על ' + answered() + '/' + qs.length + (best != null ? ' · השיא שלך: ' + best + '%' : '');
        $all('.exam-count', exam).forEach(function (c) { c.textContent = t; });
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
        var right = 0;
        qs.forEach(function (q) {
          var opts = $all('.exam-opts button', q), pick = $('.exam-opts button.selected', q);
          var ok = !!pick && pick.getAttribute('data-correct') === 'true';
          if (ok) right++;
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
        if (key && (best == null || pct > best)) { best = pct; store(key, pct); }
        result.className = 'exam-result ' + (pct >= 60 ? 'ok-box' : 'bad-box');
        result.innerHTML = 'הציון שלך: <strong>' + pct + '</strong> (' + right + ' מתוך ' + qs.length + ' נכונות). ' +
          (pct >= 60 ? 'עברת. עברו על ההסברים גם בשאלות שצדקתם בהן.' : 'עוד לא. קראו את ההסברים מתחת לכל שאלה ונסו שוב.');
        result.hidden = false;
        $all('.exam-submit', exam).forEach(function (b) { b.hidden = true; });
        $all('.exam-retake', exam).forEach(function (b) { b.hidden = false; });
        paintCount();
        result.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        top.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      var ext = el('a', 'video-ext', 'פתיחה ב-YouTube ↗');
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
     HOME — course picker
     ===================================================================== */
  function buildHome() {
    var hub = window.STUDY_HUB || {};
    var main = $('main.semesters');
    var sems = (hub.semesters || []).filter(function (s) { return (s.courses || []).length; });
    if (hub.school) $('.home-hero .school').textContent = hub.school;
    if (hub.owner) $('.home-footer').innerHTML = 'Study Hub · נבנה מתוך חומרי הקורסים בלבד · <span dir="ltr">' + esc(hub.owner) + '</span>';
    if (!sems.length) {
      main.innerHTML = '<div class="home-empty"><h2>עוד אין כאן קורסים</h2><p>הקורס הראשון יופיע כאן ברגע שיתווסף. כל קורס מקבל מפה, פרקים, מילון מונחים, חומרים ומבחני תרגול.</p></div>';
      return;
    }
    var colors = ['dusty-blue', 'sage', 'clay', 'mustard', 'plum', 'teal', 'rose', 'slate'];
    var k = 0, h = '';
    sems.forEach(function (s) {
      h += '<section><div class="sem-title"><h2>' + esc(s.title) + '</h2></div><div class="course-grid">';
      s.courses.forEach(function (c) {
        var color = c.color || colors[k++ % colors.length];
        var href = ROOT + 'courses/' + c.slug + '/index.html';
        var done = store('studyhub:' + c.slug + ':done'), total = store('studyhub:' + c.slug + ':total');
        var count = Array.isArray(done) ? Math.min(done.length, total || done.length) : 0;
        var chips = (c.chips || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('');
        var tag = c.soon ? 'div' : 'a';
        h += '<' + tag + ' class="course-card' + (c.soon ? ' soon' : '') + '"' + (c.soon ? '' : ' href="' + href + '"') + ' style="--accent:var(--' + esc(color) + ')">' +
             '<span class="icon" aria-hidden="true">' + esc(c.icon || '📘') + '</span>' +
             '<h3>' + esc(c.title) + (c.titleEn ? ' <span class="en">' + esc(c.titleEn) + '</span>' : '') + '</h3>' +
             (c.desc ? '<p>' + esc(c.desc) + '</p>' : '') +
             (chips ? '<div class="chips">' + chips + '</div>' : '') +
             (total && !c.soon ? '<div class="card-progress"><div class="lbl">' + count + '/' + total + ' פרקים הושלמו</div><div class="track"><div class="fill" style="width:' + Math.round(count / total * 100) + '%"></div></div></div>' : '') +
             '<div class="enter">' + (c.soon ? 'בקרוב' : 'כניסה לקורס ←') + '</div></' + tag + '>';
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
      btn.textContent = isDark() ? '☀️' : '🌙';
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
    var a = el('a', 'float-btn hub-home', '🏠');
    a.href = ROOT + 'index.html';
    a.title = 'חזרה ל-Study Hub';
    a.setAttribute('aria-label', 'חזרה ל-Study Hub');
    body.appendChild(a);
  }

  /* =====================================================================
     BOOT
     ===================================================================== */
  function boot() {
    if (PAGE === 'home') { buildHome(); initTheme(); return; }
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
    initReveals();
    initQuizzes();
    initExams();
    initTerms();
    initVideos();
    if (PAGE === 'lesson') initTracker();
    paintProgress();
    initTheme();
    initHomeButton();
    window.addEventListener('storage', function (e) { if (e.key === PROGRESS_KEY) paintProgress(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
