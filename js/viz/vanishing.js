/* 梯度消失与爆炸 (L04 p40–p49; N06 p6–p8): (1) the gradient of the last step's loss travelling back 12 steps,
 * either in the simplified picture (multiply by β at every step, N06's (β_W β_h)^{t−k}) or measured on a small RNN
 * whose W_h is scaled, plus a controlled sigmoid-centre counterexample (js/core/rnn.js gradientReach);
 * bars on a log scale. (2) gradient clipping by norm
 * (js/core/optim.js clipByNorm). Parameters of the small RNN are seeded random numbers (课件外). */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, slider, segmented, fmt, clear } = C.dom;
  const RNN = C.core.rnn, OPT = C.core.optim;

  const T = 12;
  const sci = (v) => {
    if (v === 0) return '0';
    if (!isFinite(v)) return '∞';
    if (v >= 0.01 && v < 1000) return fmt(v, v < 1 ? 3 : 1);
    const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
    return fmt(m, 1) + '×10' + String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  };

  function smallRnn(scale, balanced) {
    // A controlled counterexample: h = sigmoid(4s·h_prev − 2s) stays at 0.5,
    // but dh/dh_prev = 4s·0.25 = s. This is a real RNN, not a hand-drawn gradient.
    if (balanced) return { E: [[0], [0]], Wh: [[4 * scale]], We: [[0]], b1: [-2 * scale], U: [[0], [1]], b2: [0, 0], h0: [0.5] };
    const r = OPT.rng(11), u = () => (r() * 2 - 1);
    const M = (a, b) => Array.from({ length: a }, () => Array.from({ length: b }, u));
    const v = (a) => Array.from({ length: a }, u);
    const p = { E: M(5, 3), Wh: M(4, 4), We: M(4, 3), b1: v(4), U: M(5, 4), b2: v(5), h0: new Array(4).fill(0) };
    p.Wh = p.Wh.map((row) => row.map((x) => x * scale));
    return p;
  }

  function mount(el) {
    let mode = 'beta', beta = 0.5, scale = 1, gLen = 12, thr = 5;
    const W = 760, H = 250, base = 200, x0 = 70, step = 54;
    const legend = h('div.vg-legend', h('span.vg-key'), '适中　', h('span.vg-key.is-tiny'), '低于 0.001：梯度近乎为零　', h('span.vg-key.is-huge'), '超过 1000：发生梯度爆炸');
    const svg = s('svg', { class: 'viz-svg vg-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': '梯度往回传时每一步的大小' });
    const note = h('div.vg-note');
    const sb = slider('每一步乘的系数 β', { min: 0.3, max: 1.6, step: 0.05, value: beta, format: (v) => fmt(v, 2), onInput: (v) => { beta = v; render(); } });
    const ss = slider('把 W_h 放大 / 缩小', { min: 0.2, max: 4, step: 0.1, value: scale, format: (v) => '× ' + fmt(v, 1), onInput: (v) => { scale = v; render(); } });
    const ctl = h('div.viz-row');
    const clipSvg = s('svg', { class: 'viz-svg vg-clip', viewBox: '0 0 240 250', role: 'img', 'aria-label': '梯度裁剪' });
    const clipNote = h('div.vg-note');
    const sg = slider('梯度的长度 ‖g‖', { min: 0.5, max: 20, step: 0.5, value: gLen, format: (v) => fmt(v, 1), onInput: (v) => { gLen = v; renderClip(); } });
    const st = slider('阈值', { min: 1, max: 20, step: 1, value: thr, format: String, onInput: (v) => { thr = v; renderClip(); } });
    el.append(
      h('div.viz-row', segmented([{ value: 'beta', label: '简化：每一步乘 β' }, { value: 'rnn', label: '真实 RNN：随机参数' }, { value: 'balanced', label: '真实 RNN：保持在 sigmoid 中央' }], mode, (v) => { mode = v; render(); }, '模式'), ctl),
      svg, legend, note,
      h('h4.vg-h', '梯度裁剪'),
      h('div.vg-clipwrap', clipSvg, h('div', h('div.viz-row', sg, st), clipNote)));

    function values() {
      if (mode === 'beta') return Array.from({ length: T }, (_, k) => Math.pow(beta, T - 1 - k));
      const p = smallRnn(scale, mode === 'balanced');
      const ids = Array.from({ length: T + 1 }, (_, i) => i % p.E.length);
      const norms = RNN.gradientReach(p, ids);
      const last = norms[norms.length - 1];
      return norms.map((n) => n / last);
    }
    function render() {
      clear(ctl);
      ctl.append(mode === 'beta' ? sb : ss);
      const vals = values();
      // Keep the whole measured range visible: the random RNN reaches far below 10⁻⁶.
      const logs = vals.filter((v) => v > 0).map(Math.log10);
      const low = Math.min(-6, 2 * Math.floor(Math.min(...logs) / 2));
      const high = Math.max(4, 2 * Math.ceil(Math.max(...logs) / 2));
      const y = (v) => base - (Math.log10(v) - low) / (high - low) * (base - 32);
      clear(svg);
      for (let e = low; e <= high; e += 2) {
        svg.append(s('line', { x1: x0 - 10, y1: y(Math.pow(10, e)), x2: W - 20, y2: y(Math.pow(10, e)), class: 'vg-grid' + (e === 0 ? ' is-one' : '') }));
        svg.append(s('text', { x: x0 - 14, y: y(Math.pow(10, e)) + 4, class: 'vg-tick', text: e === 0 ? '1' : '10' + String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) }));
      }
      vals.forEach((v, k) => {
        const x = x0 + 10 + k * step, top = v > 0 ? y(v) : base, bottom = base;
        const cls = v < 1e-3 ? 'is-tiny' : v > 1e3 ? 'is-huge' : '';
        svg.append(s('rect', { x, y: Math.min(top, bottom), width: step - 16, height: Math.abs(bottom - top), class: 'vg-bar ' + cls }));
        svg.append(s('text', { x: x + (step - 16) / 2, y: base + 18, class: 'vg-step', text: 'h(' + (k + 1) + ')' }));
        svg.append(s('text', { x: x + (step - 16) / 2, y: Math.max(14, top - 6), class: 'vg-val', text: sci(v) }));
      });
      svg.append(s('text', { x: W - 20, y: base + 36, class: 'vg-axis', text: '← 梯度从末步损失往回传' }));
      svg.append(s('text', { x: 6, y: 13, class: 'vg-axis', style: 'text-anchor:start', text: '梯度大小（末步 = 1；纵轴为对数刻度，每格差 100 倍）' }));
      clear(note);
      const first = vals[0];
      if (mode === 'beta') {
        note.append('梯度自 h(' + T + ') 回传至 h(1)，共连乘 ' + (T - 1) + ' 次 β，即 β¹¹ = ' + sci(first) + '。');
        note.append(beta < 1 ? '系数小于 1 时连乘会迅速变小，靠前的词几乎收不到该损失的梯度，这就是梯度消失。' : beta > 1 ? '系数大于 1 时连乘会越放越大，即发生梯度爆炸。' : '系数正好等于 1 时幅值保持不变，但实际网络里很难长期维持在这一点。');
      } else if (mode === 'rnn') {
        note.append('这里用随机参数搭了一个 4 维隐状态、sigmoid 激活的小型 RNN（课件外），实测各步 ‖∂J/∂h(k)‖（已按末步归为 1）。回传到 h(1) 时变为末步的 ' + sci(first) + ' 倍。');
        note.append('在这组随机参数下，调大 W_h 会顺带改变每步隐状态，可能把 sigmoid 推向两端几乎平缓的区间、反而拉低斜率。所以单凭 W_h 增大不能断定梯度必增，也不能仅靠这一组实验就以为 sigmoid RNN 不会爆炸；可切到“保持在 sigmoid 中央”看反例。');
      } else {
        note.append('这里构造了一个 1 维 RNN（课件外）：h(t) = sigmoid(4s·h(t−1) − 2s)，初值 h(0) = 0.5，其中 s 取自上方滑块倍数。每步括号内恰好等于 0，隐状态便始终停在 0.5，sigmoid 此处的导数恒为 0.25。');
        note.append('相邻两步的导数正好为 4s × 0.25 = s，回传到 h(1) 的梯度就是末步的 s¹¹ = ' + sci(first) + ' 倍：s < 1 时衰减消失，s = 1 时维持不变，s > 1 时持续放大至爆炸。可见隐状态有界并不妨碍梯度爆炸；但这个特意设计的例子仅证明“可能发生”，不代表常规训练过程。');
      }
    }

    function renderClip() {
      // the chapter's example direction ĝ = [3, 4] / 5; the picture scales so the longer of g and the threshold fills it
      const dir = [0.6, 0.8], R = 210 / Math.max(gLen, thr), cx = 15, cy = 235;
      const g = dir.map((d) => d * gLen), r = OPT.clipByNorm(g, thr);
      clear(clipSvg);
      clipSvg.append(s('defs',
        s('marker', { id: 'vg-a1', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'vg-head-raw' })),
        s('marker', { id: 'vg-a2', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'vg-head-clip' }))));
      clipSvg.append(s('path', { d: 'M' + (cx + thr * R) + ',' + cy + ' A' + thr * R + ',' + thr * R + ' 0 0 0 ' + cx + ',' + (cy - thr * R), class: 'vg-circle' }));
      clipSvg.append(s('text', { x: cx + 6, y: Math.max(12, cy - thr * R - 6), class: 'vg-tick', style: 'text-anchor:start', text: '阈值 ' + thr }));
      const end = (v) => [cx + v[0] * R, cy - Math.abs(v[1]) * R];
      const [ex, ey] = end(g), [kx, ky] = end(r.grad);
      clipSvg.append(s('line', { x1: cx, y1: cy, x2: ex, y2: ey, class: 'vg-raw', 'marker-end': 'url(#vg-a1)' }));
      if (r.clipped) clipSvg.append(s('line', { x1: cx, y1: cy, x2: kx, y2: ky, class: 'vg-clipped', 'marker-end': 'url(#vg-a2)' }));
      clipSvg.append(s('circle', { cx, cy, r: 3, class: 'vg-origin' }));
      clear(clipNote);
      clipNote.append(r.clipped
        ? h('span', 'g = [' + fmt(g[0], 2) + ', ' + fmt(g[1], 2) + ']，‖g‖ = ' + fmt(r.norm, 1) + ' ≥ 阈值 ' + thr + '：将其乘以 ' + thr + ' / ' + fmt(r.norm, 1) + ' = ' + fmt(thr / r.norm, 3) + '，保持方向不变，把长度压回 ' + thr + '（绿色）：[' + fmt(r.grad[0], 2) + ', ' + fmt(r.grad[1], 2) + ']。更新方向没变，只是这一步迈出的幅度收小了。')
        : h('span', '‖g‖ = ' + fmt(r.norm, 1) + ' 低于阈值 ' + thr + '：保持原梯度不变。'));
    }
    render(); renderClip();
  }

  C.viz.register('vanishing', { title: '梯度消失与爆炸', mount });
})(window);
