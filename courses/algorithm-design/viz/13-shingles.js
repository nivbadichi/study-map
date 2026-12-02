/* Chapter 13: shingles of two documents and their Jaccard similarity.
   Default = the lecture's example 2 (finding-similar-items-1.pdf, p. 7): k = 9, whitespace kept. */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="13-shingles"]');
  if (!root) return;

  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var LECTURE = { d1: 'The plane was ready for touch down', d2: 'The quarterback scored a touchdown', k: 9, keep: true };
  var st = { d1: LECTURE.d1, d2: LECTURE.d2, k: LECTURE.k, keep: LECTURE.keep };
  var lastShared = {};

  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') e.className = props[k];
      else if (k === 'text') e.textContent = props[k];
      else if (k === 'html') e.innerHTML = props[k];
      else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }

  function shingles(text, k, keep) {
    var t = keep ? text : text.replace(/\s+/g, '');
    var seen = {}, out = [];
    for (var i = 0; i + k <= t.length; i++) {
      var sh = t.substr(i, k);
      if (!seen[sh]) { seen[sh] = true; out.push(sh); }
    }
    return out;
  }
  function jaccard(a, b) {
    var inB = {}; b.forEach(function (x) { inB[x] = true; });
    var inter = a.filter(function (x) { return inB[x]; }).length;
    return { inter: inter, union: a.length + b.length - inter };
  }
  function ratio(j) { return j.union ? (j.inter / j.union) : null; }
  function fmt(x) { return x == null ? '—' : x.toFixed(3); }

  /* ---------- controls ---------- */
  function textInput(id, value) {
    var inp = h('input', { type: 'text', id: id, dir: 'ltr', maxlength: '80', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
    inp.value = value;
    inp.style.fontSize = '16px';   /* 16px keeps phones from zooming into the field */
    inp.style.width = '100%';
    return inp;
  }
  var in1 = textInput('v13-d1', st.d1);
  var in2 = textInput('v13-d2', st.d2);
  function field(label, inp) {
    var lab = h('label', { class: 'viz-label', for: inp.id, html: label });
    var box = h('div', null, [lab, inp]);
    box.style.flex = '1 1 16rem';
    box.style.minWidth = '0';
    return box;
  }
  var fields = h('div', { class: 'viz-row' }, [
    field('מסמך <span dir="ltr">D</span>', in1),
    field('מסמך <span dir="ltr">D′</span>', in2)
  ]);

  var kRange = h('input', { type: 'range', class: 'viz-range', id: 'v13-k', min: '1', max: '10', step: '1', dir: 'ltr' });
  kRange.value = String(st.k);
  var kOut = h('output', { for: 'v13-k', dir: 'ltr' });
  kOut.style.fontFamily = 'var(--font-mono)';
  kRange.style.display = 'block';
  kOut.style.fontSize = '.85rem';
  var kHead = h('div', null, [h('label', { class: 'viz-label', for: 'v13-k', html: 'אורך השינגל <span dir="ltr">k</span>' }), kOut]);
  kHead.style.cssText = 'display:flex;gap:.6rem;align-items:baseline';
  var kRow = h('div', null, [kHead, kRange]);
  kRow.style.marginTop = '.8rem';

  var btnKeep = h('button', { type: 'button', class: 'viz-btn', text: 'משאירים רווחים' });
  var btnDrop = h('button', { type: 'button', class: 'viz-btn', text: 'מוחקים רווחים' });
  var wsRow = h('div', { class: 'viz-controls', role: 'group', 'aria-label': 'מה עושים עם רווחים' }, [btnKeep, btnDrop]);

  /* ---------- output ---------- */
  function setBox(title) {
    var cap = h('div', { class: 'viz-label' });
    var box = h('div', { dir: 'ltr' });
    box.style.textAlign = 'left';
    box.style.marginTop = '.3rem';
    var wrap = h('div', null, [cap, box]);
    wrap.style.marginTop = '.9rem';
    return { wrap: wrap, cap: cap, box: box, title: title };
  }
  var set1 = setBox('D'), set2 = setBox('D′');
  var readout = h('div', { class: 'viz-readout', 'aria-live': 'polite' });
  var note = h('p', { class: 'viz-note' });
  var btnReset = h('button', { type: 'button', class: 'viz-btn', text: 'איפוס לדוגמה מהשקף' });

  root.appendChild(fields);
  root.appendChild(kRow);
  root.appendChild(wsRow);
  root.appendChild(set1.wrap);
  root.appendChild(set2.wrap);
  root.appendChild(readout);
  root.appendChild(note);
  root.appendChild(h('div', { class: 'viz-controls' }, [btnReset]));

  function chip(sh, shared) {
    var c = h('span', { class: shared ? 'is-hot' : '' });
    c.textContent = sh.replace(/ /g, '␣');   /* a visible mark for a space */
    c.style.cssText = 'display:inline-block;font-family:var(--font-mono);font-size:.8rem;line-height:1.5;' +
      'padding:.05rem .4rem;margin:.15rem;border-radius:8px;white-space:pre;border:1px solid ' +
      (shared ? 'var(--hl-deep)' : 'var(--line)') + ';';
    return c;
  }

  function fill(set, list, other, animateNew) {
    var inOther = {}; other.forEach(function (x) { inOther[x] = true; });
    set.cap.innerHTML = 'השינגלים של <span dir="ltr">' + set.title + '</span> (' + list.length + ')' +
      (list.length ? '' : ': המסמך קצר מ-<span dir="ltr">k</span>');
    set.box.textContent = '';
    list.forEach(function (sh) {
      var shared = !!inOther[sh];
      var c = chip(sh, shared);
      set.box.appendChild(c);
      if (shared && animateNew && !lastShared[sh] && c.animate) {
        c.animate([{ transform: 'scale(.92)', opacity: 0.4 }, { transform: 'none', opacity: 1 }],
          { duration: 200, easing: EASE });
      }
    });
  }

  function render(animateNew) {
    var a = shingles(st.d1, st.k, st.keep), b = shingles(st.d2, st.k, st.keep);
    var j = jaccard(a, b);
    animateNew = animateNew && !REDUCED;
    fill(set1, a, b, animateNew);
    fill(set2, b, a, animateNew);
    lastShared = {};
    a.forEach(function (x) { if (b.indexOf(x) !== -1) lastShared[x] = true; });

    kOut.textContent = 'k = ' + st.k;
    btnKeep.setAttribute('aria-pressed', String(st.keep));
    btnDrop.setAttribute('aria-pressed', String(!st.keep));

    var r = ratio(j);
    readout.textContent =
      '|S ∩ T| = ' + j.inter + '    |S ∪ T| = ' + j.union + '\n' +
      'SIM(S, T) = ' + (j.union ? j.inter + '/' + j.union + ' = ' + fmt(r) : '—');

    var withWs = ratio(jaccard(shingles(st.d1, st.k, true), shingles(st.d2, st.k, true)));
    var noWs = ratio(jaccard(shingles(st.d1, st.k, false), shingles(st.d2, st.k, false)));
    note.innerHTML = (j.inter ? 'השינגלים המסומנים משותפים לשני המסמכים.' : 'אין אף שינגל משותף.') +
      ' באותו <span dir="ltr">k = ' + st.k + '</span>: ' +
      'כשמשאירים רווחים <span dir="ltr" style="white-space:nowrap">SIM = ' + fmt(withWs) + '</span>, וכשמוחקים אותם <span dir="ltr" style="white-space:nowrap">SIM = ' + fmt(noWs) + '</span>.';
  }

  in1.addEventListener('input', function () { st.d1 = in1.value; render(false); });
  in2.addEventListener('input', function () { st.d2 = in2.value; render(false); });
  kRange.addEventListener('input', function () { st.k = Number(kRange.value); render(false); });
  function setKeep(v, e) {
    if (st.keep === v) return;
    st.keep = v;
    render(e && e.detail > 0);   /* motion only for a pointer press, never for the keyboard */
  }
  btnKeep.addEventListener('click', function (e) { setKeep(true, e); });
  btnDrop.addEventListener('click', function (e) { setKeep(false, e); });
  btnReset.addEventListener('click', function () {
    st = { d1: LECTURE.d1, d2: LECTURE.d2, k: LECTURE.k, keep: LECTURE.keep };
    in1.value = st.d1; in2.value = st.d2; kRange.value = String(st.k);
    render(false);
  });

  render(false);
})();
