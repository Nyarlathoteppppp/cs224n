/* LSTM 的三个门 (N06 p13–p14; T06 [28:25]–[43:10]; TW06 [52:00]–[63:15]). One memory dimension, so every wire
 * carries a single number. (1) A cell drawn after Olah's picture: the reader sets the forget/input/output gates,
 * the candidate and the old cell; c = f·c_old + i·c̃, h = o·tanh(c). (2) How long a fact written at step 1 survives:
 * LSTM cell with constant forget gate f and no new input, against a plain RNN h(t) = tanh(w·h(t−1)).
 * The values are chosen by the reader (课件外); the update rule is the official one. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, slider, fmt, clear, texHTML } = C.dom;

  function mount(el) {
    let f = 0.9, i = 0.3, o = 0.8, cand = 0.6, cOld = 1.0, keepF = 0.95, w = 0.9;
    const W = 760, H = 250;
    const svg = s('svg', { class: 'viz-svg lc-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'LSTM 单元' });
    const eq = h('div.lc-eq');
    const mk = (label, min, max, val, set) => slider(label, { min, max, step: 0.05, value: val, format: (v) => fmt(v, 2), onInput: (v) => { set(v); render(); } });
    const gates = h('div.lc-sliders',
      mk('遗忘门 f（保留多少）', 0, 1, f, (v) => { f = v; }),
      mk('输入门 i（写入多少）', 0, 1, i, (v) => { i = v; }),
      mk('输出门 o（读出多少）', 0, 1, o, (v) => { o = v; }),
      mk('候选记忆 c̃', -1, 1, cand, (v) => { cand = v; }),
      mk('原记忆 c(t−1)', -2, 2, cOld, (v) => { cOld = v; }));
    const chart = s('svg', { class: 'viz-svg lc-chart', viewBox: '0 0 820 210', role: 'img', 'aria-label': '记忆能保存多少步' });
    const chartNote = h('div.lc-note');
    const keep = h('div.lc-sliders',
      slider('LSTM 的遗忘门 f', { min: 0.5, max: 1, step: 0.01, value: keepF, format: (v) => fmt(v, 2), onInput: (v) => { keepF = v; renderChart(); } }),
      slider('普通 RNN 的权重 w', { min: 0.5, max: 2.5, step: 0.05, value: w, format: (v) => fmt(v, 2), onInput: (v) => { w = v; renderChart(); } }));
    el.append(svg, gates, eq, h('h4.vg-h', '单条信息能留住多少步'), h('p.viz-note', '假设第 1 步存入数值 1，后续不再输入新内容。LSTM 每步只把旧值乘上遗忘门 f；普通 RNN 每步则整体改写为 h ← tanh(w · h)（这里只取单个分量并用 tanh 替代 sigmoid，属于课件外的直观简化）。'), keep, chart, chartNote);

    function wire(x1, y1, x2, y2, cls) { return s('line', { x1, y1, x2, y2, class: 'lc-wire ' + (cls || '') }); }
    function node(x, y, label, cls) {
      return s('g', { class: 'lc-node ' + (cls || '') }, s('circle', { cx: x, cy: y, r: 15 }), s('text', { x, y: y + 5, text: label }));
    }
    function gate(x, y, name, val, cls) {
      const g = s('g', { class: 'lc-gate ' + cls });
      g.append(s('rect', { x: x - 26, y: y - 15, width: 52, height: 30, rx: 6 }));
      g.append(s('rect', { x: x - 24, y: y + 9, width: 48 * Math.max(0, Math.min(1, val)), height: 4, rx: 2, class: 'lc-fill' }));
      g.append(s('text', { x, y: y + 4, text: name }));
      return g;
    }
    function val(x, y, v, cls) { return s('text', { x, y, class: 'lc-val ' + (cls || ''), text: fmt(v, 2) }); }

    function render() {
      const c = f * cOld + i * cand, hNew = o * Math.tanh(c);
      clear(svg);
      // cell line (top)
      svg.append(wire(40, 50, 720, 50, 'is-cell'));
      svg.append(s('text', { x: 40, y: 36, class: 'lc-name', text: 'c(t−1)' }), val(40, 74, cOld, 'is-cell'));
      svg.append(node(250, 50, '×', 'is-f'), node(430, 50, '+', 'is-plus'));
      svg.append(s('text', { x: 720, y: 36, class: 'lc-name end', text: 'c(t)' }), val(720, 74, c, 'is-cell end'));
      // forget gate
      svg.append(wire(250, 65, 250, 150, 'is-f'), gate(250, 165, 'σ → f', f, 'is-f'), val(272, 112, f, 'is-f'));
      // input gate and candidate
      svg.append(node(430, 120, '×', 'is-i'), wire(430, 105, 430, 65, 'is-i'), val(452, 92, i * cand, 'is-i'));
      svg.append(wire(380, 150, 420, 128, 'is-i'), gate(370, 165, 'σ → i', i, 'is-i'));
      svg.append(wire(490, 150, 440, 128, 'is-c'), gate(500, 165, 'tanh → c̃', (cand + 1) / 2, 'is-c'), val(530, 132, cand, 'is-c'));
      // output
      svg.append(wire(610, 50, 610, 95, 'is-cell'), node(610, 110, 'tanh', 'is-tanh'), wire(610, 125, 610, 150, ''));
      svg.append(node(610, 165, '×', 'is-o'), wire(660, 165, 625, 165, 'is-o'), gate(690, 165, 'σ → o', o, 'is-o'));
      svg.append(wire(610, 180, 610, 225, 'is-h'), s('text', { x: 622, y: 222, class: 'lc-name', text: 'h(t)' }), val(660, 222, hNew, 'is-h'));
      // inputs
      svg.append(s('text', { x: 40, y: 222, class: 'lc-name', text: 'h(t−1)、x(t) → 计算三门与 c̃' }));
      clear(eq);
      eq.append(h('div', { html: texHTML('c^{(t)} = \\htmlClass{lc-tf}{f}\\,c^{(t-1)} + \\htmlClass{lc-ti}{i}\\,\\tilde c = ' + fmt(f, 2) + '\\times' + fmt(cOld, 2) + ' + ' + fmt(i, 2) + '\\times' + fmt(cand, 2) + ' = ' + fmt(c, 3)) }),
        h('div', { html: texHTML('h^{(t)} = \\htmlClass{lc-to}{o}\\,\\tanh(c^{(t)}) = ' + fmt(o, 2) + '\\times\\tanh(' + fmt(c, 3) + ') = ' + fmt(hNew, 3)) }),
        h('div.viz-note', f > 0.95 && i < 0.05 ? '此时遗忘门全开、输入门关闭：旧记忆几乎原封不动地传递下去，LSTM 借此实现长距离留存。' : f < 0.05 ? '此时遗忘门关闭：旧记忆被彻底清空，单元里只保留刚写入的新内容。' : '旧记忆按比例 f 留下一部分，新候选内容按比例 i 混入；注意二者直接相加，而非相乘。'));
    }

    function renderChart() {
      const N = 20, x0 = 50, dx = 34, y0 = 180, hgt = 150;
      const lstm = [1], rnn = [1];
      for (let t = 1; t < N; t++) { lstm.push(keepF * lstm[t - 1]); rnn.push(Math.tanh(w * rnn[t - 1])); }
      clear(chart);
      [0, 0.5, 1].forEach((v) => {
        chart.append(s('line', { x1: x0 - 8, y1: y0 - v * hgt, x2: x0 + (N - 1) * dx + 8, y2: y0 - v * hgt, class: 'vg-grid' + (v === 1 ? ' is-one' : '') }));
        chart.append(s('text', { x: x0 - 12, y: y0 - v * hgt + 4, class: 'vg-tick', text: String(v) }));
      });
      const path = (arr) => arr.map((v, t) => (t ? 'L' : 'M') + (x0 + t * dx) + ',' + (y0 - Math.max(0, Math.min(1.1, v)) * hgt)).join(' ');
      chart.append(s('path', { d: path(rnn), class: 'lc-line is-rnn' }), s('path', { d: path(lstm), class: 'lc-line is-lstm' }));
      lstm.forEach((v, t) => chart.append(s('circle', { cx: x0 + t * dx, cy: y0 - Math.min(1.1, v) * hgt, r: 3, class: 'lc-dot is-lstm' })));
      rnn.forEach((v, t) => chart.append(s('circle', { cx: x0 + t * dx, cy: y0 - Math.max(0, Math.min(1.1, v)) * hgt, r: 3, class: 'lc-dot is-rnn' })));
      for (let t = 0; t < N; t += 3) chart.append(s('text', { x: x0 + t * dx, y: y0 + 18, class: 'vg-step', text: '第 ' + (t + 1) + ' 步' }));
      // legends to the right of the last points, pushed apart when the two values are close
      let yl = y0 - Math.min(1.1, lstm[N - 1]) * hgt + 4, yr = y0 - Math.max(0, Math.min(1.1, rnn[N - 1])) * hgt + 4;
      if (Math.abs(yl - yr) < 15) { const mid = (yl + yr) / 2, up = lstm[N - 1] >= rnn[N - 1]; yl = mid + (up ? -8 : 8); yr = mid + (up ? 8 : -8); }
      chart.append(s('text', { x: x0 + (N - 1) * dx + 10, y: yl, class: 'lc-legend is-lstm', text: 'LSTM：' + fmt(lstm[N - 1], 3) }));
      chart.append(s('text', { x: x0 + (N - 1) * dx + 10, y: yr, class: 'lc-legend is-rnn', text: '普通 RNN：' + fmt(rnn[N - 1], 3) }));
      chart.append(s('text', { x: x0 - 30, y: 13, class: 'lc-ytitle', text: '信息剩余量（第 1 步初始为 1）' }));
      clear(chartNote);
      chartNote.append('走到第 20 步，LSTM 仍留存 ' + fmt(lstm[N - 1], 3) + '（即 f 的 19 次方），普通 RNN 只剩 ' + fmt(rnn[N - 1], 3) + '。');
      chartNote.append(keepF === 1 ? '当遗忘门等于 1，这条记忆会毫无衰减地向后传递。' : w > 1
        ? '当普通 RNN 的权重 w 大于 1，数值不会跌向 0，而是收敛到某个仅取决于 w 的稳定值：无论第 1 步写进 1 还是 0.3，最终都会落到几乎相同的数，原本的幅度已在反复改写中丢失（仅剩符号）。曲线数值高，并不代表它记住了最初的输入。'
        : '普通 RNN 每步先乘 w 再经 tanh 压缩，初始信号迅速衰减。');
      chartNote.append(' 如果只沿着图里的记忆直通线做反向传播，且把门值视作常数，那么 c(20) 对 c(1) 的偏导恰好是 f 的 19 次方，中间不经过循环权重矩阵的连乘。但真实 LSTM 的各个门还受 h(t−1) 影响，完整梯度必须把这些支路一并算上，因此 f 的连乘并非完整梯度，也不能保证梯度绝不消失或爆炸。');
    }
    render(); renderChart();
  }

  C.viz.register('lstm-cell', { title: 'LSTM 单元的三个门', mount });
})(window);
