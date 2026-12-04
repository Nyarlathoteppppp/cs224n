/* 为什么要除以 √d (L05 p59; T08 [56:27]; N07 p12): random query and key vectors with standard-normal entries
 * (fixed seed, 课件外). Left: the spread of 300 dot products grows like √d. Right: 300 queries, each against 8 keys;
 * the average of the largest softmax weight rises with d unscaled and stays near 0.35 scaled. One query alone jumps
 * around too much to show the trend. The bars show the query whose largest weights are closest to the averages.
 * Uses js/core/optim.js rng and gaussian, js/core/prob.js softmax and std; the same numbers are in tests/core.test.js. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, slider, fmt, clear } = C.dom;
  const OPT = C.core.optim, P = C.core.prob, L = C.core.linalg;

  const DIMS = [2, 4, 8, 16, 32, 64, 128, 256, 512];

  const TRIALS = 300, cache = {};
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  function sample(dim, seed) {
    if (cache[dim]) return cache[dim];
    const r = OPT.rng(seed);
    const vec = () => Array.from({ length: dim }, () => OPT.gaussian(r));
    const pairs = Array.from({ length: 300 }, () => L.dot(vec(), vec()));
    const trials = Array.from({ length: TRIALS }, () => { const q = vec(); return Array.from({ length: 8 }, () => L.dot(q, vec())); });
    const top = trials.map((sc) => Math.max(...P.softmax(sc)));
    const topS = trials.map((sc) => Math.max(...P.softmax(sc.map((v) => v / Math.sqrt(dim)))));
    const mean = avg(top), meanS = avg(topS);
    let best = 0;
    top.forEach((t, i) => { if (Math.abs(t - mean) + Math.abs(topS[i] - meanS) < Math.abs(top[best] - mean) + Math.abs(topS[best] - meanS)) best = i; });
    return (cache[dim] = { pairs, scores: trials[best], mean, meanS });
  }

  function mount(el) {
    let di = 5, scaled = false;
    const svgL = s('svg', { class: 'viz-svg', viewBox: '0 0 360 220', role: 'img', 'aria-label': '点积的分布' });
    const svgR = s('svg', { class: 'viz-svg', viewBox: '0 0 360 220', role: 'img', 'aria-label': 'softmax 后的权重' });
    const note = h('div.vg-note');
    const sd = slider('单头 query / key 维度 dₖ', { min: 0, max: DIMS.length - 1, step: 1, value: di, format: (v) => String(DIMS[v]), onInput: (v) => { di = v; render(); } });
    const cb = h('label.as-check', h('input', { type: 'checkbox', onchange: (e) => { scaled = e.target.checked; render(); } }), ' 将分数除以 √(向量维度)（缩放）');
    el.append(h('p.viz-note', 'dₖ 表示单个注意力头的维度；若模型总维度为 d、共有 h 个头，则 dₖ = d/h。此处缩放除以 √dₖ，而非再除以 √(dₖ/h)。'), h('div.viz-row', sd, cb), h('div.sc2-grid', h('figure.sa-fig', h('figcaption', '300 对随机向量的点积（除以 √dₖ 之前）：横轴为点积数值，每柱宽 4，柱越高表示落入该区间的点积越多（按最高柱缩放高度；超出 ±60 的归入最外侧两柱）。柱群摊得越宽，点积越容易远离 0。'), svgL),
      h('figure.sa-fig', h('figcaption', '单个 query 对 8 个 key 的 softmax 权重（从 300 个随机 query 中选取最具代表性的一组绘制）'), svgR)), note);

    function render() {
      const d = DIMS[di], { pairs, scores, mean, meanS } = sample(d, 7);
      const sdv = P.std(pairs);
      // left: histogram on a fixed axis −60 … 60
      clear(svgL);
      const lo = -60, hi = 60, bins = 30, bw = (hi - lo) / bins, counts = new Array(bins).fill(0);
      pairs.forEach((v) => { const k = Math.floor((Math.max(lo, Math.min(hi - 1e-9, v)) - lo) / bw); counts[k] += 1; });
      const maxC = Math.max(...counts);
      counts.forEach((c, k) => svgL.append(s('rect', { x: 20 + k * 10.6, y: 190 - 160 * c / maxC, width: 9.6, height: 160 * c / maxC, class: 'sc2-bar' })));
      svgL.append(s('line', { x1: 20, y1: 190, x2: 340, y2: 190, class: 'vg-grid is-one' }));
      [-60, -30, 0, 30, 60].forEach((v) => svgL.append(s('text', { x: 20 + (v - lo) / (hi - lo) * 318, y: 206, class: 'vg-tick mid', style: 'fill:var(--muted)', text: String(v) })));
      svgL.append(s('text', { x: 340, y: 22, class: 'vg-tick', text: '标准差 ≈ ' + fmt(sdv, 1) + '（√dₖ = ' + fmt(Math.sqrt(d), 1) + '）' }));
      // right: softmax weights
      clear(svgR);
      const w = P.softmax(scores.map((v) => (scaled ? v / Math.sqrt(d) : v)));
      w.forEach((a, k) => {
        svgR.append(s('rect', { x: 30 + k * 40, y: 190 - 160 * a, width: 28, height: 160 * a, class: 'sc2-w' }));
        svgR.append(s('text', { x: 44 + k * 40, y: Math.max(14, 184 - 160 * a), class: 'vg-tick mid', style: 'fill:var(--text-2)', text: fmt(a, 2) }));
        svgR.append(s('text', { x: 44 + k * 40, y: 206, class: 'vg-tick mid', style: 'fill:var(--muted)', text: 'k' + (k + 1) }));
      });
      svgR.append(s('line', { x1: 24, y1: 190, x2: 350, y2: 190, class: 'vg-grid is-one' }));
      clear(note);
      note.append('dₖ = ' + d + ' 时，随机点积的标准差约为 ' + fmt(sdv, 1) + '，接近 √dₖ。这 300 个随机 query 的最大权重均值约为 ' + fmt(scaled ? meanS : mean, 3) + '（' + (scaled ? '已缩放' : '未缩放') + '）。');
      note.append(scaled
        ? '在本实验各分量独立抽样、均值 0 且方差 1 的条件下，除以 √dₖ 可使分数的标准差不随维度放大。此次模拟中最大权重的均值稳定在 0.35 上下，但这并不保证对任意训练后的 query 和 key 都成立。'
        : d >= 16 ? '不做缩放时，各分数之间落差拉大，softmax 会把绝大部分权重压到单个 key 上，其余接近 0，权重随之对分数微调变得迟钝。维度越高越显著（dₖ = 512 时最大权重均值达 0.95）。'
        : '当前维度还低，最大权重尚不算高；试着调大 dₖ，观察它如何逐步走高。');
      const sensitivity = w.reduce((sum, a) => sum + a * (1 - a), 0);
      note.append(h('div', '右图该 query 对应的 Σ αᵢ(1 − αᵢ) = ' + fmt(sensitivity, 3) + '：每一项 αᵢ(1 − αᵢ) 都是该权重关于对应 softmax 输入分数的导数（勾选缩放时即除以 √dₖ 后的分数）。当权重几乎全集中在单一位置时，这些导数趋近于 0；注意这仅针对 softmax 这一环节，并非整个网络的全部梯度都归零。'));
    }
    render();
  }

  C.viz.register('scaling', { title: '为何要除以 √dₖ', mount });
})(window);
