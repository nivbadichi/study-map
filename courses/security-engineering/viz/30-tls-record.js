/* 30 · רשומת TLS 1.2 עם CBC: ארבעת שלבי ההצפנה בדפדפן ושלושת שלבי הפענוח בשרת (c4-crypto-4.pdf, עמ׳ 51–53) */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="30-tls-record"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var CASES = [
    { id: 'ok', label: 'רשומה תקינה' },
    { id: 'pad', label: 'ריפוד פגום' },
    { id: 'data', label: 'תוכן ששונה בדרך' },
    { id: 'replay', label: 'שידור חוזר' }
  ];
  var LAST = 7;
  var WID = { ctr: 50, hdr: 52, data: 92, tag: 56, pad: 44 };
  var W = 360, H = 172, BAR_Y = 70, BAR_H = 38;

  // the slide's lines, broken short so they fit a phone without sideways scrolling
  var CODE = [
    'enc(k_b→s, data, ctr_b→s)\nk_b→s = (k_mac, k_enc)',
    'step 1: tag <- S(k_mac, [\n  ++ctr_b→s ||\n  header || data ])',
    'step 2: pad\n  [header || data || tag]\n  to AES block size',
    'step 3: CBC encrypt\n  with k_enc and\n  new random IV',
    'step 4: prepend header',
    'dec(k_b→s, record, ctr_b→s)\nstep 1: CBC decrypt\n  record using k_enc',
    'step 2: check pad format:\n  send decryption_failed\n  if invalid',
    'step 3: check tag on\n  [ ++ctr_b→s ||\n    header || data ]\n  send bad_record_mac\n  if invalid'
  ];

  function svg(tag, attrs, style) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (style) e.setAttribute('style', style);
    return e;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(text, cls) {
    var b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    return b;
  }
  var mono = 'font-family: var(--font-mono); font-size: 12px;';

  // ---- case picker ----
  var caseRow = el('div', 'viz-controls');
  caseRow.style.marginTop = '0';
  caseRow.setAttribute('role', 'group');
  caseRow.setAttribute('aria-label', 'מה מגיע לשרת');
  caseRow.appendChild(el('span', 'viz-label', 'מה מגיע לשרת:'));
  var caseBtns = CASES.map(function (c) {
    var b = button(c.label);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      kase = c.id;
      if (step > lastStep()) step = lastStep();
      render(false);
    });
    caseRow.appendChild(b);
    return b;
  });
  root.appendChild(caseRow);

  var phase = el('p', 'viz-label');
  phase.style.margin = '.9rem 0 .25rem';
  phase.setAttribute('aria-live', 'polite');
  root.appendChild(phase);

  // ---- stage ----
  var stage = el('div', 'viz-stage');
  var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', direction: 'ltr',
    'aria-label': 'מבנה הרשומה בכל שלב, והמונים של הדפדפן והשרת' });
  stage.appendChild(s);
  root.appendChild(stage);

  // counters (fixed parts)
  function counter(x, title) {
    var r = svg('rect', { x: x, y: 6, width: 166, height: 28, rx: 8 },
      'stroke-width: 1.5; transition: fill .2s var(--ease-out), stroke .2s var(--ease-out);');
    var t = svg('text', { x: x + 83, y: 25, 'text-anchor': 'middle' }, mono + ' fill: var(--ink);');
    s.appendChild(r); s.appendChild(t);
    return { r: r, t: t, title: title };
  }
  var cB = counter(8, 'browser');
  var cS = counter(186, 'server');
  var layer = svg('g', {});
  s.appendChild(layer);

  // ---- readout, controls, note ----
  var readout = el('div', 'viz-readout');
  root.appendChild(readout);

  var controls = el('div', 'viz-controls');
  var nextBtn = button('צעד הבא', 'primary');
  var backBtn = button('צעד אחורה');
  var resetBtn = button('איפוס');
  controls.appendChild(nextBtn); controls.appendChild(backBtn); controls.appendChild(resetBtn);
  root.appendChild(controls);

  var note = el('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');
  root.appendChild(note);

  // ---- state ----
  var step = 0, kase = 'ok';
  function lastStep() { return kase === 'pad' ? 6 : LAST; }

  // segments of the record at each step: [kind, label, state]
  function segments() {
    var dataLbl = kase === 'data' && step >= 5 ? 'data′' : 'data';
    switch (step) {
      case 0: return [['hdr', 'HDR'], ['data', 'data']];
      case 1: return [['ctr', 'ctr=1'], ['hdr', 'HDR'], ['data', 'data'], ['tag', 'tag', 'new']];
      case 2: return [['hdr', 'HDR'], ['data', 'data'], ['tag', 'tag'], ['pad', 'pad', 'new']];
      case 3: return [['enc', 'CBC(k_enc, new IV)', 'new']];
      case 4: return [['hdr', 'HDR', 'new'], ['enc', 'CBC(k_enc, new IV)']];
      case 5: return [['hdr', 'HDR'], ['hdr', 'HDR', 'new'], ['data', dataLbl, kase === 'data' ? 'bad' : 'new'],
        ['tag', 'tag', 'new'], ['pad', 'pad', kase === 'pad' ? 'bad' : 'new']];
      case 6: return [['hdr', 'HDR'], ['hdr', 'HDR'], ['data', dataLbl, kase === 'data' ? 'bad' : ''],
        ['tag', 'tag'], ['pad', 'pad', kase === 'pad' ? 'bad' : 'good']];
      default: return [['ctr', 'ctr=' + serverCtr(), kase === 'replay' ? 'bad' : ''], ['hdr', 'HDR'],
        ['data', dataLbl, kase === 'data' ? 'bad' : ''], ['tag', 'tag', kase === 'ok' ? 'good' : 'bad']];
    }
  }
  function bracket() {
    if (step === 1) return { from: 0, to: 3, text: 'S(k_mac, ...)' };
    if (step === 2) return { from: 0, to: 4, text: 'to AES block size' };
    if (step === 6) return { from: 4, to: 5, text: 'pad format?' };
    if (step === 7) return { from: 0, to: 3, text: 'tag matches?' };
    return null;
  }
  function browserCtr() { return step >= 1 ? 1 : 0; }
  // replay: the server already accepted this record once, so its counter is one ahead
  function serverCtr() { var base = kase === 'replay' ? 1 : 0; return step >= 7 ? base + 1 : base; }

  function render(animate) {
    caseBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', CASES[i].id === kase ? 'true' : 'false'); });
    var server = step >= 5;
    phase.textContent = server ? 'השרת מפענח (dec), בסדר ההפוך' : 'הדפדפן מצפין רשומה (enc)';

    cB.t.textContent = 'b: ctr_b→s = ' + browserCtr();
    cS.t.textContent = 's: ctr_b→s = ' + serverCtr();
    [[cB, !server], [cS, server]].forEach(function (p) {
      p[0].r.style.fill = p[1] ? 'var(--hl-soft)' : 'var(--surface-2)';
      p[0].r.style.stroke = p[1] ? 'var(--hl-deep)' : 'var(--line)';
    });

    while (layer.firstChild) layer.removeChild(layer.firstChild);
    var segs = segments();
    var widths = segs.map(function (g) {
      return g[0] === 'enc' ? WID.hdr + WID.data + WID.tag + WID.pad : WID[g[0]];
    });
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    var x = (W - total) / 2, xs = [];
    var fresh = [];
    segs.forEach(function (g, i) {
      var kind = g[0], st = g[2] || '', w = widths[i];
      xs.push(x);
      var grp = svg('g', {});
      var fill = kind === 'enc' ? 'var(--shell)' : st === 'new' || kind === 'tag' ? 'var(--tint-2)' : 'var(--surface-2)';
      var stroke = st === 'bad' ? 'var(--err)' : st === 'good' ? 'var(--ok)' : kind === 'enc' ? 'var(--shell-line)' : 'var(--ink-soft)';
      var rect = svg('rect', { x: x + 1, y: BAR_Y, width: w - 2, height: BAR_H, rx: 6 },
        'fill: ' + fill + '; stroke: ' + stroke + '; stroke-width: ' + (st === 'bad' || st === 'good' ? 2.2 : 1.2) + ';' +
        (kind === 'ctr' ? ' stroke-dasharray: 4 3;' : ''));
      var txt = svg('text', { x: x + w / 2, y: BAR_Y + BAR_H / 2 + 4.5, 'text-anchor': 'middle' },
        mono + ' fill: ' + (kind === 'enc' ? 'var(--shell-ink)' : st === 'bad' ? 'var(--err)' : 'var(--ink)') + ';');
      txt.textContent = g[1];
      grp.appendChild(rect); grp.appendChild(txt);
      if (kind === 'ctr') {
        var nt = svg('text', { x: x + w / 2, y: BAR_Y + BAR_H + 14, 'text-anchor': 'middle' }, mono + ' font-size: 10px; fill: var(--ink-soft);');
        nt.textContent = 'not sent';
        grp.appendChild(nt);
      }
      if (animate && st === 'new') {
        grp.setAttribute('style', 'opacity: 0; transform: translateY(6px); transition: opacity .22s var(--ease-out), transform .22s var(--ease-out);');
        fresh.push(grp);
      }
      layer.appendChild(grp);
      x += w;
    });
    xs.push(x);

    var br = bracket();
    if (br) {
      var x1 = xs[br.from] + 3, x2 = xs[br.to] - 3, by = BAR_Y - 10;
      layer.appendChild(svg('path', { d: 'M' + x1 + ' ' + (by + 6) + ' V' + by + ' H' + x2 + ' V' + (by + 6), fill: 'none' },
        'stroke: var(--ink-soft); stroke-width: 1.3;'));
      var bt = svg('text', { x: (x1 + x2) / 2, y: by - 6, 'text-anchor': 'middle' }, mono + ' font-size: 11px; fill: var(--ink-soft);');
      bt.textContent = br.text;
      layer.appendChild(bt);
    }

    // outcome chip at the end of the server's run
    var outcome = null;
    if (step === 6 && kase === 'pad') outcome = ['alert: decryption_failed', 'bad'];
    if (step === 7) outcome = kase === 'ok' ? ['record accepted', 'good'] : ['alert: bad_record_mac', 'bad'];
    if (outcome) {
      var col = outcome[1] === 'bad' ? 'var(--err)' : 'var(--ok)';
      var chip = svg('g', {});
      chip.appendChild(svg('rect', { x: W / 2 - 100, y: H - 36, width: 200, height: 28, rx: 14 },
        'fill: var(--surface); stroke: ' + col + '; stroke-width: 2;'));
      var ct = svg('text', { x: W / 2, y: H - 17.5, 'text-anchor': 'middle' }, mono + ' font-weight: 600; fill: ' + col + ';');
      ct.textContent = outcome[0];
      chip.appendChild(ct);
      if (animate) {
        chip.setAttribute('style', 'opacity: 0; transform: translateY(6px); transition: opacity .22s var(--ease-out), transform .22s var(--ease-out);');
        fresh.push(chip);
      }
      layer.appendChild(chip);
    }
    if (fresh.length) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          fresh.forEach(function (g) { g.style.opacity = '1'; g.style.transform = 'none'; });
        });
      });
    }

    readout.textContent = CODE[step];
    nextBtn.disabled = step >= lastStep();
    backBtn.disabled = step === 0;
    note.textContent = noteText();
  }

  function noteText() {
    switch (step) {
      case 0: return 'המפתח של הכיוון מהדפדפן לשרת מתפצל לשניים: k_mac ל-MAC ו-k_enc להצפנה. המונה של הדפדפן מתחיל ב-0.';
      case 1: return 'קודם התג: המונה עולה ל-1, ו-MAC עם k_mac מחושב על המונה, הכותרת והנתונים. המונה נכנס רק לחישוב, הוא לא נשלח ברשומה.';
      case 2: return 'אחר כך ריפוד: מרפדים את הכותרת, הנתונים והתג לגודל של בלוק AES. הסדר הוא MAC-then-CBC.';
      case 3: return 'רק עכשיו הצפנה: CBC עם k_enc ועם IV אקראי חדש. מבחוץ כבר לא רואים מה בפנים.';
      case 4: return 'בסוף מצמידים את הכותרת בגלוי (type || ver || len), והרשומה יוצאת לשרת.';
      case 5:
        if (kase === 'replay') return 'זו רשומה ישנה שתוקף הקליט ושלח שוב. השרת כבר קיבל אותה פעם אחת, ולכן המונה שלו כבר 1. הפענוח עצמו עובר רגיל.';
        if (kase === 'data') return 'הרשומה שונתה בדרך, ולכן מה שמתפענח הוא לא מה שהדפדפן שלח (data′). כאן מניחים שהריפוד יצא תקין.';
        return 'השרת מפענח ב-CBC עם k_enc ומקבל בחזרה את הכותרת, הנתונים, התג והריפוד.';
      case 6:
        if (kase === 'pad') return 'הריפוד לא בפורמט תקין, והשרת עוצר ושולח decryption_failed. זו התראה אחרת מזו של תג פגום, ומי שרואה איזו התראה חזרה לומד משהו על הטקסט המפוענח.';
        return 'הריפוד בפורמט תקין, ולכן השרת ממשיך לבדיקת התג.';
      default:
        if (kase === 'ok') return 'השרת מעלה את המונה שלו ל-1, אותו ערך שהדפדפן השתמש בו, מחשב את התג בעצמו, והוא מתאים: הרשומה מתקבלת.';
        if (kase === 'replay') return 'השרת מעלה את המונה ל-2, אבל התג של הרשומה הישנה חושב עם 1. התג לא מתאים, והשרת שולח bad_record_mac: המונה עצר את השידור החוזר.';
        return 'התג חושב על הנתונים המקוריים, ולכן הוא לא מתאים ל-data′. השרת שולח bad_record_mac.';
    }
  }

  nextBtn.addEventListener('click', function () { if (step < lastStep()) { step++; render(true); } });
  backBtn.addEventListener('click', function () { if (step > 0) { step--; render(false); } });
  resetBtn.addEventListener('click', function () { step = 0; kase = 'ok'; render(false); });

  render(false);
})();
