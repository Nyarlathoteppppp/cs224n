/* 为什么要取对数：(1) many probabilities multiplied in real floating point underflow to 0, their logs added do not;
 * (2) exp maps any number to a positive one; (3) −log p as a penalty. All values are computed live. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, slider } = C.dom;

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
  function sci(v) {
    if (v === 0) return '0';
    // the mantissa from the logarithm: v / 10^e would divide by 0 below 1e-323
    const lg = Math.log10(Math.abs(v));
    let e = Math.floor(lg), m = Math.sign(v) * Math.pow(10, lg - e);
    if (Math.abs(m) >= 9.995) { m /= 10; e += 1; }
    return e >= -3 && e <= 3 ? String(+v.toPrecision(4)) : m.toFixed(2) + ' × 10' + sup(e);
  }
  const f3 = (v) => v.toFixed(3).replace('-', '−');

  /** A small function plot with a movable point. */
  function plot({ fn, xd, yd, label, cls, xname, yname, readAt }) {
    const W = 340, H = 236, P = { l: 34, r: 10, t: 10, b: 42 };
    const X = (x) => P.l + (x - xd[0]) / (xd[1] - xd[0]) * (W - P.l - P.r);
    const Y = (y) => H - P.b - (Math.min(Math.max(y, yd[0]), yd[1] * 1.2) - yd[0]) / (yd[1] - yd[0]) * (H - P.t - P.b);
    const pts = [];
    for (let i = 0; i <= 300; i++) {
      const x = xd[0] + (xd[1] - xd[0]) * i / 300, y = fn(x);
      if (Number.isFinite(y)) pts.push(X(x).toFixed(1) + ',' + Y(y).toFixed(1));
    }
    const dot = s('circle', { r: 6, class: 'el-dot ' + cls });
    const vx = s('line', { class: 'el-guide' }), hy = s('line', { class: 'el-guide' });
    const txt = s('text', { class: 'el-val ' + cls });
    const ticks = (d, axis) => {
      const out = [];
      for (let v = Math.ceil(d[0]); v <= d[1]; v += (d[1] - d[0] > 8 ? 5 : 1)) {
        out.push(axis === 'x'
          ? s('text', { x: X(v), y: H - P.b + 16, class: 'el-tick' }, String(v).replace('-', '−'))
          : s('text', { x: X(Math.max(0, xd[0])) - 6, y: Y(v), class: 'el-tick', style: 'text-anchor:end', 'dominant-baseline': 'central' }, String(v)));
      }
      return out;
    };
    const clip = 'el-clip-' + Math.random().toString(36).slice(2, 8);
    const svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'viz-svg', role: 'img', 'aria-label': label },
      s('defs', s('clipPath', { id: clip }, s('rect', { x: P.l, y: P.t, width: W - P.l - P.r, height: H - P.t - P.b }))),
      s('line', { x1: P.l, y1: Y(0), x2: W - P.r, y2: Y(0), class: 'el-axis' }),
      s('line', { x1: X(Math.max(0, xd[0])), y1: P.t, x2: X(Math.max(0, xd[0])), y2: H - P.b, class: 'el-axis' }),
      ticks(xd, 'x'), ticks(yd, 'y'),
      s('text', { x: (P.l + W - P.r) / 2, y: H - 4, class: 'el-axname', 'text-anchor': 'middle' }, xname),
      s('text', { x: X(Math.max(0, xd[0])) + 6, y: P.t + 4, class: 'el-axname', 'dominant-baseline': 'hanging' }, yname),
      s('g', { 'clip-path': 'url(#' + clip + ')' }, s('polyline', { points: pts.join(' '), class: 'el-curve ' + cls }), vx, hy),
      dot, txt);
    svg.place = (x, text) => {
      const y = fn(x), cy = Y(y);
      dot.setAttribute('cx', X(x)); dot.setAttribute('cy', cy);
      vx.setAttribute('x1', X(x)); vx.setAttribute('x2', X(x)); vx.setAttribute('y1', Y(0)); vx.setAttribute('y2', cy);
      hy.setAttribute('x1', X(Math.max(0, xd[0]))); hy.setAttribute('x2', X(x)); hy.setAttribute('y1', cy); hy.setAttribute('y2', cy);
      // the reading sits in the plot's empty top corner (readAt), clear of the curve, the ticks and the axis name
      const left = readAt === 'left';
      txt.setAttribute('x', left ? X(xd[0]) + 6 : W - P.r - 4); txt.setAttribute('y', P.t + 34);
      txt.style.textAnchor = left ? 'start' : 'end';
      txt.textContent = text;
    };
    // The range input remains available for keyboard use and mirrors every drag.
    svg.bindSlider = (control) => {
      let pointer = null;
      function update(event) {
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const fraction = (point.x - P.l) / (W - P.l - P.r);
        control.input.value = xd[0] + fraction * (xd[1] - xd[0]);
        control.input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      dot.classList.add('el-draggable');
      svg.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || pointer !== null) return;
        pointer = event.pointerId;
        svg.setPointerCapture(pointer);
        update(event);
      });
      svg.addEventListener('pointermove', (event) => {
        if (event.pointerId === pointer) update(event);
      });
      svg.addEventListener('lostpointercapture', () => { pointer = null; });
    };
    return svg;
  }

  function mount(el) {
    /* 1. product vs sum of logs */
    let p = 0.3, T = 10;
    const prodOut = h('div.el-big'), sumOut = h('div.el-big'), verdict = h('p.viz-note.el-verdict');
    const sP = slider('每一步的概率 p', { min: 0.01, max: 0.99, step: 0.01, value: p, format: (v) => v.toFixed(2), onInput: (v) => { p = v; renderProd(); } });
    const sT = slider('词数 T', { min: 1, max: 500, step: 1, value: T, format: String, onInput: (v) => { T = v; renderProd(); } });
    function renderProd() {
      let prod = 1, sum = 0;
      for (let i = 0; i < T; i++) { prod *= p; sum += Math.log(p); }   // literally what a computer would do
      prodOut.innerHTML = '<span class="el-k">概率连乘 p × p × … × p</span><span class="el-v' + (prod === 0 ? ' under' : '') + '">' + (prod === 0 ? '0（已下溢）' : sci(prod) + (prod < 2.2e-308 ? '<small>（有效位数开始减少）</small>' : '')) + '</span>';
      sumOut.innerHTML = '<span class="el-k">先取 log 再相加 log p + … + log p</span><span class="el-v">' + f3(sum) + '</span>';
      verdict.textContent = prod === 0
        ? '连乘值已跌破计算机能记下的最小正数，直接归零：不同句子的概率全变成 0，根本分不出大小；改用 log 相加的一侧仍是正常数值。'
        : '试着调大 T 或调小 p，观察连乘缩得多快；当 p = 0.1、T 到 324 就会归零，而 log 求和一侧只是匀速变成更小的负数。';
    }

    /* 2. exp makes everything positive */
    let x = 1;
    const expPlot = plot({ fn: Math.exp, xd: [-4, 3], yd: [0, 20], label: 'y = exp(x) 的曲线', cls: 'exp', xname: '分数 x', yname: 'exp(x)', readAt: 'left' });
    const sX = slider('分数 x', { min: -4, max: 3, step: 0.1, value: x, format: (v) => v.toFixed(1).replace('-', '−'), onInput: (v) => { x = v; renderExp(); } });
    expPlot.bindSlider(sX);
    function renderExp() { expPlot.place(x, 'exp(' + x.toFixed(1).replace('-', '−') + ') = ' + sci(Math.exp(x))); }

    /* 3. −log p as a penalty */
    let q = 0.5;
    const nlPlot = plot({ fn: (v) => -Math.log(v), xd: [0, 1], yd: [0, 5], label: 'y = −log p 的曲线', cls: 'nll', xname: '概率 p', yname: '−log p', readAt: 'right' });
    const sQ = slider('正确答案的概率 p', { min: 0.01, max: 1, step: 0.01, value: q, format: (v) => v.toFixed(2), onInput: (v) => { q = v; renderNll(); } });
    nlPlot.bindSlider(sQ);
    function renderNll() { nlPlot.place(q, '−log ' + q.toFixed(2) + ' = ' + f3(-Math.log(q) + 0)); }

    el.append(
      h('div.el-section', h('div.el-title', '① 连乘会下溢（小到归零），取 log 不会'), h('div.viz-row', sP, sT), h('div.el-pair', prodOut, sumOut), verdict),
      h('div.el-two',
        h('div.el-section', h('div.el-title', '② exp：任意分数都转为正数'), h('div.viz-row', sX), expPlot,
          h('p.viz-note', '整条曲线恒在横轴上方；分数越高，输出越大。')),
        h('div.el-section', h('div.el-title', '③ 负对数：概率越低，惩罚越重'), h('div.viz-row', sQ), nlPlot,
          h('p.viz-note', 'p = 1 时惩罚归零；p 逼近 0 时，惩罚会无限增大。'))));
    renderProd(); renderExp(); renderNll();
  }

  C.viz.register('exp-log', { title: '为何要改用对数', mount });
})(window);
