/* 注意力每一步算了什么 (L05 p25–p37): seq2seq with attention on “il a m’ entarté” → “he hit me with a pie”.
 * Each decoder step is shown in four stages: dot-product scores → softmax → weighted sum of encoder states →
 * preset output-word label; after the sixth step the computed weights form the alignment heatmap.
 * Encoder states h_j and decoder states s_t are made-up 3-number vectors (课件外); the scores are their real dot
 * products and the weights are softmax of those (js/core/prob.js). */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, button, fmt, clear } = C.dom;
  const P = C.core.prob;

  const SRC = ['il', 'a', 'm’', 'entarté'];
  const OUT = ['he', 'hit', 'me', 'with', 'a', 'pie'];
  const IN = ['<START>', 'he', 'hit', 'me', 'with', 'a'];
  const H = [[0.9, 0.1, -0.3], [0.2, 0.7, 0.4], [-0.4, 0.8, 0.1], [0.1, -0.5, 0.9]];   // encoder states
  // decoder states s_t (made up, 课件外), chosen so that the softmax of the real dot products follows the light/dark
  // pattern of the slide's alignment heatmap
  const S = [[1.4, -0.6, -1.7], [2.2, 0.5, 2.5], [-2.5, -0.6, -0.8], [-1.9, -2.4, -0.2], [-1.7, -2.2, 0.1], [-1.1, -1.7, 1.2]];
  const SCORES = S.map((st) => H.map((hj) => hj.reduce((acc, v, d) => acc + v * st[d], 0)));
  const WEIGHTS = SCORES.map((row) => P.softmax(row));
  const STAGES = ['① 点积打分', '② softmax', '③ 加权相加', '④ 对应输出词'];

  function mount(el) {
    let t = 0, stage = 0, heat = false;
    const W = 760, Hh = 300;
    const svg = s('svg', { class: 'viz-svg at-svg', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': '带注意力的解码' });
    const stages = h('div.cg-stages');
    const cap = h('div.at-cap');
    const heatBox = h('div.at-heat');
    const prev = button('← 上一步', () => go(-1));
    const next = button('下一步 →', () => go(1));
    const toHeat = button('看对齐热力图', () => { heat = !heat; render(); });
    const legend = h('p.viz-note.at-legend', '方框内的 3 个色块分别对应隐状态向量的 3 个数值：蓝色为正、红色为负，色泽越深说明绝对值越大。');
    el.append(h('div.viz-row', prev, next, toHeat), stages, svg, legend, heatBox, cap);

    function go(d) {
      if (heat) { heat = false; render(); return; }   // from the heatmap, first go back to where the reader left off
      let k = t * 4 + stage + d;
      k = Math.max(0, Math.min(23, k));
      t = Math.floor(k / 4); stage = k % 4;
      render();
    }
    const ex = (j) => 70 + j * 92, dx = (i) => 470 + i * 50, by = 200;

    function render() {
      clear(svg); clear(stages); clear(heatBox); clear(cap);
      svg.style.display = heat ? 'none' : '';
      heatBox.style.display = heat ? '' : 'none';
      toHeat.textContent = heat ? '返回分步演示' : '看对齐热力图';
      legend.style.display = heat ? 'none' : '';
      if (heat) { renderHeat(); prev.disabled = next.disabled = false; return; }
      STAGES.forEach((name, k) => stages.append(h('span.cg-stage' + (k < stage ? '.is-done' : k === stage ? '.is-current' : ''), name)));
      const alpha = WEIGHTS[t], score = SCORES[t];
      const a = [0, 1, 2].map((d) => alpha.reduce((sum, w, j) => sum + w * H[j][d], 0));
      svg.append(s('text', { x: ex(0) - 30, y: 290, class: 'at-label', text: '编码器（读法文）' }), s('text', { x: dx(0) - 20, y: 290, class: 'at-label', text: '解码器（写英文）' }));
      // encoder cells
      SRC.forEach((w, j) => {
        svg.append(s('rect', { x: ex(j) - 30, y: by, width: 60, height: 30, rx: 6, class: 'at-enc' }));
        H[j].forEach((v, d) => svg.append(s('rect', { x: ex(j) - 25 + d * 17, y: by + 7, width: 15, height: 16, rx: 2, class: 'at-unit', style: 'fill:' + (v >= 0 ? 'var(--c-blue)' : 'var(--c-red)') + ';fill-opacity:' + (0.2 + 0.8 * Math.abs(v)) })));
        svg.append(s('text', { x: ex(j), y: by + 50, class: 'at-word', text: w }), s('text', { x: ex(j) - 34, y: by + 20, class: 'at-h', text: 'h' + (j + 1) }));
        // bars above the encoder
        if (stage === 0) {
          const mid = by - 70, hgt = Math.max(2, Math.abs(score[j]) * 22);
          svg.append(s('line', { x1: ex(j) - 22, y1: mid, x2: ex(j) + 22, y2: mid, class: 'vg-grid is-one' }));
          svg.append(s('rect', { x: ex(j) - 14, y: score[j] >= 0 ? mid - hgt : mid, width: 28, height: hgt, class: 'at-score' + (score[j] < 0 ? ' is-neg' : '') }), s('text', { x: ex(j), y: score[j] >= 0 ? mid - hgt - 6 : mid + hgt + 14, class: 'at-num', text: fmt(score[j], 2) }));
        } else {
          const hgt = alpha[j] * 120;
          svg.append(s('rect', { x: ex(j) - 14, y: by - 10 - hgt, width: 28, height: hgt, class: 'at-alpha' }), s('text', { x: ex(j), y: by - 16 - hgt, class: 'at-num', text: fmt(alpha[j], 2) }));
        }
      });
      // decoder cells
      IN.forEach((w, i) => {
        const on = i <= t;
        svg.append(s('rect', { x: dx(i) - 20, y: by, width: 40, height: 30, rx: 6, class: 'at-dec' + (on ? '' : ' is-off') + (i === t ? ' is-cur' : '') }));
        svg.append(s('text', { x: dx(i), y: by + 50, class: 'at-word small' + (on ? '' : ' is-off'), text: w }));
        if (i < t || (i === t && stage === 3)) svg.append(s('text', { x: dx(i), y: by - 64, class: 'at-out', text: OUT[i] }));
      });
      // dot-product lines from the current decoder state
      const sx = dx(t), sy = by;
      SRC.forEach((w, j) => {
        const width = stage === 0 ? 1.2 : 0.8 + 7 * alpha[j];
        svg.append(s('path', { d: 'M' + sx + ',' + sy + ' C' + sx + ',' + (sy - 40) + ' ' + ex(j) + ',' + (sy - 40) + ' ' + (ex(j) + 18) + ',' + (sy - 2), class: 'at-link' + (stage >= 1 ? ' is-weight' : ''), style: 'stroke-width:' + width }));
      });
      // attention output and prediction
      if (stage >= 2) {
        const ox = dx(t), oy = by - 120;
        svg.append(s('rect', { x: ox - 28, y: oy, width: 56, height: 24, rx: 5, class: 'at-attn' }));
        a.forEach((v, d) => svg.append(s('rect', { x: ox - 24 + d * 17, y: oy + 5, width: 15, height: 14, rx: 2, class: 'at-unit', style: 'fill:' + (v >= 0 ? 'var(--c-blue)' : 'var(--c-red)') + ';fill-opacity:' + (0.2 + 0.8 * Math.min(1, Math.abs(v))) })));
        svg.append(s('text', { x: ox, y: oy - 6, class: 'at-num', text: '注意力向量' }));
        svg.append(s('line', { x1: ox, y1: oy + 24, x2: ox, y2: by - 2, class: 'at-concat' }));
      }
      // caption
      const top = alpha.indexOf(Math.max(...alpha));
      const title = '第 ' + (t + 1) + ' 步：读入 “' + IN[t] + '”，准备确定第 ' + (t + 1) + ' 个英语词';
      const text = [
        '解码器此刻的隐状态 s' + (t + 1) + ' = [' + S[t].map((v) => fmt(v, 1)).join(', ') + ']，分别与编码器的 4 个隐状态求点积，算出 4 个打分（即柱顶数值，正负皆可）。例如它与 h1 = [' + H[0].map((v) => fmt(v, 1)).join(', ') + '] 求点积得 ' + fmt(score[0], 2) + '。打分越高，表示这一法语位置与当前解码步的匹配度越高。',
        '经 softmax 转换后，4 个打分变为总和等于 1 的 4 个权重（见第 1.3 章）。本步占比最高的是 “' + SRC[top] + '”（' + fmt(alpha[top], 2) + '）。连线越粗，代表该位置的权重越高。',
        '以各权重对 4 个编码器隐状态加权相加：注意力向量 = ' + alpha.map((w, j) => fmt(w, 2) + '·h' + (j + 1)).join(' + ') + ' = [' + a.map((v) => fmt(v, 2)).join(', ') + ']。每个位置的向量都会按对应权重进入加和；权重最大，并不一定决定最终方向或占最大绝对贡献。',
        '实际翻译模型会将注意力向量与解码器隐状态拼接，再经输出层算出下一词的概率分布。本演示仅算到注意力加权和，未配置输出层参数；此处的 “' + OUT[t] + '” 只是对照例句预先标好的演示词，并非由上方向量推算出的预测结果。' + (t < 5 ? '下一步会重新打分：权重分布可以变化，也可能仍在同一位置最大。' : '6 个步骤已全部演完，请点“看对齐热力图”查看汇总。'),
      ][stage];
      cap.append(h('div.at-cap-title', title), h('div.at-cap-text', text));
      prev.disabled = t === 0 && stage === 0; next.disabled = t === 5 && stage === 3;
    }

    function renderHeat() {
      const table = h('table.at-table');
      table.append(h('tr', h('th', ''), OUT.map((w) => h('th', w))));
      SRC.forEach((w, j) => table.append(h('tr', h('th', w), OUT.map((_, i) => h('td', { style: { background: 'color-mix(in srgb, var(--c-blue) ' + Math.round(WEIGHTS[i][j] * 100) + '%, var(--surface))', color: WEIGHTS[i][j] > 0.5 ? 'var(--on-accent)' : 'var(--text)' } }, fmt(WEIGHTS[i][j], 2))))));
      heatBox.append(h('p.viz-note', '每一列是一个解码步，每一行是一个法语源词，颜色越深表示权重越大。这里的权重由预设的解码器隐藏状态实际算得（未经训练），用来演示可能的软对齐，并不能断言词与词严格一一对应——例如 il→he、m’→me，而 entarté 则对应到 with a pie。'), table);
      cap.append(h('div.at-cap-title', '对齐'), h('div.at-cap-text', 'il ↔ he，m’ ↔ me，entarté ↔ with a pie：单个法语词可以关联多个英文词。本图中的隐状态与英文词均为预先设定；格子里的示例权重虽确实由点积与 softmax 算得，但既不是真实训练或翻译的产物，也不等同于语言学上的真实词对齐。'));
    }
    render();
  }

  C.viz.register('attention-steps', { title: '注意力机制的每步计算', mount });
})(window);
