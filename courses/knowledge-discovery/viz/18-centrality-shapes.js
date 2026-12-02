/* Chapter 18: the lecture's three 7-node graphs (star, cycle, line; lecture-05.pdf pp. 88-100).
   Pick a graph and a measure; each node grows with its score. Pick a node to see where its
   closeness comes from (its distances to everyone). */
(function () {
  'use strict';
  var root = document.querySelector('.viz[data-viz="18-centrality-shapes"]');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.23, 1, .32, 1)';
  var NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  var W = 340, H = 260;

  function ring(n, cx, cy, rad, start) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = start + i * 2 * Math.PI / n;
      out.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
    }
    return out;
  }
  var GRAPHS = {
    star: { label: 'כוכב', edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]],
      pos: [[W / 2, H / 2]].concat(ring(6, W / 2, H / 2, 82, -Math.PI / 2)) },
    cycle: { label: 'מעגל', edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
      pos: ring(7, W / 2, H / 2, 82, -Math.PI / 2) },
    line: { label: 'קו', edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
      pos: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return [28 + i * 47.3, H / 2]; }) }
  };
  var MEASURES = {
    degree: { label: 'דרגה' },
    closeness: { label: 'קרבה' },
    betweenness: { label: 'תיווך' }
  };
  var START = { graph: 'line', measure: 'degree', pick: null };
  var state = { graph: START.graph, measure: START.measure, pick: START.pick };

  function svg(tag, attrs, style) {
    var el = document.createElementNS(NS, tag);
    if (tag === 'svg') el.style.direction = 'ltr';
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (style) for (var p in style) el.style[p] = style[p];
    return el;
  }
  function html(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  /* distances, shortest-path counts and betweenness, straight from the definitions */
  function analyse(g) {
    var n = 7, adj = [], i, j;
    for (i = 0; i < n; i++) adj.push([]);
    g.edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    var dist = [], sigma = [];
    for (var s = 0; s < n; s++) {
      var d = [], sg = [], q = [s];
      for (i = 0; i < n; i++) { d.push(Infinity); sg.push(0); }
      d[s] = 0; sg[s] = 1;
      while (q.length) {
        var v = q.shift();
        adj[v].forEach(function (w) {
          if (d[w] === Infinity) { d[w] = d[v] + 1; q.push(w); }
          if (d[w] === d[v] + 1) sg[w] += sg[v];
        });
      }
      dist.push(d); sigma.push(sg);
    }
    var deg = adj.map(function (a) { return a.length; });
    var sum = dist.map(function (d) { return d.reduce(function (x, y) { return x + y; }, 0); });
    var btw = [];
    for (var v2 = 0; v2 < n; v2++) {
      var b = 0;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
        if (i === v2 || j === v2) continue;
        if (dist[i][v2] + dist[v2][j] === dist[i][j]) b += sigma[i][v2] * sigma[v2][j] / sigma[i][j];
      }
      btw.push(Math.round(b * 100) / 100);
    }
    return { deg: deg, sum: sum, btw: btw, dist: dist };
  }

  /* ---- build ---- */
  var graphRow = html('div', 'viz-controls');
  graphRow.setAttribute('role', 'group');
  graphRow.setAttribute('aria-label', 'הגרף');
  graphRow.appendChild(html('span', 'viz-label', 'גרף:'));
  var graphBtns = {};
  Object.keys(GRAPHS).forEach(function (k) {
    var b = html('button', 'viz-btn', GRAPHS[k].label);
    b.type = 'button';
    b.addEventListener('click', function () { state.graph = k; state.pick = null; render(); });
    graphBtns[k] = b; graphRow.appendChild(b);
  });
  var measureRow = html('div', 'viz-controls');
  measureRow.style.marginTop = '.5rem';
  measureRow.setAttribute('role', 'group');
  measureRow.setAttribute('aria-label', 'המדד שקובע את גודל הצמתים');
  measureRow.appendChild(html('span', 'viz-label', 'מדד:'));
  var measureBtns = {};
  Object.keys(MEASURES).forEach(function (k) {
    var b = html('button', 'viz-btn', MEASURES[k].label);
    b.type = 'button';
    b.addEventListener('click', function () { state.measure = k; render(); });
    measureBtns[k] = b; measureRow.appendChild(b);
  });

  var stage = html('div', 'viz-stage');
  var plot = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'הגרף, וגודל כל צומת לפי המדד שנבחר' });
  plot.style.maxWidth = '520px';
  plot.style.margin = '.75rem auto 0';
  stage.appendChild(plot);
  var edgeLayer = svg('g', {});
  var nodeLayer = svg('g', {});
  plot.appendChild(edgeLayer);
  plot.appendChild(nodeLayer);

  var nodes = NAMES.map(function (name, i) {
    var g = svg('g', {}, { cursor: 'pointer', touchAction: 'manipulation', webkitTapHighlightColor: 'transparent' });
    var hit = svg('circle', { cx: 0, cy: 0, r: 22 }, { fill: 'transparent' });
    var body = svg('circle', { cx: 0, cy: 0, r: 20 }, { stroke: 'var(--ink)', strokeWidth: 1.5, transition: 'transform .22s ' + EASE + ', fill .2s ' + EASE });
    var lab = svg('text', { x: 0, y: 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, { fill: 'var(--ink)', fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    lab.textContent = name;
    var val = svg('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-size': 13 }, { fill: 'var(--ink-soft)', fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    var dist = svg('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700 }, { fill: 'var(--accent-ink)', fontFamily: 'var(--font-mono)', pointerEvents: 'none' });
    g.appendChild(hit); g.appendChild(body); g.appendChild(lab); g.appendChild(val); g.appendChild(dist);
    g.addEventListener('click', function () { pick(i); });
    nodeLayer.appendChild(g);
    return { g: g, body: body, lab: lab, val: val, dist: dist };
  });

  /* keyboard and screen-reader path to the same choice: one button per node */
  var pickRow = html('div', 'viz-controls');
  pickRow.setAttribute('role', 'group');
  pickRow.setAttribute('aria-label', 'בחירת צומת להצגת המרחקים שלו');
  pickRow.appendChild(html('span', 'viz-label', 'צומת:'));
  var pickBtns = NAMES.map(function (name, i) {
    var b = html('button', 'viz-btn', name);
    b.type = 'button';
    b.dir = 'ltr';
    b.style.minWidth = '40px';
    b.style.padding = '.42rem .6rem';
    b.addEventListener('click', function () { pick(i); });
    pickRow.appendChild(b);
    return b;
  });

  var note = html('p', 'viz-note');
  note.setAttribute('aria-live', 'polite');

  var actions = html('div', 'viz-controls');
  var reset = html('button', 'viz-btn', 'איפוס לדוגמת ההרצאה');
  reset.type = 'button';
  reset.addEventListener('click', function () {
    state.graph = START.graph; state.measure = START.measure; state.pick = START.pick; render();
  });
  actions.appendChild(reset);

  root.appendChild(graphRow);
  root.appendChild(measureRow);
  root.appendChild(stage);
  root.appendChild(pickRow);
  root.appendChild(note);
  root.appendChild(actions);

  function pick(i) { state.pick = state.pick === i ? null : i; render(); }

  function score(a, i) {
    if (state.measure === 'degree') return a.deg[i];
    if (state.measure === 'closeness') return 1 / a.sum[i];
    return a.btw[i];
  }
  function shown(a, i) {
    if (state.measure === 'degree') return String(a.deg[i]);
    if (state.measure === 'closeness') return '1/' + a.sum[i];
    return String(a.btw[i]);
  }

  function render() {
    var g = GRAPHS[state.graph], a = analyse(g);
    Object.keys(graphBtns).forEach(function (k) { graphBtns[k].setAttribute('aria-pressed', String(k === state.graph)); });
    Object.keys(measureBtns).forEach(function (k) { measureBtns[k].setAttribute('aria-pressed', String(k === state.measure)); });
    pickBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === state.pick)); });

    /* the line only needs a strip of the canvas; crop to it so its nodes stay large on a phone */
    plot.setAttribute('viewBox', state.graph === 'line' ? '0 ' + (H / 2 - 50) + ' ' + W + ' 100' : '0 0 ' + W + ' ' + H);
    while (edgeLayer.firstChild) edgeLayer.removeChild(edgeLayer.firstChild);
    g.edges.forEach(function (e) {
      var p = g.pos[e[0]], q = g.pos[e[1]];
      edgeLayer.appendChild(svg('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, { stroke: 'var(--line)', strokeWidth: 3 }));
    });

    var scores = NAMES.map(function (_, i) { return score(a, i); });
    var max = Math.max.apply(null, scores);
    NAMES.forEach(function (_, i) {
      var n = nodes[i], p = g.pos[i];
      n.g.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')');
      var k = max > 0 ? scores[i] / max : 0;
      var top = max > 0 && Math.abs(scores[i] - max) < 1e-9;
      n.body.style.transform = 'scale(' + (0.6 + 0.4 * k).toFixed(3) + ')';
      n.body.style.fill = top ? 'var(--hl)' : 'var(--surface-2)';
      n.lab.style.fill = top ? 'var(--hl-ink)' : 'var(--ink)';
      n.body.style.strokeWidth = i === state.pick ? 3.5 : 1.5;
      n.body.style.stroke = i === state.pick ? 'var(--accent)' : 'var(--ink)';
      /* the score sits outside the node, the distance (when a node is picked) on the other side */
      var vx = 0, vy = -30, dx = 0, dy = 40;
      if (state.graph === 'star' && i === 0) { vy = 40; dy = -28; }
      else if (state.graph !== 'line') {
        var ux = p[0] - W / 2, uy = p[1] - H / 2, len = Math.sqrt(ux * ux + uy * uy);
        ux /= len; uy /= len;
        vx = ux * 36; vy = uy * 34 + 4; dx = -ux * 36; dy = -uy * 34 + 4;
      }
      n.val.setAttribute('x', vx.toFixed(1)); n.val.setAttribute('y', vy.toFixed(1));
      n.dist.setAttribute('x', dx.toFixed(1)); n.dist.setAttribute('y', dy.toFixed(1));
      n.val.textContent = shown(a, i);
      if (state.pick !== null && i !== state.pick) {
        n.dist.textContent = 'd=' + a.dist[state.pick][i];
      } else {
        n.dist.textContent = '';
      }
    });

    if (state.pick !== null) {
      var i = state.pick, ds = [];
      NAMES.forEach(function (_, j) { if (j !== i) ds.push(a.dist[i][j]); });
      ds.sort(function (x, y) { return x - y; });
      note.textContent = NAMES[i] + ': המרחקים לשאר הצמתים הם ' + ds.join(', ') + '. הסכום ' + a.sum[i] +
        ', ולכן הקרבה 1/' + a.sum[i] + '. דרגה ' + a.deg[i] + ', תיווך ' + a.btw[i] + '.';
    } else {
      var leaders = NAMES.filter(function (_, i) { return Math.abs(scores[i] - max) < 1e-9; });
      var lead = leaders.length === 7 ? 'כל הצמתים שווים' : 'הכי מרכזי: ' + leaders.join(', ');
      var hint = '';
      if (state.graph === 'line' && state.measure === 'degree') hint = ' בדרגה כל הצמתים מ-B עד F שווים (2), ואין מנצח אחד. החליפו ל"קרבה" ול"תיווך" וראו מי מנצח.';
      else if (state.graph === 'line') hint = ' הצומת האמצעי D מנצח, למרות שהדרגה שלו כמו של B.';
      else if (state.graph === 'cycle') hint = ' במעגל אין צומת מיוחד, ולכן כל מדד נותן לכולם אותו ערך.';
      else hint = ' המרכז של הכוכב מנצח בכל שלושת המדדים.';
      note.textContent = lead + ' (לפי ' + MEASURES[state.measure].label + ').' + hint + ' בחרו צומת כדי לראות את המרחקים שלו.';
    }
  }

  render();
})();
