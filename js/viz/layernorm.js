/* LayerNorm (L05 p62; T08 [60:49]–[66:31]; N07 p11–p12): one word vector x goes through three stages, drawn as
 * bars: subtract its own mean, divide by its own standard deviation, multiply by γ and add β. A second word's
 * vector sits next to it to show that the statistics never mix across words. The vectors are made up (课件外);
 * the computation is js/core/attention.js layerNorm. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, slider, segmented, fmt, clear } = C.dom;
  const ATT = C.core.attention, P = C.core.prob;

  const WORDS = { A: { name: '词 A', x: [2, -1, 4, 7] }, B: { name: '词 B', x: [0.1, 0.3, -0.2, 0.2] } };

  function mount(el) {
    let stage = 0, gamma = 1, beta = 0;
    const svg = s('svg', { class: 'viz-svg', viewBox: '0 0 760 250', role: 'img', 'aria-label': '层归一化' });
    const note = h('div.vg-note');
    const sg = slider('γ（每一维相同，课件里可以每一维不同）', { min: 0.5, max: 3, step: 0.1, value: gamma, format: (v) => fmt(v, 1), onInput: (v) => { gamma = v; render(); } });
    const sb = slider('β', { min: -2, max: 2, step: 0.1, value: beta, format: (v) => fmt(v, 1), onInput: (v) => { beta = v; render(); } });
    el.append(h('div.viz-row', segmented([{ value: 0, label: '原始向量' }, { value: 1, label: '① 减去均值' }, { value: 2, label: '② 除以标准差' }, { value: 3, label: '③ 乘 γ 加 β' }], stage, (v) => { stage = v; render(); }, '步骤')), h('div.viz-row', sg, sb), svg, note);

    function values(x) {
      const mu = P.mean(x), sigma = x.reduce((a, v) => a + (v - mu) * (v - mu), 0) / x.length;
      const g = x.map(() => gamma), b = x.map(() => beta);
      const out = ATT.layerNorm(x, g, b, 0).output;
      if (stage === 0) return { v: x, mu, sigma };
      if (stage === 1) return { v: x.map((t) => t - mu), mu, sigma };
      if (stage === 2) return { v: x.map((t) => (t - mu) / Math.sqrt(sigma)), mu, sigma };
      return { v: out, mu, sigma };
    }
    function panel(word, x0) {
      // 12 px per unit around y = 120: the largest value (7) and the most negative one the sliders allow (−6.8) both fit
      const r = values(word.x), scale = 12, base = 120;
      const g = s('g');
      g.append(s('text', { x: x0 + 150, y: 18, class: 'sl-title', style: 'text-anchor:middle', text: word.name + '：x = [' + word.x.join(', ') + ']' }));
      g.append(s('line', { x1: x0, y1: base, x2: x0 + 300, y2: base, class: 'vg-grid is-one' }));
      r.v.forEach((v, i) => {
        const hgt = Math.max(-96, Math.min(96, v * scale));
        g.append(s('rect', { x: x0 + 20 + i * 70, y: hgt >= 0 ? base - hgt : base, width: 46, height: Math.abs(hgt), class: 'ln-bar' + (v < 0 ? ' is-neg' : '') }));
        g.append(s('text', { x: x0 + 43 + i * 70, y: hgt >= 0 ? base - hgt - 6 : base - hgt + 14, class: 'vg-tick mid', style: 'fill:var(--text)', text: fmt(v, 2) }));
        g.append(s('text', { x: x0 + 43 + i * 70, y: 244, class: 'vg-tick mid', style: 'fill:var(--muted)', text: '第 ' + (i + 1) + ' 维' }));
      });
      return { g, r };
    }
    function render() {
      clear(svg);
      const a = panel(WORDS.A, 20), b = panel(WORDS.B, 420);
      svg.append(a.g, b.g, s('line', { x1: 380, y1: 30, x2: 380, y2: 220, class: 'vg-grid' }));
      clear(note);
      const r = a.r, rb = b.r;
      sg.input.disabled = sb.input.disabled = stage !== 3;   // γ and β only act in step ③
      const text = [
        '一个词向量的 d 个分量各有高低。层归一化只靠该向量自身的 d 个数算出统计量。',
        '先算词 A 的均值 μ = (2 − 1 + 4 + 7) / 4 = ' + fmt(r.mu, 2) + '，各维减去该均值后中心归 0；词 B 用自身的均值 μ = ' + fmt(rb.mu, 2) + ' 单独平移，两词互不干扰。',
        '再算词 A：各维离均值之差的平方求平均，得方差 σ = ' + fmt(r.sigma, 2) + '，开方得标准差 √σ ≈ ' + fmt(Math.sqrt(r.sigma), 3) + '。各维同除该标准差后，平方均值恰为 1。词 B 按自身的方差 σ = ' + fmt(rb.sigma, 3) + '（对应标准差 ≈ ' + fmt(Math.sqrt(rb.sigma), 3) + '）缩放：原本偏小的数值也被拉到了同等量级。',
        '最后乘上可学习参数 γ、加上 β。本演示让各维共用同一个 γ 与 β，故输出均值等于 β、标准差等于 γ；当 γ=1、β=0 时，模型保持均值0与方差1。真实模型中各维的 γ、β 可以不同，不能直接套用这一结论。',
      ][stage];
      note.append(text);
      note.append(h('div.viz-note', '为与正文手算一致，这里设 ε = 0（两组输入方差均非零）。各步共用同一线性刻度：每 1 单位占 12 像素柱长，蓝正红负。'));
    }
    render();
  }

  C.viz.register('layernorm', { title: 'LayerNorm', mount });
})(window);
